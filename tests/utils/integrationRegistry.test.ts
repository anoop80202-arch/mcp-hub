import { matchInstalledApps } from '../../src/services/installedApps.js';
import { buildDetectedAppSetup, connectorPlan } from '../../src/services/integrationRegistry.js';

const apps=matchInstalledApps({displayNames:['Notion','Figma','Telegram Desktop','WhatsApp'],packages:[],services:[],complete:true});

test('official recipe config is private, fixed and requires detection',()=>{
  expect(buildDetectedAppSetup(apps,'notion')).toEqual({
    name:'notion',config:{type:'streamable-http',url:'https://mcp.notion.com/mcp',
    documentationUrl:'https://developers.notion.com/guides/mcp/overview',
    visibility:'private',enabled:true,description:'ELIX installed-app connector (recipe v1)'}
  });
  expect(buildDetectedAppSetup(apps,'figma')?.config.url).toBe('https://mcp.figma.com/mcp');
  expect(buildDetectedAppSetup(apps.map(a=>({...a,presence:'unknown'})),'notion')).toBeUndefined();
  expect(buildDetectedAppSetup(apps,'__proto__')).toBeUndefined();
  expect(buildDetectedAppSetup(apps,'constructor')).toBeUndefined();
});
test('WhatsApp requires the existing managed bridge and Telegram is detected but not provisioned',()=>{
  const telegram=apps.find(a=>a.id==='telegram')!;
  expect(telegram.presence).toBe('detected');
  expect(connectorPlan(telegram).kind).toBe('review-required');
  expect(connectorPlan(apps.find(a=>a.id==='whatsapp')!)).toMatchObject({kind:'managed-bridge',authorization:'qr'});
  expect(buildDetectedAppSetup(apps,'whatsapp')).toBeUndefined();
  expect(buildDetectedAppSetup(apps,'telegram')).toBeUndefined();
});
