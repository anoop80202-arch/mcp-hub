import type {Request,Response} from 'express';
import {isLocalDesktopRequest} from '../utils/localDesktop.js';
import {getInstalledAppInventory} from '../services/installedApps.js';
export async function installedApps(req:Request,res:Response):Promise<void>{
 res.set('Cache-Control','no-store');
 if(!isLocalDesktopRequest(req)){res.status(403).json({success:false,message:'App detection is available only in local desktop mode.'});return;}
 try{res.json({success:true,data:await getInstalledAppInventory()});}
 catch{res.status(500).json({success:false,message:'Local app detection unavailable.'});}
}
