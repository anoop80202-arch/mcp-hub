import {getCuratedMcpPage,buildOnlineSearchUrls,searchOnlineMcp} from '../../src/services/curatedMcpCatalog.js';
test('bounded catalog returns exactly one page and honest counts',()=>{
 const data=getCuratedMcpPage({});
 expect(data.items).toHaveLength(24);
 expect(data.communityCount).toBe(7288);
 expect(data.officialCount).toBeGreaterThanOrEqual(100);
 expect(data.officialCount).toBeLessThanOrEqual(150);
 expect(data.total).toBe(data.communityCount+data.officialCount);
 expect(getCuratedMcpPage({publisher:'official'}).items.every(x=>x.publisher==='official')).toBe(true);
 expect(getCuratedMcpPage({publisher:'community'}).items.every(x=>x.publisher!=='official')).toBe(true);
});
test('company search and local paging',()=>{
 const adobe=getCuratedMcpPage({query:'adobe',publisher:'official'});
 expect(adobe.items.some(x=>x.title==='Adobe Workfront')).toBe(true);
 const a=getCuratedMcpPage({publisher:'community',page:1}),b=getCuratedMcpPage({publisher:'community',page:2});
 expect(a.items.some(x=>b.items.some(y=>x.id===y.id))).toBe(false);
});
test('no online requests when the query is empty or cleared',async()=>{
 const spy=jest.spyOn(globalThis,'fetch');
 try{expect(buildOnlineSearchUrls('')).toBeUndefined();await expect(searchOnlineMcp(' ')).resolves.toEqual({items:[],unavailable:[]});expect(spy).not.toHaveBeenCalled();}finally{spy.mockRestore();}
});
test('targeted queries are bounded to one page at each source',()=>{
 const urls=buildOnlineSearchUrls('notion')!;
 expect(new URL(urls.registry).searchParams.get('search')).toBe('notion');
 expect(new URL(urls.registry).searchParams.get('limit')).toBe('24');
 expect(new URL(urls.github).searchParams.get('per_page')).toBe('24');
});
