import type { Request, Response } from 'express';
import { getServerDao } from '../dao/DaoFactory.js';
import { isLocalDesktopRequest } from '../utils/localDesktop.js';
import { telegramSetupState, cancelTelegramSetup, telegramConfig, isTelegramServer } from '../services/telegramSetup.js';
import { createServer } from './serverController.js';
import { validTelegramPairConsent } from '../services/telegramApplicationConfig.js';
import {wirecatTelegramState,startWirecatTelegram,answerWirecatTelegram,cancelWirecatTelegram,wirecatTelegramConfig} from '../services/wirecatTelegramSetup.js';

function local(req:Request,res:Response):boolean{
 res.set('Cache-Control','no-store');
 if(isLocalDesktopRequest(req))return true;
 res.status(403).json({success:false,message:'Telegram setup requires local desktop mode.'});return false;
}
let registering=false;
async function duplicate(){return (await getServerDao().findAll()).some(isTelegramServer);}
function currentState(){const legacy=telegramSetupState();return legacy.phase==='paired'?{...legacy,provider:'chigwell'}:wirecatTelegramState();}
export function telegramStatus(req:Request,res:Response){if(local(req,res))res.json({success:true,data:currentState()});}
export async function telegramStart(req:Request,res:Response){
 if(!local(req,res))return;
 if(!validTelegramPairConsent(req.body)){res.status(400).json({success:false,message:'Account consent and tool permissions are required.'});return;}
 if(req.body.write){res.status(400).json({success:false,message:'New WireCat sessions start read-only. Write permissions are not enabled in this build.'});return;}
 try{
   if(await duplicate()||registering){res.status(409).json({success:false,message:'A Telegram connector already exists. Manage it in Servers first.'});return;}
   if(currentState().phase==='paired'||!startWirecatTelegram()){res.status(409).json({success:false,message:'Setup is busy, already paired, or unsupported.'});return;}
   res.status(202).json({success:true});
 }catch{res.status(500).json({success:false,message:'Could not start Telegram setup.'});}
}
export function telegramPassword(req:Request,res:Response){
 if(!local(req,res))return;
 const result=answerWirecatTelegram(req.body?.field,req.body?.promptId,req.body?.answer);
 if(result==='accepted'){res.json({success:true,data:currentState()});return;}
 const messages={
  no_prompt:'There is no active authorization prompt. Check the refreshed status before starting another pairing.',
  stale_prompt:'The authorization prompt changed. Check the new prompt; the old answer was not submitted.',
  invalid_answer:'The answer format is invalid. Check the code and correct it in this local form. No answer was sent to Telegram.',
  submission_failed:'The connector stopped during submission. Check its status; do not repeat the code automatically.',
 };
 res.status(result==='invalid_answer'?400:409).json({success:false,error:result,message:messages[result],data:currentState()});
}
export function telegramCancel(req:Request,res:Response){if(local(req,res)){cancelWirecatTelegram();cancelTelegramSetup();res.json({success:true});}}
export async function telegramRegister(req:Request,res:Response){
 if(!local(req,res))return;
 if(req.body?.consent!==true){res.status(400).json({success:false,message:'Connector consent required.'});return;}
 if(registering){res.status(409).json({success:false,message:'Setup is already registering.'});return;}
 registering=true;
 try{
   if(await duplicate()){res.status(409).json({success:false,message:'A Telegram connector already exists. No duplicate was added.'});return;}
   const config=telegramConfig()??wirecatTelegramConfig();
   if(!config){res.status(409).json({success:false,message:'Complete pairing before registering.'});return;}
   req.body={name:'telegram',config};await createServer(req,res);
 }catch{if(!res.headersSent)res.status(500).json({success:false,message:'Could not register Telegram.'});}
 finally{registering=false;}
}
