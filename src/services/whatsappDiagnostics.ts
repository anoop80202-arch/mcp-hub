// Interpret known bridge startup output; never expose raw stdout/stderr, QR
// payloads, message content, JIDs, URLs, tokens or arbitrary third-party text.
export function bridgeStartupDiagnostic(raw:string):string|undefined {
  const line=raw.replace(/\x1b\[[0-?]*[ -/]*[@-~]/g,'').trim();
  if(line.startsWith('ELIX_QR:'))return undefined;
  const stages:Record<string,string>={
    'ELIX_STAGE:session-db':'Opening the local linked-device database.',
    'ELIX_STAGE:device':'Loading the local device session.',
    'ELIX_STAGE:client':'Initializing the WhatsApp client.',
    'ELIX_STAGE:message-db':'Opening the local message database.',
    'ELIX_STAGE:databases-ready':'Local databases initialized.',
    'ELIX_STAGE:connecting':'Connecting to WhatsApp.',
    'ELIX_STAGE:qr-channel':'Opening the pairing-code channel.',
    'ELIX_STAGE:waiting-qr':'WhatsApp transport connected; waiting for a pairing code.',
    'ELIX_FAILURE:qr-channel':'Could not open the WhatsApp pairing-code channel.',
    'ELIX_FAILURE:qr-timeout':'QR scan timed out.',
    'ELIX_FAILURE:client-outdated':'WhatsApp rejected the client version as outdated.',
    'ELIX_FAILURE:multidevice':'WhatsApp rejected the linked-device pairing mode.',
    'ELIX_FAILURE:qr-event':'WhatsApp rejected or interrupted the pairing-code channel.',
  };
  if(Object.prototype.hasOwnProperty.call(stages,line))return stages[line];
  const msg=/^(?:\d{2}:\d{2}:\d{2}(?:\.\d+)?\s+\[(?:Client|Database|Client\/[^\]]+|Database\/[^\]]+)\s+(?:INFO|WARN|ERROR|DEBUG)\]\s+)?(.*)$/.exec(line)?.[1]||'';
  if(/^Starting WhatsApp client\.\.\.$/.test(msg))return 'WhatsApp client started.';
  if(/^Created new device$/.test(msg))return 'Created a new local device session.';
  if(/^Scan this QR code with your WhatsApp app:$/.test(msg))return 'Bridge is generating a pairing code.';
  if(/^Successfully connected and authenticated!$/.test(msg))return 'Device authentication succeeded.';
  if(/^Connected to WhatsApp$/.test(msg))return 'Connection to WhatsApp established.';
  if(/^Failed to create store directory:/.test(msg))return 'Could not create the local session directory (check write access).';
  if(/^Failed to connect to database:|^Failed to initialize message store:|^Failed to get device:/.test(msg)){
    if(/database is locked|SQLITE_BUSY/i.test(msg))return 'Local session database is locked by another process.';
    if(/unable to open database|access is denied|permission denied/i.test(msg))return 'Local session database cannot be opened (check write access).';
    if(/malformed|not a database/i.test(msg))return 'Local database may be damaged. Existing data has been preserved.';
    if(/CGO_ENABLED=0|requires cgo/i.test(msg))return 'Packaged SQLite runtime is incompatible.';
    return 'Could not initialize the local WhatsApp session database.';
  }
  if(/^Failed to create WhatsApp client/.test(msg))return 'Could not initialize the WhatsApp client.';
  if(/^Failed to connect:|^Failed to establish stable connection/.test(msg)){
    if(/certificate|x509|TLS/i.test(msg))return 'WhatsApp connection failed TLS certificate validation.';
    if(/no such host|lookup|DNS/i.test(msg))return 'WhatsApp connection failed DNS resolution.';
    if(/403|401|client outdated|version too old|upgrade/i.test(msg))return 'WhatsApp rejected this connection or client version.';
    if(/timeout|deadline exceeded/i.test(msg))return 'WhatsApp network connection timed out.';
    return 'WhatsApp network connection failed.';
  }
  if(/^Timeout waiting for QR code scan/.test(msg))return 'QR scan timed out.';
  if(/^panic:|^fatal error:/.test(msg))return 'Bridge encountered an internal runtime error.';
  return undefined;
}
export function bridgeExitDiagnostic(code:number|null,signal:string|null):string{
  if(signal)return 'Bridge terminated by signal '+signal+'.';
  if(code===null)return 'Bridge closed without an exit code.';
  const hex=(code>>>0).toString(16).padStart(8,'0').toUpperCase();
  const reason:Record<string,string>={
    C0000135:'A required Windows runtime DLL could not be loaded.',
    C000007B:'Windows rejected an incompatible executable or DLL.',
    C0000142:'Windows runtime initialization failed.',
    C0000005:'Windows reported an access violation.',
  };
  return 'Bridge exited (code '+code+(code!==0?', 0x'+hex:'')+').'+(reason[hex]?' '+reason[hex]:'');
}
