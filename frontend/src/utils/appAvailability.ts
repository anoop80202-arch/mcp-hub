import type {Server} from '../types/index.js';
export interface LocalApp {
 id:string;title:string;catalogIds:string[];setupRoute:string;serverNames:string[];note:string;presence:'detected'|'not_detected'|'unknown';
}
export interface LocalAppInventory {platform:string;complete:boolean;checkedAt:string;apps:LocalApp[]}
export function appForCatalog(apps:LocalApp[],catalogId:string){return apps.find(app=>app.catalogIds.includes(catalogId));}
export function serverForApp(app:LocalApp|undefined,servers:Server[]){return app?servers.find(s=>app.serverNames.includes(s.name)):undefined;}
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
