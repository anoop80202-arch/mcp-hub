import fs from 'node:fs/promises';
import {existsSync} from 'node:fs';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {execFile,spawn,type ChildProcessWithoutNullStreams} from 'node:child_process';
import {createInterface} from 'node:readline';
import {getSettingsPath} from '../config/index.js';
import type {ServerConfig} from '../types/index.js';
import {readTelegramApplication,telegramApplicationEnv,type TelegramApplication} from './telegramApplicationConfig.js';
import {safeKeys,wrapperSource} from './wirecatTelegramWrapper.js';
import {parseWirecatTelegramEvent,checkWirecatPrompt,type TelegramAnswerStatus,wirecatNodeSupported,wirecatErrorCategory,wirecatRegistrationHint,wirecatRegistrationGuidance,type TelegramPrompt} from './wirecatTelegramProtocol.js';

export const WIRECAT_REPOSITORY='https://github.com/WireCatLabs/tg-cli';
const PACKAGE='@wirecat/tg-cli', VERSION='0.144.11', PROFILE='elix';
const root=()=>path.join(path.dirname(getSettingsPath()),'integrations','telegram-wirecat');
const runtime=()=>path.join(root(),'runtime');
const entry=()=>path.join(runtime(),'node_modules','@wirecat','tg-cli','dist','bin','tg.js');
const wrapper=()=>path.join(root(),'serve.cjs');
const readyFile=()=>path.join(root(),'verified.json');
const supported=()=>process.platform==='win32'&&process.arch==='x64'&&wirecatNodeSupported(process.version);
type State={phase:'idle'|'preparing'|'prompt'|'pairing'|'saving'|'paired'|'error';message:string;field?:TelegramPrompt;promptId?:string;qrText?:string;qrExpiresAt?:number};
let state:State={phase:'idle',message:'Ready to register and pair without API-key entry.'};
let job:AbortController|undefined;
let child:ChildProcessWithoutNullStreams|undefined;
let diagnostic='';
let registrationHint:string|undefined;
function publish(phase:State['phase'],message:string,extra:Partial<State>={}){state={phase,message,...extra};}

const dirs=['config','state','cache'];
function safeEnv():NodeJS.ProcessEnv{
 const env:NodeJS.ProcessEnv={};
 for(const [k,v] of Object.entries(process.env))if(safeKeys.includes(k.toLowerCase())&&v!==undefined)env[k]=v;
 for(const dir of dirs)env['TG_'+dir.toUpperCase()+'_DIR']=path.join(root(),dir);
 env.TG_NO_UPDATE_CHECK='1';env.TG_PROFILE_LOCK=PROFILE;env.MESSAGING_STORE=path.join(root(),'state','wirecat.db');env.WIRECAT_STATE_DIR=path.join(root(),'state');
 return env;
}
function run(args:string[],cwd:string,signal:AbortSignal,timeout:number,application?:TelegramApplication):Promise<string>{
 return new Promise((resolve,reject)=>execFile(process.execPath,args,{cwd,env:{...safeEnv(),...telegramApplicationEnv(application)},signal,timeout,windowsHide:true,encoding:'utf8',maxBuffer:2*1024*1024},(err,stdout)=>err?reject(Error('Connector command failed')):resolve(stdout)));
}
async function prepare(signal:AbortSignal,application?:TelegramApplication){
 diagnostic='RUNTIME_CHECK';
 if(!supported())throw Error('Unsupported Node or platform');
 await fs.mkdir(runtime(),{recursive:true});
 for(const dir of dirs)await fs.mkdir(path.join(root(),dir),{recursive:true});
 const manifest=path.join(runtime(),'node_modules','@wirecat','tg-cli','package.json');
 let installed=false;
 try{const p=JSON.parse(await fs.readFile(manifest,'utf8'));installed=p.name===PACKAGE&&p.version===VERSION&&existsSync(entry());}catch{}
 if(!installed){
  diagnostic='NPM_LOCATE';
  const npm=path.join(path.dirname(process.execPath),'node_modules','npm','bin','npm-cli.js');
  if(!existsSync(npm))throw Error('Bundled npm unavailable');
  // Pinned published package, installed privately; no lifecycle scripts or global packages.
  await fs.writeFile(path.join(runtime(),'package.json'),JSON.stringify({name:'elix-telegram-runtime',version:'1.0.0',private:true,dependencies:{[PACKAGE]:VERSION}}));
  diagnostic='PACKAGE_INSTALL';
  await run([npm,'install','--prefix',runtime(),'--ignore-scripts','--no-audit','--no-fund','--registry=https://registry.npmjs.org/'],runtime(),signal,600000);
 }
 diagnostic='PACKAGE_IDENTITY';
 const p=JSON.parse(await fs.readFile(manifest,'utf8'));
 if(p.name!==PACKAGE||p.version!==VERSION||!existsSync(entry()))throw Error('Package identity mismatch');
 await fs.writeFile(wrapper(),wrapperSource(!!application));
 diagnostic='CLI_STARTUP';
 await run([entry(),'--version'],root(),signal,30000);
 diagnostic='CLI_AUTH_COMMAND';
 const help=await run([entry(),PROFILE,'session','start','--help'],root(),signal,30000);
 if(!help.includes('--answer-stdin')||!help.includes('--app'))throw Error('Expected login options are unavailable');
}
export function wirecatTelegramState(){
 const paired=!job&&existsSync(readyFile())&&existsSync(entry())&&existsSync(wrapper());
 const current:State=paired?{phase:'paired',message:'Account verified. Register the local Telegram MCP.'}:state;
 return {...current,supported:supported(),applicationConfigured:!!readTelegramApplication(),registrationMode:readTelegramApplication()?'provisioned':'automatic',provider:'wirecat',...(current.qrExpiresAt&&Date.now()>=current.qrExpiresAt?{qrText:undefined}:{})};
}
export function wirecatTelegramConfig():ServerConfig|undefined{
 if(wirecatTelegramState().phase!=='paired')return;
 return {type:'stdio',command:process.execPath,args:[wrapper()],visibility:'private',enabled:true,description:'Telegram community integration — WireCat local paired account, read-only',repositoryUrl:WIRECAT_REPOSITORY,documentationUrl:'https://wirecat.dev/en/docs/tg',tools:{tg_write:{enabled:false}}};
}
export function startWirecatTelegram():boolean{
 if(job||!supported()||wirecatTelegramState().phase==='paired')return false;
 const application=readTelegramApplication();
 const ac=new AbortController();job=ac;registrationHint=undefined;publish('preparing','Preparing local Telegram connector…');
 void(async()=>{
  let timer:ReturnType<typeof setTimeout>|undefined;
  try{
   await prepare(ac.signal,application);ac.signal.throwIfAborted();
   diagnostic=application?'AUTH_QR_PROVISIONED':'AUTH_START';publish('preparing',application?'Starting QR login with the developer-provisioned ELIX application…':'Starting automatic Telegram registration and QR login…');
   const proc=spawn(process.execPath,[entry(),PROFILE,'session','start','qr','--app','auto','--answer-stdin','--json','--timeout','15m'],{cwd:root(),env:{...safeEnv(),...telegramApplicationEnv(application)},windowsHide:true,stdio:['pipe','pipe','pipe']});
   child=proc;proc.stdin.on('error',()=>{});
   let unexpected=false;
   let providerError:string|undefined;
   const captureError=(line:string)=>{
    if(job!==ac||ac.signal.aborted)return;
    const category=wirecatErrorCategory(line);
    if(category)providerError=category;
    const hint=wirecatRegistrationHint(line);
    if(hint&&registrationHint!=='REGISTRATION_RATE_LIMIT')registrationHint=hint;
   };
   // CLI errors may be emitted on either stream; neither raw stream is retained.
   const stdoutLines=createInterface({input:proc.stdout});stdoutLines.on('line',captureError);
   const lines=createInterface({input:proc.stderr});
   lines.on('line',line=>{
    if(job!==ac||ac.signal.aborted)return;
    captureError(line);
    const event=parseWirecatTelegramEvent(line);
    if(!event)return;
    if(event.kind==='unsupported'){unexpected=true;proc.kill();return;}
    if(event.kind==='prompt'){
     if(application&&(event.field==='phone'||event.field==='code')){unexpected=true;proc.kill();return;}
     diagnostic=event.field==='phone'?'AUTH_PHONE':event.field==='code'?'AUTH_CODE':'AUTH_2FA';
     const msg=event.field==='phone'?'Enter your phone number for one-time application registration.':event.field==='code'?'Enter the verification code Telegram sent to your own app.':'Enter your two-step verification password.';
     publish('prompt',msg,{field:event.field,promptId:randomUUID()});
    }else if(event.kind==='qr'){diagnostic='AUTH_QR';publish('pairing','Scan this code using Telegram Settings → Devices → Link Desktop Device.',{qrText:event.text,qrExpiresAt:event.expiresAt});}
    else publish('saving','Scan accepted. Verifying the account…');
   });
   const result=new Promise<number|null>((resolve,reject)=>{proc.once('error',reject);proc.once('close',resolve);});
   ac.signal.addEventListener('abort',()=>proc.kill(),{once:true});
   timer=setTimeout(()=>ac.abort(),16*60*1000);
   const code=await result;lines.close();stdoutLines.close();child=undefined;ac.signal.throwIfAborted();
   if(unexpected){publish('error','Provider requested an unsupported authorization step. No browser was opened by ELIX.');return;}
   if(code!==0){
    if(diagnostic==='AUTH_PHONE_SUBMITTED'&&!registrationHint)registrationHint=providerError==='rate_limited'?'REGISTRATION_RATE_LIMIT':'REGISTRATION_UNRECOGNIZED_RESPONSE';
    diagnostic+=' / exit '+(code??'signal')+(providerError?' / '+providerError:'')+(registrationHint?' / '+registrationHint:'');throw Error('Registration or login failed');
   }
   diagnostic='ACCOUNT_VERIFY';publish('saving','Checking the live Telegram account…');
   const response=JSON.parse(await run([entry(),PROFILE,'account','show','--hide-phone','--json'],root(),ac.signal,60000,application));
   const account=response?.item??response?.account??response;
   if(!account||!['string','number'].includes(typeof account.id)||!String(account.id).trim())throw Error('No verified account');
   // Save no account identity, QR, credentials, phone or login code in the receipt.
   await fs.writeFile(readyFile(),JSON.stringify({version:VERSION,registrationMode:application?'provisioned':'automatic',verifiedAt:new Date().toISOString()}));
   publish('paired','Telegram account verified. Registering local MCP…');
  }catch{
   publish(ac.signal.aborted?'idle':'error',ac.signal.aborted?'Pairing stopped. You may retry.':'Telegram setup failed at '+diagnostic+'. Node '+process.version+'. '+(registrationHint?wirecatRegistrationGuidance(registrationHint)+' ':'')+'Share this diagnostic code only; do not share login codes or credentials.');
  }finally{if(timer)clearTimeout(timer);child=undefined;if(job===ac)job=undefined;}
 })();
 return true;
}
export function answerWirecatTelegram(field:unknown,promptId:unknown,value:unknown):TelegramAnswerStatus{
 const proc=child;
 if(!proc||proc.exitCode!==null||proc.killed||!proc.stdin.writable||state.phase!=='prompt')return 'no_prompt';
 const checked=checkWirecatPrompt(state,field,promptId,value);
 if(checked.status!=='accepted'||checked.answer===undefined)return checked.status;
 const previous=state.field;
 // Consume this exact prompt BEFORE writing. Duplicate HTTP requests cannot submit twice.
 diagnostic=previous==='code'?'AUTH_CODE_SUBMITTED':previous==='phone'?'AUTH_PHONE_SUBMITTED':'AUTH_2FA_SUBMITTED';
 publish('preparing',previous==='code'?'Code forwarded to the local connector. Waiting for Telegram verification and QR generation…':'Continuing secure local registration…');
 try{
  proc.stdin.write(checked.answer+'\n',err=>{
   if(err&&child===proc){publish('error','The local authorization process stopped while accepting the answer. Submission is uncertain. Check Telegram; do not automatically retry.');proc.kill();}
  });
 }catch{
  publish('error','The local authorization process stopped while accepting the answer. Submission is uncertain. Check Telegram; do not automatically retry.');
  proc.kill();
  return 'submission_failed';
 }
 return 'accepted';
}
export function cancelWirecatTelegram(){job?.abort();}
