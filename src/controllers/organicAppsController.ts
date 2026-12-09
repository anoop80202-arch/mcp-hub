import type {Request,Response} from 'express';
import {isLocalDesktopRequest} from '../utils/localDesktop.js';
import {listOrganicApps,runOrganicTool} from '../services/organicApps.js';
function localOnly(req:Request,res:Response):boolean{
 res.set('Cache-Control','no-store');
 if(isLocalDesktopRequest(req))return true;
 res.status(403).json({success:false,message:'Organic Apps require local desktop mode.'});return false;
}
export function organicApps(req:Request,res:Response):void{
 if(localOnly(req,res))res.json({success:true,data:listOrganicApps()});
}
export function executeOrganicApp(req:Request,res:Response):void{
 if(!localOnly(req,res))return;
 try{res.json({success:true,data:{output:runOrganicTool(req.params.id,req.body?.input)}});}
 catch(error){res.status(400).json({success:false,message:error instanceof Error?error.message:'Invalid input.'});}
}
