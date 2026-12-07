import type { RegistryPackage, RegistryPackageArgument, RegistryRemote, ServerConfig } from '../types/index.js';
export function getRegistryCommand(pkg:RegistryPackage): string|undefined {
  if(pkg.transport?.type && pkg.transport.type!=='stdio')return;
  switch(pkg.registryType.toLowerCase()){
    case 'npm':case 'node':return 'npx';
    case 'pypi':case 'python':return 'uvx';
    case 'oci':return 'docker';
    default:return;
  }
}
function formatArgs(values:RegistryPackageArgument[]=[]):string[]{
  return values.flatMap(a=>{
    const value=a.value??a.default;
    if(value===undefined&&!a.isRequired)return [];
    const placeholder=value??'${'+(a.name||a.valueHint||'REQUIRED_VALUE').replace(/[^a-zA-Z0-9_]/g,'_').toUpperCase()+'}';
    if(a.type==='positional'||!a.name)return [placeholder];
    const name=a.name.startsWith('-')?a.name:'--'+a.name;
    return placeholder===''?[name]:[name,placeholder];
  });
}
export function registryPackageArgs(pkg:RegistryPackage): string[]{
  const cmd=getRegistryCommand(pkg);
  if(!cmd)return [];
  const runtime=formatArgs(pkg.runtimeArguments);
  const args=formatArgs(pkg.packageArguments);
  const id=pkg.identifier;
  if(cmd==='npx')return ['-y',...runtime,id+(pkg.version?'@'+pkg.version:''),...args];
  if(cmd==='uvx')return [...runtime,id+(pkg.version?'=='+pkg.version:''),...args];
  const env=(pkg.environmentVariables||[]).flatMap(v=>['-e',v.name]);
  const image=pkg.version?(pkg.version.startsWith('sha256:')?id+'@'+pkg.version:id+':'+pkg.version):id;
  return ['run','-i','--rm',...env,...runtime,image,...args];
}
export function supportedRemote(remote:RegistryRemote):boolean{
  if(!['sse','streamable-http'].includes(remote.type))return false;
  try{const u=new URL(remote.url);return ['http:','https:'].includes(u.protocol)&&!u.username&&!u.password&&!u.hash;}catch{return false;}
}
function hasValue(value:string|undefined):boolean{
  return !!value?.trim()&&!/\$\{[^}]+\}|\{\{[^}]+\}\}/.test(value);
}
export function validateRegistryInstall(option:RegistryPackage|RegistryRemote,config:ServerConfig):string|undefined{
  if('identifier' in option){
    if(!getRegistryCommand(option))return 'This package transport or runtime needs manual setup.';
    for(const entry of option.environmentVariables||[]){
      if(entry.isRequired&&!hasValue(config.env?.[entry.name]))return 'Required environment variable: '+entry.name;
    }
    if(config.args?.some(a=>/\$\{[^}]+\}|\{\{[^}]+\}\}/.test(a)))return 'Resolve the required argument placeholders before installing.';
  }else{
    if(!supportedRemote({...option,url:config.url||''}))return 'Enter a valid HTTP or HTTPS MCP endpoint with a supported transport.';
    for(const entry of option.headers||[]){
      if(entry.isRequired&&!Object.entries(config.headers||{}).some(([k,v])=>k.toLowerCase()===entry.name.toLowerCase()&&hasValue(v)))return 'Required request header: '+entry.name;
    }
    if(/[{}]/.test(config.url||''))return 'Replace URL template parameters before installing.';
  }
}
