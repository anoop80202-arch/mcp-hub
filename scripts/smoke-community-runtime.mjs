// Real pinned packages, same preset arguments, no account login or write calls.
import {spawn} from 'node:child_process';
import {createInterface} from 'node:readline';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {priorityCommunityIntegrations} from '../frontend/src/utils/priorityCommunityIntegrations.ts';
const npx=path.join(path.dirname(process.execPath),'node_modules','npm','bin','npx-cli.js');
assert.ok(fs.existsSync(npx),'Expected bundled npm/npx runtime');
const root=fs.mkdtempSync(path.join(os.tmpdir(),'elix-community-smoke-'));
const keys=['path','pathext','systemroot','windir','comspec','userprofile','home','appdata','localappdata','temp','tmp','programfiles'];
async function check(app){
 const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>keys.includes(k.toLowerCase())));
 Object.assign(env,app.config.env,{npm_config_cache:path.join(root,'npm-cache')});
 const proc=spawn(process.execPath,[npx,...app.config.args],{cwd:root,env,windowsHide:true,stdio:['pipe','pipe','pipe']});
 proc.stdin.on('error',()=>{});
 proc.stderr.on('data',()=>{});
 const lines=createInterface({input:proc.stdout});const waiting=new Map();let id=0;
 const fail=err=>{for(const p of waiting.values())p.reject(err);waiting.clear();};
 proc.on('error',fail);proc.on('exit',code=>fail(Error(app.id+' exited '+code)));
 lines.on('line',line=>{try{const p=JSON.parse(line);const w=waiting.get(p.id);if(!w)return;waiting.delete(p.id);p.error?w.reject(Error('RPC '+p.error.code)):w.resolve(p.result);}catch{}});
 const rpc=(method,params={})=>new Promise((resolve,reject)=>{
  const key=++id;const timer=setTimeout(()=>{waiting.delete(key);reject(Error(app.id+' timeout '+method));},method==='initialize'?240000:90000);
  waiting.set(key,{resolve:v=>{clearTimeout(timer);resolve(v)},reject:e=>{clearTimeout(timer);reject(e)}});
  proc.stdin.write(JSON.stringify({jsonrpc:'2.0',id:key,method,params})+'\n');
 });
 const closed=new Promise(resolve=>proc.once('close',resolve));
 try{
  const init=await rpc('initialize',{protocolVersion:'2024-11-05',capabilities:{},clientInfo:{name:'elix-community-smoke',version:'1'}});
  assert.ok(init.serverInfo?.name);assert.ok(init.capabilities?.tools);
  proc.stdin.write(JSON.stringify({jsonrpc:'2.0',method:'notifications/initialized'})+'\n');
  const list=await rpc('tools/list');
  for(const name of app.expectedTools)assert.ok(list.tools.some(t=>t.name===name&&t.inputSchema?.type==='object'),app.id+' missing '+name);
  console.log('PASS '+app.id+' actual MCP handshake and '+app.expectedTools.length+' expected tool schemas.');
  // Test safe metadata/status calls only. Public network reads are a separate live test,
  // because provider blocks/rate limits should not masquerade as build defects.
  if(app.id==='reddit'){
   const out=await rpc('tools/call',{name:'test_reddit_mcp_server',arguments:{}});
   assert.notEqual(out.isError,true);assert.ok(out.content?.length||out.structuredContent);
   console.log('PASS reddit status tool executed (no account).');
  }
 }finally{
  lines.close();proc.stdin.end();
  await Promise.race([closed,new Promise(resolve=>setTimeout(resolve,4000))]);
  if(proc.exitCode===null)proc.kill();
 }
}
try{for(const app of priorityCommunityIntegrations)await check(app);}
finally{try{fs.rmSync(root,{recursive:true,force:true})}catch{}}
