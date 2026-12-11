import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

export type CuratedPublisher='official'|'third-party'|'unverified';
export interface CuratedRow {
 id:string;title:string;identity:string;description:string;categories:string[];publisher:CuratedPublisher;
 source:string;sources:string[];repo?:string;website?:string;detail?:string;vendorId?:string;endpoint?:string;icon?:string;deprecated?:boolean;
}
interface Snapshot {version:number;officialCount:number;communityCount:number;entries:CuratedRow[]}
export const PAGE_SIZE=24;
export const COMMUNITY_LIMIT=7288;
let snapshot:Snapshot|undefined;
let snapshotMtime=0;
function loadSnapshot():Snapshot{
 const paths=['../../frontend/public/catalog/curated-mcp.json','../../frontend/dist/catalog/curated-mcp.json'].map(p=>fileURLToPath(new URL(p,import.meta.url)));
 const path=paths.find(p=>fs.existsSync(p));
 if(!path)throw new Error('Bundled MCP catalogue missing');
 const mtime=fs.statSync(path).mtimeMs;
 if(snapshot&&snapshotMtime===mtime)return snapshot;
 const parsed=JSON.parse(fs.readFileSync(path,'utf8')) as Snapshot;
 if(parsed.version!==1||!Array.isArray(parsed.entries)||parsed.entries.length!==parsed.officialCount+parsed.communityCount||parsed.communityCount>COMMUNITY_LIMIT)throw new Error('Invalid bundled MCP catalogue');
 snapshot=parsed;snapshotMtime=mtime;
 return parsed;
}
export const managedRedditRow:CuratedRow={id:'managed:reddit',title:'Reddit',identity:'Composio Reddit MCP',description:'Hosted Reddit account authorization with managed OAuth. Requires developer provisioning; no Reddit API-key entry.',categories:['Social Media'],publisher:'third-party',source:'remote',sources:['remote'],website:'https://composio.dev/toolkits/reddit'};
export function isRedditListing(row:Pick<CuratedRow,'id'|'title'|'identity'|'repo'>){
 return /reddit/i.test([row.id,row.title,row.identity,row.repo].join(' '));
}
export interface CatalogueQuery{query?:string;category?:string;publisher?:string;page?:number;verification?:string;checkStatus?:(row:CuratedRow)=>string}
export function pageCuratedCatalog(data:Snapshot,options:CatalogueQuery){
 const words=(options.query||'').trim().toLowerCase().split(/\s+/).filter(Boolean);
 const publisher=options.publisher||'all';
 const entries=[...data.entries.filter(row=>!isRedditListing(row)),managedRedditRow];
 const officialCount=entries.filter(row=>row.publisher==='official').length;
 const communityCount=entries.length-officialCount;
 const scope=entries.filter(row=>publisher==='all'||(publisher==='community'?row.publisher!=='official':row.publisher===publisher));
 const categories=[...new Set(scope.flatMap(row=>row.categories))].sort();
 const verificationCounts:Record<string,number>={};
 if(options.checkStatus)for(const row of scope){const state=options.checkStatus(row);verificationCounts[state]=(verificationCounts[state]||0)+1;}
 let matched=scope.filter(row=>{
   if(options.category&&!row.categories.includes(options.category))return false;
   if(options.verification&&options.verification!=='all'&&options.checkStatus?.(row)!==options.verification)return false;
   const text=[row.title,row.identity,row.description,...row.categories].join(' ').toLowerCase();
   return words.every(word=>text.includes(word));
 });
 if(!words.length&&!options.category&&publisher==='all'){
   // Browse a representative mix without changing the stable per-publisher order.
   const official=matched.filter(row=>row.publisher==='official');
   const community=matched.filter(row=>row.publisher!=='official');
   const preferred=community.findIndex(row=>row.identity.toLowerCase()==='lharries/whatsapp-mcp');
   if(preferred>0)community.unshift(...community.splice(preferred,1));
   const featured:CuratedRow[]=[];
   for(let i=0;i<12;i++){if(official[i])featured.push(official[i]);if(community[i])featured.push(community[i]);}
   matched=[...featured,...official.slice(12),...community.slice(12)];
 }
 if(words.length)matched.sort((a,b)=>{
   const score=(row:CuratedRow)=>{const name=row.title.toLowerCase();const q=words.join(' ');return name===q?0:name.startsWith(q)?1:name.includes(q)?2:3;};
   return score(a)-score(b);
 });
 const requested=Number.isSafeInteger(options.page)?options.page!:1;
 const page=Math.max(1,Math.min(requested,Math.max(1,Math.ceil(matched.length/PAGE_SIZE))));
 return {items:matched.slice((page-1)*PAGE_SIZE,page*PAGE_SIZE),total:matched.length,page,pageSize:PAGE_SIZE,categories,verificationCounts,officialCount,communityCount};
}
export function getCuratedMcpPage(options:CatalogueQuery){return pageCuratedCatalog(loadSnapshot(),options);}

// Search only for an explicit, non-empty user query. Never enumerate a registry.
export function buildOnlineSearchUrls(query:string){
 const text=query.normalize('NFKC').replace(/[^\p{L}\p{N} ._-]/gu,' ').trim().replace(/\s+/g,' ').slice(0,80);
 if(text.length<2)return undefined;
 const registry=new URL('https://registry.modelcontextprotocol.io/v0.1/servers');
 registry.searchParams.set('search',text);registry.searchParams.set('version','latest');registry.searchParams.set('limit','24');
 const github=new URL('https://api.github.com/search/repositories');
 github.searchParams.set('q',text+' mcp in:name,description archived:false');github.searchParams.set('per_page','24');github.searchParams.set('sort','stars');
 return {registry:registry.href,github:github.href};
}
type SearchResult={items:CuratedRow[];unavailable:string[]};
const onlineCache=new Map<string,{at:number;result:SearchResult}>();
const inflight=new Map<string,Promise<SearchResult>>();
export async function searchOnlineMcp(query:string):Promise<SearchResult>{
 if(/\breddit\b/i.test(query))return {items:[managedRedditRow],unavailable:[]};
 const urls=buildOnlineSearchUrls(query);
 if(!urls)return {items:[],unavailable:[]};
 const key=urls.github;
 const hit=onlineCache.get(key);if(hit&&Date.now()-hit.at<5*60*1000)return hit.result;
 const existing=inflight.get(key);if(existing)return existing;
 if(inflight.size>=3)return {items:[],unavailable:['Online search busy; retry']};
 const request=(async()=>{
   const unavailable:string[]=[];
   const read=async(url:string,source:string)=>{
     try{
       const response=await fetch(url,{signal:AbortSignal.timeout(8000),redirect:'error',headers:{Accept:'application/json','User-Agent':'ELIX-MCP-Hub'}});
       if(!response.ok)throw new Error('Source unavailable');
       return await response.json();
     }catch{unavailable.push(source);return undefined;}
   };
   const [registry,github]=await Promise.all([read(urls.registry,'MCP Registry'),read(urls.github,'GitHub')]);
   const items:CuratedRow[]=[];
   for(const entry of Array.isArray(registry?.servers)?registry.servers.slice(0,24):[]){
     const s=entry?.server;
     if(!s||typeof s.name!=='string'||entry?._meta?.['io.modelcontextprotocol.registry/official']?.status==='deleted')continue;
     const icons=Array.isArray(s.icons)?s.icons:[];
     const icon=icons.find((i:any)=>i?.src&&(!i.theme||i.theme==='light'))?.src||icons[0]?.src;
     items.push({id:'registry:'+s.name,title:s.title||s.name,identity:s.name,description:String(s.description||'').slice(0,500),categories:[],publisher:'unverified',source:'registry',sources:['registry'],repo:s.repository?.url,icon,detail:'/market/'+encodeURIComponent(s.name)+'?tab=registry'});
   }
   for(const item of Array.isArray(github?.items)?github.items.slice(0,24):[]){
     if(typeof item?.full_name!=='string'||typeof item?.html_url!=='string'||!/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+$/.test(item.html_url))continue;
     // Search hits are candidates, not audited MCP implementations.
     items.push({id:'github:'+item.html_url,title:item.name||item.full_name,identity:item.full_name,description:String(item.description||'GitHub search candidate · review source').slice(0,500),categories:[],publisher:'unverified',source:'github',sources:['github'],repo:item.html_url,website:item.html_url});
   }
   const result={items:[...new Map(items.filter(row=>!isRedditListing(row)).map(row=>[row.id,row])).values()],unavailable};
   if(onlineCache.size>=100){const oldest=onlineCache.keys().next().value;if(oldest)onlineCache.delete(oldest);}
   onlineCache.set(key,{at:Date.now(),result});return result;
 })().finally(()=>inflight.delete(key));
 inflight.set(key,request);return request;
}
