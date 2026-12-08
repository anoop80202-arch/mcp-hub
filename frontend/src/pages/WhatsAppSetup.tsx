import {useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import AppIcon from '@/components/AppIcon';
import {useAuth} from '@/contexts/AuthContext';
import {useServerContext} from '@/contexts/ServerContext';
import {apiGet,apiPost,apiPut} from '@/utils/fetchInterceptor';
import type {ServerConfig} from '@/types';
type State={phase:string;message:string;missing?:string[];qr?:string;qrExpiresAt?:number;runtimeMode?:string;runtimePackage?:string;diagnostics?:string[]};
const api='/integrations/whatsapp';
const REQUIRED_WINDOWS_RUNTIME='whatsapp-runtime-v6';
export default function WhatsAppSetup(){
  const {localDesktopMode}=useAuth();
  const {allServers,triggerRefresh}=useServerContext();
  const [state,setState]=useState<State>({phase:'idle',message:'Checking local bridge…'});
  const [backendChecked,setBackendChecked]=useState(false);
  const [consent,setConsent]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [now,setNow]=useState(Date.now());
  useEffect(()=>{const timer=setInterval(()=>setNow(Date.now()),250);return()=>clearInterval(timer);},[]);
  useEffect(()=>{
    if(!localDesktopMode)return;
    let active=true;let timer:ReturnType<typeof setTimeout>;
    const poll=async()=>{const result=await apiGet(api);if(!active)return;if(result.success&&result.data){setState(result.data as State);setBackendChecked(true);setError(e=>e==='Unable to read local bridge status.'?'':e);}else {setState(s=>({...s,qr:undefined,qrExpiresAt:undefined}));setError('Unable to read local bridge status.');}timer=setTimeout(poll,2000);};
    void poll();return()=>{active=false;clearTimeout(timer);};
  },[localDesktopMode]);
  const action=async(kind:'start'|'stop')=>{setBusy(true);setError('');try{const r=await apiPost(api+'/'+kind,kind==='start'?{consent:true}:undefined);if(!r.success)setError(r.message||'Request failed');else if(kind==='start')setState(s=>({...s,phase:'checking',message:'Preparing WhatsApp…',diagnostics:[],qr:undefined,qrExpiresAt:undefined}));else setState(s=>({...s,phase:'idle',message:'Bridge stopped.',qr:undefined,qrExpiresAt:undefined}));}finally{setBusy(false);}};
  const add=async()=>{setBusy(true);setError('');try{
    const r=await apiGet(api+'/config');if(!r.success||!r.data){setError(r.message||'Pairing required');return;}
    const existing=allServers.find(s=>s.name==='whatsapp');
    const result=existing
      ? await apiPut('/servers/'+encodeURIComponent(existing.name),{config:r.data as ServerConfig})
      : await apiPost('/servers',{name:'whatsapp',config:r.data as ServerConfig});
    if(!result.success)setError(result.message||(existing?'Could not update server':'Could not add server'));else triggerRefresh();
  }finally{setBusy(false);}};
  const qrVisible=state.phase==='pairing'&&!!state.qr&&!!state.qrExpiresAt&&now<state.qrExpiresAt;
  const secondsLeft=Math.max(0,Math.ceil(((state.qrExpiresAt||0)-now)/1000));
  const installed=allServers.find(s=>s.name==='whatsapp');
  const runtimeOutdated=backendChecked&&state.runtimeMode==='portable-windows-v1'&&state.runtimePackage!==REQUIRED_WINDOWS_RUNTIME;
  const staleBackend=backendChecked&&(!state.runtimeMode||runtimeOutdated);
  const backendWarning=runtimeOutdated
    ? `ELIX is still running ${state.runtimePackage||'an older WhatsApp runtime'}. Close the old ELIX terminal and reopen Start ELIX Connect.cmd to apply runtime v5. Your linked-device session is preserved; do not pair again.`
    : 'The backend is older than this page. ELIX must restart its backend before setup can proceed. No developer tools are needed.';
  const running=['checking','installing-prerequisites','downloading','building','preparing-python','pairing','paired','stopping'].includes(state.phase);
  if(!localDesktopMode)return <section className="hub-card p-4"><p>WhatsApp QR pairing is available in ELIX local desktop mode only.</p><Link to="/market?tab=local">Back to Third-party</Link></section>;
  return <section className="hub-card p-5 space-y-4">
    <Link to="/market?tab=local" className="hub-btn ghost">Back to Third-party</Link>
    <div><h2 className="hub-h1 flex items-center gap-3"><AppIcon name="WhatsApp" size={40}/>WhatsApp setup</h2><p className="elix-catalog-note">Community project by lharries, not a Meta-published MCP server. It uses your linked device to read and send messages; only pair your own account. Review the source and tool permissions before authorizing an agent.</p><a href="https://github.com/lharries/whatsapp-mcp" target="_blank" rel="noreferrer" className="underline text-sm">Upstream source and setup guide</a></div>
    <div className="border border-[var(--hub-line)] rounded-lg p-4 space-y-3">
      <h3 className="font-medium">1. Connect WhatsApp</h3>
      <label className="flex gap-2 items-start text-sm"><input type="checkbox" checked={consent} disabled={running||busy} onChange={e=>setConsent(e.target.checked)}/>I consent to downloading and running the private WhatsApp integration inside ELIX. No system developer tools are installed on Windows. Its locally stored message history may be accessed by MCP tools.</label>
      <button className="hub-btn primary" disabled={!consent||running||busy||staleBackend||!backendChecked} onClick={()=>void action('start')}>{state.phase==='error'||state.phase==='missing'?'Retry setup':'Set up WhatsApp'}</button>
      <button className="hub-btn ghost ml-2" disabled={!running||busy||state.phase==='stopping'} onClick={()=>void action('stop')}>Stop bridge</button>
      <p role="status" className="text-sm">{staleBackend?backendWarning:state.message}</p>
      <p className="elix-catalog-note">Backend: {staleBackend?'update required':state.runtimeMode||'checking'}{state.runtimePackage?' · '+state.runtimePackage:''}</p>
      {!!state.diagnostics?.length&&<details open={state.phase==='error'||running} className="border border-[var(--hub-line)] rounded-lg p-3"><summary className="text-sm font-medium cursor-pointer">Live setup activity</summary><div role="log" aria-label="WhatsApp startup diagnostics" className="mt-2 max-h-48 overflow-y-auto text-xs font-mono space-y-1 break-words">{state.diagnostics.map((line,i)=><div key={i}>{line}</div>)}</div><p className="elix-catalog-note mt-2">Automatically imported startup events. Private messages and QR payloads are excluded.</p></details>}
      {!staleBackend&&state.runtimeMode==='developer-build'&&state.missing?.length ? <div><p className="font-medium">Missing prerequisites</p><ul className="list-disc pl-5 text-sm">{state.missing.map(x=><li key={x}>{x}</li>)}</ul><p className="text-sm">For developer builds on unsupported platforms, install from <a className="underline" href="https://git-scm.com/downloads" target="_blank" rel="noreferrer">Git</a>, <a className="underline" href="https://go.dev/dl/" target="_blank" rel="noreferrer">Go</a>, <a className="underline" href="https://docs.astral.sh/uv/getting-started/installation/" target="_blank" rel="noreferrer">UV</a> and <a className="underline" href="https://www.msys2.org/" target="_blank" rel="noreferrer">MSYS2 / UCRT64 GCC</a>. Install GCC using the upstream Windows guide; reopen ELIX if PATH changes.</p></div>:null}
    </div>
    <div className="border border-[var(--hub-line)] rounded-lg p-4 space-y-3"><h3 className="font-medium">2. Link your phone</h3>
      <p className="text-sm">Open WhatsApp on your phone → Linked devices → Link a device. Scan the current code. A saved linked device can reconnect without a QR.</p>
      <div className="flex flex-col items-center gap-3 border border-[var(--hub-line)] rounded-lg p-4 text-center" aria-label="WhatsApp pairing QR">
        {qrVisible ? <>
          <img className="block bg-white p-4 rounded-lg w-72 max-w-full border border-gray-200" style={{imageRendering:'pixelated'}} src={'data:image/png;base64,'+state.qr} alt="Live WhatsApp linked device QR code"/>
          <p className="font-medium text-sm" role="status">Scan this QR with your phone</p>
          <p className="text-xs tabular-nums">Refreshes automatically · {secondsLeft}s remaining</p>
        </> : state.phase==='paired' ? <><p className="font-medium text-sm" role="status">WhatsApp linked successfully</p><p className="text-sm">Your saved session is active. No QR is needed.</p></> : <>
          <div className="w-56 max-w-full aspect-square flex flex-col justify-center items-center rounded-lg border border-dashed border-[var(--hub-line)] p-4" role="status">
            <p className="font-medium text-sm">{staleBackend?'Backend update required':state.phase==='pairing'?'Waiting for live QR…':running?'Preparing WhatsApp bridge…':state.phase==='missing'?'Prerequisites required':state.phase==='error'?'Pairing could not start':'QR code will appear here'}</p>
            <p className="elix-catalog-note mt-2">{staleBackend?backendWarning:state.phase==='pairing'?'The bridge will supply the next valid code.':running?'No QR is available until the bridge starts.':state.phase==='missing'||state.phase==='error'?state.message:'Confirm consent and click Set up WhatsApp in step 1.'}</p>
          </div>
          {!running&&<button className="hub-btn primary" disabled={!consent||busy||staleBackend||!backendChecked} onClick={()=>void action('start')}>{state.phase==='error'||state.phase==='missing'?'Retry pairing':'Start pairing'}</button>}
        </>}
      </div>
      <p className="elix-catalog-note">Only live codes from the local bridge are displayed. Expired codes are hidden; pairing codes are not stored in browser storage or logs.</p>
    </div>
    <div className="border border-[var(--hub-line)] rounded-lg p-4 space-y-3"><h3 className="font-medium">3. Enable MCP tools</h3>
      <p className="text-sm">After pairing, add the MCP server. Connection and tool discovery are reported by the existing server manager, separately from the bridge.</p>
      {installed&&<p role="status">Server configured · {installed.status}. <Link to="/servers" className="underline">Open server manager</Link></p>}
      <button className="hub-btn primary" disabled={state.phase!=='paired'||busy||staleBackend} onClick={()=>void add()}>{runtimeOutdated?'Waiting for ELIX runtime v5…':installed?'Update WhatsApp MCP server':'Add WhatsApp MCP server'}</button>
      <p className="elix-catalog-note">If the app or bridge restarts, reopen this setup and start it again; the local session is retained. To revoke account access, unlink the device on your phone. No session files are deleted automatically.</p>
    </div>
    {error&&<p role="alert" className="text-sm text-red-700">{error}</p>}
  </section>;
}
