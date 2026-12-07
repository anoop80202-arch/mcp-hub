import {createContext,useContext,useEffect,useRef,useState,type ReactNode} from 'react';
import {useAuth} from './AuthContext';
import {apiGet,type ApiResponse} from '@/utils/fetchInterceptor';
import type {LocalApp,LocalAppInventory} from '@/utils/appAvailability';
type Context={apps:LocalApp[];inventory?:LocalAppInventory;loading:boolean;error:string;newApps:LocalApp[];refresh:()=>void;dismiss:()=>void};
const defaults:Context={apps:[],loading:false,error:'',newApps:[],refresh:()=>{},dismiss:()=>{}};
const InstalledAppsContext=createContext(defaults);
export const useInstalledApps=()=>useContext(InstalledAppsContext);
export function InstalledAppsProvider({children}:{children:ReactNode}){
 const {localDesktopMode}=useAuth();
 const [inventory,setInventory]=useState<LocalAppInventory>();
 const [loading,setLoading]=useState(false);
 const [error,setError]=useState('');
 const [newApps,setNewApps]=useState<LocalApp[]>([]);
 const [retry,setRetry]=useState(0);
 const previous=useRef<Set<string>|undefined>(undefined);
 useEffect(()=>{
   if(!localDesktopMode){setInventory(undefined);setNewApps([]);previous.current=undefined;return;}
   const controller=new AbortController();
   let active=false;
   let timer:ReturnType<typeof setTimeout>;
   const scan=async()=>{
     if(controller.signal.aborted||active)return;
     if(document.visibilityState==='hidden'){timer=setTimeout(scan,30000);return;}
     active=true;setLoading(true);
     try{
       const r=await apiGet<ApiResponse<LocalAppInventory>>('/market/installed-apps',{signal:controller.signal});
       if(controller.signal.aborted)return;
       if(!r.success||!Array.isArray(r.data?.apps)){setError(r.message||'Local app detection unavailable.');return;}
       const next=r.data;
       const found=next.apps.filter(a=>a.presence==='detected');
       // Do not treat failure/partial absence as an uninstall or a newly installed app.
       if(previous.current){
         const additions=found.filter(a=>!previous.current!.has(a.id));
         if(additions.length)setNewApps(old=>[...new Map([...old,...additions].map(a=>[a.id,a])).values()]);
         previous.current=next.complete?new Set(found.map(a=>a.id)):new Set([...previous.current,...found.map(a=>a.id)]);
       }else if(next.complete)previous.current=new Set(found.map(a=>a.id));
       setInventory(next);setError('');
     }catch{if(!controller.signal.aborted)setError('Local app detection unavailable.');}
     finally{active=false;if(!controller.signal.aborted){setLoading(false);timer=setTimeout(scan,30000);}}
   };
   const visible=()=>{if(document.visibilityState==='visible'){clearTimeout(timer);void scan();}};
   void scan();document.addEventListener('visibilitychange',visible);
   return()=>{controller.abort();clearTimeout(timer);document.removeEventListener('visibilitychange',visible);};
 },[localDesktopMode,retry]);
 return <InstalledAppsContext.Provider value={{apps:inventory?.apps||[],inventory,loading,error,newApps,refresh:()=>setRetry(n=>n+1),dismiss:()=>setNewApps([])}}>{children}</InstalledAppsContext.Provider>;
}
