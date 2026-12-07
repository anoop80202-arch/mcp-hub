import test from 'node:test';
import assert from 'node:assert/strict';
import {probeOfficialServer,initialCatalogCheck,classifyRuntimeState} from '../src/services/mcpVerification.ts';
test('real JSON-RPC sequence with no tool invocation',async()=>{
 const methods=[];
 const fetchMock=async(_url,init)=>{
  if(init.method==='DELETE')return new Response(null,{status:204});
  const p=JSON.parse(init.body);methods.push(p.method);
  if(p.method==='notifications/initialized')return new Response(null,{status:202});
  const result=p.method==='initialize'?{protocolVersion:'2025-06-18',serverInfo:{name:'fixture',version:'1'},capabilities:{tools:{}}}:{tools:[{name:'echo',inputSchema:{type:'object'}}]};
  return new Response(JSON.stringify({jsonrpc:'2.0',id:p.id,result}),{headers:{'Content-Type':'application/json','Mcp-Session-Id':'fixture'}});
 };
 const result=await probeOfficialServer('github',fetchMock);
 assert.equal(result.status,'verified');assert.equal(result.toolCount,1);
 assert.deepEqual(methods,['initialize','notifications/initialized','tools/list']);
});
test('401 means auth, network and access failure remain unavailable, unknown IDs never fetch',async()=>{
 assert.equal((await probeOfficialServer('notion',async()=>new Response(null,{status:401}))).status,'auth_required');
 assert.equal((await probeOfficialServer('notion',async()=>new Response(null,{status:403}))).status,'unavailable');
 assert.equal((await probeOfficialServer('notion',async()=>{throw Error('offline')})).status,'unavailable');
 assert.equal((await probeOfficialServer('unknown',async()=>{throw Error('unexpected request')})).status,'setup_required');
});
test('setup and untested are not proof of failure or success',()=>{
 assert.equal(initialCatalogCheck({source:'github'}).status,'setup_required');
 assert.equal(initialCatalogCheck({source:'remote',endpoint:'https://example.com/mcp'}).status,'untested');
 assert.equal(classifyRuntimeState({status:'oauth_required'}).status,'auth_required');
 assert.equal(classifyRuntimeState({status:'connected'}).status,'untested');
});
test('SSE JSON-RPC responses and empty lists are handled',async()=>{
 const out=await probeOfficialServer('notion',async(_url,init)=>{
  if(init.method==='DELETE')return new Response(null,{status:204});
  const p=JSON.parse(init.body);
  if(p.id===undefined)return new Response(null,{status:202});
  const result=p.method==='initialize'?{protocolVersion:'2025-06-18',serverInfo:{name:'fixture'},capabilities:{tools:{}}}:{tools:[]};
  return new Response('event: message\ndata: '+JSON.stringify({jsonrpc:'2.0',id:p.id,result})+'\n\n',{headers:{'Content-Type':'text/event-stream'}});
 });
 assert.equal(out.status,'setup_required');assert.equal(out.toolCount,0);
});

test('bundled cloud evidence has timestamps and does not masquerade as a configured check',async()=>{
 const {cachedOfficialCheck}=await import('../src/services/mcpVerification.ts');
 const check=cachedOfficialCheck('cloudflare-docs');
 if(check){assert.equal(check.scope,'cloud');assert.equal(check.status,'verified');assert.equal(check.toolCount,2);assert.ok(check.checkedAt);}
 assert.equal(cachedOfficialCheck('unknown'),undefined);
});
