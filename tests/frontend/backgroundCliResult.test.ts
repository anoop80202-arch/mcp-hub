import {backgroundCliResult} from '../../frontend/src/utils/backgroundCliResult.js';
test('reports connection only after runtime confirms it',()=>{
  expect(backgroundCliResult({status:'connecting'}).title).toBe('Starting in background');
  expect(backgroundCliResult({status:'connected',tools:[{},{}]}).detail).toContain('2 tools discovered');
});
test('failed on-demand launch is not sleeping',()=>{
  expect(backgroundCliResult({status:'disconnected',config:{startOnDemand:true},error:'spawn uvx ENOENT'}).title).toBe('Setup required');
  expect(backgroundCliResult({status:'disconnected',config:{startOnDemand:true}}).title).toBe('On demand');
});
test('never echoes potentially sensitive error content',()=>{
  const result=backgroundCliResult({status:'disconnected',error:'401 invalid token: private-token'});
  expect(result.title).toBe('Authentication required');
  expect(JSON.stringify(result)).not.toContain('private-token');
  expect(backgroundCliResult({status:'disconnected',enabled:false}).title).toBe('Stopped');
});
