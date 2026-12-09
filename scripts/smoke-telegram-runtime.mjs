// Real pinned CLI installation and startup on Windows. No account login or secrets.
import {execFileSync,spawn} from 'node:child_process';
import {createInterface} from 'node:readline';
import {wrapperSource} from '../src/services/wirecatTelegramWrapper.ts';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
const root=fs.mkdtempSync(path.join(os.tmpdir(),'elix-telegram-smoke-'));
const runtime=path.join(root,'runtime');
const npm=path.join(path.dirname(process.execPath),'node_modules','npm','bin','npm-cli.js');
const version='0.144.11';
const env={...process.env,TG_CONFIG_DIR:path.join(root,'config'),TG_STATE_DIR:path.join(root,'state'),TG_CACHE_DIR:path.join(root,'cache'),TG_PROFILE_LOCK:'elix',TG_NO_UPDATE_CHECK:'1',MESSAGING_STORE:path.join(root,'state','wirecat.db'),WIRECAT_STATE_DIR:path.join(root,'state')};
for(const key of ['TG_API_ID','TG_API_HASH','WCTG_API_ID','WCTG_API_HASH'])delete env[key];
try{
 fs.mkdirSync(runtime,{recursive:true});
 fs.writeFileSync(path.join(runtime,'package.json'),JSON.stringify({name:'elix-telegram-runtime-smoke',version:'1.0.0',private:true,dependencies:{'@wirecat/tg-cli':version}}));
 execFileSync(process.execPath,[npm,'install','--prefix',runtime,'--ignore-scripts','--no-audit','--no-fund','--registry=https://registry.npmjs.org/'],{cwd:runtime,env,stdio:'inherit',timeout:600000});
 const pkg=path.join(runtime,'node_modules','@wirecat','tg-cli');
 assert.equal(JSON.parse(fs.readFileSync(path.join(pkg,'package.json'),'utf8')).version,version);
 const entry=path.join(pkg,'dist','bin','tg.js');
 const run=(...args)=>execFileSync(process.execPath,[entry,...args],{cwd:root,env,encoding:'utf8',timeout:60000,windowsHide:true});
 assert.match(run('--version'),/0\.144\.11/);
 const help=run('elix','session','start','--help');
 assert.match(help,/--answer-stdin/);
 assert.match(help,/--app/);
 assert.match(run('elix','mcp','serve','--help'),/--permission/);
 const config=JSON.parse(run('elix','config','show','--json'));
 assert.ok(JSON.stringify(config).includes('elix'));
 console.log('PASS: actual pinned Windows CLI installs, launches and exposes expected local registration and MCP commands; no account authentication attempted.');
 // Exercise the exact ELIX-generated stdio wrapper, not an MCP mock or just --help.
 const wrapper=path.join(root,'serve.cjs');
 fs.writeFileSync(wrapper,wrapperSource());
 const child=spawn(process.execPath,[wrapper],{cwd:root,env,windowsHide:true,stdio:['pipe','pipe','pipe']});
 child.stderr.resume();
 child.stdin.on('error',()=>{});
 const lines=createInterface({input:child.stdout});
 const waiting=new Map();let id=0;
 const fail=(err)=>{for(const p of waiting.values())p.reject(err);waiting.clear();};
 child.on('error',fail);child.on('exit',code=>fail(Error('MCP exited '+code)));
 lines.on('line',line=>{
  try{const p=JSON.parse(line);const pending=waiting.get(p.id);if(!pending)return;waiting.delete(p.id);if(p.error)pending.reject(Error('MCP protocol error '+p.error.code));else pending.resolve(p.result);}catch{/* Ignore nonprotocol output; missing replies still fail by timeout. */}
 });
 const rpc=(method,params={})=>new Promise((resolve,reject)=>{
  const key=++id;const timeout=setTimeout(()=>{waiting.delete(key);reject(Error('MCP timeout '+method));},30000);
  waiting.set(key,{resolve:value=>{clearTimeout(timeout);resolve(value);},reject:err=>{clearTimeout(timeout);reject(err);}});
  child.stdin.write(JSON.stringify({jsonrpc:'2.0',id:key,method,params})+'\n');
 });
 const stop=new Promise(resolve=>child.once('close',resolve));
 try{
  const init=await rpc('initialize',{protocolVersion:'2024-11-05',capabilities:{},clientInfo:{name:'elix-offline-smoke',version:'1'}});
  assert.ok(init.serverInfo?.name);assert.ok(init.capabilities?.tools);
  child.stdin.write(JSON.stringify({jsonrpc:'2.0',method:'notifications/initialized'})+'\n');
  const list=await rpc('tools/list');
  for(const name of ['tg_read','tg_write','tg_tools_search'])assert.ok(list.tools.some(t=>t.name===name&&t.inputSchema?.type==='object'),'Missing '+name);
  console.log('PASS: real MCP initialize and tools/list (3 upstream tool groups).');
  const readCommands=['account show','chats list','chats show','messages list','messages show','messages context','contacts list','contacts lookup','reactions list','polls show','attachments list'];
  const writeCommands=['messages send','messages edit','messages forward','messages pin','messages unpin','reactions add','chats mark-read','polls create'];
  // Search is metadata-only. Never invoke Telegram account commands or write tools in this smoke test.
  const unpack=result=>{
   assert.notEqual(result.isError,true,'Tool discovery returned an error');
   const parts=(result.content||[]).filter(x=>x.type==='text').map(x=>{try{return JSON.parse(x.text);}catch{return x.text;}});
   return [result.structuredContent,...parts];
  };
  const find=(x,command)=>{
   if(!x||typeof x!=='object')return undefined;
   if(!Array.isArray(x)&&(x.command===command||x.path===command||x.name===command))return x;
   for(const v of Object.values(x)){const hit=find(v,command);if(hit)return hit;}
  };
  for(const command of [...readCommands,...writeCommands]){
   const out=unpack(await rpc('tools/call',{name:'tg_tools_search',arguments:{query:command,schema:true}}));
   const serialized=JSON.stringify(out);
   assert.ok(serialized.includes(command),'Catalogue missing '+command);
   const record=find(out,command);
   // Where the upstream returns a per-command availability object, verify the write restriction.
   if(writeCommands.includes(command)&&record?.availability&&typeof record.availability.available==='boolean')assert.equal(record.availability.available,false,'Write unexpectedly available: '+command);
   console.log('DISCOVERY: '+command+' (not executed)');
  }
  console.log('PASS: basic command metadata discoverable; no Telegram account calls performed.');
 }finally{
  lines.close();child.stdin.end();child.kill();
  await Promise.race([stop,new Promise(resolve=>{const timer=setTimeout(resolve,5000);timer.unref();})]);
 }

}finally{fs.rmSync(root,{recursive:true,force:true});}
