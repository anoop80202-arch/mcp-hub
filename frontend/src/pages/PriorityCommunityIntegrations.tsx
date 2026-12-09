import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useServerContext } from '@/contexts/ServerContext';
import { apiPost } from '@/utils/fetchInterceptor';
import { priorityCommunityIntegrations, YOUTUBE_MCP_ID, type PriorityIntegration } from '@/utils/priorityCommunityIntegrations';
import AppIcon from '@/components/AppIcon';
import McpVerification, { configuredCheck } from '@/components/McpVerification';
import { integrationStatus } from '@/utils/appAvailability';

export default function PriorityCommunityIntegrations({only}:{only?:string}={}) {
  const { auth, localDesktopMode } = useAuth();
  const { allServers, triggerRefresh } = useServerContext();
  const [selected,setSelected] = useState<PriorityIntegration>();
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const [notice,setNotice] = useState('');
  const install = async () => {
    if (!selected || busy || !localDesktopMode || !auth.user?.isAdmin) return;
    if (allServers.some(s=>s.name===selected.id || (!!selected.config.url && s.config?.url===selected.config.url))) {
      setError('A matching configuration already exists. Use Servers to manage it.'); return;
    }
    setBusy(true); setError('');
    try {
      const result=await apiPost('/servers',{name:selected.id,config:selected.config});
      if(!result.success){setError(result.message||'Setup failed.');return;}
      setNotice(selected.title+' configured. Open Servers for startup status, authorization and live verification.');
      setSelected(undefined); triggerRefresh();
    } catch {setError('Setup request failed. Check Servers before retrying.');}
    finally {setBusy(false);}
  };
  return <section className="mcp-store-view mb-6">
    <div className="mcp-section-header"><div><h2>{only===YOUTUBE_MCP_ID?'YouTube setup':'Everyday community integrations'}</h2><p>{only===YOUTUBE_MCP_ID?'Connect the reviewed TranscriptOut endpoint using ELIX’s existing provider authorization.':'Real connector presets, separate from the general marketplace.'}</p></div></div>
    {notice&&<p role="status" className="mcp-store-note">{notice} <Link className="underline" to="/servers">Open Servers</Link></p>}
    <div className="mcp-app-grid">{priorityCommunityIntegrations.filter(app=>!only||app.id===only).map(app=>{
      const server=allServers.find(s=>s.name===app.id || (!!app.config.url&&s.config?.url===app.config.url));
      const count=server?.tools?.length||0;
      const enabled=server?.tools?.filter(t=>t.enabled!==false).length||0;
      return <article className="mcp-app-card" key={app.id}>
        <div className="mcp-app-heading"><AppIcon name={app.title} size={44}/><div className="mcp-app-text"><h3>{app.title}</h3><p>Community connector</p></div></div>
        <p className="mcp-app-description">{app.description}</p>
        <p className="mcp-store-note">{app.requirements}</p>
        <p className="mcp-store-note">{integrationStatus(server)}{server?.status==='connected'?' · '+enabled+'/'+count+' tools enabled':''}</p>
        {server?<McpVerification baseline={configuredCheck(server)} server={server}/>:<p className="mcp-store-note">Setup required · not tested</p>}
        <div className="mcp-app-actions"><a href={app.repository} target="_blank" rel="noreferrer" className="mcp-source-link">Repository</a>{server?<Link className="mcp-get-button" to="/servers">{server.status==='oauth_required'?'Authorize in Servers':'Manage'}</Link>:<button className="mcp-get-button" disabled={!localDesktopMode||!auth.user?.isAdmin} onClick={()=>{setSelected(app);setError('');}}>Set up</button>}</div>
      </article>;
    })}</div>
    {selected&&<div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"><section className="hub-card p-5 max-w-lg w-full space-y-4" role="dialog" aria-modal="true" aria-label={'Set up '+selected.title}><h2 className="font-semibold">Connect {selected.title}</h2><p>{selected.requirements}</p><p className="mcp-store-note">{selected.id===YOUTUBE_MCP_ID?'This registers the fixed hosted MCP endpoint. Open Servers and use the provider authorization action if requested. Only sign in to the verified provider; ELIX does not collect your password or API key. No local software is installed. A saved configuration is not proof of a connection.':'Review the repository before continuing. This creates a private server configuration and may launch third-party connector software. No existing application will be reinstalled. A saved configuration is not proof of a connection.'}</p><a href={selected.repository} target="_blank" rel="noreferrer" className="underline">Review source</a>{error&&<p role="alert">{error}</p>}<div className="flex gap-2"><button className="hub-btn primary" disabled={busy} onClick={()=>void install()}>{busy?'Configuring…':'Consent and set up'}</button><button className="hub-btn ghost" disabled={busy} onClick={()=>setSelected(undefined)}>Cancel</button></div></section></div>}
  </section>;
}
