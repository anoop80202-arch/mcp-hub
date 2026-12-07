import {matchInstalledApps} from '../../src/services/installedApps.js';
const input=(displayNames:string[]=[],packages:string[]=[],services:string[]=[],complete=true)=>({displayNames,packages,services,complete});
const states=(...args:Parameters<typeof input>)=>Object.fromEntries(matchInstalledApps(input(...args)).map(a=>[a.id,a.presence]));
test('matches exact product identities from registry, Store and services',()=>{
 expect(states(['MongoDB 8.0.1 2008R2Plus SSL (64 bit)','Blender 4.3','Microsoft Visual Studio Code (User)'],['5319275A.WhatsAppDesktop'],['com.docker.service'])).toMatchObject({mongodb:'detected',blender:'detected',vscode:'detected',whatsapp:'detected',docker:'detected'});
});
test('Compass is not the MongoDB database, and unrelated app names do not match',()=>{
 expect(states(['MongoDB Compass','Blender MCP Helper','Notion Calendar','Notionish'])).toMatchObject({mongodb:'not_detected',notion:'not_detected',blender:'not_detected'});
});
test('services can identify a manually installed database; partial scan does not claim absence',()=>{
 expect(states([],[],['MongoDB'],false)).toMatchObject({mongodb:'detected',blender:'unknown'});
});
test('only mapped products and no raw inventory are returned',()=>{
 const apps=matchInstalledApps(input(['Private unrelated app']));
 expect(JSON.stringify(apps)).not.toContain('Private unrelated app');
 expect(new Set(apps.map(x=>x.id)).size).toBe(apps.length);
 expect(apps.every(a=>a.setupRoute.startsWith('/market'))).toBe(true);
});
