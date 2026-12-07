import {officialProbeEndpoints,probeOfficialServer} from '../src/services/mcpVerification.ts';
const ids=Object.keys(officialProbeEndpoints),results=[];
for(let i=0;i<ids.length;i+=3){
 const batch=await Promise.all(ids.slice(i,i+3).map(async id=>({id,...await probeOfficialServer(id)})));
 results.push(...batch);
}
console.log('ELIX_PUBLIC_MCP_CHECKS='+JSON.stringify(results));
console.log('Anonymous protocol checks only; no account login, package execution or tools/call.');
