import {selectPublishedIcon,githubRepoKey} from './webMcpCatalog.js';

// Fetch public MCP metadata only from a fixed GitHub origin; never execute it.
const cache=new Map<string,Promise<string|undefined>>();
let active=0;const waiting:(()=>void)[]=[];
async function bounded<T>(fn:()=>Promise<T>):Promise<T>{
  if(active>=4)await new Promise<void>(resolve=>waiting.push(resolve));
  active++;
  try{return await fn();}finally{active--;waiting.shift()?.();}
}
export function githubManifestUrl(repo?:string):string|undefined{
  if(!githubRepoKey(repo))return;
  try{
    const p=new URL(repo!).pathname.replace(/\/$/,'').replace(/\.git$/i,'').split('/').filter(Boolean);
    if(p.length===2)return 'https://raw.githubusercontent.com/'+p.map(encodeURIComponent).join('/')+'/HEAD/server.json';
  }catch{}
}
export function readRepositoryIcon(repo?:string):Promise<string|undefined>{
  const url=githubManifestUrl(repo);
  if(!url)return Promise.resolve(undefined);
  const existing=cache.get(url);if(existing)return existing;
  const task=bounded(async()=>{
    try{
      const response=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(5000),redirect:'error'});
      if(!response.ok)return;
      const declared=Number(response.headers.get('content-length')||0);
      if(declared>262144)return;
      const text=await response.text();if(text.length>262144)return;
      const doc=JSON.parse(text);
      return selectPublishedIcon(doc.icons);
    }catch{return undefined;}
  });
  if(cache.size>=2000)cache.delete(cache.keys().next().value!);
  cache.set(url,task);return task;
}
