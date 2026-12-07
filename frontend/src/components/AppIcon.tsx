import {useState} from 'react';
import {resolveAppIcon,safePublisherIcon} from '@/utils/appIcons';
import {getBasePath} from '@/utils/runtime';

interface Props {name:string;identity?:string;vendorId?:string;publisherIcon?:string;size?:number}
export default function AppIcon({name,identity,vendorId,publisherIcon,size=32}:Props){
  const [failed,setFailed]=useState<string[]>([]);
  const brand=resolveAppIcon(name,identity,vendorId);
  const base=getBasePath().replace(/\/$/,'');
  const src=[brand?base+'/app-icons/'+brand+'.svg':undefined,safePublisherIcon(publisherIcon)].find(x=>x&&!failed.includes(x));
  const initial=name.trim().slice(0,1).toUpperCase()||'?';
  return <span aria-hidden="true" className="inline-flex shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[var(--hub-line)]" style={{width:size,height:size,background:'#fff'}}>
    {src?<img src={src} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={()=>setFailed(old=>[...old,src])} style={{width:'70%',height:'70%',objectFit:'contain'}}/>:<span className="hub-mono" style={{fontSize:Math.max(12,size*.43),color:'#64748b'}}>{initial}</span>}
  </span>;
}
