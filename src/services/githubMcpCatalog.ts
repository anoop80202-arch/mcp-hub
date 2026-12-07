export interface GithubMcpEntry {title:string;url:string;category:string}
const SOURCE='https://raw.githubusercontent.com/punkpeye/awesome-mcp-servers/main/README.md';
const MAX_BYTES=5*1024*1024;
let cache:{at:number;entries:GithubMcpEntry[]}|undefined;
let pending:Promise<GithubMcpEntry[]>|undefined;
export function parseGithubMcpCatalog(markdown:string):GithubMcpEntry[]{
  let inList=false,category='';
  const seen=new Map<string,GithubMcpEntry>();
  for(const line of markdown.split(/\r?\n/)){
    if(line.startsWith('## ')){inList=line.trim()==='## Server Implementations';category='';continue;}
    if(!inList)continue;
    if(line.startsWith('### ')){category=line.replace(/^.*?<\/a>/,'').trim();continue;}
    if(!category)continue;
    const m=line.match(/^\s*[-*]\s+\[([^\]]{1,200})\]\((https:\/\/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+(?:\/[^)\s?#]*)?)(?:[?#][^)\s]*)?\)/i);
    if(!m)continue;
    try{
      const parsed=new URL(m[2]);
      if(parsed.hostname!=='github.com'||parsed.protocol!=='https:')continue;
      const url=parsed.href.replace(/\/$/,'');
      const key=url.toLowerCase();
      if(!seen.has(key))seen.set(key,{title:m[1],url,category});
    }catch{}
  }
  return Array.from(seen.values());
}
export async function getGithubMcpCatalog():Promise<GithubMcpEntry[]>{
  if(cache&&Date.now()-cache.at<60*60*1000)return cache.entries;
  if(pending)return pending;
  pending=(async()=>{
    const response=await fetch(SOURCE,{signal:AbortSignal.timeout(20000),redirect:'error'});
    if(!response.ok)throw new Error('GitHub catalog unavailable');
    if(Number(response.headers.get('content-length')||0)>MAX_BYTES)throw new Error('GitHub catalog exceeds size limit');
    const reader=response.body?.getReader();if(!reader)throw new Error('GitHub catalog has no response body');
    const decoder=new TextDecoder();let bytes=0,markdown='';
    try{
      while(true){const part=await reader.read();if(part.done)break;bytes+=part.value.length;if(bytes>MAX_BYTES)throw new Error('GitHub catalog exceeds size limit');markdown+=decoder.decode(part.value,{stream:true});}
      markdown+=decoder.decode();
    }finally{await reader.cancel().catch(()=>{});}
    const entries=parseGithubMcpCatalog(markdown);
    if(entries.length<1000)throw new Error('GitHub catalog incomplete or format changed');
    cache={entries,at:Date.now()};return entries;
  })().finally(()=>{pending=undefined;});
  return pending;
}
