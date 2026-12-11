import test from 'node:test';
import assert from 'node:assert/strict';
import {getCuratedMcpPage,buildOnlineSearchUrls,searchOnlineMcp} from '../src/services/curatedMcpCatalog.ts';
test('bounded catalog returns one page with actual local counts',()=>{
 const data=getCuratedMcpPage({});
 assert.equal(data.items.length,24);
 assert.equal(data.items.filter(row=>row.publisher==='official').length,12);
 assert.equal(data.items.filter(row=>row.publisher!=='official').length,12);
 assert.ok(data.communityCount>0&&data.communityCount<=7288);
 assert.ok(data.officialCount>=100&&data.officialCount<=150);
 assert.equal(data.total,data.communityCount+data.officialCount);
 assert.ok(getCuratedMcpPage({publisher:'official'}).items.every(x=>x.publisher==='official'));
 assert.ok(getCuratedMcpPage({publisher:'community'}).items.every(x=>x.publisher!=='official'));
});
test('company search and local paging',()=>{
 const adobe=getCuratedMcpPage({query:'adobe',publisher:'official'});
 assert.ok(adobe.items.some(x=>x.title==='Adobe Workfront'));
 const a=getCuratedMcpPage({publisher:'community',page:1}),b=getCuratedMcpPage({publisher:'community',page:2});
 assert.ok(!a.items.some(x=>b.items.some(y=>x.id===y.id)));
});
test('local browsing and empty search never request the network',async t=>{
 const spy=t.mock.method(globalThis,'fetch',()=>{throw new Error('Unexpected fetch');});
 getCuratedMcpPage({});
 assert.equal(buildOnlineSearchUrls(''),undefined);
 assert.deepEqual(await searchOnlineMcp(' '),{items:[],unavailable:[]});
 assert.equal(spy.mock.callCount(),0);
});
test('targeted online search makes at most two bounded requests and caches results',async t=>{
 const calls=[];
 const mock=t.mock.method(globalThis,'fetch',async url=>{
   calls.push(String(url));
   return new Response(JSON.stringify(String(url).includes('registry.modelcontextprotocol.io')?{servers:[],metadata:{nextCursor:'must-not-fetch'}}:{items:[]}),{status:200});
 });
 const urls=buildOnlineSearchUrls('notion');
 assert.equal(new URL(urls.registry).searchParams.get('search'),'notion');
 assert.equal(new URL(urls.registry).searchParams.get('limit'),'24');
 assert.equal(new URL(urls.github).searchParams.get('per_page'),'24');
 await searchOnlineMcp('notion');await searchOnlineMcp('notion');
 assert.equal(mock.mock.callCount(),2);
});

test('Reddit catalog has exactly one selected managed entry and no duplicate online discovery',async t=>{
 const spy=t.mock.method(globalThis,'fetch',()=>{throw Error('Unexpected fetch');});
 const found=getCuratedMcpPage({query:'reddit',publisher:'community'});
 assert.equal(found.total,1);
 assert.equal(found.items[0].id,'managed:reddit');
 assert.deepEqual((await searchOnlineMcp('reddit')).items.map(r=>r.id),['managed:reddit']);
 assert.equal(spy.mock.callCount(),0);
});
