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


import {priorityCommunityIntegrations,priorityForCatalog,priorityServer,deferredCommunityApps} from '../../frontend/src/utils/priorityCommunityIntegrations';
test('eligible presets are pinned, keyless, private and omit excluded or hosted-service apps',()=>{
 expect(priorityCommunityIntegrations.map(x=>x.id)).toEqual(['reddit','steam']);
 for(const app of priorityCommunityIntegrations){
  expect(app.config).toMatchObject({type:'stdio',command:'npx',visibility:'private',env:{npm_config_ignore_scripts:'true'}});
  expect(app.config.args?.[1]).toMatch(/@\d+\.\d+\.\d+$/);
  expect(app.config.url).toBeUndefined();
  expect(app.config.headers).toBeUndefined();
  expect(app.expectedTools.length).toBeGreaterThan(0);
 }
 expect(priorityCommunityIntegrations[0].config.tools?.create_post?.enabled).toBe(false);
 expect(priorityCommunityIntegrations[1].config.tools?.get_owned_games?.enabled).toBe(false);
 expect(priorityForCatalog({id:'github:https://github.com/Grinv/steam-games-mcp'} )?.id).toBe('steam');
 expect(priorityForCatalog({id:'github:https://github.com/other/steam-games-mcp'})).toBeUndefined();
 expect(priorityForCatalog({id:'github:https://github.com/artemchuikin/youtube-mcp'})).toBeUndefined();
 expect(deferredCommunityApps.map(x=>x.title)).toContain('Discord');
});
test('an existing exact connector is managed rather than duplicated',()=>{
 const app=priorityCommunityIntegrations[0];
 const server={name:'my-reddit',status:'connected' as const,config:{...app.config}};
 expect(priorityServer(app,[server])).toBe(server);
 expect(priorityServer(app,[{name:'unrelated',status:'connected' as const,config:{type:'stdio',command:'node',args:['unrelated.js']}}])).toBeUndefined();
});
