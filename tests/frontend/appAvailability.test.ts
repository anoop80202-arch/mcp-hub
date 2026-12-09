import {appForCatalog,integrationAction,integrationStatus,serverForApp,serverForCatalog,aiConnectionReady,type LocalApp} from '../../frontend/src/utils/appAvailability';
const app:LocalApp={id:'mongodb',title:'MongoDB',catalogIds:['official:vendor-mongodb'],setupRoute:'/market?tab=official&q=vendor-mongodb',serverNames:['vendor-mongodb'],note:'',presence:'detected'};
test('detected apps get setup; absent and unknown apps get view',()=>{
 expect(integrationAction(app)).toBe('Set up');
 expect(integrationAction({...app,presence:'not_detected'})).toBe('View');
 expect(integrationAction({...app,presence:'unknown'})).toBe('View');
 expect(integrationAction()).toBe('View');
 expect(appForCatalog([app],'official:vendor-mongodb')).toBe(app);
 expect(appForCatalog([app],'github:unrelated-mongodb')).toBeUndefined();
});
test('configured integration remains manageable independent of app presence',()=>{
 const s={name:'vendor-mongodb',status:'connected' as const,tools:[]};
 expect(serverForApp(app,[s])).toBe(s);
 expect(integrationAction({...app,presence:'not_detected'},s)).toBe('Manage');
 expect(integrationStatus(s)).toBe('Connected · no enabled tools');
 expect(integrationStatus({...s,enabled:false})).toBe('Disabled · AI access off');
 expect(integrationStatus(undefined)).toBe('Not connected');
});

test('AI handoff requires enabled live tools; related integrations do not masquerade as each other',()=>{
 const server={name:'obsidian-mcp',status:'connected' as const,tools:[{name:'read',description:'Read',inputSchema:{type:'object'}}]};
 expect(aiConnectionReady(server)).toBe(true);
 expect(aiConnectionReady({...server,enabled:false})).toBe(false);
 expect(aiConnectionReady({...server,tools:[]})).toBe(false);
 expect(aiConnectionReady({...server,status:'oauth_required'})).toBe(false);
 expect(serverForCatalog({id:'mcpm:obsidian-markdown-notes'},[server])).toBeUndefined();
 expect(serverForCatalog({id:'mcpm:obsidian-mcp'},[server])).toBe(server);
});

import {isManagedYouTube,priorityCommunityIntegrations,YOUTUBE_MCP_ENDPOINT,YOUTUBE_MCP_ID} from '../../frontend/src/utils/priorityCommunityIntegrations';
test('exact reviewed YouTube preset uses hosted OAuth discovery and no API-key input',()=>{
 expect(isManagedYouTube({id:'github:https://github.com/artemchuikin/youtube-mcp'})).toBe(true);
 expect(isManagedYouTube({id:'github:https://github.com/other/youtube-mcp'})).toBe(false);
 expect(isManagedYouTube({id:'remote',endpoint:YOUTUBE_MCP_ENDPOINT})).toBe(true);
 const preset=priorityCommunityIntegrations.find(x=>x.id===YOUTUBE_MCP_ID)!;
 expect(preset.config).toMatchObject({type:'streamable-http',url:YOUTUBE_MCP_ENDPOINT,visibility:'private',tools:{submit_transcripts_job:{enabled:false},cancel_transcripts_job:{enabled:false}}});
 expect(preset.config.headers).toBeUndefined();expect(preset.config.command).toBeUndefined();
});
