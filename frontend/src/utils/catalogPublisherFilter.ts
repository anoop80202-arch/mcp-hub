import type { Publisher } from './elixPublisher.js';
export type PublisherFilter = Publisher | 'all';
export function readPublisherFilter(value:string|null):PublisherFilter {
  return value==='official'||value==='third-party'||value==='unverified'?value:'all';
}
export function filterPublisher<T>(items:T[],filter:PublisherFilter,classify:(item:T)=>Publisher):T[]{
  return filter==='all'?items:items.filter(item=>classify(item)===filter);
}
export function paginatePublisher<T>(items:T[],filter:PublisherFilter,classify:(item:T)=>Publisher,page:number,pageSize:number){
  const matches=filterPublisher(items,filter,classify);
  const current=Math.min(Math.max(1,page),Math.max(1,Math.ceil(matches.length/pageSize)));
  return {items:matches.slice((current-1)*pageSize,current*pageSize),total:matches.length,page:current,pageSize};
}
export interface CatalogSlice<T>{items:T[];total:number;page:number;pageSize:number}
export async function collectCatalogPages<T>(read:(page:number)=>Promise<CatalogSlice<T>>,key:(item:T)=>string,signal?:AbortSignal):Promise<T[]>{
  const check=()=>{if(signal?.aborted)throw new Error('Catalogue request cancelled');};
  check();
  const first=await read(1);
  if(!Array.isArray(first.items)||!Number.isSafeInteger(first.total)||first.total<0||!Number.isSafeInteger(first.pageSize)||first.pageSize<1||first.page!==1)throw new Error('Invalid catalogue page');
  const count=Math.ceil(first.total/first.pageSize);
  if(count>200)throw new Error('Catalogue too large for a complete publisher filter. Narrow the search.');
  const seen=new Map<string,T>();
  const add=(page:CatalogSlice<T>,expected:number)=>{
    if(page.page!==expected||page.pageSize!==first.pageSize||page.total!==first.total||!Array.isArray(page.items))throw new Error('Catalogue changed during loading. Retry.');
    const expectedCount=Math.max(0,Math.min(first.pageSize,first.total-(expected-1)*first.pageSize));
    if(page.items.length!==expectedCount)throw new Error('Incomplete catalogue page. Retry.');
    for(const item of page.items)seen.set(key(item),item);
  };
  add(first,1);
  for(let start=2;start<=count;start+=4){
    check();
    const pages=Array.from({length:Math.min(4,count-start+1)},(_,i)=>start+i);
    const results=await Promise.all(pages.map(read));
    check();results.forEach((page,i)=>add(page,pages[i]));
  }
  if(seen.size!==first.total)throw new Error('Catalogue changed or contains duplicate entries. Retry.');
  return Array.from(seen.values());
}
