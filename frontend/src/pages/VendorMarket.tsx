import { useState } from 'react';
import {Search,X,ChevronRight} from 'lucide-react';
import Pagination from '@/components/ui/Pagination';
import './McpStore.css';
import { Link, useSearchParams } from 'react-router-dom';
import { useServerContext } from '@/contexts/ServerContext';
import { useAuth } from '@/contexts/AuthContext';
import ServerForm from '@/components/ServerForm';
import AppIcon from '@/components/AppIcon';
import {useInstalledApps} from '@/contexts/InstalledAppsContext';
import {appForCatalog,integrationAction,integrationStatus} from '@/utils/appAvailability';
import McpVerification,{initialCheck,type CheckResult} from '@/components/McpVerification';
import {useEffect} from 'react';
import {apiGet,type ApiResponse} from '@/utils/fetchInterceptor';
import { findVendors, vendorCatalog, type VendorEntry } from '@/utils/elixVendorCatalog';
import { getServerConfigPermissionError } from '@/utils/serverPermissions';
import { apiPost } from '@/utils/fetchInterceptor';
import type { ServerConfig } from '@/types';
export default function VendorMarket() {
  const [params,setParams]=useSearchParams();
  const query=params.get('q')||'';
  const setQuery=(q:string)=>{const next=new URLSearchParams(params);if(q)next.set('q',q);else next.delete('q');setParams(next,{replace:true});setPage(1);};
  const [page,setPage]=useState(1);
  const matches=findVendors(query);
  const currentPage=Math.min(page,Math.max(1,Math.ceil(matches.length/24)));
  const visible=matches.slice((currentPage-1)*24,currentPage*24);
  const [selected,setSelected] = useState<VendorEntry>();
  const [view,setView]=useState<VendorEntry>();
  const {apps}=useInstalledApps();
  const [error,setError] = useState('');
  const [busy,setBusy] = useState(false);
  const [saved,setSaved] = useState('');
  const [checks,setChecks]=useState<Record<string,CheckResult>>({});
  const refreshChecks=()=>{void apiGet<ApiResponse<Record<string,CheckResult>>>('/market/verification').then(r=>{if(r.success&&r.data)setChecks(r.data);});};
  useEffect(()=>{refreshChecks();},[]);
  const {allServers,triggerRefresh} = useServerContext();
  const {auth} = useAuth();
  const install = async (payload:{name:string;config:ServerConfig}) => {
    setBusy(true);setError('');
    try {
      const r = await apiPost('/servers',payload);
      if (!r.success) {setError(r.message || 'Could not add server');return;}
      setSaved(payload.name);setSelected(undefined);triggerRefresh();
    } finally {setBusy(false);}
  };
  return <div className="mcp-store-view">
    <div className="mcp-search-field"><Search size={18}/><input aria-label="Search official servers" placeholder="Search companies or apps" value={query} onChange={e=>setQuery(e.target.value)}/>{query&&<button aria-label="Clear search" onClick={()=>setQuery('')}><X size={16}/></button>}</div>
    <div className="mcp-section-header"><div><h2>Official integrations</h2><p>{query?matches.length+' matches':vendorCatalog.length+' company-published server entries and directories'}</p></div></div>
    {saved && <div role="status" className="hub-card p-3 mb-3">Configuration saved for {saved}. Check server status and complete provider authorization in <Link to="/servers" className="underline">Servers</Link>. Saved does not mean connected.</div>}
    <div className="mcp-app-grid">{visible.map((v,i)=>{
      const current=allServers.find(s=>s.name===v.id || (v.config?.url && s.config?.url===v.config.url));
      const app=appForCatalog(apps,'official:'+v.id);
      const action=integrationAction(app,current);
      const permission=v.config && getServerConfigPermissionError(v.config,auth.user?.isAdmin);
      return <article key={v.id} className="mcp-app-card" style={{animationDelay:Math.min(i,7)*18+'ms'}}>
        <div className="mcp-app-heading"><AppIcon name={v.title} identity={v.publisher} vendorId={v.id} repository={v.docs.startsWith('https://github.com/')?v.docs:undefined} size={44}/><div className="mcp-app-text"><h3 title={v.title}>{v.title}</h3><p>{v.publisher}</p></div></div>
        <p className="mcp-app-description">{v.description}</p>
        <div className="mcp-app-meta"><span className="elix-publisher official">Official</span><span>{v.category||'Publisher maintained'}</span></div>
        {app&&<p className="mcp-presence">{app.presence==='detected'?'Installed on this PC':app.presence==='unknown'?'Installation unknown':'Not detected · web or manual setup may be available'}</p>}
        {current&&<p className="mcp-store-note">{integrationStatus(current)}</p>}
        <McpVerification baseline={checks[v.id]||initialCheck('official',v.config?.url,v.id)} vendorId={v.id} server={current} onChecked={refreshChecks}/>
        <div className="mcp-app-actions">
          {current ? <Link to="/servers" className="mcp-get-button">Manage</Link> : <button className="mcp-get-button" onClick={()=>{setError('');if(action==='Set up'&&v.config&&!permission)setSelected(v);else setView(v);}}>{action} <ChevronRight size={13}/></button>}
          {v.config&&<a className="mcp-source-link" href={v.docs} target="_blank" rel="noreferrer">Publisher</a>}
        </div>
      </article>;
    })}</div>
    {!matches.length && <p role="status" className="mcp-empty">No reviewed company entry matches. Explore additional servers in the main store.</p>}
    {matches.length>24&&<div className="mcp-pagination"><span>{(currentPage-1)*24+1}–{Math.min(currentPage*24,matches.length)} of {matches.length}</span><Pagination currentPage={currentPage} totalPages={Math.ceil(matches.length/24)} onPageChange={setPage}/></div>}
    <p className="mcp-store-note">Company-owned documentation or repository links. Not all entries have a one-click preset; follow the publisher's setup instructions.</p>
    {view&&<div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 mcp-modal"><section role="dialog" aria-modal="true" aria-label={view.title+' integration'} className="hub-card p-5 space-y-4 max-w-lg w-full"><div className="mcp-app-heading"><AppIcon name={view.title} size={44}/><h2 className="font-semibold">{view.title}</h2></div><p>{view.description}</p><p className="mcp-store-note">{view.setup}</p><p className="mcp-store-note">Installing an app does not authorize MCP access. Web services and portable apps may be configured even when no local installation is detected.</p><div className="flex flex-wrap gap-2"><a href={view.docs} target="_blank" rel="noreferrer" className="mcp-get-button">Publisher setup guide</a>{view.config&&<button className="mcp-get-button" disabled={Boolean(getServerConfigPermissionError(view.config,auth.user?.isAdmin))} onClick={()=>{setSelected(view);setView(undefined);}}>Set up MCP</button>}<button className="hub-btn" onClick={()=>setView(undefined)}>Close</button></div></section></div>}
    {selected?.config && <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"><ServerForm mode="create" modalTitle={'Configure '+selected.title} initialData={{name:selected.id,status:'disconnected',config:selected.config}} onSubmit={install} onCancel={()=>{if(!busy)setSelected(undefined);}} isSubmitting={busy} formError={error}/></div>}
  </div>;
}
