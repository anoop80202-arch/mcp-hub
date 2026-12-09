import type {Request,Response} from 'express';
import {isLocalDesktopRequest} from '../utils/localDesktop.js';
import {getInstalledAppInventory} from '../services/installedApps.js';
import {buildDetectedAppSetup, connectorPlan} from '../services/integrationRegistry.js';
import {createServer} from './serverController.js';
import {getServerDao} from '../dao/index.js';
import {logger} from '../utils/logger.js';
export async function installedApps(req:Request,res:Response):Promise<void>{
 res.set('Cache-Control','no-store');
 if(!isLocalDesktopRequest(req)){res.status(403).json({success:false,message:'App detection is available only in local desktop mode.'});return;}
 try{
   const inventory=await getInstalledAppInventory();
   res.json({success:true,data:{...inventory,apps:inventory.apps.map(app=>({...app,connector:connectorPlan(app)}))}});
 }
 catch{res.status(500).json({success:false,message:'Local app detection unavailable.'});}
}

const setupInFlight = new Set<string>();

// Delegate to the normal server controller so ownership, validation, persistence,
// connection startup and tool-list notifications remain in the existing gateway.
export async function setupDetectedApp(req: Request, res: Response): Promise<void> {
  res.set('Cache-Control', 'no-store');
  if (!isLocalDesktopRequest(req)) {
    res.status(403).json({success:false,message:'Connector setup requires local desktop mode.'}); return;
  }
  const id = req.params.id;
  if (typeof id !== 'string' || req.body?.consent !== true) {
    res.status(400).json({success:false,message:'Explicit connector setup consent is required.'}); return;
  }
  if (setupInFlight.has(id)) {
    res.status(409).json({success:false,message:'Setup is already in progress.'}); return;
  }
  setupInFlight.add(id);
  try {
    const inventory = await getInstalledAppInventory();
    const setup = buildDetectedAppSetup(inventory.apps, id);
    if (!setup) {
      res.status(409).json({success:false,message:'No automatic recipe is available for this detected application.'}); return;
    }
    if (await getServerDao().exists(setup.name)) {
      res.status(409).json({success:false,message:'A server with this name already exists. Review it in Servers; nothing was overwritten.'}); return;
    }
    // Discard all client configuration. Only the reviewed recipe can be used.
    req.body = setup;
    res.once('finish', () => {
      logger.info('ELIX connector setup completed', {appId:id, recipeVersion:1, status:res.statusCode});
    });
    await createServer(req,res);
  } catch {
    if (!res.headersSent) res.status(500).json({success:false,message:'Connector setup failed.'});
  } finally {
    setupInFlight.delete(id);
  }
}
