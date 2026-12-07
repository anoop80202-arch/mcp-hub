export type CheckStatus='verified'|'auth_required'|'setup_required'|'unavailable'|'untested';
export interface CheckResult {status:CheckStatus;message:string;checkedAt?:string;toolCount?:number;protocol?:string;scope?:'cloud'|'anonymous-local'|'configured'}
export const officialProbeEndpoints:Readonly<Record<string,string>>=Object.freeze({
 github:'https://api.githubcopilot.com/mcp/',
 notion:'https://mcp.notion.com/mcp',
 figma:'https://mcp.figma.com/mcp',
 linear:'https://mcp.linear.app/mcp',
 stripe:'https://mcp.stripe.com',
 sentry:'https://mcp.sentry.dev/mcp',
 supabase:'https://mcp.supabase.com/mcp?read_only=true',
 atlassian:'https://mcp.atlassian.com/v2/mcp',
 'cloudflare-docs':'https://docs.mcp.cloudflare.com/mcp',
 'paypal-sandbox':'https://mcp.sandbox.paypal.com/http',
});
export function isProbeEligible(id:string):boolean{return Object.prototype.hasOwnProperty.call(officialProbeEndpoints,id);}
export function initialCatalogCheck(row:{endpoint?:string;vendorId?:string;source:string}):CheckResult{
 if(row.endpoint||(row.vendorId&&isProbeEligible(row.vendorId))||row.source==='registry')return {status:'untested',message:'Remote MCP connection not checked.'};
 return {status:'setup_required',message:'Install or configure the integration before testing; availability not established.'};
}
const stamp=(status:CheckStatus,message:string,extra:Partial<CheckResult>={}):CheckResult=>({status,message,checkedAt:new Date().toISOString(),...extra});
export function classifyRuntimeState(info:{status?:string;enabled?:boolean;error?:string|null;config?:{startOnDemand?:boolean}}|undefined):CheckResult{
 if(!info||info.enabled===false)return stamp('setup_required','Configure and enable the server first.');
 if(info.status==='oauth_required')return stamp('auth_required','Complete provider authorization.');
 if(info.status==='connecting')return stamp('untested','Connection is still starting; retry when ready.');
 if(info.status==='disconnected'&&!info.error)return stamp('setup_required','Server is not running; start or reconnect it first.');
 if(info.status==='disconnected')return stamp('unavailable','Configured connection failed. See the server diagnostics.');
 return stamp('untested','A fresh MCP tool-list check is required.');
}
class ProbeError extends Error{readonly status:CheckStatus;constructor(status:CheckStatus,message:string){super(message);this.status=status;}}
async function responseObject(response:Response,id:number):Promise<any>{
 const reader=response.body?.getReader();if(!reader)throw new Error('Empty response');
 const decoder=new TextDecoder();let bytes=0,text='';
 const sse=response.headers.get('content-type')?.includes('text/event-stream');
 try{
  while(true){
   const next=await reader.read();
   if(next.done)break;
   bytes+=next.value.length;if(bytes>2*1024*1024)throw new Error('Response too large');
   text+=decoder.decode(next.value,{stream:true});
   if(sse){
    text=text.replace(/\r\n/g,'\n');
    let split:number;
    while((split=text.indexOf('\n\n'))>=0){
     const event=text.slice(0,split);text=text.slice(split+2);
     const data=event.split('\n').filter(x=>x.startsWith('data:')).map(x=>x.slice(5).trimStart()).join('\n');
     if(!data)continue;
     const obj=JSON.parse(data);if(obj.id===id)return obj;
    }
   }
  }
  text+=decoder.decode();
  if(!sse)return JSON.parse(text);
  throw new Error('No matching JSON-RPC response');
 }finally{void reader.cancel().catch(()=>{});}
}
export async function probeOfficialServer(id:string,request:typeof fetch=fetch):Promise<CheckResult>{
 if(!isProbeEligible(id))return stamp('setup_required','Configure this integration before testing.');
 const url=officialProbeEndpoints[id];
 const signal=AbortSignal.timeout(15000);
 let session:string|null=null,protocol='2025-06-18',initialized=false;
 const send=async(method:string,params:object,rpcId?:number)=>{
  const headers:Record<string,string>={'Content-Type':'application/json',Accept:'application/json, text/event-stream'};
  if(session)headers['Mcp-Session-Id']=session;
  if(initialized)headers['MCP-Protocol-Version']=protocol;
  const r=await request(url,{method:'POST',headers,body:JSON.stringify({jsonrpc:'2.0',method,params,...(rpcId===undefined?{}:{id:rpcId})}),signal,redirect:'error',credentials:'omit'});
  if(r.status===401){void r.body?.cancel();throw new ProbeError('auth_required','Endpoint requests authentication (HTTP 401). Complete provider authorization.');}
  if(!r.ok){void r.body?.cancel();throw new ProbeError('unavailable','Anonymous MCP check failed (HTTP '+r.status+'). Provider policy, authorization or network may be responsible.');}
  if(rpcId===undefined){void r.body?.cancel();return;}
  session=r.headers.get('mcp-session-id')||session;
  const obj=await responseObject(r,rpcId);
  if(obj?.jsonrpc!=='2.0'||obj.id!==rpcId||obj.error||!obj.result)throw new Error('Invalid MCP response');
  return obj.result;
 };
 try{
  const init=await send('initialize',{protocolVersion:protocol,capabilities:{},clientInfo:{name:'ELIX connection check',version:'1.0'}},1);
  if(typeof init?.protocolVersion!=='string'||typeof init?.serverInfo?.name!=='string'||!init.capabilities)throw new Error('Invalid MCP initialize result');
  protocol=init.protocolVersion;initialized=true;
  await send('notifications/initialized',{});
  if(!init.capabilities.tools)return stamp('setup_required','MCP handshake succeeded, but server does not advertise AI tools.',{protocol});
  const list=await send('tools/list',{},2);
  if(!Array.isArray(list?.tools)||!list.tools.every((t:any)=>typeof t?.name==='string'&&t.inputSchema&&typeof t.inputSchema==='object'))throw new Error('Invalid MCP tools list');
  return list.tools.length?stamp('verified','Anonymous MCP initialization and tool discovery succeeded; tool execution not tested.',{protocol,toolCount:list.tools.length}):stamp('setup_required','Handshake succeeded, but no tools were returned.',{protocol,toolCount:0});
 }catch(error){
  return error instanceof ProbeError?stamp(error.status,error.message):stamp('unavailable','MCP handshake or tool discovery did not complete. Retry or configure provider authorization.');
 }finally{
  if(session){
   const headers:Record<string,string>={'Mcp-Session-Id':session,'MCP-Protocol-Version':protocol};
   try{const r=await request(url,{method:'DELETE',headers,signal:AbortSignal.timeout(2000),redirect:'error',credentials:'omit'});void r.body?.cancel();}catch{}
  }
 }
}
// Actual anonymous checks from GitHub Actions run 47793945801, job 146542877958.
// Time-scoped evidence, not a security endorsement or a local account test.
const cloudEvidence:Record<string,CheckResult>={
  "github": {
    "status": "auth_required",
    "message": "Endpoint requests authentication (HTTP 401). Complete provider authorization.",
    "checkedAt": "2026-12-07T09:50:01.623Z",
    "scope": "cloud"
  },
  "notion": {
    "status": "auth_required",
    "message": "Endpoint requests authentication (HTTP 401). Complete provider authorization.",
    "checkedAt": "2026-12-07T09:50:01.547Z",
    "scope": "cloud"
  },
  "figma": {
    "status": "auth_required",
    "message": "Endpoint requests authentication (HTTP 401). Complete provider authorization.",
    "checkedAt": "2026-12-07T09:50:01.621Z",
    "scope": "cloud"
  },
  "linear": {
    "status": "auth_required",
    "message": "Endpoint requests authentication (HTTP 401). Complete provider authorization.",
    "checkedAt": "2026-12-07T09:50:01.705Z",
    "scope": "cloud"
  },
  "stripe": {
    "status": "auth_required",
    "message": "Endpoint requests authentication (HTTP 401). Complete provider authorization.",
    "checkedAt": "2026-12-07T09:50:01.751Z",
    "scope": "cloud"
  },
  "sentry": {
    "status": "auth_required",
    "message": "Endpoint requests authentication (HTTP 401). Complete provider authorization.",
    "checkedAt": "2026-12-07T09:50:01.778Z",
    "scope": "cloud"
  },
  "supabase": {
    "status": "auth_required",
    "message": "Endpoint requests authentication (HTTP 401). Complete provider authorization.",
    "checkedAt": "2026-12-07T09:50:01.827Z",
    "scope": "cloud"
  },
  "atlassian": {
    "status": "auth_required",
    "message": "Endpoint requests authentication (HTTP 401). Complete provider authorization.",
    "checkedAt": "2026-12-07T09:50:01.937Z",
    "scope": "cloud"
  },
  "cloudflare-docs": {
    "status": "verified",
    "message": "Anonymous MCP initialization and tool discovery succeeded; tool execution not tested.",
    "checkedAt": "2026-12-07T09:50:01.892Z",
    "protocol": "2025-06-18",
    "toolCount": 2,
    "scope": "cloud"
  },
  "paypal-sandbox": {
    "status": "unavailable",
    "message": "Anonymous MCP check failed (HTTP 404). Provider policy, authorization or network may be responsible.",
    "checkedAt": "2026-12-07T09:50:02.022Z",
    "scope": "cloud"
  }
};
const results=new Map<string,CheckResult>();
const running=new Map<string,Promise<CheckResult>>();
export function cachedOfficialCheck(id:string):CheckResult|undefined{
 const entry=results.get(id)||cloudEvidence[id];
 if(!entry?.checkedAt||Date.now()-Date.parse(entry.checkedAt)>7*24*60*60*1000)return undefined;
 return entry;
}
export async function checkOfficialServer(id:string):Promise<CheckResult>{
 if(!isProbeEligible(id))return initialCatalogCheck({source:'official',vendorId:id});
 const prior=results.get(id);
 if(prior?.checkedAt&&Date.now()-Date.parse(prior.checkedAt)<60_000)return prior;
 const inProgress=running.get(id);if(inProgress)return inProgress;
 if(running.size>=3)return {status:'untested',message:'Connection checks are busy; retry shortly.'};
 const task=probeOfficialServer(id).then(result=>{const scoped:CheckResult={...result,scope:'anonymous-local'};results.set(id,scoped);return scoped;}).finally(()=>running.delete(id));
 running.set(id,task);return task;
}
