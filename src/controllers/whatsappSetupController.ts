import type { Request, Response, RequestHandler } from 'express';
import { isLocalDesktopRequest } from '../utils/localDesktop.js';
import { getWhatsAppSetupState, getWhatsAppConfig, startWhatsAppSetup, stopWhatsAppSetup } from '../services/whatsappSetup.js';

export const localWhatsAppOnly:RequestHandler=(req,res,next)=>{
  res.set('Cache-Control','no-store');
  if(!isLocalDesktopRequest(req)){res.status(403).json({success:false,message:'WhatsApp setup is available only in ELIX local desktop mode.'});return;}
  next();
};
export function whatsappStatus(_req:Request,res:Response){res.json({success:true,data:getWhatsAppSetupState()});}
export function whatsappStart(req:Request,res:Response){
  if(req.body?.consent!==true){res.status(400).json({success:false,message:'Explicit consent to run the community bridge is required.'});return;}
  if(!startWhatsAppSetup(req.body?.installMissing===true && req.body?.installConsent===true)){res.status(409).json({success:false,message:'A bridge or setup operation is already running. Stop it first.'});return;}
  res.status(202).json({success:true});
}
export async function whatsappStop(_req:Request,res:Response){await stopWhatsAppSetup();res.json({success:true});}
export function whatsappConfig(_req:Request,res:Response){
  const config=getWhatsAppConfig();
  if(!config){res.status(409).json({success:false,message:'Pair the bridge before creating an MCP configuration.'});return;}
  res.json({success:true,data:config});
}
