import {useEffect,useRef,useState} from 'react';
import {Link} from 'react-router-dom';
import {useAuth} from '@/contexts/AuthContext';
import {useServerContext} from '@/contexts/ServerContext';
import {apiGet,apiPost,type ApiResponse} from '@/utils/fetchInterceptor';
import AppIcon from '@/components/AppIcon';
import McpVerification,{configuredCheck} from '@/components/McpVerification';
type State={provisioned:boolean;legacy:boolean;configured:boolean;conflict:boolean;link?:string;busy:boolean};
const base='/integrations/reddit';
export default function RedditSetup(){
 const {localDesktopMode}=useAuth();
 const {allServers,triggerRefresh}=useServerContext();
 const [state,setState]=useState<State>(),[consent,setConsent]=useState(false),[busy,setBusy]=useState(false),[notice,setNotice]=useState(''),[error,setError]=useState('');
 const lock=useRef(false);
 const reload=async()=>{const r=await apiGet<ApiResponse<State>>(base,{cache:'no-store',signal:AbortSignal.timeout(12000)});if(r.success&&r.data)setState(r.data);else setError(r.message||'Local backend unavailable');};
 useEffect(()=>{if(localDesktopMode)void reload();},[localDesktopMode]);
 const run=async(action:'start'|'finish'|'remove-legacy')=>{
  if(lock.current)return;
  lock.current=true;setBusy(true);setError('');setNotice('');
  try{
   const r=await apiPost<ApiResponse<State>>(base+'/'+action,action==='remove-legacy'?{confirm:true}:{consent},{signal:AbortSignal.timeout(60000)});
   if(r.success){if(r.data)setState(r.data);setNotice(action==='start'?'Open the authorization page below.':action==='finish'?'Configuration saved. Verify live MCP discovery in Servers.':'Obsolete Reddit configuration removed.');}
   else setError(r.message||'Request not confirmed. Check current status.');
   triggerRefresh();await reload();
  }finally{lock.current=false;setBusy(false);}
 };
 const server=allServers.find(s=>s.name==='reddit'&&s.config?.documentationUrl==='https://composio.dev/toolkits/reddit');
 if(!localDesktopMode)return <section className="hub-card p-4">Reddit pairing requires local desktop mode.</section>;
 return <section className="hub-card p-5 space-y-4">
 <Link to="/market?tab=local" className="hub-btn ghost">Back to Third-party</Link>
 <h2 className="hub-h1 flex items-center gap-3"><AppIcon name="Reddit" size={40}/>Reddit · Composio</h2>
 <p>One managed Reddit account connector. Composio hosts the MCP and manages Reddit OAuth. Reddit passwords and developer API keys are never requested in ELIX. Hosted usage limits and provider permissions apply.</p>
 <a href="https://composio.dev/toolkits/reddit" target="_blank" rel="noreferrer" className="underline">Publisher documentation</a>
 {state?.legacy&&<section className="hub-card p-4 space-y-2"><h3 className="font-medium">Remove obsolete archive-only connector</h3><p>This deletes only the old managed Reddit server configuration, not Reddit data. The replacement is not available until authorization succeeds.</p><button className="hub-btn" disabled={busy||state.busy} onClick={()=>void run('remove-legacy')}>Remove old Reddit MCP</button></section>}
 {state?.conflict&&<p role="alert">Another server uses the Reddit name. Manage it in <Link to="/servers" className="underline">Servers</Link>; ELIX will not delete it automatically.</p>}
 {state?.configured?<><p>Reddit configuration saved. Connection and tool execution must be verified separately.</p>{server&&<McpVerification baseline={configuredCheck(server)} server={server}/>}<Link to="/servers" className="hub-btn primary">Manage Reddit server</Link></>:<>
 {!state?<p>Checking local backend…</p>:!state.provisioned?<p role="alert">Developer provisioning required. ELIX has not been supplied with a scoped Composio project key. No login link can be issued yet. No API-key entry is requested from users.</p>:<p>Provider configured. Authorize your Reddit account through Composio.</p>}
 <label className="flex gap-2 items-start"><input type="checkbox" checked={consent} disabled={busy} onChange={e=>setConsent(e.target.checked)}/>I authorize Composio to manage this Reddit connection and process the requested account data. Posting, editing or deletion requires my explicit instruction.</label>
 <button className="hub-btn primary" disabled={!state?.provisioned||state.conflict||state.busy||!consent||busy} onClick={()=>void run('start')}>{busy?'Working…':'Connect Reddit'}</button>
 {state?.link&&<section className="space-y-2"><a className="hub-btn primary" target="_blank" rel="noreferrer" href={state.link}>Authorize Reddit in browser</a><p>After approving the Reddit account, return here to verify it and register the MCP.</p><button className="hub-btn" disabled={!consent||busy||state.legacy||state.conflict} onClick={()=>void run('finish')}>Verify account and register MCP</button></section>}
 </>}
 <button className="hub-btn ghost" disabled={busy} onClick={()=>void reload()}>Refresh status</button>
 {notice&&<p role="status">{notice}</p>}{error&&<p role="alert">{error}</p>}
 </section>;
}
