import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useServerContext } from '@/contexts/ServerContext';
import { useAuth } from '@/contexts/AuthContext';
import ServerForm from '@/components/ServerForm';
import AppIcon from '@/components/AppIcon';
import { findVendors, type VendorEntry } from '@/utils/elixVendorCatalog';
import { getServerConfigPermissionError } from '@/utils/serverPermissions';
import { apiPost } from '@/utils/fetchInterceptor';
import type { ServerConfig } from '@/types';
export default function VendorMarket() {
  const [query,setQuery] = useState('');
  const [selected,setSelected] = useState<VendorEntry>();
  const [error,setError] = useState('');
  const [busy,setBusy] = useState(false);
  const [saved,setSaved] = useState('');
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
  return <div>
    <p className="elix-catalog-note mb-3">Company-published integrations reviewed against vendor documentation. Availability and authentication depend on the provider. This reviewed collection is not the entire MCP ecosystem.</p>
    <input className="hub-input w-full mb-4" aria-label="Search official servers" placeholder="Search companies or apps" value={query} onChange={e=>setQuery(e.target.value)} />
    {saved && <div role="status" className="hub-card p-3 mb-3">Configuration saved for {saved}. Check server status and complete provider authorization in <Link to="/servers" className="underline">Servers</Link>. Saved does not mean connected.</div>}
    <div className="elix-card-grid">{findVendors(query).map(v=>{
      const current=allServers.find(s=>s.name===v.id || (v.config?.url && s.config?.url===v.config.url));
      const permission=v.config && getServerConfigPermissionError(v.config,auth.user?.isAdmin);
      return <article key={v.id} className="hub-card p-4 flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2"><div className="flex min-w-0 items-center gap-2"><AppIcon name={v.title} vendorId={v.id} size={36}/><h2 className="font-medium">{v.title}</h2></div><span className="elix-publisher official">Official</span></div>
        <p className="elix-catalog-note">{v.publisher} · {v.description}</p>
        <p className="elix-catalog-note">{v.setup}</p>
        <div className="flex flex-wrap gap-2 mt-auto items-center">
          <a className="hub-btn ghost" href={v.docs} target="_blank" rel="noreferrer">Publisher guide</a>
          {current ? <span className="elix-catalog-note">{current.status}</span> : v.config ? <button className="hub-btn primary" disabled={Boolean(permission)} onClick={()=>{setError('');setSelected(v);}}>Configure</button> : <span className="elix-catalog-note">Provider setup required</span>}
        </div>
      </article>;
    })}</div>
    {!findVendors(query).length && <p role="status">No reviewed company entry matches. Search the public registry for more servers.</p>}
    {selected?.config && <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"><ServerForm mode="create" modalTitle={'Configure '+selected.title} initialData={{name:selected.id,status:'disconnected',config:selected.config}} onSubmit={install} onCancel={()=>{if(!busy)setSelected(undefined);}} isSubmitting={busy} formError={error}/></div>}
  </div>;
}
