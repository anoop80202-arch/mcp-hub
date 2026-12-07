import {Link} from 'react-router-dom';
import {useState} from 'react';
import {useRuntimeSettings} from '@/hooks/useSettingsData';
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
 const {localDesktopMode}=useAuth();
 const {installConfig}=useRuntimeSettings();
 const [target,setTarget]=useState<ClientSnippetTarget|null>(null);
 const hubBase=(installConfig?.baseUrl||'http://127.0.0.1:3000').replace(/\/+$/,'');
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
     <div className="mcp-app-actions"><Link className="mcp-get-button" to={server?'/servers':app.setupRoute}>{integrationAction(app,server)} <ChevronRight size={13}/></Link>{server&&aiConnectionReady(server)&&<button className="mcp-get-button" onClick={()=>setTarget({name:server.name,type:'streamable-http',url:hubBase+'/mcp/'+encodeURIComponent(server.name)})}>Connect AI</button>}</div>
    </article>;
   })}</div>
  </>}
  <p className="mcp-store-note">Detected apps are suggestions only. Review each MCP setup, grant necessary permissions, and connect your AI client to the hub. <Link to="/market" className="underline">Browse all integrations</Link>.</p>
  <CopyClientConfigDialog isOpen={!!target} target={target} onClose={()=>setTarget(null)}/>
 </section>;
}
