import {isLegacyReddit,redditSessionRequest,scopedRedditSession,safeComposioUrl} from '../../src/services/redditComposioProtocol.js';
test('legacy removal never targets an unrelated or replacement server',()=>{
 expect(isLegacyReddit({name:'reddit',command:'npx',args:['-y','reddit-mcp-server@2.0.3']})).toBe(true);
 expect(isLegacyReddit({name:'other',command:'npx',args:['-y','reddit-mcp-server@2.0.3']})).toBe(false);
 expect(isLegacyReddit({name:'reddit',command:'npx',args:['-y','other']})).toBe(false);
});
test('session is restricted to Reddit and has no workbench or connection management',()=>{
 const body=redditSessionRequest('elix-test');
 expect(body.toolkits).toEqual({enable:['reddit']});
 expect(body.workbench.enable).toBe(false);
 expect(body.manage_connections.enable).toBe(false);
 const valid={session_id:'trs_test',mcp:{url:'https://app.composio.dev/tool_router/v3/trs_test/mcp'},config:{user_id:'elix-test',toolkits:{enabled:['reddit']},workbench:{enable:false},manage_connections:{enabled:false}}};
 expect(scopedRedditSession(valid,'elix-test')?.id).toBe('trs_test');
 expect(scopedRedditSession({...valid,config:{...valid.config,toolkits:{enabled:['reddit','gmail']}}},'elix-test')).toBeUndefined();
 expect(scopedRedditSession(valid,'elix-other')).toBeUndefined();
 expect(safeComposioUrl('https://app.composio.dev.evil.test/link/a','link')).toBeUndefined();
 expect(safeComposioUrl('https://connect.composio.dev/mcp','mcp','trs_test')).toBeUndefined();
});
