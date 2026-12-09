import {useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {useAuth} from '@/contexts/AuthContext';
import {useServerContext} from '@/contexts/ServerContext';
import {apiGet,apiPost,type ApiResponse} from '@/utils/fetchInterceptor';
import AppIcon from '@/components/AppIcon';
import McpVerification,{configuredCheck} from '@/components/McpVerification';

type State={phase:string;message:string;qr?:string;qrExpiresAt?:number;supported:boolean};
const api='/integrations/telegram';
export default function TelegramSetup(){
 const {localDesktopMode}=useAuth();
 const {allServers,triggerRefresh}=useServerContext();
 const [state,setState]=useState<State>();
 const [apiId,setApiId]=useState(''),[apiHash,setApiHash]=useState(''),[password,setPassword]=useState('');
 const [consent,setConsent]=useState(false),[write,setWrite]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const [now,setNow]=useState(Date.now());
 const server=allServers.find(s=>/^(?:telegram|chigwell[-_]telegram)(?:[-_].*)?$/i.test(s.name)||/^https:\/\/github\.com\/chigwell\/telegram-mcp(?:\.git)?\/?$/i.test(s.config?.repositoryUrl||''));
 useEffect(()=>{
   if(!localDesktopMode)return;
   let active=true;let timer:ReturnType<typeof setTimeout>;
   const poll=async()=>{try{const r=await apiGet<ApiResponse<State>>(api);if(active&&r.success&&r.data)setState(r.data);else if(active)setError('Could not read Telegram setup state.');}catch{if(active)setError('Could not read Telegram setup state.');}finally{if(active)timer=setTimeout(poll,2000);}};
   void poll();const clock=setInterval(()=>setNow(Date.now()),500);
   return()=>{active=false;clearTimeout(timer);clearInterval(clock);};
 },[localDesktopMode]);
 const action=async(kind:'start'|'password'|'cancel'|'register')=>{
   if(busy)return;setBusy(true);setError('');
   try{
     const r=await apiPost(api+'/'+kind,kind==='start'?{apiId,apiHash,consent,write}:kind==='password'?{password}:kind==='register'?{consent:true}:{});
     if(!r.success){setError(r.message||'Setup request failed.');return;}
     if(kind==='start'){setApiId('');setApiHash('');setState(s=>s?{...s,phase:'preparing',message:'Preparing local connector…',qr:undefined}:s);}
     if(kind==='register')triggerRefresh();
   }catch{setError('Setup request failed.');}
   finally{setPassword('');setBusy(false);}
 };
 if(!localDesktopMode)return <section className="hub-card p-4">Telegram pairing is available in local desktop mode only.</section>;
 const running=!!state&&['preparing','pairing','password','saving'].includes(state.phase);
 const qr=state?.phase==='pairing'&&state.qr&&state.qrExpiresAt&&state.qrExpiresAt>now?state.qr:undefined;
 const enabled=server?.tools?.filter(t=>t.enabled!==false).length||0;
 return <section className="hub-card p-5 space-y-4">
  <Link to="/market?tab=local" className="hub-btn ghost">Back to Third-party</Link>
  <h2 className="hub-h1 flex items-center gap-3"><AppIcon name="Telegram" size={40}/>Telegram setup</h2>
  <p className="elix-catalog-note">Community connector by chigwell. Connect your own account via a separate linked device. No Telegram Desktop reinstall. <a href="https://github.com/chigwell/telegram-mcp" target="_blank" rel="noreferrer" className="underline">Repository</a></p>
  {server?<div className="border border-[var(--hub-line)] rounded-lg p-4 space-y-3"><p>Existing Telegram connector · {server.status} · {enabled}/{server.tools?.length||0} tools enabled</p><McpVerification baseline={configuredCheck(server)} server={server}/><Link to="/servers" className="hub-btn primary">Manage existing server</Link><p className="elix-catalog-note">No duplicate connector is created.</p></div>:<>
  <div className="border border-[var(--hub-line)] rounded-lg p-4 space-y-3">
   <h3 className="font-medium">1. Prepare and authorize</h3>
   <p className="text-sm">Telegram requires your own API ID and API hash from <a href="https://my.telegram.org/apps" target="_blank" rel="noreferrer" className="underline">my.telegram.org/apps</a>. ELIX downloads pinned source and prepares Python privately on x64 Windows. Your session is encrypted using Windows DPAPI.</p>
   {state&&!state.supported&&<p role="alert">This setup currently supports x64 Windows only.</p>}
   {state?.phase!=='paired'&&<><label className="block text-sm">API ID<input className="hub-input w-full" autoComplete="off" inputMode="numeric" value={apiId} disabled={running||busy} onChange={e=>setApiId(e.target.value)}/></label>
   <label className="block text-sm">API hash<input className="hub-input w-full" type="password" autoComplete="off" value={apiHash} disabled={running||busy} onChange={e=>setApiHash(e.target.value)}/></label>
   <label className="flex gap-2 items-start text-sm"><input type="checkbox" checked={consent} disabled={running||busy} onChange={e=>setConsent(e.target.checked)}/>I authorize the local community connector to access my Telegram account and process my messages.</label>
   <label className="flex gap-2 items-start text-sm"><input type="checkbox" checked={write} disabled={running||busy} onChange={e=>setWrite(e.target.checked)}/>Also enable everyday write tools (send, reply, forward, edit, pin, react, drafts and polls). Otherwise only selected read tools are exposed.</label>
   <div className="flex gap-2"><button className="hub-btn primary" disabled={!state?.supported||!consent||running||busy||!apiId||!apiHash} onClick={()=>void action('start')}>Set up and pair</button><button className="hub-btn ghost" disabled={!running||busy} onClick={()=>void action('cancel')}>Cancel setup</button></div></>}
   <p role="status">{state?.message||'Checking local backend…'}</p>
  </div>
  <div className="border border-[var(--hub-line)] rounded-lg p-4 space-y-3"><h3 className="font-medium">2. Link your phone</h3>
    <p className="text-sm">Telegram → Settings → Devices → Link Desktop Device. Scan the live QR code. If you use two-step verification, enter your password locally.</p>
    {qr?<img className="w-64 max-w-full bg-white p-3 rounded-lg" src={'data:image/png;base64,'+qr} alt="Live Telegram pairing QR code"/>:state?.phase==='paired'?<p>Local session saved.</p>:<p className="elix-catalog-note">A real QR code will appear when the connector is ready.</p>}
    {state?.phase==='password'&&<><input aria-label="Two-step verification password" className="hub-input" type="password" autoComplete="off" value={password} onChange={e=>setPassword(e.target.value)}/><button className="hub-btn primary" disabled={busy||!password} onClick={()=>void action('password')}>Verify password</button></>}
  </div>
  <div className="border border-[var(--hub-line)] rounded-lg p-4 space-y-3"><h3 className="font-medium">3. Enable MCP tools</h3><p>Register one private Telegram server after pairing, then test live tool discovery in Servers.</p><button className="hub-btn primary" disabled={busy||state?.phase!=='paired'} onClick={()=>void action('register')}>Add Telegram MCP server</button></div>
  </>}
  {error&&<p role="alert">{error}</p>}
  <p className="elix-catalog-note">To revoke account access, terminate the ELIX session in Telegram Settings → Devices. Disable or remove the connector in Servers. QR pairing and live tools require a real Telegram account; no verification is inferred from installation.</p>
 </section>;
}
