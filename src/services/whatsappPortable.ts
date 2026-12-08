import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import AdmZip from 'adm-zip';

export const WHATSAPP_PORTABLE_TAG='whatsapp-runtime-v1';
const repo='https://api.github.com/repos/anoop80202-arch/mcp-hub';
const filename='elix-whatsapp-windows-x64.zip';
const limit=180*1024*1024;

export async function preparePortableWhatsApp(root:string,signal:AbortSignal,progress:(message:string)=>void){
  if(process.platform!=='win32'||process.arch!=='x64')throw new Error('The ready-to-run WhatsApp package is currently available for x64 Windows only.');
  const destination=path.join(root,WHATSAPP_PORTABLE_TAG);
  const bridge=path.join(destination,'whatsapp-bridge','elix-whatsapp-bridge.exe');
  const python=path.join(destination,'python','python.exe');
  const entry=path.join(destination,'whatsapp-mcp-server','elix_entry.py');
  async function exists(file:string){try{await fs.access(file);return true;}catch{return false;}}
  if(await exists(bridge)&&await exists(python)&&await exists(entry)&&await exists(path.join(destination,'.elix-ready'))){
    return {bridge,python,entry};
  }
  if(await exists(destination))throw new Error('An incomplete WhatsApp runtime folder exists. Preserve the session and contact ELIX support.');
  progress('Checking the ready-to-run WhatsApp package. No system tools will be installed.');
  const requestSignal=AbortSignal.any([signal,AbortSignal.timeout(300000)]);
  const res=await fetch(repo+'/releases/tags/'+WHATSAPP_PORTABLE_TAG,{signal:requestSignal,headers:{'User-Agent':'ELIX-MCP-Hub','Accept':'application/vnd.github+json'}});
  if(res.status===404)throw new Error('The ready-to-run WhatsApp package is not published yet. Please retry once its build succeeds. No developer tools are required.');
  if(!res.ok)throw new Error('Could not check the WhatsApp package (HTTP '+res.status+').');
  const release=await res.json() as {tag_name?:string;draft?:boolean;assets?:{name:string;size:number;digest?:string;browser_download_url:string}[]};
  const asset=release.assets?.find(x=>x.name===filename);
  const expectedUrl='https://github.com/anoop80202-arch/mcp-hub/releases/download/'+WHATSAPP_PORTABLE_TAG+'/'+filename;
  if(release.tag_name!==WHATSAPP_PORTABLE_TAG||release.draft||!asset||asset.browser_download_url!==expectedUrl||!/^sha256:[0-9a-f]{64}$/.test(asset.digest||'')||!Number.isSafeInteger(asset.size)||asset.size<1||asset.size>limit)throw new Error('The published WhatsApp package or its integrity metadata is unavailable.');
  progress('Downloading the private WhatsApp runtime ('+Math.ceil(asset.size/1024/1024)+' MB).');
  const download=await fetch(expectedUrl,{signal:requestSignal});
  if(!download.ok||!download.body)throw new Error('WhatsApp package download failed.');
  const reader=download.body.getReader();
  const chunks:Buffer[]=[];let bytes=0;const hash=createHash('sha256');
  try{
    while(true){const next=await reader.read();if(next.done)break;bytes+=next.value.byteLength;if(bytes>asset.size||bytes>limit)throw new Error('Unexpected WhatsApp download size.');const chunk=Buffer.from(next.value);hash.update(chunk);chunks.push(chunk);}
  }finally{await reader.cancel().catch(()=>{});}
  if(bytes!==asset.size||'sha256:'+hash.digest('hex')!==asset.digest)throw new Error('WhatsApp package integrity check failed.');
  signal.throwIfAborted();
  progress('Preparing the private runtime in ELIX data. No administrator access is needed.');
  const tmp=await fs.mkdtemp(path.join(root,'whatsapp-runtime-download-'));
  try{
    const zip=new AdmZip(Buffer.concat(chunks));
    let unpacked=0;const seen=new Set<string>();
    for(const item of zip.getEntries()){
      const name=item.entryName.replace(/\\/g,'/').replace(/\/$/,'');
      const parts=name.split('/');
      if(!name||parts.some(p=>!p||p==='.'||p==='..'||/[<>:"|?*\x00-\x1f]/.test(p)||/[. ]$/.test(p)||/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(p))||seen.has(name.toLowerCase())||((item.header.attr>>>16)&0xf000)===0xa000)throw new Error('Unsafe path in WhatsApp package.');
      seen.add(name.toLowerCase());
      unpacked+=item.header.size;if(unpacked>700*1024*1024)throw new Error('WhatsApp package exceeds extraction limit.');
    }
    zip.extractAllTo(tmp,false);
    for(const file of ['whatsapp-bridge/elix-whatsapp-bridge.exe','python/python.exe','whatsapp-mcp-server/elix_entry.py'])await fs.access(path.join(tmp,file));
    signal.throwIfAborted();
    await fs.writeFile(path.join(tmp,'.elix-ready'),asset.digest!);
    await fs.rename(tmp,destination);
  }finally{await fs.rm(tmp,{recursive:true,force:true});}
  return {bridge,python,entry};
}
