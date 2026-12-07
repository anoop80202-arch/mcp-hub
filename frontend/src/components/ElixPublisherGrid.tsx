import type { ReactNode } from 'react';
import { publisherLabels, type Publisher } from '@/utils/elixPublisher';
import type { PublisherFilter } from '@/utils/catalogPublisherFilter';
const kinds:Publisher[]=['official','third-party','unverified'];
export function PublisherFilters({value,onChange,options=['all',...kinds]}:{value:PublisherFilter;onChange:(value:PublisherFilter)=>void;options?:PublisherFilter[]}){
  return <div className="elix-filter mb-3" role="group" aria-label="Publisher category">{options.map(kind=><button key={kind} type="button" aria-pressed={value===kind} onClick={()=>onChange(kind)}>{kind==='all'?'All servers':publisherLabels[kind]}</button>)}</div>;
}
// Presentation only: the owning catalogue must filter its entire result set
// before slicing pages. Never hide items from a single already-paginated page.
export default function ElixPublisherGrid<T>({items,classify,render}:{items:T[];classify:(item:T)=>Publisher;render:(item:T,index:number)=>ReactNode}){
  return <div className="elix-catalog">{kinds.map(kind=>{
    const subset=items.filter(item=>classify(item)===kind);
    return subset.length?<section key={kind} className="elix-catalog-section"><h2>{publisherLabels[kind]} servers</h2><div className="elix-card-grid">{subset.map(render)}</div></section>:null;
  })}</div>;
}
export function PublisherTag({kind}:{kind:Publisher}){return <span className={'elix-publisher '+kind}>{publisherLabels[kind]}</span>;}
