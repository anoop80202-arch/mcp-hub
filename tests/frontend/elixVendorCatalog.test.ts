import { findVendors, vendorCatalog } from '../../frontend/src/utils/elixVendorCatalog';
import { knownPublisher, marketPublisher } from '../../frontend/src/utils/elixPublisher';
test('company identity is not inferred from name, flag, or lookalike',()=>{
  expect(knownPublisher('io.github.github/github-mcp-server')).toBe('official');
  expect(knownPublisher('io.github.lharries/whatsapp-mcp')).toBe('third-party');
  expect(marketPublisher({name:'github-mcp',author:{name:'unknown'},is_official:true})).toBe('unverified');
  expect(knownPublisher('github/github-mcp-server-fork')).toBe('unverified');
});
test('reviewed companies remain searchable without live registry',()=>{
  expect(findVendors('google gmail').map(v=>v.id)).toContain('google-workspace');
  expect(findVendors('notion')[0].config?.url).toBe('https://mcp.notion.com/mcp');
  expect(new Set(vendorCatalog.map(v=>v.id)).size).toBe(vendorCatalog.length);
  expect(vendorCatalog.every(v=>v.docs.startsWith('https://'))).toBe(true);
});

test('MongoDB uses the official package and defaults to a local read-only connection',()=>{
 const entry=vendorCatalog.find(v=>v.id==='vendor-mongodb');
 expect(entry?.config?.command).toBe('npx');
 expect(entry?.config?.args).toEqual(['-y','mongodb-mcp-server@latest','--readOnly']);
 expect(entry?.config?.env?.MDB_MCP_CONNECTION_STRING).toBe('mongodb://127.0.0.1:27017');
});
