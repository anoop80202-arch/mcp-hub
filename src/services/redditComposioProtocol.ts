// Provider configuration is explicit and fail-closed. No shared all-app gateway.
export const REDDIT_DOCUMENTATION='https://composio.dev/toolkits/reddit';
export const REDDIT_LEGACY='https://github.com/jordanburke/reddit-mcp-server';
export const REDDIT_SECRET_ENV='ELIX_COMPOSIO_PROJECT_KEY';
export function isLegacyReddit(s:{name?:string;repositoryUrl?:string;command?:string;args?:string[]}){
 return s.name==='reddit'&&(s.repositoryUrl?.replace(/\.git\/?$/i,'').replace(/\/$/,'').toLowerCase()===REDDIT_LEGACY||s.command==='npx'&&s.args?.length===2&&s.args[0]==='-y'&&s.args[1]==='reddit-mcp-server@2.0.3');
}
export function redditSessionRequest(userId:string){
 return {user_id:userId,toolkits:{enable:['reddit']},manage_connections:{enable:false},workbench:{enable:false,enable_proxy_execution:false},preload:{tools:'all'}};
}
export function safeComposioUrl(value:unknown,kind:'mcp'|'link',sessionId?:string):string|undefined{
 if(typeof value!=='string'||value.length>2048)return;
 try{
  const u=new URL(value);
  if(u.protocol!=='https:'||u.username||u.password||u.port||u.hash||!['app.composio.dev','backend.composio.dev','connect.composio.dev'].includes(u.hostname))return;
  if(kind==='mcp'&&(!sessionId||!u.pathname.endsWith('/'+sessionId+'/mcp')||u.search||u.hostname==='connect.composio.dev'))return;
  if(kind==='link'&&!/^\/link\/[\w-]+\/?$/.test(u.pathname))return;
  return u.href;
 }catch{return;}
}
export function scopedRedditSession(value:unknown,userId:string){
 if(!value||typeof value!=='object')return;
 const v=value as {session_id?:string;mcp?:{url?:string};config?:{user_id?:string;toolkits?:{enabled?:string[]};workbench?:{enable?:boolean};manage_connections?:{enabled?:boolean}}};
 const id=v.session_id;
 if(typeof id!=='string'||!/^trs_[\w-]{1,128}$/.test(id)||v.config?.user_id!==userId||v.config.toolkits?.enabled?.length!==1||v.config.toolkits.enabled[0]!=='reddit'||v.config.workbench?.enable!==false||v.config.manage_connections?.enabled!==false)return;
 const url=safeComposioUrl(v.mcp?.url,'mcp',id);
 if(url)return {id,url};
}
