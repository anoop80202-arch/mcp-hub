import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {WHATSAPP_REPOSITORY,WHATSAPP_REVISION,WHATSAPP_CLIENT_REVISION,patchCurrentWhatsAppBridge} from '../src/services/whatsappBridgePatch.ts';
const root=fs.mkdtempSync(path.join(os.tmpdir(),'elix-whatsapp-compile-'));
try{
 execFileSync('git',['clone','--no-checkout',WHATSAPP_REPOSITORY,root],{stdio:'inherit',timeout:180000});
 execFileSync('git',['checkout','--detach',WHATSAPP_REVISION],{cwd:root,stdio:'inherit',timeout:60000});
 const dir=path.join(root,'whatsapp-bridge');
 const main=path.join(dir,'main.go');
 fs.writeFileSync(main,patchCurrentWhatsAppBridge(fs.readFileSync(main,'utf8')));
 fs.copyFileSync(path.resolve('scripts/whatsapp-bridge/elix_actions.go'),path.join(dir,'elix_actions.go'));
 execFileSync('go',['get','go.mau.fi/whatsmeow@'+WHATSAPP_CLIENT_REVISION],{cwd:dir,stdio:'inherit',timeout:360000});
 execFileSync('go',['mod','tidy'],{cwd:dir,stdio:'inherit',timeout:360000});
 execFileSync('go',['build','-o',path.join(dir,'elix-bridge'),'.'],{cwd:dir,stdio:'inherit',timeout:360000,env:{...process.env,CGO_ENABLED:'1'}});
 console.log('Pinned real bridge compiles with loopback request guard and QR output. No WhatsApp login attempted.');
}finally{fs.rmSync(root,{recursive:true,force:true});}
