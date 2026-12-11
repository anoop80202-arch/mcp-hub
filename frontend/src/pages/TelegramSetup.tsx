import {useEffect,useRef,useState} from 'react';
import {Link} from 'react-router-dom';
import {useAuth} from '@/contexts/AuthContext';
import {useServerContext} from '@/contexts/ServerContext';
import {apiGet,apiPost,type ApiResponse} from '@/utils/fetchInterceptor';
import AppIcon from '@/components/AppIcon';
import McpVerification,{configuredCheck} from '@/components/McpVerification';
type Prompt='phone'|'code'|'password';
type State={phase:string;message:string;field?:Prompt;promptId?:string;qrText?:string;qrExpiresAt?:number;supported:boolean;provider?:string;registrationMode?:'provisioned'|'automatic'};
const api='/integrations/telegram';
export default function TelegramSetup(){
 const {localDesktopMode}=useAuth();
 const {allServers,triggerRefresh}=useServerContext();
 const [state,setState]=useState<State>();
 const [answer,setAnswer]=useState(''),[consent,setConsent]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const [now,setNow]=useState(Date.now());
 const [pollError,setPollError]=useState('');
 const [connected,setConnected]=useState(false);
 const requestEpoch=useRef(0);
 const actionLock=useRef(false);
 const [awaitingStatus,setAwaitingStatus]=useState(false);
 const autoRegister=useRef(false);
 const server=allServers.find(s=>/^(?:telegram|chigwell[-_]telegram)(?:[-_].*)?$/i.test(s.name)||/^https:\/\/github\.com\/(?:chigwell\/telegram-mcp|WireCatLabs\/tg-cli)(?:\.git)?\/?$/i.test(s.config?.repositoryUrl||''));
 useEffect(()=>{
  if(!localDesktopMode)return;
  let active=true;let timer:ReturnType<typeof setTimeout>;let failures=0;
  const poll=async()=>{
   const epoch=requestEpoch.current;
   let delay=3000;
   try{
    const r=await apiGet<ApiResponse<State>>(api,{cache:'no-store',signal:AbortSignal.timeout(12000)});
    if(!active||actionLock.current||epoch!==requestEpoch.current)return;
    if(r.success&&r.data){setState(r.data);setAwaitingStatus(false);setPollError('');setConnected(true);failures=0;if(['idle','error','paired'].includes(r.data.phase))delay=6000;}
    else{failures++;setConnected(false);const limited=/too many requests|\b429\b/i.test(r.message||'');delay=limited?30000:Math.min(30000,3000*2**Math.min(failures,3));setPollError(limited?'ELIX API rate limit reached. Status checks are backing off; do not submit another code.':'Local backend status unavailable. Reconnecting without repeating your authorization.');}
   }catch{if(active&&epoch===requestEpoch.current){failures++;setConnected(false);setPollError('Local backend disconnected. Reconnecting without repeating your authorization.');delay=Math.min(30000,3000*2**Math.min(failures,3));}}
   finally{if(active)timer=setTimeout(poll,delay);}
  };
  void poll();const clock=setInterval(()=>setNow(Date.now()),500);
  return()=>{active=false;clearTimeout(timer);clearInterval(clock);};
 },[localDesktopMode]);
 // Preserve a rejected input only while the exact same prompt remains active.
 useEffect(()=>{setAnswer('');},[state?.promptId]);
 const cleanPhone=answer.trim().replace(/[\s()-]/g,'');
 const phoneValid=/^\+[1-9][0-9]{6,14}$/.test(cleanPhone);
 const action=async(kind:'start'|'password'|'cancel'|'register')=>{
  if(actionLock.current||!connected||awaitingStatus)return;
  if(kind==='password'&&(!state?.promptId||state.phase!=='prompt')){setError('The authorization prompt is no longer active. Check the current status.');return;}
  if(kind==='password'&&state?.field==='phone'&&!phoneValid){setError('Enter an international phone number beginning with + and your country code. No request was sent to Telegram.');return;}
  actionLock.current=true;requestEpoch.current++;setBusy(true);setError('');
  try{
   const r=await apiPost<ApiResponse<State>>(api+'/'+kind,kind==='start'?{consent,write:false}:kind==='password'?{field:state?.field,promptId:state?.promptId,answer:state?.field==='phone'?cleanPhone:state?.field==='code'?answer.trim():answer}:kind==='register'?{consent:true}:{},{signal:AbortSignal.timeout(20000)});
   if(!r.success){
    // apiPost returns a failure object even for network exceptions. Never blindly resend.
    if(r.data)setState(r.data);else setAwaitingStatus(true);
    if(r.error!=='invalid_answer')setAnswer('');
    setError(r.message||'Setup request failed. Check the current status.');
    return;
   }
   if(kind==='password'){
    setAnswer('');
    if(r.data)setState(r.data);else setAwaitingStatus(true);
   }
   if(kind==='start'){autoRegister.current=false;setAnswer('');setState(s=>s?{...s,phase:'preparing',message:'Preparing local connector…',field:undefined,promptId:undefined,qrText:undefined}:s);}
   if(kind==='cancel'){setAnswer('');setAwaitingStatus(true);}
   if(kind==='register')triggerRefresh();
  }catch{setAnswer('');setAwaitingStatus(true);setError('Setup request could not be confirmed. Check the status before submitting again.');}
  finally{requestEpoch.current++;actionLock.current=false;setBusy(false);}
 };
 useEffect(()=>{
  if(state?.phase==='paired'&&consent&&connected&&!server&&!busy&&!awaitingStatus&&!autoRegister.current){
   autoRegister.current=true;void action('register');
  }
 },[state?.phase,consent,server,busy,connected,awaitingStatus]);
 if(!localDesktopMode)return <section className="hub-card p-4">Telegram pairing is available in local desktop mode only.</section>;
 const running=!!state&&['preparing','prompt','pairing','saving'].includes(state.phase);
 const qr=state?.phase==='pairing'&&state.qrText&&state.qrExpiresAt&&state.qrExpiresAt>now?state.qrText:undefined;
 const enabled=server?.tools?.filter(t=>t.enabled!==false).length||0;
 return <section className="hub-card p-5 space-y-4">
  <Link to="/market?tab=local" className="hub-btn ghost">Back to Third-party</Link>
  <h2 className="hub-h1 flex items-center gap-3"><AppIcon name="Telegram" size={40}/>Telegram setup</h2>
  <p className="elix-catalog-note">Local community connector. New connections use <a className="underline" href="https://github.com/WireCatLabs/tg-cli" target="_blank" rel="noreferrer">WireCat</a>; existing registered or paired chigwell sessions are preserved. No Telegram Desktop reinstall, website login or API-key entry.</p>
  {server?<div className="border border-[var(--hub-line)] rounded-lg p-4 space-y-3"><p>Existing Telegram connector · {server.status} · {enabled}/{server.tools?.length||0} tools enabled</p><McpVerification baseline={configuredCheck(server)} server={server}/><Link to="/servers" className="hub-btn primary">Manage existing server</Link></div>:<>
  <div className="border border-[var(--hub-line)] rounded-lg p-4 space-y-3">
   <h3 className="font-medium">1. Register and authorize</h3>
   <p className="text-sm">{state?.registrationMode==='provisioned'?'ELIX developer application registration is present. The connector will request a QR directly using that registered application. No API-key entry or developer registration code is needed.':'No developer-provisioned ELIX application registration is available. Automatic registration depends on Telegram accepting the request; if rejected, stop and do not keep retrying.'} New sessions initially expose read-only access; writes are not enabled in this build.</p>
   {state&&!state.supported&&state.phase!=='paired'&&<p role="alert">Requires x64 Windows and the existing ELIX Node runtime (22.19+ or 24+).</p>}
   {state?.phase!=='paired'&&<><label className="flex gap-2 items-start text-sm"><input type="checkbox" checked={consent} disabled={running||busy} onChange={e=>setConsent(e.target.checked)}/>I authorize this local third-party connector to access my Telegram account, subject to Telegram's terms and the permitted scope. AI processing of chat content requires any additional consent mandated by Telegram.</label>
   <div className="flex gap-2"><button className="hub-btn primary" disabled={!connected||awaitingStatus||!state?.supported||!consent||running||busy} onClick={()=>void action('start')}>Set up and pair</button><button className="hub-btn ghost" disabled={!connected||awaitingStatus||!running||busy} onClick={()=>void action('cancel')}>Cancel setup</button></div></>}
   <p role="status">{state?.message||'Checking local backend…'}</p>
   {state?.phase==='prompt'&&state.field&&<form onSubmit={e=>{e.preventDefault();void action('password');}} className="space-y-2"><label className="block text-sm">{state.field==='phone'?'Full international phone number (include + country code)':state.field==='code'?'Registration verification code':'Two-step verification password'}<input className="hub-input w-full" type={state.field==='phone'?'tel':'password'} placeholder={state.field==='phone'?'+91…':undefined} autoComplete="off" value={answer} onChange={e=>setAnswer(e.target.value)}/></label>{state.field==='phone'&&<p className="elix-catalog-note">Use international format, for example +91 followed by your mobile number in India. No request is sent until the format is valid.</p>}<p className="elix-catalog-note">Enter this only in your local ELIX application, never in an AI chat.</p><button type="submit" className="hub-btn primary" disabled={!connected||awaitingStatus||busy||!state.promptId||!answer||(state.field==='phone'&&!phoneValid)}>Continue</button></form>}
  </div>
  <div className="border border-[var(--hub-line)] rounded-lg p-4 space-y-3"><h3 className="font-medium">2. Scan the QR</h3><p className="text-sm">Telegram → Settings → Devices → Link Desktop Device.</p>
  {qr?<pre aria-label="Live Telegram login QR code" style={{display:'inline-block',padding:16,background:'white',color:'black',fontFamily:'Consolas, monospace',fontSize:16,lineHeight:1,whiteSpace:'pre',letterSpacing:0,maxWidth:'100%',overflow:'auto'}}>{qr}</pre>:state?.phase==='paired'?<p>Live account verification completed.</p>:<p className="elix-catalog-note">The real QR code appears here after registration.</p>}
  </div>
  <div className="border border-[var(--hub-line)] rounded-lg p-4 space-y-3"><h3 className="font-medium">3. Enable MCP tools</h3><p>ELIX registers one private MCP server when the account is verified. You can retry registration if automatic setup fails.</p><button className="hub-btn primary" disabled={!connected||awaitingStatus||busy||state?.phase!=='paired'} onClick={()=>void action('register')}>Add Telegram MCP server</button></div>
  </>}
  {awaitingStatus&&<p role="status">Checking the current authorization state. Do not submit another code until this completes.</p>}
  {pollError&&<p role="status">{pollError}</p>}
  {error&&<p role="alert">{error}</p>}
  <p className="elix-catalog-note">The new connector stores its local session and configuration under ELIX data using its own storage mechanism. Do not share these files. Revoke access in Telegram Settings → Devices. A saved session is not proof that MCP tool discovery succeeded.</p>
 </section>;
}
