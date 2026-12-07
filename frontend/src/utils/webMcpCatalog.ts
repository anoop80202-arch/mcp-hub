import {knownPublisher,marketPublisher,type Publisher} from './elixPublisher.js';
import type {MarketServer,RegistryServerEntry} from '../types/index.js';

export type CatalogSource='registry'|'github'|'mcpm'|'hosted';
export interface GithubEntry {title:string;url:string;category:string}
export interface HostedEntry {author:string;name:string;displayName:string;description:string;categories?:string[];icon?:string;icons?:{src:string;theme?:string}[]}
export interface WebEntry {id:string;title:string;identity:string;description:string;categories:string[];publisher:Publisher;source:CatalogSource;sources:CatalogSource[];repo?:string;icon?:string;detail?:string;website?:string;deprecated?:boolean}
export function githubRepoKey(value?:string):string|undefined {
  if(!value)return;
  try{
    const u=new URL(value);
    if(u.protocol!=='https:'||u.hostname!=='github.com'||u.port||u.username||u.password)return;
    const p=u.pathname.replace(/\/$/,'').replace(/\.git$/i,'');
    if(!/^\/[\w.-]+\/[\w.-]+(?:\/tree\/[^/]+\/.+)?$/.test(p))return;
    return p.toLowerCase();
  }catch{}
}
export function selectPublishedIcon(icons?:{src:string;theme?:string}[],fallback?:string):string|undefined {
  if(!Array.isArray(icons))return fallback;
  return icons.find(i=>i&&typeof i.src==='string'&&(!i.theme||i.theme==='light'))?.src || icons.find(i=>i&&typeof i.src==='string')?.src || fallback;
}
export function registryEntry(entry:RegistryServerEntry):WebEntry {
  const s=entry.server;
  const status=entry._meta?.['io.modelcontextprotocol.registry/official']?.status;
  const repo=s.repository?.subfolder ? undefined : s.repository?.url;
  return {id:'registry:'+s.name,title:s.title||s.name,identity:s.name,description:s.description||'',categories:[],publisher:knownPublisher(s.name),source:'registry',sources:['registry'],repo,icon:selectPublishedIcon(s.icons),detail:'/market/'+encodeURIComponent(s.name)+'?tab=registry',website:s.websiteUrl,deprecated:status==='deprecated'};
}
export function githubEntry(s:GithubEntry):WebEntry {
  return {id:'github:'+s.url,title:s.title,identity:s.title,description:'Repository listing · follow the publisher setup guide.',categories:[s.category],publisher:knownPublisher(s.title),source:'github',sources:['github'],repo:s.url,website:s.url};
}
export function mcpmEntry(s:MarketServer):WebEntry {
  return {id:'mcpm:'+s.name,title:s.display_name||s.name,identity:(s.author?.name||'')+'/'+s.name,description:s.description||'',categories:s.categories||[],publisher:marketPublisher(s),source:'mcpm',sources:['mcpm'],repo:s.repository?.url,website:s.homepage,detail:'/market/'+encodeURIComponent(s.name)+'?tab=local'};
}
export function hostedEntry(s:HostedEntry):WebEntry {
  const identity=s.author+'/'+s.name;
  return {id:'hosted:'+identity,title:s.displayName||s.name,identity,description:s.description||'',categories:s.categories||[],publisher:knownPublisher(identity),source:'hosted',sources:['hosted'],icon:selectPublishedIcon(s.icons,s.icon),detail:'/market?tab=hosted&entry='+encodeURIComponent(identity)};
}
export function mergeWebCatalog(groups:WebEntry[][]):WebEntry[]{
  const rows:WebEntry[]=[];
  const ids=new Set<string>();
  const repoIndex=new Map<string,WebEntry[]>();
  for(const group of groups){
    for(const item of group){
      if(ids.has(item.id))continue;
      ids.add(item.id);
      const key=githubRepoKey(item.repo);
      const matches=key?repoIndex.get(key)||[]:[];
      const match=matches.length===1 && item.source==='github' ? matches[0] : undefined;
      if(match){
        match.categories=[...new Set([...match.categories,...item.categories])];
        match.sources=[...new Set([...match.sources,...item.sources])];
        match.icon=match.icon||item.icon;
        continue;
      }
      const row={...item,categories:[...item.categories],sources:[...item.sources]};
      rows.push(row);
      if(key)repoIndex.set(key,[...matches,row]);
    }
  }
  return rows;
}
export function searchWebCatalog(rows:WebEntry[],query:string,category:string,publisher:Publisher|'all'|'community',source:CatalogSource|'all'){
  const words=query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return rows.filter(row=>{
    if(source!=='all'&&!row.sources.includes(source))return false;
    if(category&&!row.categories.includes(category))return false;
    if(publisher==='community'&&row.publisher==='official')return false;
    if(publisher!=='all'&&publisher!=='community'&&row.publisher!==publisher)return false;
    const text=[row.title,row.identity,row.description,...row.categories].join(' ').toLowerCase();
    return words.every(word=>text.includes(word));
  });
}
