import {execFileSync,spawn} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import {createInterface} from 'node:readline';
import path from 'node:path';
import {WHATSAPP_REPOSITORY,WHATSAPP_REVISION,WHATSAPP_CLIENT_REVISION,patchCurrentWhatsAppBridge,parseWhatsAppQR} from '../src/services/whatsappBridgePatch.ts';

if(process.platform!=='win32'||process.arch!=='x64')throw Error('Windows x64 build runner required');
const root=fs.mkdtempSync(path.join(os.tmpdir(),'elix-whatsapp-package-'));
const upstream=path.join(root,'upstream');
const bundle=path.join(root,'bundle');
const output=path.resolve('elix-whatsapp-windows-x64.zip');
const project=process.cwd();
const run=(cmd,args,cwd=root,env=process.env)=>execFileSync(cmd,args,{cwd,env,stdio:'inherit',timeout:900000});
try{
  run('git',['clone','--no-checkout',WHATSAPP_REPOSITORY,upstream]);
  run('git',['checkout','--detach',WHATSAPP_REVISION],upstream);
  const goDir=path.join(upstream,'whatsapp-bridge');
  const source=path.join(goDir,'main.go');
  fs.writeFileSync(source,patchCurrentWhatsAppBridge(fs.readFileSync(source,'utf8')));
  fs.copyFileSync(path.join(project,'scripts','whatsapp-bridge','elix_actions.go'),path.join(goDir,'elix_actions.go'));
  run('go',['get','go.mau.fi/whatsmeow@'+WHATSAPP_CLIENT_REVISION],goDir);
  run('go',['mod','tidy'],goDir);
  fs.mkdirSync(bundle,{recursive:true});
  fs.copyFileSync(path.join(goDir,'go.mod'),path.join(bundle,'bridge.go.mod'));
  fs.copyFileSync(path.join(goDir,'go.sum'),path.join(bundle,'bridge.go.sum'));
  const bridge=path.join(bundle,'whatsapp-bridge');
  const server=path.join(bundle,'whatsapp-mcp-server');
  fs.mkdirSync(bridge,{recursive:true});fs.mkdirSync(server,{recursive:true});
  run('go',['build','-trimpath','-ldflags','-linkmode external -extldflags "-static"','-o',path.join(bridge,'elix-whatsapp-bridge.exe'),'main.go'],goDir,{...process.env,CGO_ENABLED:'1'});
  const pythonEnv={...process.env,UV_PYTHON_INSTALL_DIR:path.join(root,'python-download'),UV_PYTHON_PREFERENCE:'only-managed'};
  run('uv',['python','install','3.12'],root,pythonEnv);
  const python=execFileSync('uv',['python','find','3.12'],{cwd:root,env:pythonEnv,encoding:'utf8'}).trim();
  fs.cpSync(path.dirname(python),path.join(bundle,'python'),{recursive:true,dereference:true});
  const privatePython=path.join(bundle,'python','python.exe');
  const pyDir=path.join(upstream,'whatsapp-mcp-server');
  const requirements=path.join(root,'requirements.txt');
  run('uv',['export','--frozen','--no-dev','--no-emit-project','--format','requirements-txt','--output-file',requirements],pyDir,pythonEnv);
  run('uv',['pip','install','--python',privatePython,'--target',path.join(server,'vendor'),'--require-hashes','--no-deps','-r',requirements],root,pythonEnv);
  for(const name of ['main.py','whatsapp.py','audio.py'])fs.copyFileSync(path.join(pyDir,name),path.join(server,name));
  for(const name of ['main.py','elix_whatsapp.py'])fs.copyFileSync(path.join(project,'scripts','whatsapp-mcp-server',name),path.join(server,name));
  fs.copyFileSync(path.join(upstream,'LICENSE'),path.join(bundle,'UPSTREAM-LICENSE'));
  fs.copyFileSync(requirements,path.join(bundle,'requirements.lock.txt'));
  const whatsapp=path.join(server,'whatsapp.py');
  const original=fs.readFileSync(whatsapp,'utf8');
  const before="MESSAGES_DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'whatsapp-bridge', 'store', 'messages.db')";
  if(original.split(before).length!==2)throw Error('Unexpected upstream database path');
  fs.writeFileSync(whatsapp,original.replace(before,"MESSAGES_DB_PATH = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'whatsapp', 'whatsapp-bridge', 'store', 'messages.db'))").replace('http://localhost:8080/api','http://127.0.0.1:8080/api'));
  fs.writeFileSync(path.join(server,'elix_entry.py'),[
    'import os, sys, runpy',
    'from pathlib import Path',
    'root = Path(__file__).resolve().parent',
    'sys.path[:0] = [str(root), str(root / "vendor")]',
    'if "--elix-smoke" in sys.argv:',
    '    import main, sqlite3, whatsapp',
    '    count = main.verify_tool_registration()',
    '    print("ELIX_TOOL_COUNT:" + str(count))',
    '    print("ELIX portable imports OK")',
    'else:',
    '    runpy.run_path(str(root / "main.py"), run_name="__main__")',
  ].join('\n'));
  // Verify relocation without relying on the runner's Python installation.
  const relocated=path.join(root,'relocated');
  fs.renameSync(bundle,relocated);
  // Exercise the real relocated bridge and SQLite without Go/GCC on PATH or an account.
  const smokeDir=path.join(root,'bridge-smoke');fs.mkdirSync(smokeDir);
  const systemRoot=process.env.SystemRoot||'C:\\Windows';
  const smoke=execFileSync(path.join(relocated,'whatsapp-bridge','elix-whatsapp-bridge.exe'),['--elix-smoke'],{cwd:smokeDir,env:{...process.env,PATH:path.join(systemRoot,'System32')},encoding:'utf8',timeout:30000});
  if(!smoke.includes('ELIX_SMOKE_OK')||!fs.existsSync(path.join(smokeDir,'store','messages.db')))throw Error('Relocated bridge SQLite smoke test failed');
  console.log('Relocated bridge and SQLite startup verified without system developer tools.');
  // Check a real unauthenticated handshake and PNG QR with an empty disposable
  // session. Never log or retain the QR payload or link any account.
  const qrDir=path.join(root,'qr-smoke');fs.mkdirSync(qrDir);
  await new Promise((resolve,reject)=>{
    const child=spawn(path.join(relocated,'whatsapp-bridge','elix-whatsapp-bridge.exe'),[],{cwd:qrDir,env:{...process.env,PATH:path.join(systemRoot,'System32')},windowsHide:true,stdio:['ignore','pipe','pipe']});
    let result='';let last='none';let settled=false;
    const finish=(message)=>{if(settled)return;settled=true;clearTimeout(timer);if(message)reject(Error(message));else resolve();};
    const timer=setTimeout(()=>{result='Live QR smoke timed out at '+last;child.kill();},60000);
    child.stderr.resume();
    createInterface({input:child.stdout}).on('line',line=>{
      if(result)return;
      if(/^ELIX_STAGE:[a-z-]+$/.test(line))last=line;
      if(/^ELIX_FAILURE:[a-z-]+$/.test(line)){result='Live QR smoke rejected: '+line;child.kill();}
      if(parseWhatsAppQR(line)){result='ok';child.kill();}
    });
    child.once('error',()=>finish('Could not launch live QR smoke test'));
    child.once('close',(code)=>finish(result==='ok'?undefined:result||'Live QR smoke exited at '+last+' (code '+code+')'));
  });
  console.log('Live WhatsApp handshake and valid QR generation verified without pairing an account.');
  const toolSmoke=execFileSync(path.join(relocated,'python','python.exe'),['-I',path.join(relocated,'whatsapp-mcp-server','elix_entry.py'),'--elix-smoke'],{cwd:root,encoding:'utf8',timeout:30000});
  if(!toolSmoke.includes('ELIX_TOOL_COUNT:40'))throw Error('Portable MCP server did not register exactly 40 WhatsApp tools: '+toolSmoke.trim());
  console.log('Portable Python MCP server registered exactly 40 tools.');
  fs.rmSync(output,{force:true});
  run('powershell.exe',['-NoProfile','-NonInteractive','-Command',"Compress-Archive -LiteralPath @('"+path.join(relocated,'python').replace(/'/g,"''")+"','"+path.join(relocated,'whatsapp-mcp-server').replace(/'/g,"''")+"','"+path.join(relocated,'whatsapp-bridge').replace(/'/g,"''")+"','"+path.join(relocated,'UPSTREAM-LICENSE').replace(/'/g,"''")+"','"+path.join(relocated,'requirements.lock.txt').replace(/'/g,"''")+"','"+path.join(relocated,'bridge.go.mod').replace(/'/g,"''")+"','"+path.join(relocated,'bridge.go.sum').replace(/'/g,"''")+"') -DestinationPath '"+output.replace(/'/g,"''")+"' -CompressionLevel Optimal"]);
  console.log('Ready-to-run Windows package created; no WhatsApp account used in build.');
}finally{fs.rmSync(root,{recursive:true,force:true});}
