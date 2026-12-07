import {appForCatalog,integrationAction,integrationStatus,serverForApp,type LocalApp} from '../../frontend/src/utils/appAvailability';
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
