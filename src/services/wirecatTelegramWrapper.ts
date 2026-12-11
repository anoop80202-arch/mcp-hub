export const safeKeys=['path','pathext','systemroot','windir','comspec','userprofile','home','homedrive','homepath','appdata','localappdata','programdata','programfiles','programfiles(x86)','temp','tmp','lang','lc_all','ssl_cert_file','ssl_cert_dir'];
// Always start a restricted local stdio MCP. Do not pass unrelated ELIX secrets to it.
const readOnlyGroups=['messages','reactions','polls','topics','chats','contacts','account','conversations','tags','searches','replies','attachments','bot','tasks','store','metadata'];
export function wrapperSource(useProvisionedApplication=false){
 return `const {spawn}=require('node:child_process');const path=require('node:path');
const keys=${JSON.stringify(safeKeys)};const env={};
for(const [k,v] of Object.entries(process.env))if(keys.includes(k.toLowerCase()))env[k]=v;
for(const dir of ['config','state','cache'])env['TG_'+dir.toUpperCase()+'_DIR']=path.join(__dirname,dir);
env.TG_PROFILE_LOCK='elix';env.TG_NO_UPDATE_CHECK='1';env.MESSAGING_STORE=path.join(__dirname,'state','wirecat.db');env.WIRECAT_STATE_DIR=path.join(__dirname,'state');
${useProvisionedApplication?`// Load only the locally provisioned ELIX application credentials; do not print or persist them.\nconst fs=require('node:fs');\ntry {\n const file=path.join(__dirname,'..','telegram-application.json');\n const stat=fs.statSync(file);if(!stat.isFile()||stat.size>4096)throw Error('Invalid application registration');\n const app=JSON.parse(fs.readFileSync(file,'utf8'));\n const id=typeof app.apiId==='number'&&Number.isInteger(app.apiId)?String(app.apiId):app.apiId;\n if(typeof id!=='string'||!/^[1-9][0-9]{0,9}$/.test(id)||Number(id)>2147483647||typeof app.apiHash!=='string'||!/^[a-f0-9]{32}$/i.test(app.apiHash))throw Error('Invalid application registration');\n env.TG_API_ID=id;env.TG_API_HASH=app.apiHash;\n}catch{console.error('ELIX Telegram application registration unavailable.');process.exit(1);}`:''}
const entry=path.join(__dirname,'runtime','node_modules','@wirecat','tg-cli','dist','bin','tg.js');
const args=[entry,'elix','mcp','serve',${readOnlyGroups.map(k=>JSON.stringify('--permission')+','+JSON.stringify(k+'=readonly')).join(',')},'--permission','mcp.authority=deny'];
const child=spawn(process.execPath,args,{cwd:__dirname,env,windowsHide:true,stdio:['inherit','inherit','ignore']});
child.on('error',()=>process.exit(1));child.on('exit',code=>process.exit(code??1));
process.on('SIGTERM',()=>child.kill());process.on('SIGINT',()=>child.kill());
`;
}
