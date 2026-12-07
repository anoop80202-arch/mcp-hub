import {useState} from 'react';
import {apiPost,type ApiResponse} from '@/utils/fetchInterceptor';
import {useAuth} from '@/contexts/AuthContext';
import type {Server} from '@/types';
export type CheckStatus='verified'|'auth_required'|'setup_required'|'unavailable'|'untested';
export type CheckResult={status:CheckStatus;message:string;checkedAt?:string;toolCount?:number;protocol?:string;scope?:'cloud'|'anonymous-local'|'configured'};
export const checkLabels:Record<CheckStatus,string>={verified:'Verified · tools found',auth_required:'Authentication required',setup_required:'Setup required',unavailable:'Unavailable',untested:'Untested'};
const eligible=new Set(['github','notion','figma','linear','stripe','sentry','supabase','atlassian','cloudflare-docs','paypal-sandbox']);
export function initialCheck(source:string,endpoint?:string,vendorId?:string):CheckResult{
 return endpoint||source==='registry'||(vendorId&&eligible.has(vendorId))?{status:'untested',message:'Remote MCP connection not checked.'}:{status:'setup_required',message:'Install or configure before testing.'};
}
export function configuredCheck(server:Server):CheckResult{
 if(server.enabled===false)return {status:'setup_required',message:'Enable server before testing.'};
 if(server.status==='oauth_required')return {status:'auth_required',message:'Complete provider authorization.'};
 if(server.status==='disconnected'&&server.error)return {status:'unavailable',message:'Configured connection failed. See server diagnostics.'};
 if(server.status==='disconnected')return {status:'setup_required',message:'Start or reconnect server before testing.'};
 return {status:'untested',message:server.status==='connecting'?'Connection is starting.':'Run a fresh tool-list check.'};
}
export default function McpVerification({baseline,vendorId,server,onChecked}:{baseline:CheckResult;vendorId?:string;server?:Server;onChecked?:()=>void}){
 const {localDesktopMode}=useAuth();
 const [result,setResult]=useState<{key:string;data:CheckResult}>();
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');
 const key=server?'server:'+server.name+':'+server.status+':'+String(server.enabled)+':'+String(server.protocolVersion||''):'public:'+vendorId;
 const state=server?configuredCheck(server):baseline;
 const current=(server&&server.status!=='connected')?state:result?.key===key?result.data:state;
 const canTest=server?server.enabled!==false&&server.status==='connected':localDesktopMode&&!!vendorId&&eligible.has(vendorId);
 const check=async()=>{
   if(busy||!canTest)return;
   setBusy(true);setError('');
   try{
     const endpoint=server?'/servers/'+encodeURIComponent(server.name)+'/verify':'/market/verification/'+encodeURIComponent(vendorId!);
     const response=await apiPost<ApiResponse<CheckResult>>(endpoint,{});
     if(!response.success||!response.data){setError(response.message||'Connection check failed');return;}
     setResult({key,data:response.data});onChecked?.();
   }finally{setBusy(false);}
 };
 return <div className="mcp-verification" onClick={e=>e.stopPropagation()}>
   <div className="mcp-verification-line">
     <span className={'mcp-check-state mcp-check-'+current.status} title={current.message}><span aria-hidden="true"/>{checkLabels[current.status]}</span>
     {canTest&&<button type="button" className="mcp-check-button" disabled={busy} onClick={()=>void check()}>{busy?'Checking…':'Test connection'}</button>}
   </div>
   {current.checkedAt&&<p className="mcp-check-detail" title={current.checkedAt}>{current.toolCount!==undefined?current.toolCount+' tools found · ':''}{server?'Configured check':current.scope==='cloud'?'Cloud check (anonymous)':'Anonymous check'} · {new Date(current.checkedAt).toLocaleString()}</p>}
   {result?.key===key&&<p className="mcp-check-detail" role="status">{current.message}</p>}
   {error&&<p className="mcp-check-detail" role="alert">{error}</p>}
 </div>;
}
