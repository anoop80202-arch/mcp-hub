import { spawn, spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk-v1/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk-v1/client/streamableHttp.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const settings = path.join(root, 'data', 'mcp_settings.dev.json');
// Run in a clean CI checkout only; never touch an existing user's settings.
if (fs.existsSync(settings)) throw new Error('Smoke test requires a clean checkout without local settings.');
const child = spawn(process.execPath, [path.join(root, 'scripts', 'dev-desktop.js')], {
  cwd: root, env: { ...process.env, USE_DB: 'false', BASE_PATH: '' },
  windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'],
});
child.stdout.pipe(process.stdout);
child.stderr.pipe(process.stderr);
let failed;
child.once('error', (error) => { failed = error; });
child.once('exit', (code, signal) => { failed = new Error('Desktop exited: ' + (code ?? signal)); });
try {
  const deadline = Date.now() + 240000;
  let ready = false;
  while (Date.now() < deadline) {
    if (failed) throw failed;
    try {
      const response = await fetch('http://127.0.0.1:5173/public-config', { signal: AbortSignal.timeout(3000) });
      const body = await response.json();
      if (response.ok && body.success === true && body.data?.localDesktopMode === true && body.data?.skipAuth === true) {
        ready = true;
        break;
      }
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 2000));
  }
  assert.equal(ready, true, 'Dashboard proxy must reach the real login-free backend');
  const result = await fetch('http://127.0.0.1:5173/api/servers', { signal: AbortSignal.timeout(10000) });
  assert.equal(result.status, 200, 'Unauthenticated local dashboard must reach server management API');
  const payload = await result.json();
  assert.equal(payload.success, true);
  const catalogue = await fetch('http://127.0.0.1:5173/api/market/curated?publisher=community&page=1', {signal:AbortSignal.timeout(10000)});
  assert.equal(catalogue.status,200);
  const cataloguePayload=await catalogue.json();
  assert.equal(cataloguePayload.success,true);
  assert.equal(cataloguePayload.data.communityCount,7288);
  assert.equal(cataloguePayload.data.items.length,24);
  assert.ok(cataloguePayload.data.items.every(row=>row.publisher!=='official'));
  const official=await fetch('http://127.0.0.1:5173/api/market/curated?publisher=official&q=adobe',{signal:AbortSignal.timeout(10000)});
  const officialPayload=await official.json();
  assert.ok(officialPayload.data.items.some(row=>row.title==='Adobe Workfront'));
  const inventory=await fetch('http://127.0.0.1:5173/api/market/installed-apps',{signal:AbortSignal.timeout(25000)});
  assert.equal(inventory.status,200);
  const detected=await inventory.json();
  assert.equal(detected.success,true);
  assert.ok(detected.data.apps.some(app=>app.id==='mongodb'));
  assert.ok(detected.data.apps.every(app=>['detected','not_detected','unknown'].includes(app.presence)));
  assert.equal('displayNames' in detected.data,false);
  // This is a repository-owned, harmless fixture, not a third-party package.
  const fixtureName='elix-verification-fixture';
  const callApi=async(route,method='GET',body)=>{
    const response=await fetch('http://127.0.0.1:5173/api'+route,{method,headers:{'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(20000)});
    const data=await response.json();
    assert.ok(response.ok&&data.success,route+': '+JSON.stringify(data));
    return data.data;
  };
  await callApi('/servers','POST',{name:fixtureName,config:{type:'stdio',command:process.execPath,args:[path.join(root,'tests','fixtures','verification-server.mjs')],enabled:true}});
  try{
    let verification;
    for(let i=0;i<30;i++){
      verification=await callApi('/servers/'+fixtureName+'/verify','POST',{});
      if(verification?.status==='verified')break;
      await new Promise(resolve=>setTimeout(resolve,1000));
    }
    assert.equal(verification?.status,'verified',JSON.stringify(verification));
    assert.equal(verification?.toolCount,1);
    const info=await callApi('/servers/'+fixtureName);
    const tool=info.tools.find(t=>t.name.endsWith('echo'));
    assert.ok(tool,'fixture tool discovered in hub');
    const response=await fetch('http://127.0.0.1:5173/api/tools/'+fixtureName+'/echo',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text:'elix-smoke'}),signal:AbortSignal.timeout(20000)});
    assert.ok(response.ok,'Current dashboard tool route returned HTTP '+response.status);
    const result=await response.json();
    assert.equal(result.isError!==true,true);
    assert.ok(result.content.some(c=>c.type==='text'&&c.text==='elix-smoke'),'fixture echo tool roundtrip');
    console.log('MCP fixture verified: initialization, live tools/list, and harmless tools/call through hub.');
    // Exercise the exact app-only credential used by Connect AI. No provider
    // account or real user data is involved.
    const key=await callApi('/auth/keys','POST',{name:'Fixture AI scoped key',kind:'system',accessType:'servers',allowedServers:[fixtureName],enabled:true,expiresInDays:1});
    assert.ok(key?.id&&key?.token,'Scoped key created');
    const headers={Authorization:'Bearer '+key.token};
    const client=new Client({name:'elix-ai-smoke',version:'1.0.0'});
    const transport=new StreamableHTTPClientTransport(new URL('http://127.0.0.1:3000/mcp/'+fixtureName),{requestInit:{headers}});
    try{
      await client.connect(transport,{timeout:15000});
      const tools=await client.listTools({}, {timeout:15000});
      const echo=tools.tools.find(t=>t.name.endsWith('echo'));
      assert.ok(echo,'AI-facing MCP endpoint discovered the fixture tool');
      const called=await client.callTool({name:echo.name,arguments:{text:'scoped-ai-smoke'}},undefined,{timeout:15000});
      assert.ok(called.isError!==true&&called.content.some(c=>c.type==='text'&&c.text==='scoped-ai-smoke'),'AI-facing MCP call roundtrip');
      const denied=await fetch('http://127.0.0.1:3000/mcp',{method:'POST',headers:{...headers,'Content-Type':'application/json',Accept:'application/json, text/event-stream'},body:JSON.stringify({jsonrpc:'2.0',id:1,method:'initialize',params:{protocolVersion:'2025-06-18',capabilities:{},clientInfo:{name:'scope-check',version:'1'}}}),signal:AbortSignal.timeout(10000)});
      assert.ok(denied.status===401||denied.status===403,'Single-server key must not access global route');
      await denied.body?.cancel();
      console.log('AI-facing MCP client roundtrip passed; app-only key denied global route.');
    }finally{
      try{await transport.terminateSession();}catch{}
      await client.close().catch(()=>{});
      await callApi('/auth/keys/'+encodeURIComponent(key.id),'DELETE');
    }
  }finally{await callApi('/servers/'+fixtureName,'DELETE');}
  console.log('Desktop smoke passed: frontend proxy, local auth policy, server-management endpoint, paged catalogue and actual MCP tool roundtrip.');
} finally {
  if (process.platform === 'win32' && child.pid) {
    spawnSync('taskkill.exe', ['/PID', String(child.pid), '/T', '/F'], { windowsHide: true, timeout: 15000 });
  } else {
    child.kill('SIGTERM');
  }
}
