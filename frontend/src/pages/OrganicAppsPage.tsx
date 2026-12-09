import {useEffect,useState} from 'react';
import {Search,ArrowLeft,Send,Copy,MessageSquare,Code,Calculator,BookOpen,ListChecks,Wrench,PenLine} from 'lucide-react';
import {useAuth} from '@/contexts/AuthContext';
import {apiGet,apiPost,type ApiResponse} from '@/utils/fetchInterceptor';
import './OrganicApps.css';
type Field={key:string;label:string;example:string;multiline:boolean};
type App={id:string;title:string;category:string;description:string;fields:Field[];version:string;tool:{name:string;inputSchema:object}};
type Turn={input:string;output:string;error:boolean};
const icons={Writing:PenLine,Productivity:ListChecks,Money:Calculator,Utilities:Wrench,Learning:BookOpen,Developer:Code};
export default function OrganicAppsPage(){
 const {localDesktopMode}=useAuth();
 const [apps,setApps]=useState<App[]>([]),[loading,setLoading]=useState(true),[error,setError]=useState(''),[query,setQuery]=useState(''),[category,setCategory]=useState('All'),[selected,setSelected]=useState<App>(),[values,setValues]=useState<Record<string,string>>({}),[turns,setTurns]=useState<Turn[]>([]),[busy,setBusy]=useState(false),[copied,setCopied]=useState(false),[retry,setRetry]=useState(0);
 useEffect(()=>{
  if(!localDesktopMode){setLoading(false);return;}
  let active=true;setLoading(true);setError('');
  void apiGet<ApiResponse<App[]>>('/organic-apps').then(r=>{if(!active)return;if(r.success&&Array.isArray(r.data))setApps(r.data);else setError(r.message||'Unable to load Organic Apps.');}).catch(()=>{if(active)setError('Unable to load Organic Apps.');}).finally(()=>{if(active)setLoading(false);});
  return()=>{active=false;};
 },[localDesktopMode,retry]);
 const open=(app:App)=>{setSelected(app);setTurns([]);setCopied(false);setValues(Object.fromEntries(app.fields.map(f=>[f.key,''])));};
 const run=async()=>{
  if(!selected||busy)return;setBusy(true);setCopied(false);
  const input=selected.fields.map(f=>f.label+': '+values[f.key]).join('\n');
  try{const r=await apiPost<ApiResponse<{output:string}>>('/organic-apps/'+encodeURIComponent(selected.id)+'/run',{input:values});setTurns(old=>[...old.slice(-19),{input,output:r.success&&r.data?r.data.output:r.message||'Tool failed.',error:!r.success||!r.data}]);}
  catch{setTurns(old=>[...old.slice(-19),{input,output:'Tool request failed. Retry.',error:true}]);}
  finally{setBusy(false);}
 };
 const copy=async(value:string)=>{try{await navigator.clipboard.writeText(value);setCopied(true);}catch{setCopied(false);}};
 if(!localDesktopMode)return <section className="hub-card p-5"><h2>Organic Apps</h2><p>Available in ELIX local desktop mode.</p></section>;
 if(selected)return <section className="organic-workspace">
  <button className="hub-btn ghost" disabled={busy} onClick={()=>setSelected(undefined)}><ArrowLeft size={16}/> All Organic Apps</button>
  <header className="organic-head"><div><h2>{selected.title}</h2><p>{selected.description}</p></div><span className="organic-tag">Local tool</span></header>
  <div className="organic-chat" aria-live="polite">
   <div className="organic-message"><MessageSquare size={18}/><div><strong>{selected.title}</strong><p>Enter the details below and I’ll process them locally. This is a built-in utility, not a connected language model.</p></div></div>
   {turns.map((turn,i)=><div key={i} className="organic-turn"><div className="organic-user"><strong>You</strong><pre>{turn.input}</pre></div><div className="organic-message"><MessageSquare size={18}/><div className="organic-result"><strong>{turn.error?'Input needs attention':selected.title}</strong><pre>{turn.output}</pre>{!turn.error&&<button className="hub-btn ghost" onClick={()=>void copy(turn.output)}><Copy size={14}/>Copy result</button>}</div></div></div>)}
   {copied&&<p role="status">Copied.</p>}
  </div>
  <form className="organic-form" onSubmit={e=>{e.preventDefault();void run();}}>
   {selected.fields.map(f=><label key={f.key}>{f.label}{f.multiline?<textarea rows={4} maxLength={20000} value={values[f.key]||''} placeholder={f.example} onChange={e=>setValues(v=>({...v,[f.key]:e.target.value}))}/>:<input maxLength={20000} value={values[f.key]||''} placeholder={f.example} onChange={e=>setValues(v=>({...v,[f.key]:e.target.value}))}/>}</label>)}
   <div className="organic-actions"><button type="button" className="hub-btn ghost" disabled={busy} onClick={()=>setValues(Object.fromEntries(selected.fields.map(f=>[f.key,f.example])))}>Use example</button><button type="submit" className="hub-btn primary" disabled={busy}><Send size={15}/>{busy?'Running…':'Run tool'}</button></div>
  </form>
  <details className="organic-schema"><summary>Tool configuration · {selected.tool.name}</summary><pre>{JSON.stringify(selected.tool.inputSchema,null,2)}</pre></details>
 </section>;
 const categories=['All',...new Set(apps.map(a=>a.category))];
 const filtered=apps.filter(a=>(category==='All'||a.category===category)&&[a.title,a.description,a.category].join(' ').toLowerCase().includes(query.toLowerCase()));
 return <section className="organic-workspace">
  <header className="organic-head"><div><h2>Organic Apps</h2><p>Built-in ELIX utilities for everyday work. No MCP installation or external account required.</p></div><span className="organic-tag">{apps.length} apps</span></header>
  <div className="organic-search"><Search size={18}/><input aria-label="Search Organic Apps" placeholder="Search tools, apps and categories" value={query} onChange={e=>setQuery(e.target.value)}/></div>
  <nav className="organic-categories" aria-label="Organic app categories">{categories.map(c=><button key={c} aria-pressed={category===c} onClick={()=>setCategory(c)}>{c}</button>)}</nav>
  {loading&&<p role="status">Loading Organic Apps…</p>}{error&&<p role="alert">{error} <button className="hub-btn" onClick={()=>setRetry(n=>n+1)}>Retry</button></p>}{!loading&&!error&&!filtered.length&&<p>No matching apps.</p>}
  <div className="organic-grid">{filtered.map(a=>{const Icon=icons[a.category as keyof typeof icons]||Wrench;return <article key={a.id} className="organic-card"><div className="organic-icon"><Icon size={22}/></div><div><h3>{a.title}</h3><span>{a.category}</span></div><p>{a.description}</p><button className="hub-btn ghost" onClick={()=>open(a)}>Open app ↗</button></article>})}</div>
  <p className="organic-note">No external AI model or final .elx package format is configured here. Financial calculations are estimates.</p>
 </section>;
}
