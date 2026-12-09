// Real pinned CLI installation and startup on Windows. No account login or secrets.
import {execFileSync} from 'node:child_process';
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
}finally{fs.rmSync(root,{recursive:true,force:true});}
