import {useRef,useState} from 'react';
import {Link} from 'react-router-dom';
import {useAuth} from '@/contexts/AuthContext';
import {useServerContext} from '@/contexts/ServerContext';
import {apiPost,type ApiResponse} from '@/utils/fetchInterceptor';
import {priorityCommunityIntegrations,priorityServer,deferredCommunityApps,type PriorityIntegration} from '@/utils/priorityCommunityIntegrations';
import AppIcon from '@/components/AppIcon';
import McpVerification,{configuredCheck} from '@/components/McpVerification';
import {integrationStatus} from '@/utils/appAvailability';

type Outcome={title:string;status:'saved'|'skipped'|'unconfirmed';message:string};
export default function PriorityCommunityIntegrations(){
 const {auth,localDesktopMode}=useAuth();
 const {allServers,triggerRefresh}=useServerContext();
 const [selected,setSelected]=useState<PriorityIntegration[]>([]);
 const [consent,setConsent]=useState(false);
 const [busy,setBusy]=useState(false);
 const [outcomes,setOutcomes]=useState<Outcome[]>([]);
 const [pending,setPending]=useState('');
 const lock=useRef(false);
 const attempted=useRef(new Set<string>());
 const allowed=localDesktopMode&&!!auth.user?.isAdmin;
 const available=priorityCommunityIntegrations.filter(app=>!priorityServer(app,allServers)&&!attempted.current.has(app.id));
 const choose=(apps:PriorityIntegration[])=>{setSelected(apps);setConsent(false);};
 const install=async()=>{
  if(!allowed||!consent||!selected.length||lock.current)return;
  lock.current=true;setBusy(true);setOutcomes([]);
  try{
   // Sequential registration from the fixed reviewed presets, never an automatic retry.
   for(const app of selected){
    if(priorityServer(app,allServers)||attempted.current.has(app.id)){
     setOutcomes(prev=>[...prev,{title:app.title,status:'skipped',message:'Already configured or previously submitted. Check Servers.'}]);continue;
    }
    attempted.current.add(app.id);setPending(app.title);
    try{
     const r=await apiPost<ApiResponse>('/servers',{name:app.id,config:app.config});
     setOutcomes(prev=>[...prev,r.success?{title:app.title,status:'saved',message:'Configuration saved; check live discovery separately.'}:{title:app.title,status:'unconfirmed',message:'Setup not confirmed. Check Servers before retrying.'}]);
    }catch{
     setOutcomes(prev=>[...prev,{title:app.title,status:'unconfirmed',message:'Request interrupted. Check Servers before retrying.'}]);
    }
    triggerRefresh();
   }
   setSelected([]);setConsent(false);
  }finally{setPending('');setBusy(false);lock.current=false;triggerRefresh();}
 };
 return <section className="mcp-store-view mb-6">
  <div className="mcp-section-header"><div><h2>Everyday community integrations</h2><p>One fixed, keyless connector per supported app. Public read-only access, not personal-account linking.</p></div><button className="hub-btn primary" disabled={!allowed||busy||!available.length} onClick={()=>choose([...available])}>Set up all eligible ({available.length})</button></div>
  <p className="mcp-store-note">Uses ELIX’s existing Node/npm. First setup may automatically download pinned connector packages after consent; no separate software installer, credentials or paid account. This does not link or alter your personal accounts.</p>
  {outcomes.length>0&&<section className="hub-card p-3 space-y-2" aria-live="polite"><h3 className="font-medium">Setup results</h3>{outcomes.map(o=><p key={o.title}>{o.title}: {o.message}</p>)}<Link to="/servers" className="underline">Open Servers to verify individually</Link></section>}
  <div className="mcp-app-grid">{priorityCommunityIntegrations.map(app=>{
   const server=priorityServer(app,allServers);
   const tools=server?.tools||[];
   const found=app.expectedTools.filter(name=>tools.some(t=>t.name===name&&t.enabled!==false)).length;
   return <article className="mcp-app-card" key={app.id}>
    <div className="mcp-app-heading"><AppIcon name={app.title} size={44}/><div className="mcp-app-text"><h3>{app.title}</h3><p>Community connector · public reads</p></div></div>
    <p className="mcp-app-description">{app.description}</p><p className="mcp-store-note">{app.requirements}</p>
    <p className="mcp-store-note">{integrationStatus(server)}{server?.status==='connected'?' · '+found+'/'+app.expectedTools.length+' expected basic tools found':''}</p>
    {server?<McpVerification baseline={configuredCheck(server)} server={server}/>:<p className="mcp-store-note">Setup required · not tested on this PC</p>}
    <div className="mcp-app-actions"><a href={app.repository} target="_blank" rel="noreferrer" className="mcp-source-link">Repository</a>{server?<Link className="mcp-get-button" to="/servers">Manage</Link>:<button className="mcp-get-button" disabled={!allowed||busy||attempted.current.has(app.id)} onClick={()=>choose([app])}>Set up</button>}</div>
   </article>;
  })}</div>
  <details className="hub-card p-4"><summary className="font-medium">Other reviewed apps — no compatible MCP preset ({deferredCommunityApps.length})</summary><p className="mcp-store-note mt-2">Not registered. Use existing authorized native/browser UI where the separate ELIX agent supports it; this hub does not implement that automation.</p><div className="space-y-2 mt-3">{deferredCommunityApps.map(app=><div key={app.title}><strong>{app.title}</strong><p className="mcp-store-note">{app.reason}</p></div>)}</div></details>
  {selected.length>0&&<div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"><section className="hub-card p-5 max-w-lg max-h-[90vh] overflow-auto w-full space-y-4" role="dialog" aria-modal="true" aria-label="Review community connector setup">
   <h2 className="font-semibold">Review {selected.length} connector{selected.length===1?'':'s'}</h2>
   {selected.map(app=><div key={app.id}><a href={app.repository} target="_blank" rel="noreferrer" className="underline">{app.title} · source</a><p className="text-sm">{app.requirements}</p></div>)}
   <label className="flex gap-2 items-start text-sm"><input type="checkbox" checked={consent} disabled={busy} onChange={e=>setConsent(e.target.checked)}/>I authorize ELIX to download and run these pinned third-party MCP packages locally, with the described public read-only scope. No personal account login is requested.</label>
   {pending&&<p role="status">Configuring {pending}…</p>}
   <div className="flex gap-2"><button className="hub-btn primary" disabled={!consent||busy} onClick={()=>void install()}>{busy?'Configuring…':'Consent and set up'}</button><button className="hub-btn ghost" disabled={busy} onClick={()=>setSelected([])}>Cancel</button></div>
  </section></div>}
 </section>;
}
