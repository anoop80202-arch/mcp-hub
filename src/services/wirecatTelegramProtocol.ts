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
 if(typeof answer!=='string'||!answer||answer.length>512)return false;
 // The registration code is opaque provider text. Only the provider can verify it.
 // Trim surrounding whitespace; reject embedded line breaks and control characters.
 if(field==='code')return /^[\x21-\x7e]{1,128}$/.test(answer.trim());
 if(/[\r\n\x00]/.test(answer))return false;
 if(field==='phone')return /^\+[1-9][0-9]{6,14}$/.test(answer);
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

// Do not expose the raw upstream message: the web response could contain account
// identifiers, cookies, credentials, or arbitrary HTML. Map only fixed hints.
export function wirecatRegistrationHint(line:string):string|undefined{
 if(line.length>65536)return;
 try{
  const e=JSON.parse(line)?.error;
  if(!e||typeof e!=='object')return;
  const msg=typeof e.message==='string'?e.message:'';
  const reason=typeof e.reason==='string'?e.reason:'';
  if(e.code==='rate_limited'||/too many|flood.wait|retry after|rate.limit/i.test(msg+' '+reason))return 'REGISTRATION_RATE_LIMIT';
  if(!msg.startsWith('my.telegram.org:'))return;
  const answer=msg.slice('my.telegram.org:'.length).trim();
  if(/^(?:\(empty answer\)|empty response)$/i.test(answer))return 'REGISTRATION_EMPTY_RESPONSE';
  if(/(?:invalid|incorrect|wrong|unregistered|not registered)\s+(?:phone|number)|phone(?: number)?\s+(?:is\s+)?(?:invalid|incorrect|wrong|not registered)/i.test(answer))return 'REGISTRATION_PHONE_REJECTED';
  if(/^it answered with the page "/i.test(answer))return 'REGISTRATION_UNEXPECTED_PAGE';
  if(/\b(?:captcha|security check|access denied|forbidden|challenge)\b/i.test(answer))return 'REGISTRATION_ACCESS_RESTRICTED';
  if(/\b(?:service unavailable|temporarily unavailable|internal server error|bad gateway)\b/i.test(answer))return 'REGISTRATION_SERVICE_UNAVAILABLE';
  return 'REGISTRATION_UNRECOGNIZED_RESPONSE';
 }catch{return;}
}
export function wirecatRegistrationGuidance(hint:string|undefined):string{
 switch(hint){
  case 'REGISTRATION_RATE_LIMIT':return 'Telegram is limiting registration requests. Stop retrying until Telegram permits another attempt.';
  case 'REGISTRATION_PHONE_REJECTED':return 'Telegram rejected the phone number. Check the full international number including the + country code in the local app.';
  case 'REGISTRATION_EMPTY_RESPONSE':return 'Telegram returned an empty registration response. No QR or account was created. Do not repeatedly retry.';
  case 'REGISTRATION_UNEXPECTED_PAGE':return 'Telegram returned a web page instead of its expected registration response. The connector cannot complete this step automatically.';
  case 'REGISTRATION_ACCESS_RESTRICTED':return 'Telegram restricted or challenged the registration request. ELIX will not bypass that restriction.';
  case 'REGISTRATION_SERVICE_UNAVAILABLE':return 'Telegram registration service appears unavailable. Do not repeatedly retry.';
  default:return 'Telegram did not return the expected registration response. The exact cause is unknown. No QR was issued; do not repeatedly retry.';
 }
}

export function normalizeWirecatAnswer(field:TelegramPrompt,answer:unknown):string|undefined{
 if(!validWirecatAnswer(field,answer))return;
 return field==='code'?answer.trim():answer;
}
export type TelegramAnswerStatus='accepted'|'no_prompt'|'stale_prompt'|'invalid_answer'|'submission_failed';
export function checkWirecatPrompt(pending:{field?:TelegramPrompt;promptId?:string}|undefined,field:unknown,promptId:unknown,answer:unknown):{status:TelegramAnswerStatus;answer?:string}{
 if(!pending?.field||!pending.promptId)return {status:'no_prompt'};
 if(field!==pending.field||promptId!==pending.promptId)return {status:'stale_prompt'};
 const normalized=normalizeWirecatAnswer(pending.field,answer);
 return normalized===undefined?{status:'invalid_answer'}:{status:'accepted',answer:normalized};
}
