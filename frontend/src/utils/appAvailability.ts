import type {Server} from '../types/index.js';
export interface ConnectorPlan {
 recipeVersion:1;
 kind:'official-remote'|'managed-bridge'|'review-required';
 authorization:'oauth'|'qr'|'provider-specific';
 description:string;
 serverName?:string;
 endpoint?:string;
 setupRoute?:string;
}
export interface LocalApp {
 id:string;title:string;catalogIds:string[];setupRoute:string;serverNames:string[];note:string;presence:'detected'|'not_detected'|'unknown';connector?:ConnectorPlan;
}
export interface LocalAppInventory {platform:string;complete:boolean;checkedAt:string;apps:LocalApp[]}
export function appForCatalog(apps:LocalApp[],catalogId:string){return apps.find(app=>app.catalogIds.includes(catalogId));}
export function serverForApp(app:LocalApp|undefined,servers:Server[]){return app?servers.find(s=>app.serverNames.includes(s.name)):undefined;}
// Match the specific integration, not another MCP server for the same app.
export function serverForCatalog(row:{id:string;vendorId?:string;endpoint?:string},servers:Server[]){
 const name=row.vendorId||(row.id.startsWith('mcpm:')?row.id.slice(5):row.id==='github:https://github.com/lharries/whatsapp-mcp'?'whatsapp':undefined);
 return servers.find(s=>(!!name&&s.name===name)||(!!row.endpoint&&s.config?.url===row.endpoint));
}
export function aiConnectionReady(server?:Server):boolean{
 return !!server&&server.enabled!==false&&server.status==='connected'&&!!server.tools?.some(t=>t.enabled!==false);
}
export function integrationAction(app?:LocalApp,server?:Server):'Manage'|'Set up'|'View'{
 if(server)return 'Manage';
 return app?.presence==='detected'?'Set up':'View';
}
export function integrationStatus(server:Server|undefined):string{
 if(!server)return 'Not connected';
 if(server.enabled===false)return 'Disabled · AI access off';
 if(server.status==='oauth_required')return 'Authorization required';
 if(server.status==='connecting')return 'Connecting…';
 if(server.status!=='connected')return 'Connection unavailable';
 const enabled=(server.tools||[]).filter(t=>t.enabled!==false).length;
 return enabled?enabled+' enabled tools · available through MCP Hub':'Connected · no enabled tools';
}
