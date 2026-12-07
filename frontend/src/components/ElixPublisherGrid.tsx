import React, { useState } from 'react';
import { publisherLabels, type Publisher } from '@/utils/elixPublisher';
const kinds: Publisher[] = ['official','third-party','unverified'];
export default function ElixPublisherGrid<T>({items, classify, render}: {items:T[]; classify:(item:T)=>Publisher; render:(item:T,index:number)=>React.ReactNode}) {
  const [filter,setFilter] = useState<Publisher | 'all'>('all');
  return <div className="elix-catalog">
    <div className="elix-filter" role="group" aria-label="Publisher category">
      {(['all',...kinds] as const).map(kind => <button key={kind} type="button" aria-pressed={filter===kind} onClick={()=>setFilter(kind)}>{kind==='all'?'All servers':publisherLabels[kind]}</button>)}
    </div>
    <p className="elix-catalog-note">Publisher categories apply to this page. Official requires a reviewed publisher identity. Registry publication alone does not establish company ownership. Unverified means evidence is missing.</p>
    {kinds.filter(kind=>filter==='all'||kind===filter).map(kind=>{
      const subset=items.filter(item=>classify(item)===kind);
      return subset.length ? <section key={kind} className="elix-catalog-section"><h2>{publisherLabels[kind]} servers <span>{subset.length}</span></h2><div className="elix-card-grid">{subset.map(render)}</div></section> : null;
    })}
    {!items.some(item=>filter==='all'||classify(item)===filter) && <p role="status" className="elix-catalog-note">No matching servers on this page. Try another page or search.</p>}
  </div>;
}
export function PublisherTag({kind}:{kind:Publisher}) {return <span className={'elix-publisher '+kind}>{publisherLabels[kind]}</span>;}
