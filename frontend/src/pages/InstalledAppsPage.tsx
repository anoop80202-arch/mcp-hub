import {Link} from 'react-router-dom';
import {useState} from 'react';
import {getBasePath} from '@/utils/runtime';
import {apiPost,type ApiResponse} from '@/utils/fetchInterceptor';
import type {BearerKey,Server} from '@/types';
import CopyClientConfigDialog from '@/components/ui/CopyClientConfigDialog';
import type {ClientSnippetTarget} from '@/utils/mcpClientSnippets';
import {RefreshCw,ChevronRight,Monitor} from 'lucide-react';
import {useInstalledApps} from '@/contexts/InstalledAppsContext';
import {useServerContext} from '@/contexts/ServerContext';
import {useAuth} from '@/contexts/AuthContext';
import {integrationAction,integrationStatus,serverForApp,aiConnectionReady} from '@/utils/appAvailability';
import AppIcon from '@/components/AppIcon';
import McpVerification,{configuredCheck} from '@/components/McpVerification';
import './McpStore.css';
export default function InstalledAppsPage(){
 const {apps,inventory,loading,error,refresh}=useInstalledApps();
 const {allServers}=useServerContext();
 const {localDesktopMode,auth}=useAuth();
 const [target,setTarget]=useState<ClientSnippetTarget|null>(null);
 const [approval,setApproval]=useState<Server>();
 const [granting,setGranting]=useState(false);
 const [grantError,setGrantError]=useState('');
 // Desktop launchers bind this fixed loopback port. Never send a generated
 // key to a custom external base URL or expose upstream app credentials.
 const hubBase='http://127.0.0.1:3000'+getBasePath().replace(/\/$/,'');
 const grant=async()=>{
   if(!approval||granting||!localDesktopMode||!auth.user?.isAdmin)return;
   const server=allServers.find(s=>s.name===approval.name);
   if(!server||!aiConnectionReady(server)){setGrantError('The server is no longer ready. Reconnect it first.');return;}
   setGranting(true);setGrantError('');
   try{
     const r=await apiPost<ApiResponse<BearerKey>>('/auth/keys',{name:'AI · '+server.name,kind:'system',accessType:'servers',allowedServers:[server.name],enabled:true,expiresInDays:30});
     if(!r.success||!r.data?.token){setGrantError(r.message||'Could not create access key.');return;}
     setTarget({name:server.name,type:'streamable-http',url:hubBase+'/mcp/'+encodeURIComponent(server.name),headers:{Authorization:'Bearer '+r.data.token}});
     setApproval(undefined);
   }catch{setGrantError('Could not create access key.');}
   finally{setGranting(false);}
 };
 const detected=apps.filter(a=>a.presence==='detected');
 return <section className="mcp-store-view">
  <div className="mcp-section-header"><div><h2>Installed apps</h2><p>{detected.length} supported apps detected on this computer</p></div>{localDesktopMode&&<button className="mcp-search-online" onClick={refresh} disabled={loading}><RefreshCw size={14}/>{loading?'Checking…':'Scan apps'}</button>}</div>
  <p className="mcp-store-note">ELIX checks known Windows app identities locally. No inventory is sent to external services. App installation does not grant account access or start an MCP server.</p>
  {!localDesktopMode?<div className="mcp-empty"><Monitor size={24}/><h3>Local desktop only</h3><p>Browse the store to configure web services or integrations manually.</p></div>:<>
   {error&&<p role="alert" className="mcp-store-note">{error} Previously detected apps may be stale.</p>}
   {inventory&&!inventory.complete&&<p className="mcp-store-note">Detection is incomplete or unsupported on this platform. Portable apps can be missed.</p>}
   {!inventory&&loading&&<p role="status" className="mcp-store-note">Checking installed applications…</p>}
   {!!inventory&&!detected.length&&<div className="mcp-empty"><Monitor size={25}/><h3>No supported apps detected</h3><p>Search the store to set up web services, portable apps, or integrations not covered by detection.</p><Link to="/market" className="mcp-get-button">Explore</Link></div>}
   <div className="mcp-app-grid">{detected.map((app,i)=>{
    const server=serverForApp(app,allServers);
    return <article className="mcp-app-card" key={app.id} style={{animationDelay:Math.min(i,7)*18+'ms'}}>
     <div className="mcp-app-heading"><AppIcon name={app.title} size={44}/><div className="mcp-app-text"><h3>{app.title}</h3><p>Detected on Windows</p></div></div>
     <p className="mcp-app-description">{app.note}</p>
     <p className="mcp-store-note">{integrationStatus(server)}</p>
     {server&&<McpVerification baseline={configuredCheck(server)} server={server}/>}
     <div className="mcp-app-actions"><Link className="mcp-get-button" to={server?'/servers':app.setupRoute}>{integrationAction(app,server)} <ChevronRight size={13}/></Link>{server&&aiConnectionReady(server)&&auth.user?.isAdmin&&<button className="mcp-get-button" onClick={()=>{setGrantError('');setApproval(server);}}>Connect AI</button>}</div>
    </article>;
   })}</div>
  </>}
  <p className="mcp-store-note">Detected apps are suggestions only. Review each MCP setup, grant necessary permissions, and connect your AI client to the hub. <Link to="/market" className="underline">Browse all integrations</Link>.</p>
  {approval&&<div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 mcp-modal"><section role="dialog" aria-modal="true" aria-label="Authorize AI client" className="hub-card p-5 max-w-lg w-full space-y-4"><h2 className="font-semibold">Connect AI to {approval.name}</h2><p className="mcp-store-note">Create an access key for this MCP server only, valid for 30 days. The AI client can use the server's enabled tools, subject to the hub's existing permissions and provider authorization. Keep the key private. You can revoke it in Settings → Bearer keys. Copy the configuration before closing; the full key is shown only once.</p>{grantError&&<p role="alert">{grantError}</p>}<div className="flex gap-2"><button disabled={granting} className="mcp-get-button" onClick={()=>void grant()}>{granting?'Creating…':'Authorize and copy setup'}</button><button disabled={granting} className="hub-btn" onClick={()=>setApproval(undefined)}>Cancel</button></div></section></div>}
  <CopyClientConfigDialog isOpen={!!target} target={target} onClose={()=>setTarget(null)}/>
 </section>;
}
