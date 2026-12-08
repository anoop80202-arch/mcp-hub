import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { execFile, spawn, type ChildProcess } from 'node:child_process';
import { createInterface } from 'node:readline';
import { getSettingsPath } from '../config/index.js';
import { preparePortableWhatsApp, WHATSAPP_PORTABLE_TAG } from './whatsappPortable.js';
import { bridgeStartupDiagnostic, bridgeExitDiagnostic } from './whatsappDiagnostics.js';
import { WHATSAPP_REVISION, WHATSAPP_REPOSITORY, patchWhatsAppBridge, patchWhatsAppBridgeV1, patchWhatsAppBridgeV2, parseWhatsAppQR } from './whatsappBridgePatch.js';

type Phase = 'idle'|'checking'|'missing'|'installing-prerequisites'|'downloading'|'building'|'preparing-python'|'pairing'|'paired'|'stopping'|'error';
interface SetupState { phase:Phase; message:string; missing?:string[]; qr?:string; qrExpiresAt?:number }
let diagnostics:string[]=[];
let startupFailure:string|undefined;
function record(message:string){if(diagnostics[diagnostics.length-1]!==message)diagnostics=[...diagnostics.slice(-39),message];}
let state:SetupState={phase:'idle',message:'Connect your own WhatsApp account using a local community bridge.'};
let bridge:ChildProcess|undefined;
let job:Promise<void>|undefined;
let abort:AbortController|undefined;
let pairingTimer:ReturnType<typeof setTimeout>|undefined;
let ownedCheckout:string|undefined;
let mcpCommand:string|undefined;
let mcpArgs:string[]=[];
const working = () => path.join(path.dirname(getSettingsPath()),'integrations');
const checkout = () => path.join(working(),'whatsapp');
const port=8080;
const publish = (phase:Phase,message:string,extra:Partial<SetupState>={}) => {state={phase,message,...extra};record(message);};
const safeEnv=():NodeJS.ProcessEnv=>{
  // Do not hand hub OAuth credentials, DB_URL, API keys, etc. to third-party code.
  const result:NodeJS.ProcessEnv={};
  const keys=new Set(['path','pathext','systemroot','windir','comspec','userprofile','home','homedrive','homepath','appdata','localappdata','programdata','programfiles','programfiles(x86)','temp','tmp','lang','lc_all','gopath','goroot','gocache','gomodcache','goenv','ssl_cert_file','ssl_cert_dir','http_proxy','https_proxy','no_proxy']);
  for(const [k,v] of Object.entries(process.env)) if(keys.has(k.toLowerCase()) && v!==undefined) result[k]=v;
  if(process.platform==='win32'){
    const compiler='C:\\msys64\\ucrt64\\bin';
    const key=Object.keys(result).find(k=>k.toLowerCase()==='path') || 'PATH';
    // A running updater may have inherited PATH before WinGet installed tools.
    const candidates = [
      compiler,
      path.join(process.env.ProgramFiles || 'C:\\Program Files','Go','bin'),
      path.join(process.env.ProgramFiles || 'C:\\Program Files','Git','cmd'),
      ...(process.env.LOCALAPPDATA?[path.join(process.env.LOCALAPPDATA,'Microsoft','WinGet','Links'),path.join(process.env.LOCALAPPDATA,'Microsoft','WindowsApps'),path.join(process.env.LOCALAPPDATA,'Programs','Git','cmd')]:[]),
      ...(process.env.USERPROFILE?[path.join(process.env.USERPROFILE,'.local','bin'),path.join(process.env.USERPROFILE,'go','bin')]:[]),
    ];
    result[key]=[...candidates.filter(p=>existsSync(p)),result[key]||''].join(path.delimiter);
    result.CGO_ENABLED='1';
  }
  result.GIT_TERMINAL_PROMPT='0';
  result.GCM_INTERACTIVE='Never';
  result.NO_COLOR='1';
  return result;
};
function run(command:string,args:string[],cwd:string,env:NodeJS.ProcessEnv,signal:AbortSignal,timeout=15000):Promise<string>{
  return new Promise((resolve,reject)=>{
    execFile(command,args,{cwd,env,signal,timeout,windowsHide:true,encoding:'utf8',maxBuffer:8*1024*1024},(err,stdout)=>{
      if(err) reject(new Error(command+' failed ('+(err.code||'startup')+'). Check the required runtime and network access.'));
      else resolve(stdout.trim());
    });
  });
}
function portOpen():Promise<boolean>{
  return new Promise(resolve=>{
    const socket=net.connect({host:'127.0.0.1',port});
    const done=(value:boolean)=>{socket.destroy();resolve(value);};
    socket.once('connect',()=>done(true));socket.once('error',()=>done(false));socket.setTimeout(1000,()=>done(true));
  });
}
function clearPairingTimer(){if(pairingTimer) clearTimeout(pairingTimer);pairingTimer=undefined;}
export function getWhatsAppSetupState(){
  const runtimeMode=process.platform==='win32'?'portable-windows-v1':'developer-build';
  const runtimePackage=process.platform==='win32'?WHATSAPP_PORTABLE_TAG:undefined;
  if(state.qrExpiresAt && Date.now()>=state.qrExpiresAt) return {...state,runtimeMode,runtimePackage,diagnostics:[...diagnostics],qr:undefined,qrExpiresAt:undefined,message:'Waiting for a fresh pairing code. If none appears, stop and retry.'};
  return {...state,runtimeMode,runtimePackage,diagnostics:[...diagnostics]};
}
export function getWhatsAppConfig(){
  if(state.phase!=='paired'||!bridge||!ownedCheckout||!mcpCommand) return undefined;
  return {type:'stdio' as const,command:mcpCommand,args:mcpArgs,description:'WhatsApp community integration — local paired bridge',repositoryUrl:WHATSAPP_REPOSITORY};
}
const prerequisites=[['git',['--version'],'Git'],['go',['version'],'Go 1.24.1+'],['uv',['--version'],'UV'],['gcc',['--version'],'C compiler (Windows: MSYS2 UCRT64 GCC)']] as const;
async function missingPrerequisites(root:string,env:NodeJS.ProcessEnv,signal:AbortSignal){
  const missing:string[]=[];
  for(const [cmd,args,label] of prerequisites){
    try{
      const output=await run(cmd,[...args],root,env,signal);
      if(cmd==='go'){
        const v=/\bgo(\d+)\.(\d+)(?:\.(\d+))?\b/.exec(output);
        if(!v || Number(v[1])<1 || (Number(v[1])===1 && (Number(v[2])<24 || (Number(v[2])===24 && Number(v[3]||0)<1)))) missing.push(label);
      }
    }catch{if(signal.aborted)throw new Error('Setup cancelled');missing.push(label);}
  }
  return missing;
}
async function prepare(signal:AbortSignal){
  const env=safeEnv();
  const root=working();
  const dir=checkout();
  await fs.mkdir(root,{recursive:true});
  let binary:string;
  const bridgeDir=path.join(dir,'whatsapp-bridge');
  if(await portOpen()) throw new Error('Port 8080 is already in use. Stop the other bridge or service before retrying. ELIX will not kill it.');
  if(process.platform==='win32'){
    const runtime=await preparePortableWhatsApp(root,signal,message=>publish('downloading',message));
    await fs.mkdir(bridgeDir,{recursive:true});
    binary=runtime.bridge;
    mcpCommand=runtime.python;
    mcpArgs=['-I',runtime.entry];
  }else{
  publish('checking','Checking local build tools for this platform.');
  const missing=await missingPrerequisites(root,env,signal);
  if(missing.length){publish('missing','A portable package is not available for this platform. Developer build prerequisites are listed below.',{missing});return;}
  if(await portOpen()) throw new Error('Port 8080 is already in use. Stop the other bridge or service before retrying. ELIX will not kill it.');
  if(!existsSync(dir)){
    publish('downloading','Downloading the reviewed community source revision.');
    const temp=await fs.mkdtemp(path.join(root,'whatsapp-download-'));
    try{
      await run('git',['clone','--no-checkout',WHATSAPP_REPOSITORY,temp],root,env,signal,180000);
      await run('git',['checkout','--detach',WHATSAPP_REVISION],temp,env,signal,60000);
      await fs.rename(temp,dir);
    }finally{await fs.rm(temp,{recursive:true,force:true});}
  }
  if(await run('git',['rev-parse','HEAD'],dir,env,signal)!==WHATSAPP_REVISION) throw new Error('Existing WhatsApp checkout is not the reviewed revision. Preserve your session and review the checkout before retrying.');
  const upstream=await run('git',['show','HEAD:whatsapp-bridge/main.go'],dir,env,signal);
  const patched=patchWhatsAppBridge(upstream);
  const main=path.join(bridgeDir,'main.go');
  const existing=(await fs.readFile(main,'utf8')).replace(/\r\n/g,'\n').trim();
  if(existing!==upstream.trim() && existing!==patched.trim() && existing!==patchWhatsAppBridgeV1(upstream).trim() && existing!==patchWhatsAppBridgeV2(upstream).trim()) throw new Error('WhatsApp bridge has local source edits. Refusing to overwrite them.');
  // Refuse modifications to tracked dependencies or Python server files.
  const dirty=await run('git',['diff','--name-only','HEAD'],dir,env,signal);
  if(dirty.split(/\r?\n/).filter(Boolean).some(p=>p!=='whatsapp-bridge/main.go')) throw new Error('WhatsApp integration has other local source edits; setup paused.');
  await fs.writeFile(main,patched+'\n','utf8');
  binary=path.join(bridgeDir,'elix-whatsapp-bridge');
  publish('building','Building the local, loopback-only WhatsApp bridge.');
  await run('go',['build','-o',binary,'main.go'],bridgeDir,env,signal,300000);
  publish('preparing-python','Preparing the locked Python MCP environment.');
  // The upstream pyproject references README.md which is absent at this revision;
  // --no-install-project resolves its declared locked dependencies without packaging it.
  await run('uv',['sync','--locked','--no-install-project'],path.join(dir,'whatsapp-mcp-server'),env,signal,300000);
  if(signal.aborted)throw new Error('Setup cancelled.');
  if(await portOpen())throw new Error('Port 8080 became occupied. Close the other service and retry.');
  // Resolve UV from the same environment for the persisted MCP config.
  const found=await run('which',['uv'],root,env,signal);
  mcpCommand=found.split(/\r?\n/)[0]||'uv';
  mcpArgs=['--directory',path.join(dir,'whatsapp-mcp-server'),'run','--no-sync','main.py'];
  }
  signal.throwIfAborted();
  if(await portOpen())throw new Error('Port 8080 became occupied. Close the other service and retry.');
  ownedCheckout=dir;
  publish('pairing','Starting the bridge. Scan the QR code when it appears, or wait for your saved linked device to reconnect.');
  const current=spawn(binary,[],{cwd:bridgeDir,env,windowsHide:true,stdio:['ignore','pipe','pipe']});
  bridge=current;
  // Both streams are consumed; only recognized startup events are retained.
  // Raw terminal output can contain message text and pairing credentials.
  record('Launching private bridge executable.');
  const observe=(line:string)=>{
    if(bridge!==current||state.phase!=='pairing')return;
    const message=bridgeStartupDiagnostic(line);
    if(message){record(message);if(/^(Could not|Local |Packaged |WhatsApp .*failed|WhatsApp rejected|QR scan timed|Bridge encountered)/.test(message))startupFailure=message;}
  };
  const stderr=createInterface({input:current.stderr});
  stderr.on('line',observe);
  const lines=createInterface({input:current.stdout});
  pairingTimer=setTimeout(()=>{if(bridge===current&&state.phase==='pairing'){publish('error','Pairing timed out. Last startup event: '+(diagnostics[diagnostics.length-1]||'unknown')+'.');current.kill();}},300000);
  lines.on('line',line=>{
    if(bridge!==current||state.phase==='stopping'||state.phase==='error')return;
    observe(line);
    if(line.startsWith('ELIX_QR:')){
      const qr=parseWhatsAppQR(line);
      if(qr){
        publish('pairing','Scan this code from WhatsApp → Linked devices → Link a device.',qr);
      }else{
        publish('pairing','Waiting for a valid QR code from the local bridge.');
      }
    }else if(line==='ELIX_PAIRED'){
      clearPairingTimer();
      // The marker is emitted after pairing, but the HTTP listener starts asynchronously.
      void (async()=>{
        for(let i=0;i<15;i++){
          if(bridge!==current||state.phase==='stopping'||state.phase==='error')return;
          if(await portOpen()){publish('paired','WhatsApp bridge is paired and its local API is listening. Add the MCP server to discover tools.');return;}
          await new Promise(r=>setTimeout(r,300));
        }
        if(bridge===current){publish('error','Paired, but bridge API did not open port 8080. Retry after checking for conflicts.');current.kill();}
      })();
    }else if(line==='ELIX_PORT_ERROR'){
      clearPairingTimer();publish('error','The WhatsApp bridge could not bind its local port. Stop the conflicting service and retry.');current.kill();
    }else if(line==='ELIX_UNLINKED'){
      clearPairingTimer();publish('error','Your linked device was logged out. Retry to pair again.');current.kill();
    }
  });
  current.once('error',(error:NodeJS.ErrnoException)=>{if(bridge===current){clearPairingTimer();bridge=undefined;const code=error.code;publish('error',code==='ENOENT'?'Private bridge executable or working directory is missing.':code==='EACCES'||code==='EPERM'?'Windows denied execution of the private bridge.':'Could not launch the private bridge executable.');}});
  // close fires after stdout/stderr drain; exit alone can lose the final error.
  current.once('close',(code,signal)=>{if(bridge===current){clearPairingTimer();bridge=undefined; const exit=bridgeExitDiagnostic(code,signal);record(exit);if(state.phase==='stopping')publish('idle','Bridge stopped. Your linked device data remains on disk.');else if(state.phase!=='error')publish('error',startupFailure?startupFailure+' '+exit:exit+' No recognized startup error was reported.');}});
}
export function startWhatsAppSetup(){
  if(job||bridge)return false;
  diagnostics=[];startupFailure=undefined;
  abort=new AbortController();
  const signal=abort.signal;
  publish('checking','Preparing the WhatsApp integration.');
  job=prepare(signal).catch(error=>{
    if(signal.aborted)publish('idle','Setup cancelled. Existing session files were preserved.');
    else publish('error',error instanceof Error?error.message:'WhatsApp setup failed.');
  }).finally(()=>{job=undefined;abort=undefined;});
  return true;
}
export async function stopWhatsAppSetup(){
  clearPairingTimer();
  abort?.abort();
  if(job)await job;
  const current=bridge;
  if(!current){publish('idle','Bridge stopped. Linked-device data was preserved.');return;}
  publish('stopping','Stopping the local bridge.');
  await new Promise<void>(resolve=>{
    const timer=setTimeout(()=>{current.kill('SIGKILL');resolve();},3000);
    current.once('close',()=>{clearTimeout(timer);resolve();});
    current.kill();
  });
}
