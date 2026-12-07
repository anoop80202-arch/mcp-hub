import {useEffect,useState} from 'react';
import {resolveAppIcon,safePublisherIcon} from '@/utils/appIcons';
import {readRepositoryIcon} from '@/utils/repositoryIcon';
import {getBasePath} from '@/utils/runtime';

interface Props {name:string;identity?:string;vendorId?:string;publisherIcon?:string;repository?:string;size?:number}
export default function AppIcon({name,identity,vendorId,publisherIcon,repository,size=32}:Props){
  const [failed,setFailed]=useState<string[]>([]);
  const [discovered,setDiscovered]=useState<{repo:string;icon?:string}>();
  const declared=safePublisherIcon(publisherIcon);
  useEffect(()=>{
    if(!repository||(declared&&!failed.includes(declared)))return;
    let alive=true;
    void readRepositoryIcon(repository).then(icon=>{if(alive)setDiscovered({repo:repository,icon});});
    return()=>{alive=false;};
  },[repository,declared,failed]);
  const brand=resolveAppIcon(name,identity,vendorId);
  const base=getBasePath().replace(/\/$/,'');
  const repoIcon=discovered?.repo===repository?safePublisherIcon(discovered?.icon):undefined;
  const candidates=[{url:declared,kind:'Publisher-provided icon'},{url:repoIcon,kind:'Repository-declared icon'},{url:brand?base+'/app-icons/'+brand+'.svg':undefined,kind:'Associated app logo'}];
  const match=candidates.find(x=>x.url&&!failed.includes(x.url));
  const src=match?.url;
  const initial=name.trim().slice(0,1).toUpperCase()||'?';
  return <span aria-hidden="true" title={match?.kind||'No published icon found'} className="inline-flex shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[var(--hub-line)]" style={{width:size,height:size,background:'#fff'}}>
    {src?<img src={src} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={()=>setFailed(old=>[...old,src])} style={{width:'70%',height:'70%',objectFit:'contain'}}/>:<span className="hub-mono" style={{fontSize:Math.max(12,size*.43),color:'#64748b'}}>{initial}</span>}
  </span>;
}
