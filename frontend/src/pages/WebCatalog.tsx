import {useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {Search,X,Globe,ChevronRight,Package} from 'lucide-react';
import AppIcon from '@/components/AppIcon';
import {isManagedTelegram} from '@/utils/telegramConnector';
import {priorityForCatalog,priorityServer} from '@/utils/priorityCommunityIntegrations';
import {useInstalledApps} from '@/contexts/InstalledAppsContext';
import {appForCatalog,serverForCatalog,integrationAction,integrationStatus} from '@/utils/appAvailability';
import McpVerification, {initialCheck,type CheckResult,type CheckStatus,checkLabels} from '@/components/McpVerification';
import {PublisherTag} from '@/components/ElixPublisherGrid';
import Pagination from '@/components/ui/Pagination';
import ServerForm from '@/components/ServerForm';
import {useServerContext} from '@/contexts/ServerContext';
import {apiGet,apiPost,type ApiResponse} from '@/utils/fetchInterceptor';
import {slugifyServerName} from '@/utils/serverName';
import type {ServerConfig} from '@/types';
import './McpStore.css';

type Row={id:string;title:string;identity:string;description:string;categories:string[];publisher:'official'|'third-party'|'unverified';source:string;sources:string[];repo?:string;website?:string;detail?:string;vendorId?:string;endpoint?:string;icon?:string;deprecated?:boolean;verification?:CheckResult};
type Page={items:Row[];total:number;page:number;pageSize:number;categories:string[];officialCount:number;communityCount:number;verificationCounts?:Record<string,number>};
type Online={items:Row[];unavailable:string[]};
const safeExternal=(u?:string)=>{try{const parsed=new URL(u||'');return parsed.protocol==='https:'&&!parsed.username&&!parsed.password?parsed.href:undefined;}catch{return undefined;}};
const labels:Record<string,string>={github:'GitHub',mcpm:'MCPM',remote:'Remote MCP',official:'Publisher',registry:'MCP Registry'};
export default function WebCatalog({mode='all'}:{mode?:'all'|'community'}){
 const [query,setQuery]=useState('');
 const [category,setCategory]=useState('');
 const [verification,setVerification]=useState<CheckStatus|'all'>('all');
 const [page,setPage]=useState(1);
 const [local,setLocal]=useState<{key:string;data:Page}>();
 const [error,setError]=useState('');
 const [online,setOnline]=useState<{key:string;data:Online}>();
 const [onlineLoading,setOnlineLoading]=useState(false);
 const [onlineRequest,setOnlineRequest]=useState('');
 const [retry,setRetry]=useState(0);
 const [selected,setSelected]=useState<Row>();
 const [view,setView]=useState<Row>();
 const {apps}=useInstalledApps();
 const [installError,setInstallError]=useState('');
 const [busy,setBusy]=useState(false);
 const [notice,setNotice]=useState('');
 const {triggerRefresh,allServers}=useServerContext();
 const search=query.trim();
 const key=new URLSearchParams({q:search,category,publisher:mode,verification,page:String(page)}).toString();
 const data=local?.key===key?local.data:undefined;
 const onlineKey=search+'|'+mode;
 useEffect(()=>{
   const controller=new AbortController();
   setError('');
   const timer=setTimeout(()=>{
     void apiGet<ApiResponse<Page>>('/market/curated?'+key,{signal:controller.signal}).then(r=>{
       if(controller.signal.aborted)return;
       if(r.success&&r.data)setLocal({key,data:r.data});else setError(r.message||'Local catalogue unavailable');
     });
   },search?280:0);
   return()=>{clearTimeout(timer);controller.abort();};
 },[key,retry]);
 // No remote catalogue request at initial open, on clearing, or browsing pages.
 // A targeted search starts only if the local query has no matches, or the user explicitly requests more.
 useEffect(()=>{
   const requested=onlineRequest===onlineKey;
   const missing=!!data&&data.total===0&&!category&&verification==='all';
   if(search.length<2||(!requested&&!missing)){setOnlineLoading(false);return;}
   const controller=new AbortController();
   setOnlineLoading(true);
   setOnline(undefined);
   const timer=setTimeout(()=>{
     void apiGet<ApiResponse<Online>>('/market/search-online?'+new URLSearchParams({q:search}),{signal:controller.signal}).then(r=>{
       if(controller.signal.aborted)return;
       setOnlineLoading(false);
       setOnline({key:onlineKey,data:r.success&&r.data?r.data:{items:[],unavailable:['Online search']}});
     });
   },requested?0:500);
   return()=>{clearTimeout(timer);controller.abort();};
 },[search,onlineKey,onlineRequest,data?.total,category,verification]);
 const clearSearch=()=>{setQuery('');setCategory('');setVerification('all');setPage(1);setOnline(undefined);setOnlineRequest('');setOnlineLoading(false);};
 const changeQuery=(value:string)=>{setQuery(value);setPage(1);setOnline(undefined);setOnlineRequest('');};
 const onlineRows=online?.key===onlineKey&&search.length>=2?online.data.items:[];
 const existingIds=new Set(data?.items.map(x=>x.id)||[]);
 const remoteRows=onlineRows.filter(x=>!existingIds.has(x.id)&&(mode!=='community'||x.publisher!=='official')&&(verification==='all'||initialCheck(x.source,x.endpoint,x.vendorId).status===verification));
 const install=async(payload:{name:string;config:ServerConfig})=>{
   setBusy(true);setInstallError('');
   try{
     const result=await apiPost('/servers',payload);
     if(!result.success){setInstallError(result.message||'Could not save server');return;}
     triggerRefresh();setSelected(undefined);setNotice('Configuration saved. Complete authorization and confirm connection in Servers.');
   }finally{setBusy(false);}
 };
 const renderCard=(row:Row,idx:number,remote=false)=>{
   const endpoint=safeExternal(row.endpoint);
   const external=safeExternal(row.repo||row.website);
   const app=appForCatalog(apps,row.id);
   const priority=priorityForCatalog(row);
   const managedReddit=row.id==='managed:reddit';
   const configured=managedReddit?allServers.find(s=>s.name==='reddit'&&s.config?.documentationUrl==='https://composio.dev/toolkits/reddit'):isManagedTelegram(row)?allServers.find(s=>s.name==='telegram'):priority?priorityServer(priority,allServers):serverForCatalog(row,allServers);
   const action=integrationAction(app,configured);
   return <article className="mcp-app-card" key={row.id} style={{animationDelay:Math.min(idx,7)*18+'ms'}}>
     <div className="mcp-app-heading"><AppIcon name={row.title} identity={row.identity} vendorId={row.vendorId} publisherIcon={row.icon} repository={row.repo} size={44}/><div className="mcp-app-text"><h3 title={row.title}>{row.title}</h3><p title={row.identity}>{row.identity}</p></div></div>
     <p className="mcp-app-description">{row.description}</p>
     <div className="mcp-app-meta"><PublisherTag kind={row.publisher}/><span>{remote?'Online result':labels[row.source]||row.source}</span></div>
     {app&&<p className="mcp-presence">{app.presence==='detected'?'Installed on this PC':app.presence==='unknown'?'Installation unknown':'Not detected on this PC'}</p>}
     {configured&&<p className="mcp-store-note">{integrationStatus(configured)}</p>}
     <McpVerification baseline={row.verification||initialCheck(row.source,row.endpoint,row.vendorId)} vendorId={row.vendorId} server={configured} onChecked={()=>setRetry(n=>n+1)}/>
     <div className="mcp-app-actions">
       {managedReddit?<Link to="/market?tab=reddit" className="mcp-get-button">{configured?'Manage':'Set up'} <ChevronRight size={13}/></Link>:configured?<Link to="/servers" className="mcp-get-button">Manage <ChevronRight size={13}/></Link>:isManagedTelegram(row)?<Link to="/market?tab=telegram" className="mcp-get-button">Set up <ChevronRight size={13}/></Link>:priority?<Link to="/market?tab=organic" className="mcp-get-button">Set up <ChevronRight size={13}/></Link>:action==='Set up'&&app?<Link to={app.setupRoute} className="mcp-get-button">Set up <ChevronRight size={13}/></Link>:<button className="mcp-get-button" onClick={()=>setView(row)}>View <ChevronRight size={13}/></button>}
       {endpoint&&external&&<a href={external} target="_blank" rel="noreferrer" className="mcp-source-link">Publisher</a>}
     </div>
   </article>;
 };
 return <section className="mcp-store-view">
   <div className="mcp-search-toolbar">
     <div className="mcp-search-field"><Search size={18}/><input aria-label="Search MCP apps" placeholder="Search apps, tools, or services" value={query} onChange={e=>changeQuery(e.target.value)}/>{query&&<button aria-label="Clear search" onClick={clearSearch}><X size={16}/></button>}</div>
     <select aria-label="Category" className="mcp-category-select" value={category} onChange={e=>{setCategory(e.target.value);setPage(1);setOnline(undefined);setOnlineRequest('');}}><option value="">All categories</option>{(local?.data.categories||[]).map(c=><option key={c}>{c}</option>)}</select>
     <select aria-label="Connection status" className="mcp-category-select" value={verification} onChange={e=>{setVerification(e.target.value as CheckStatus|'all');setPage(1);setOnline(undefined);setOnlineRequest('');}}><option value="all">All connection states</option>{Object.entries(checkLabels).map(([k,label])=><option key={k} value={k}>{label}{data?.verificationCounts?' ('+(data.verificationCounts[k]||0).toLocaleString()+')':''}</option>)}</select>
   </div>
   {notice&&<p className="mcp-store-note" role="status">{notice} <Link to="/servers" className="underline">Open servers</Link></p>}
   <div className="mcp-section-header"><div><h2>{search?'Search results':mode==='community'?'Community integrations':'Explore integrations'}</h2><p>{data?search||category?data.total.toLocaleString()+' matches':mode==='community'?data.communityCount.toLocaleString()+' community and unverified listings':data.officialCount+' company entries · '+data.communityCount.toLocaleString()+' community listings':'Local catalog · loading page'}</p></div>{search.length>=2&&<button className="mcp-search-online" onClick={()=>setOnlineRequest(onlineKey)} disabled={onlineLoading||online?.key===onlineKey}><Globe size={15}/> {onlineLoading?'Searching…':'Search online'}</button>}</div>
   {error?<div className="mcp-empty" role="alert"><p>{error}</p><button className="mcp-get-button" onClick={()=>setRetry(n=>n+1)}>Retry</button></div>:!data?<div className="mcp-app-grid" aria-busy="true">{Array.from({length:8},(_,i)=><div key={i} className="mcp-app-card mcp-skeleton"><div/><span/><span/></div>)}</div>:<>
     <div className="mcp-app-grid" key={key}>{data.items.map((row,i)=>renderCard(row,i))}</div>
     {!data.items.length&&<div className="mcp-empty"><Package size={26}/><h3>No local matches</h3><p>{search.length>=2&&!category?'Searching matching online sources when available.':'Try another search or category.'}</p></div>}
     {data.total>data.pageSize&&<div className="mcp-pagination"><span>{(data.page-1)*data.pageSize+1}–{Math.min(data.page*data.pageSize,data.total)} of {data.total.toLocaleString()}</span><Pagination currentPage={data.page} totalPages={Math.ceil(data.total/data.pageSize)} onPageChange={p=>{setPage(p);}}/></div>}
   </>}
   {search.length>=2&&(onlineLoading||online?.key===onlineKey)&&<section className="mcp-online-section" aria-busy={onlineLoading}><div className="mcp-section-header"><div><h2>Online discovery</h2><p>Only results for “{search}” · no bulk synchronization</p></div></div>{onlineLoading?<p className="mcp-store-note">Searching GitHub and the public registry…</p>:<><div className="mcp-app-grid">{remoteRows.map((row,i)=>renderCard(row,i,true))}</div>{!remoteRows.length&&<p className="mcp-store-note">No additional results from available sources.</p>}{!!online?.data.unavailable.length&&<p className="mcp-store-note">Unavailable: {online.data.unavailable.join(', ')}. Your local catalog is unaffected.</p>}</>}</section>}
   <p className="mcp-store-note">Connection filters describe catalog readiness and anonymous checks; configured-server checks are shown separately. Verified means MCP tool discovery succeeded, not tool execution or publisher authenticity. Company entries link to publisher documentation. Community and unverified listings are not endorsements; review the source before connecting. <Link to="/market?tab=registry" className="underline">Public registry</Link> · <Link to="/market?tab=hosted" className="underline">Discovery catalog</Link></p>
   {view&&<div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 mcp-modal"><section role="dialog" aria-modal="true" aria-label={view.title+' integration'} className="hub-card p-5 space-y-4 max-w-lg w-full"><div className="mcp-app-heading"><AppIcon name={view.title} identity={view.identity} vendorId={view.vendorId} size={44}/><h2 className="font-semibold">{view.title}</h2></div><p>{view.description}</p><PublisherTag kind={view.publisher}/><p className="mcp-store-note">Review the publisher and setup requirements before installing. Account authorization and enabled tools determine AI access.</p><div className="flex flex-wrap gap-2">{isManagedTelegram(view)?<Link className="mcp-get-button" to="/market?tab=telegram" onClick={()=>setView(undefined)}>Set up MCP</Link>:priorityForCatalog(view)?<Link className="mcp-get-button" to="/market?tab=organic" onClick={()=>setView(undefined)}>Set up MCP</Link>:appForCatalog(apps,view.id)?<Link className="mcp-get-button" to={appForCatalog(apps,view.id)!.setupRoute} onClick={()=>setView(undefined)}>Set up MCP</Link>:view.detail?<Link className="mcp-get-button" to={view.detail} onClick={()=>setView(undefined)}>Setup details</Link>:safeExternal(view.endpoint)?<button className="mcp-get-button" onClick={()=>{setInstallError('');setSelected(view);setView(undefined);}}>Set up MCP</button>:null}{safeExternal(view.repo||view.website)&&<a href={safeExternal(view.repo||view.website)} target="_blank" rel="noreferrer" className="mcp-get-button">Publisher guide</a>}<button className="hub-btn" onClick={()=>setView(undefined)}>Close</button></div></section></div>}
   {selected?.endpoint&&<div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 mcp-modal"><ServerForm mode="create" modalTitle={'Configure '+selected.title} initialData={{name:slugifyServerName(selected.title),status:'disconnected',config:{type:'streamable-http',url:selected.endpoint,documentationUrl:safeExternal(selected.website)}}} onSubmit={install} onCancel={()=>{if(!busy)setSelected(undefined);}} isSubmitting={busy} formError={installError}/></div>}
 </section>;
}
