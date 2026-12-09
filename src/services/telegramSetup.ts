import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { execFile, spawn, type ChildProcessWithoutNullStreams } from 'node:child_process';
import { createInterface } from 'node:readline';
import AdmZip from 'adm-zip';
import { getSettingsPath } from '../config/index.js';
import type { ServerConfig } from '../types/index.js';
import { TELEGRAM_REVISION, TELEGRAM_REPOSITORY, TELEGRAM_SOURCE_BLOBS } from './telegramSourceManifest.js';
import { TELEGRAM_WORKER } from './telegramWorkerSource.js';
import { readTelegramApplication } from './telegramApplicationConfig.js';

type Phase = 'idle'|'preparing'|'pairing'|'password'|'saving'|'paired'|'error';
interface State {phase:Phase;message:string;qr?:string;qrExpiresAt?:number}
interface PairRequest {apiId:string;apiHash:string;write:boolean}
const uvAsset={url:'https://github.com/astral-sh/uv/releases/download/0.13.13/uv-x86_64-pc-windows-msvc.zip',size:15732878,sha:'b656d0fee47bfac6d2656743c74131b248aaadcfa7359fa0b0c05b07d8ed576a'};
const root=()=>path.join(path.dirname(getSettingsPath()),'integrations','telegram-v1');
const source=()=>path.join(root(),'source');
const python=()=>path.join(root(),'venv','Scripts','python.exe');
const worker=()=>path.join(root(),'elix_telegram.py');
const secret=()=>path.join(root(),'session.dpapi');
const ready=()=>existsSync(python())&&existsSync(worker())&&existsSync(path.join(root(),'.ready'));
const saved=()=>ready()&&existsSync(secret());
let state:State={phase:'idle',message:'Telegram requires a separate linked session.'};
let controller:AbortController|undefined;
let child:ChildProcessWithoutNullStreams|undefined;
let timeout:ReturnType<typeof setTimeout>|undefined;
function publish(phase:Phase,message:string,extra:Partial<State>={}){state={phase,message,...extra};}
function safeEnv():NodeJS.ProcessEnv{
 const allowed=new Set(['path','pathext','systemroot','windir','comspec','userprofile','home','homedrive','homepath','appdata','localappdata','programdata','programfiles','programfiles(x86)','temp','tmp','lang','lc_all','ssl_cert_file','ssl_cert_dir']);
 const result:NodeJS.ProcessEnv={};
 for(const [k,v] of Object.entries(process.env))if(allowed.has(k.toLowerCase())&&v!==undefined)result[k]=v;
 return {...result,UV_NO_CONFIG:'1',UV_CACHE_DIR:path.join(root(),'cache'),UV_PYTHON_INSTALL_DIR:path.join(root(),'python'),UV_PROJECT_ENVIRONMENT:path.join(root(),'venv'),PYTHONUTF8:'1'};
}
async function download(url:string,signal:AbortSignal,max:number):Promise<Buffer>{
 const r=await fetch(url,{signal:AbortSignal.any([signal,AbortSignal.timeout(180000)]),cache:'no-store'});
 if(!r.ok||!r.body)throw Error('Download failed');
 const reader=r.body.getReader();const chunks:Buffer[]=[];let count=0;
 try{while(true){const x=await reader.read();if(x.done)break;count+=x.value.byteLength;if(count>max)throw Error('Download too large');chunks.push(Buffer.from(x.value));}}finally{await reader.cancel().catch(()=>{});}
 return Buffer.concat(chunks);
}
function gitBlob(data:Buffer):string{return createHash('sha1').update('blob '+data.length+'\0').update(data).digest('hex');}
async function prepare(signal:AbortSignal){
 if(process.platform!=='win32'||process.arch!=='x64')throw Error('Unsupported platform');
 if(ready())return;
 if(existsSync(secret()))throw Error('Existing session requires repair; never overwrite it');
 await fs.mkdir(root(),{recursive:true});
 publish('preparing','Downloading pinned private runtime…');
 const uvZip=await download(uvAsset.url,signal,uvAsset.size);
 if(uvZip.length!==uvAsset.size||createHash('sha256').update(uvZip).digest('hex')!==uvAsset.sha)throw Error('UV integrity check failed');
 const uvEntry=new AdmZip(uvZip).getEntries().filter(x=>!x.isDirectory&&x.entryName.replace(/\\/g,'/').split('/').pop()==='uv.exe');
 if(uvEntry.length!==1||uvEntry[0].header.size>100*1024*1024)throw Error('Unexpected UV archive');
 const uv=path.join(root(),'uv.exe');await fs.writeFile(uv,uvEntry[0].getData());
 publish('preparing','Downloading and validating pinned Telegram source…');
 const sourceZip=new AdmZip(await download('https://codeload.github.com/chigwell/telegram-mcp/zip/'+TELEGRAM_REVISION,signal,50*1024*1024));
 const prefix='telegram-mcp-'+TELEGRAM_REVISION+'/';
 // The upstream manifest is a fixed allowlist, not archive-selected output paths.
 const entries=new Map(sourceZip.getEntries().map(e=>[e.entryName,e]));
 for(const [name,digest] of Object.entries(TELEGRAM_SOURCE_BLOBS)){
   const entry=entries.get(prefix+name);
   if(!entry||entry.isDirectory||entry.header.size>5*1024*1024||((entry.header.attr>>>16)&0xf000)===0xa000)throw Error('Missing or unsafe source blob');
   const data=entry.getData();if(gitBlob(data)!==digest)throw Error('Source integrity check failed');
   const dest=path.join(source(),name);await fs.mkdir(path.dirname(dest),{recursive:true});await fs.writeFile(dest,data);
 }
 await fs.writeFile(worker(),TELEGRAM_WORKER);
 publish('preparing','Installing locked dependencies and private Python 3.12…');
 await new Promise<void>((resolve,reject)=>execFile(uv,['sync','--locked','--no-dev','--python','3.12','--managed-python'],{cwd:source(),env:safeEnv(),signal,timeout:600000,windowsHide:true,maxBuffer:4*1024*1024},err=>err?reject(Error('Dependency preparation failed')):resolve()));
 await fs.access(python());signal.throwIfAborted();await fs.writeFile(path.join(root(),'.ready'),TELEGRAM_REVISION);
}
export function validTelegramCredentials(body:unknown):body is PairRequest & {consent:true}{
 if(!body||typeof body!=='object')return false;
 const b=body as Record<string,unknown>;
 return b.consent===true&&typeof b.apiId==='string'&&/^[1-9]\d{0,9}$/.test(b.apiId)&&Number(b.apiId)<=2147483647&&typeof b.apiHash==='string'&&/^[0-9a-f]{32}$/i.test(b.apiHash)&&typeof b.write==='boolean';
}
export function telegramSetupState():State & {supported:boolean;applicationConfigured:boolean}{
 const supported=process.platform==='win32'&&process.arch==='x64';
 const applicationConfigured=!!readTelegramApplication();
 if(!controller&&saved())return {phase:'paired',message:'Local encrypted session saved. Configure the server and test the live connection.',supported,applicationConfigured};
 if(!controller&&!applicationConfigured)return {phase:'idle',message:'Direct Telegram connector unavailable: ELIX application registration has not been provisioned.',supported,applicationConfigured};
 if(state.qrExpiresAt&&Date.now()>=state.qrExpiresAt)return {...state,qr:undefined,supported,applicationConfigured};
 return {...state,supported,applicationConfigured};
}
export function telegramConfig():ServerConfig|undefined{
 if(controller||!saved())return undefined;
 return {type:'stdio',command:python(),args:['-I','-u',worker(),'serve'],visibility:'private',enabled:true,description:'Telegram community integration — local paired account',repositoryUrl:TELEGRAM_REPOSITORY,documentationUrl:TELEGRAM_REPOSITORY};
}
export function startTelegramSetup(request:PairRequest):boolean{
 if(controller||saved()||process.platform!=='win32'||process.arch!=='x64')return false;
 const job=new AbortController();controller=job;publish('preparing','Preparing local connector…');
 void (async()=>{
   try{
     await prepare(job.signal);job.signal.throwIfAborted();
     const proc=spawn(python(),['-I','-u',worker(),'pair'],{cwd:source(),env:safeEnv(),windowsHide:true,stdio:['pipe','pipe','pipe']});
     child=proc;proc.stderr.resume();proc.stdin.on('error',()=>{});
     const reader=createInterface({input:proc.stdout});
     reader.on('line',line=>{
       if(controller!==job||job.signal.aborted||line.length>200000)return;
       try{
         const msg=JSON.parse(line);
         if(msg.phase==='pairing'&&typeof msg.qr==='string'&&msg.qr.length<150000&&/^[A-Za-z0-9+/=]+$/.test(msg.qr)&&Number.isFinite(msg.qrExpiresAt)&&msg.qrExpiresAt>Date.now())publish('pairing','Scan with Telegram → Settings → Devices → Link Desktop Device.',{qr:msg.qr,qrExpiresAt:msg.qrExpiresAt});
         else if(msg.phase==='password')publish('password','Enter your Telegram two-step verification password.');
         else if(msg.phase==='paired')publish('saving','Telegram account authorized. Saving local session…');
         else if(msg.phase==='error')publish('error','Telegram authorization failed. Check credentials or try again.');
       }catch{/* Never log upstream output. */}
     });
     const result=new Promise<number|null>((resolve,reject)=>{proc.once('error',reject);proc.once('close',resolve);});
     job.signal.addEventListener('abort',()=>proc.kill(),{once:true});
     timeout=setTimeout(()=>job.abort(),12*60*1000);
     proc.stdin.write(JSON.stringify({apiId:request.apiId,apiHash:request.apiHash,write:request.write})+'\n');
     const code=await result;reader.close();job.signal.throwIfAborted();
     if(code!==0||!saved())throw Error('Pairing failed');
     publish('paired','Telegram account authorized. Add the connector and test its live tools.');
   }catch{publish(job.signal.aborted?'idle':'error',job.signal.aborted?'Setup cancelled.':'Telegram setup failed. Check network, Windows runtime and developer credentials; retry.');}
   finally{if(timeout)clearTimeout(timeout);timeout=undefined;child=undefined;if(controller===job)controller=undefined;}
 })();
 return true;
}
export function submitTelegramPassword(value:unknown):boolean{
 if(!child||state.phase!=='password'||typeof value!=='string'||!value||value.length>512)return false;
 publish('pairing','Checking two-step verification…');child.stdin.write(JSON.stringify({password:value})+'\n');return true;
}
export function cancelTelegramSetup(){controller?.abort();}
export function isTelegramServer(record:{name:string;repositoryUrl?:string}):boolean{
 return /^(?:telegram|chigwell[-_]telegram)(?:[-_].*)?$/i.test(record.name)||/^https:\/\/github\.com\/chigwell\/telegram-mcp(?:\.git)?\/?$/i.test(record.repositoryUrl||'')||/^https:\/\/github\.com\/WireCatLabs\/tg-cli(?:\.git)?\/?$/i.test(record.repositoryUrl||'');
}
