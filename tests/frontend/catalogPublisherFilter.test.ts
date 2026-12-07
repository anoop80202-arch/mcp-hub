import {collectCatalogPages,paginatePublisher,readPublisherFilter} from '../../frontend/src/utils/catalogPublisherFilter';
import type {Publisher} from '../../frontend/src/utils/elixPublisher';
const rows=[{id:'1',kind:'unverified'},{id:'2',kind:'unverified'},{id:'3',kind:'official'},{id:'4',kind:'third-party'}] as {id:string;kind:Publisher}[];
test('publisher filter runs before pagination and counts only matching items',()=>{
 const official=paginatePublisher(rows,'official',x=>x.kind,1,2);
 expect(official.items.map(x=>x.id)).toEqual(['3']);
 expect(official.total).toBe(1);
 expect(paginatePublisher(rows,'third-party',x=>x.kind,99,2).page).toBe(1);
 expect(readPublisherFilter('fake')).toBe('all');
});
test('loads matches on subsequent upstream pages',async()=>{
 const items=await collectCatalogPages(async p=>({page:p,pageSize:2,total:4,items:rows.slice((p-1)*2,p*2)}),x=>x.id);
 expect(paginatePublisher(items,'official',x=>x.kind,1,2).total).toBe(1);
 expect(paginatePublisher(items,'third-party',x=>x.kind,1,2).items[0].id).toBe('4');
});
test('incomplete or inconsistent upstream results do not masquerade as empty results',async()=>{
 await expect(collectCatalogPages(async p=>({page:p,pageSize:2,total:4,items:p===1?rows.slice(0,2):[]}),x=>x.id)).rejects.toThrow('Incomplete');
 await expect(collectCatalogPages(async p=>({page:p,pageSize:2,total:4,items:rows.slice(0,2)}),x=>x.id)).rejects.toThrow('duplicate');
});
