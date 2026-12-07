import {getRegistryCommand,registryPackageArgs,validateRegistryInstall,supportedRemote} from '../../frontend/src/utils/registryInstall';
test('registry version syntax is ecosystem-specific',()=>{
 expect(registryPackageArgs({registryType:'npm',identifier:'@scope/pkg',version:'1.2.3'})).toEqual(['-y','@scope/pkg@1.2.3']);
 expect(registryPackageArgs({registryType:'pypi',identifier:'pkg',version:'1.2.3'})).toEqual(['pkg==1.2.3']);
 expect(registryPackageArgs({registryType:'oci',identifier:'example/pkg',version:'1.2.3'})).toEqual(['run','-i','--rm','example/pkg:1.2.3']);
});
test('argument styles and unsupported runtimes',()=>{
 expect(registryPackageArgs({registryType:'npm',identifier:'pkg',packageArguments:[{type:'positional',name:'path',value:'/tmp'},{name:'--flag',type:'named',value:'yes'}]})).toEqual(['-y','pkg','/tmp','--flag','yes']);
 expect(getRegistryCommand({registryType:'unknown',identifier:'pkg'})).toBeUndefined();
 expect(getRegistryCommand({registryType:'npm',identifier:'pkg',transport:{type:'streamable-http'}})).toBeUndefined();
});
test('missing required secrets or arguments block installation',()=>{
 expect(validateRegistryInstall({registryType:'npm',identifier:'pkg',environmentVariables:[{name:'TOKEN',isRequired:true}]},{command:'npx'})).toContain('TOKEN');
 expect(validateRegistryInstall({type:'sse',url:'https://example.com/sse',headers:[{name:'Authorization',isRequired:true}]},{url:'https://example.com/sse',headers:{authorization:'Bearer token'}})).toBeUndefined();
 expect(supportedRemote({type:'unknown',url:'https://example.com'})).toBe(false);
});
