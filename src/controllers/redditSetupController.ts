import type {Request,Response} from 'express';
import {randomUUID} from 'node:crypto';
import {getServerDao} from '../dao/DaoFactory.js';
import {isLocalDesktopRequest} from '../utils/localDesktop.js';
import {createServer,deleteServer} from './serverController.js';
import {REDDIT_DOCUMENTATION,REDDIT_SECRET_ENV,isLegacyReddit,redditSessionRequest,safeComposioUrl,scopedRedditSession} from '../services/redditComposioProtocol.js';
import type {ServerConfig} from '../types/index.js';
type Pending={sessionId:string;url:string;accountId:string;userId:string;link:string;expires:number};
let pending:Pending|undefined;
let busy=false;
const key=()=>process.env[REDDIT_SECRET_ENV]?.trim();
const local=(req:Request,res:Response)=>{
 res.set('Cache-Control','no-store');
 if(isLocalDesktopRequest(req))return true;
 res.status(403).json({success:false,message:'Reddit setup requires local desktop mode.'});return false;
};
const request=async(path:string,method='GET',body?:object)=>{
 const secret=key();
 if(!secret)throw Error('Provider not provisioned');
 const response=await fetch('https://backend.composio.dev/api/v3.1'+path,{method,redirect:'error',signal:AbortSignal.timeout(20000),headers:{'x-api-key':secret,'Content-Type':'application/json',Accept:'application/json'},...(body?{body:JSON.stringify(body)}:{})});
 if(!response.ok)throw Error('Provider request rejected');
 return await response.json();
};
function validPending(){return pending&&pending.expires>Date.now()?pending:undefined;}
async function state(){
 const servers=await getServerDao().findAll();
 const existing=servers.find(s=>s.name==='reddit');
 return {provisioned:!!key(),legacy:!!existing&&isLegacyReddit(existing),configured:!!existing&&existing.documentationUrl===REDDIT_DOCUMENTATION&&existing.type==='streamable-http',conflict:!!existing&&!isLegacyReddit(existing)&&!(existing.documentationUrl===REDDIT_DOCUMENTATION&&existing.type==='streamable-http'),link:validPending()?.link,busy};
}
export async function redditStatus(req:Request,res:Response){
 if(!local(req,res))return;
 try{res.json({success:true,data:await state()});}catch{res.status(500).json({success:false,message:'Could not inspect Reddit configuration.'});}
}
export async function redditStart(req:Request,res:Response){
 if(!local(req,res))return;
 if(req.body?.consent!==true||!key()){res.status(400).json({success:false,message:'Explicit hosted-service consent and developer-provisioned Composio access are required.'});return;}
 if(busy){res.status(409).json({success:false,message:'Setup is already running.'});return;}
 busy=true;
 try{
  const s=await state();
  if(s.configured||s.conflict){res.status(409).json({success:false,message:'A Reddit server already exists. Manage it in Servers.'});return;}
  if(validPending()){res.json({success:true,data:await state()});return;}
  const userId='elix-'+randomUUID();
  const created=scopedRedditSession(await request('/tool_router/session','POST',redditSessionRequest(userId)),userId);
  if(!created)throw Error('Unexpected session scope');
  const l=await request('/tool_router/session/'+created.id+'/link','POST',{toolkit:'reddit'});
  const link=safeComposioUrl(l?.redirect_url,'link');
  const accountId=l?.connected_account_id;
  if(!link||typeof accountId!=='string'||!/^ca_[\w-]{1,128}$/.test(accountId))throw Error('Unexpected link');
  pending={sessionId:created.id,url:created.url,accountId,userId,link,expires:Date.now()+10*60*1000};
  res.json({success:true,data:await state()});
 }catch{res.status(502).json({success:false,message:'Composio could not create a verified Reddit-only authorization session. Check developer provisioning and provider status. No connector was registered.'});}
 finally{busy=false;}
}
export async function redditFinish(req:Request,res:Response){
 if(!local(req,res))return;
 const attempt=validPending();
 if(req.body?.consent!==true||!key()||!attempt||busy){res.status(409).json({success:false,message:'No active consented authorization attempt. Check setup status.'});return;}
 busy=true;
 try{
  const a=await request('/connected_accounts/'+attempt.accountId);
  if(a?.id!==attempt.accountId||a?.toolkit?.slug?.toLowerCase()!=='reddit'||a?.status!=='ACTIVE'||a?.user_id!==attempt.userId){res.status(409).json({success:false,message:'Reddit account authorization is not confirmed. Complete login in the provider page first.'});return;}
  // Never allow an unscoped gateway, sandbox or proxy execution to replace the existing connector.
  const s=await state();
  if(s.legacy||s.conflict||s.configured){res.status(409).json({success:false,message:'An existing Reddit server must be removed before the replacement can be registered.'});return;}
  const config:ServerConfig={type:'streamable-http',url:attempt.url,headers:{'x-api-key':'${ELIX_COMPOSIO_PROJECT_KEY}'},visibility:'private',enabled:true,description:'Reddit account integration — Composio managed OAuth',documentationUrl:REDDIT_DOCUMENTATION,tools:{COMPOSIO_REMOTE_WORKBENCH:{enabled:false},COMPOSIO_REMOTE_BASH_TOOL:{enabled:false},COMPOSIO_MANAGE_CONNECTIONS:{enabled:false},COMPOSIO_WAIT_FOR_CONNECTIONS:{enabled:false}}};
  req.body={name:'reddit',config};
  await createServer(req,res);
  if(res.statusCode>=200&&res.statusCode<300)pending=undefined;
 }catch{if(!res.headersSent)res.status(502).json({success:false,message:'Account or server registration could not be confirmed. Check status before retrying.'});}
 finally{busy=false;}
}
// Explicit local removal of the exact old managed preset, never unrelated servers.
export async function redditRemoveLegacy(req:Request,res:Response){
 if(!local(req,res))return;
 if(req.body?.confirm!==true||busy){res.status(409).json({success:false,message:'Confirm removal of the obsolete public-only Reddit configuration.'});return;}
 busy=true;
 try{
  const old=await getServerDao().findById('reddit');
  if(!old||!isLegacyReddit(old)){res.status(409).json({success:false,message:'No matching legacy Reddit server. No server was deleted.'});return;}
  req.params.name='reddit';await deleteServer(req,res);
 }catch{if(!res.headersSent)res.status(500).json({success:false,message:'Removal was not confirmed. Check Servers.'});}
 finally{busy=false;}
}
