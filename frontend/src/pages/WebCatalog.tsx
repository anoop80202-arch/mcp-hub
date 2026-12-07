import {useEffect,useMemo,useState} from 'react';
import {Link} from 'react-router-dom';
import AppIcon from '@/components/AppIcon';
import {PublisherTag} from '@/components/ElixPublisherGrid';
import Pagination from '@/components/ui/Pagination';
import {apiGet,type ApiResponse} from '@/utils/fetchInterceptor';
import {getBasePath} from '@/utils/runtime';
import {collectCatalogPages,type CatalogSlice} from '@/utils/catalogPublisherFilter';
import {githubEntry,hostedEntry,mcpmEntry,registryEntry,mergeWebCatalog,searchWebCatalog,type GithubEntry,type HostedEntry,type WebEntry,type CatalogSource} from '@/utils/webMcpCatalog';
import type {Publisher} from '@/utils/elixPublisher';
import type {MarketServer,RegistryServersResponse} from '@/types';
const sources:Record<CatalogSource,string>={registry:'MCP Registry',github:'GitHub community list',mcpm:'MCPM',hosted:'MCPHub Discovery'};
type Feed={rows:WebEntry[];phase:'loading'|'ready'|'error';message?:string};
type Feeds=Record<CatalogSource,Feed>;
const initial=():Feeds=>({registry:{rows:[],phase:'loading'},github:{rows:[],phase:'loading'},mcpm:{rows:[],phase:'loading'},hosted:{rows:[],phase:'loading'}});
let cached: {feeds:Feeds;at:number}|undefined;
const safeExternal=(u?:string)=>{try{const parsed=new URL(u||'');return parsed.protocol==='https:'&&!parsed.username&&!parsed.password?parsed.href:undefined;}catch{return undefined;}};
export default function WebCatalog(){
 const [feeds,setFeeds]=useState<Feeds>(()=>cached&&Date.now()-cached.at<15*60*1000?cached.feeds:initial());
 const [retry,setRetry]=useState(0);
 const [query,setQuery]=useState('');
 const [category,setCategory]=useState('');
 const [source,setSource]=useState<CatalogSource|'all'>('all');
 const [publisher,setPublisher]=useState<Publisher|'all'|'community'>('all');
 const [page,setPage]=useState(1);
 const pageSize=24;
 useEffect(()=>{
   if(retry===0&&cached&&Date.now()-cached.at<15*60*1000)return;
   const controller=new AbortController();
   const local=initial();
   setFeeds({...local});
   const update=(key:CatalogSource,feed:Feed)=>{
     if(controller.signal.aborted)return;
     local[key]=feed;setFeeds({...local});
     if(Object.values(local).every(f=>f.phase==='ready'))cached={feeds:{...local},at:Date.now()};
   };
   const failure=(key:CatalogSource,e:unknown,rows:WebEntry[]=[])=>update(key,{phase:'error',rows,message:e instanceof Error?e.message:'Source unavailable'});
   void (async()=>{let baseline:WebEntry[]=[];try{
     const r=await fetch(getBasePath().replace(/\/$/,'')+'/catalog/github-mcp.json',{signal:controller.signal});
     if(!r.ok)throw new Error('Bundled GitHub catalogue unavailable');
     const data=await r.json() as {entries:GithubEntry[]};
     if(!Array.isArray(data.entries))throw new Error('Invalid GitHub catalogue');
     baseline=data.entries.map(githubEntry);
     update('github',{phase:'loading',rows:baseline});
   }catch{}
   try{
     if(controller.signal.aborted)return;
     const live=await apiGet<ApiResponse<GithubEntry[]>>('/market/github-catalog',{signal:controller.signal});
     if(!live.success||!Array.isArray(live.data)||live.data.length<1000)throw new Error('Live GitHub catalog unavailable; showing bundled snapshot.');
     update('github',{phase:'ready',rows:live.data.map(githubEntry)});
   }catch(e){failure('github',e,baseline);}})();
   void (async()=>{try{
     const r=await apiGet<ApiResponse<MarketServer[]>>('/market/servers',{signal:controller.signal});
     if(!r.success||!Array.isArray(r.data))throw new Error(r.message||'MCPM catalogue unavailable');
     update('mcpm',{phase:'ready',rows:r.data.map(mcpmEntry)});
   }catch(e){failure('mcpm',e);}})();
   void (async()=>{try{
     const rows=await collectCatalogPages<HostedEntry>(async p=>{
       const r=await apiGet<ApiResponse<CatalogSlice<HostedEntry>>>('/market/catalog?page='+p+'&pageSize=50',{signal:controller.signal});
       if(!r.success||!r.data)throw new Error(r.message||'Discovery catalogue unavailable');return r.data;
     },s=>s.author+'/'+s.name,controller.signal);
     update('hosted',{phase:'ready',rows:rows.map(hostedEntry)});
   }catch(e){failure('hosted',e);}})();
   void (async()=>{
     const rows:WebEntry[]=[];const seen=new Set<string>();const cursors=new Set<string>();let cursor='';
     try{
       for(let p=0;p<500;p++){
         if(controller.signal.aborted)return;
         const params=new URLSearchParams({limit:'100',version:'latest'});if(cursor)params.set('cursor',cursor);
         const r=await apiGet<ApiResponse<RegistryServersResponse>>('/registry/servers?'+params,{signal:controller.signal});
         if(!r.success||!Array.isArray(r.data?.servers))throw new Error(r.message||'Public registry unavailable');
         for(const item of r.data.servers){
           if(!item.server?.name||seen.has(item.server.name))continue;
           seen.add(item.server.name);
           if(item._meta?.['io.modelcontextprotocol.registry/official']?.status!=='deleted')rows.push(registryEntry(item));
         }
         const next=r.data.metadata?.nextCursor;
         update('registry',{rows:[...rows],phase:next?'loading':'ready'});
         if(!next)return;
         if(cursors.has(next))throw new Error('Registry repeated a pagination cursor');
         cursors.add(next);cursor=next;
       }
       throw new Error('Registry pagination safety limit reached; loaded results are partial.');
     }catch(e){failure('registry',e,[...rows]);}
   })();
   return()=>controller.abort();
 },[retry]);
 const rows=useMemo(()=>mergeWebCatalog([feeds.registry.rows,feeds.mcpm.rows,feeds.hosted.rows,feeds.github.rows]),[feeds]);
 const categories=useMemo(()=>[...new Set(rows.flatMap(r=>r.categories))].sort(),[rows]);
 const filtered=useMemo(()=>searchWebCatalog(rows,query,category,publisher,source),[rows,query,category,publisher,source]);
 const current=Math.min(page,Math.max(1,Math.ceil(filtered.length/pageSize)));
 const visible=filtered.slice((current-1)*pageSize,current*pageSize);
 const incomplete=Object.values(feeds).some(f=>f.phase!=='ready');
 return <div className="space-y-4">
   <div className="hub-card p-3 flex flex-wrap items-center justify-between gap-2"><div><strong>{rows.length.toLocaleString()} indexed MCP listings</strong><p className="elix-catalog-note">{incomplete?'Some sources are loading or unavailable; counts are provisional.':'All connected sources loaded. Duplicate repository-only listings merged when unambiguous.'}</p></div><button className="hub-btn" onClick={()=>{setPage(1);setRetry(n=>n+1);}}>Refresh catalog</button></div>
   <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs">{(Object.keys(sources) as CatalogSource[]).map(key=><span key={key} title={feeds[key].message}>{sources[key]}: {feeds[key].rows.length.toLocaleString()} · {feeds[key].phase==='loading'?'syncing':feeds[key].phase==='error'?'partial/unavailable':'ready'}</span>)}</div>
   <div className="flex flex-wrap gap-2">
     <input className="hub-input flex-1 min-w-[180px]" aria-label="Search all MCPs" placeholder="Search apps, servers, repositories or categories" value={query} onChange={e=>{setQuery(e.target.value);setPage(1);}}/>
     <select className="hub-input" aria-label="Publisher" value={publisher} onChange={e=>{setPublisher(e.target.value as typeof publisher);setPage(1);}}><option value="all">All publishers</option><option value="official">Official</option><option value="community">Community / unverified</option><option value="third-party">Known third-party</option><option value="unverified">Unverified</option></select>
     <select className="hub-input" aria-label="Source" value={source} onChange={e=>{setSource(e.target.value as typeof source);setPage(1);}}><option value="all">All sources</option>{Object.entries(sources).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select>
     <select className="hub-input max-w-[220px]" aria-label="Category" value={category} onChange={e=>{setCategory(e.target.value);setPage(1);}}><option value="">All categories</option>{categories.map(c=><option key={c}>{c}</option>)}</select>
   </div>
   <div className="elix-card-grid">{visible.map(row=><article className="hub-card p-3 flex flex-col gap-2" key={row.id}>
     <div className="flex items-center gap-3"><AppIcon name={row.title} identity={row.identity} publisherIcon={row.icon} repository={row.repo} size={36}/><div className="min-w-0"><h2 className="font-medium truncate" title={row.title}>{row.title}</h2><p className="elix-catalog-note truncate" title={row.identity}>{row.identity}</p></div></div>
     <div className="flex flex-wrap gap-2 items-center"><PublisherTag kind={row.publisher}/>{row.deprecated&&<span className="text-xs text-amber-700">Deprecated</span>}</div>
     <p className="elix-catalog-note line-clamp-2">{row.description}</p>
     <p className="elix-catalog-note truncate">{row.categories.join(' · ')}</p>
     <p className="elix-catalog-note">{row.sources.map(s=>sources[s]).join(' + ')}</p>
     <div className="flex flex-wrap gap-2 mt-auto">
       {row.detail?<Link to={row.detail} className="hub-btn primary">View setup</Link>:safeExternal(row.repo||row.website)?<a href={safeExternal(row.repo||row.website)} className="hub-btn" target="_blank" rel="noreferrer">Repository setup</a>:<span className="elix-catalog-note">No install metadata</span>}
       {row.detail&&safeExternal(row.repo)&&<a href={safeExternal(row.repo)} className="hub-btn ghost" target="_blank" rel="noreferrer">Source</a>}
     </div>
   </article>)}</div>
   {!visible.length&&<p role="status">{incomplete?'No loaded matches yet. More sources may still be loading.':'No matches. Change search or filters.'}</p>}
   <div className="flex flex-wrap items-center justify-between gap-2"><span className="elix-catalog-note">{filtered.length?((current-1)*pageSize+1)+'–'+Math.min(current*pageSize,filtered.length)+' of '+filtered.length.toLocaleString():'0 matches'}</span><Pagination currentPage={current} totalPages={Math.max(1,Math.ceil(filtered.length/pageSize))} onPageChange={p=>{setPage(p);window.scrollTo({top:0});}}/></div>
   <p className="elix-catalog-note">GitHub source: <a className="underline" href="https://github.com/punkpeye/awesome-mcp-servers" target="_blank" rel="noreferrer">awesome-mcp-servers</a> (MIT, live refresh with bundled offline snapshot). Publisher-provided and repository-declared icons take precedence; associated app logos and initials are fallbacks, not publisher verification. Only configure a server after reviewing its permissions and source.</p>
 </div>;
}
