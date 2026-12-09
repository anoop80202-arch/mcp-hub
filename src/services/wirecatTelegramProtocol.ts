// Parse only documented machine-readable authentication events from the pinned CLI.
export type TelegramPrompt = 'phone' | 'code' | 'password';
export type TelegramEvent =
 | {kind:'prompt';field:TelegramPrompt}
 | {kind:'qr';text:string;expiresAt:number}
 | {kind:'scanned'}
 | {kind:'unsupported'};
export function parseWirecatTelegramEvent(line:string):TelegramEvent|undefined{
 if(line.length>65536)return;
 try{
  const event=JSON.parse(line);
  if(!event||typeof event!=='object')return;
  if(event.event==='needs'){
   if(event.field==='phone'||event.field==='code'||event.field==='password')return {kind:'prompt',field:event.field};
   return {kind:'unsupported'};
  }
  if(event.event==='open_url')return {kind:'unsupported'};
  if(event.event==='qr'){
   const text=event.qr?.text, expiry=event.qr?.expires_at;
   const expiresAt=typeof expiry==='number'?(expiry<1e12?expiry*1000:expiry):Date.parse(expiry);
   if(typeof text==='string'&&text.length>0&&text.length<=16000&&Number.isFinite(expiresAt)&&expiresAt>Date.now()&&!/[\x00-\x09\x0b-\x1f\x7f]/.test(text))return {kind:'qr',text,expiresAt};
  }
  if(event.event==='progress'&&(event.step==='scanned'||event.phase==='scanned'||event.field==='scanned'))return {kind:'scanned'};
 }catch{/* Human diagnostics and untrusted text are never exposed. */}
}
export function validWirecatAnswer(field:TelegramPrompt,answer:unknown):answer is string{
 if(typeof answer!=='string'||!answer||answer.length>512||/[\r\n\x00]/.test(answer))return false;
 if(field==='phone')return /^\+?[0-9]{7,16}$/.test(answer);
 if(field==='code')return /^[a-z0-9]{3,32}$/i.test(answer);
 return true;
}
export function wirecatNodeSupported(version:string):boolean{
 const m=/^v?(\d+)\.(\d+)\./.exec(version);return !!m&&(Number(m[1])>=24||(Number(m[1])===22&&Number(m[2])>=19));
}

// Upstream errors may contain private account details. Only fixed, known categories leave the worker.
export function wirecatErrorCategory(line:string):string|undefined {
 if(line.length>65536)return;
 try{
  const err=JSON.parse(line)?.error;
  if(!err||typeof err!=='object')return;
  const code=err.code;
  if(typeof code==='string'&&['rate_limited','authentication_error','provider_error','invalid_response','validation_error','permission_error','network_error','timeout','configuration_error'].includes(code))return code;
  // Some releases use numeric codes and dotted reasons. Match only the known category, never echo raw data.
  const reason=typeof err.reason==='string'?err.reason:'';
  if(/(?:^|[._])(?:rate_limited|flood_wait)(?:$|[._])/.test(reason))return 'rate_limited';
  if(/(?:^|[._])(?:authentication_error|invalid_code|code_expired)(?:$|[._])/.test(reason))return 'authentication_error';
  return 'provider_error';
 }catch{return;}
}
