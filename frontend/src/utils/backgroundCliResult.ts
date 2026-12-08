// Shared result presentation for configured stdio integrations. This only
// interprets existing runtime state; never runs a catalog listing or exposes
// raw command arguments, environment variables or terminal output.
export interface BackgroundCliState {
  status: 'connected'|'connecting'|'disconnected'|'oauth_required';
  enabled?: boolean;
  error?: string|null;
  config?: {startOnDemand?:boolean};
  tools?: readonly unknown[];
}
export function backgroundCliResult(server:BackgroundCliState):{title:string;detail:string}{
  if(server.enabled===false)return {title:'Stopped',detail:'This integration is disabled.'};
  if(server.status==='oauth_required')return {title:'Authorization required',detail:'Complete the authorization step in ELIX.'};
  if(server.status==='connecting')return {title:'Starting in background',detail:'ELIX is launching the CLI and discovering MCP capabilities.'};
  if(server.status==='connected')return {title:'Connected',detail:'MCP connection established. '+(server.tools?.length??0)+' tools discovered.'};
  const error=server.error||'';
  if(error){
    if(/\bENOENT\b|command not found|not recognized as an internal or external command|no such file or directory|cannot find (?:the )?(?:file|executable|module)/i.test(error))return {title:'Setup required',detail:'A required runtime, executable or file is missing. Check the connection details.'};
    if(/\bEACCES\b|\bEPERM\b|permission denied|access is denied/i.test(error))return {title:'Permission required',detail:'The CLI could not access a required local resource.'};
    if(/\b401\b|\b403\b|unauthorized|authentication required|invalid (?:api )?key|invalid token/i.test(error))return {title:'Authentication required',detail:'Check the integration credentials or authorization.'};
    if(/\bETIMEDOUT\b|\bECONNREFUSED\b|\bENOTFOUND\b|timed out|timeout/i.test(error))return {title:'Connection failed',detail:'The CLI or its upstream service did not respond.'};
    return {title:'Startup failed',detail:'ELIX could not establish the MCP connection. Review the connection details and retry.'};
  }
  if(server.config?.startOnDemand)return {title:'On demand',detail:'ELIX starts this integration automatically when needed.'};
  return {title:'Not connected',detail:'No active MCP connection. Reload or enable the integration to retry.'};
}
