import type { Request, Response } from 'express';
import { getServerDao } from '../dao/DaoFactory.js';
import { isLocalDesktopRequest } from '../utils/localDesktop.js';
import { telegramSetupState, startTelegramSetup, submitTelegramPassword, cancelTelegramSetup, telegramConfig, isTelegramServer } from '../services/telegramSetup.js';
import { createServer } from './serverController.js';
import { readTelegramApplication, validTelegramPairConsent } from '../services/telegramApplicationConfig.js';

function local(req:Request,res:Response):boolean{
 res.set('Cache-Control','no-store');
 if(isLocalDesktopRequest(req))return true;
 res.status(403).json({success:false,message:'Telegram setup requires local desktop mode.'});return false;
}
let registering=false;
async function duplicate(){return (await getServerDao().findAll()).some(isTelegramServer);}
export function telegramStatus(req:Request,res:Response){if(local(req,res))res.json({success:true,data:telegramSetupState()});}
export async function telegramStart(req:Request,res:Response){
 if(!local(req,res))return;
 if(!validTelegramPairConsent(req.body)){res.status(400).json({success:false,message:'Account consent and tool permissions are required.'});return;}
 const app=readTelegramApplication();
 if(!app){res.status(409).json({success:false,message:'ELIX Telegram application registration is not provisioned. Telegram Web is available for manual use.'});return;}
 try{
   if(await duplicate()||registering){res.status(409).json({success:false,message:'A Telegram connector already exists. Manage it in Servers first.'});return;}
   if(!startTelegramSetup({...app,write:req.body.write})){res.status(409).json({success:false,message:'Setup is busy, already paired, or unsupported.'});return;}
   res.status(202).json({success:true});
 }catch{res.status(500).json({success:false,message:'Could not start Telegram setup.'});}
}
export function telegramPassword(req:Request,res:Response){
 if(!local(req,res))return;
 if(!submitTelegramPassword(req.body?.password)){res.status(409).json({success:false,message:'No password challenge is pending.'});return;}
 res.json({success:true});
}
export function telegramCancel(req:Request,res:Response){if(local(req,res)){cancelTelegramSetup();res.json({success:true});}}
export async function telegramRegister(req:Request,res:Response){
 if(!local(req,res))return;
 if(req.body?.consent!==true){res.status(400).json({success:false,message:'Connector consent required.'});return;}
 if(registering){res.status(409).json({success:false,message:'Setup is already registering.'});return;}
 registering=true;
 try{
   if(await duplicate()){res.status(409).json({success:false,message:'A Telegram connector already exists. No duplicate was added.'});return;}
   const config=telegramConfig();
   if(!config){res.status(409).json({success:false,message:'Complete pairing before registering.'});return;}
   req.body={name:'telegram',config};await createServer(req,res);
 }catch{if(!res.headersSent)res.status(500).json({success:false,message:'Could not register Telegram.'});}
 finally{registering=false;}
}
