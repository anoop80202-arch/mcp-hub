import {execFile} from 'node:child_process';
import path from 'node:path';

export interface AppMatch {id:string;title:string;catalogIds:string[];setupRoute:string;serverNames:string[];note:string}
interface Rule extends AppMatch {display:RegExp;packages?:RegExp;services?:RegExp}
const rules:Rule[]=[
 {id:'mongodb',title:'MongoDB',catalogIds:['official:vendor-mongodb'],setupRoute:'/market?tab=official&q=vendor-mongodb',serverNames:['vendor-mongodb'],display:/^MongoDB(?: (?:Server|Community Server|Enterprise Server|[0-9]).*)?$/i,services:/^MongoDB(?:[0-9._-].*)?$/i,note:'MongoDB server detected. Start the database and provide a read-only connection string.'},
 {id:'blender',title:'Blender',catalogIds:['mcpm:blender'],setupRoute:'/market/blender?tab=local',serverNames:['blender'],display:/^Blender(?:\s+[0-9].*)?$/i,packages:/^BlenderFoundation\.Blender$/i,note:'Install and enable the Blender MCP add-on, then connect the local bridge.'},
 {id:'obsidian',title:'Obsidian',catalogIds:['mcpm:obsidian-mcp','mcpm:obsidian-markdown-notes'],setupRoute:'/market/obsidian-mcp?tab=local',serverNames:['obsidian-mcp','obsidian-markdown-notes'],display:/^Obsidian(?:\s+[0-9].*)?$/i,note:'Choose your vault and complete the integration-specific setup.'},
 {id:'vscode',title:'Visual Studio Code',catalogIds:['mcpm:vscode-mcp'],setupRoute:'/market/vscode-mcp?tab=local',serverNames:['vscode-mcp'],display:/^(?:Microsoft )?Visual Studio Code(?:\s|$)/i,note:'The MCP server requires its companion VS Code extension.'},
 {id:'docker',title:'Docker Desktop',catalogIds:['official:vendor-docker-mcp-toolkit','mcpm:docker'],setupRoute:'/market?tab=official&q=vendor-docker-mcp-toolkit',serverNames:['vendor-docker-mcp-toolkit','docker'],display:/^Docker Desktop(?:\s|$)/i,services:/^com\.docker\.service$/i,note:'Start Docker Desktop and follow the MCP Toolkit setup guide.'},
 {id:'whatsapp',title:'WhatsApp',catalogIds:['github:https://github.com/lharries/whatsapp-mcp'],setupRoute:'/market?tab=whatsapp',serverNames:['whatsapp'],display:/^WhatsApp(?: Desktop)?(?:\s[0-9].*)?$/i,packages:/^(?:5319275A\.WhatsAppDesktop|WhatsApp\.WhatsApp)$/i,note:'Use the community bridge and scan the QR code. Desktop installation does not authorize account access.'},
 {id:'telegram',title:'Telegram',catalogIds:['github:https://github.com/chigwell/telegram-mcp','github:https://github.com/wirecatlabs/tg-cli'],setupRoute:'/market?tab=telegram',serverNames:['telegram'],display:/^Telegram Desktop(?:\s[0-9].*)?$/i,packages:/^(?:TelegramMessengerLLP\.TelegramDesktop|TelegramDesktop\.TelegramDesktop)$/i,note:'Use the local community connector and authorize a separate Telegram session.'},
 {id:'notion',title:'Notion',catalogIds:['official:notion'],setupRoute:'/market?tab=official&q=notion',serverNames:['notion'],display:/^Notion(?:\s[0-9].*)?$/i,note:'Authorize your Notion workspace. The web service also works without the desktop app.'},
 {id:'figma',title:'Figma',catalogIds:['official:figma'],setupRoute:'/market?tab=official&q=figma',serverNames:['figma'],display:/^Figma(?:\s[0-9].*)?$/i,note:'Complete Figma authorization and client requirements.'},
 {id:'slack',title:'Slack',catalogIds:['official:vendor-slack'],setupRoute:'/market?tab=official&q=vendor-slack',serverNames:['vendor-slack'],display:/^Slack(?:\s[0-9].*)?$/i,packages:/^(?:91750D7E\.Slack|SlackTechnologies\.Slack)$/i,note:'Workspace and provider permissions are still required.'},
 {id:'discord',title:'Discord',catalogIds:['mcpm:discord'],setupRoute:'/market/discord?tab=local',serverNames:['discord'],display:/^Discord(?:\s[0-9].*)?$/i,note:'Set up a Discord bot with scoped permissions; desktop login is not an MCP credential.'},
 {id:'spotify',title:'Spotify',catalogIds:['mcpm:spotify'],setupRoute:'/market/spotify?tab=local',serverNames:['spotify'],display:/^Spotify(?:\s[0-9].*)?$/i,packages:/^SpotifyAB\.SpotifyMusic$/i,note:'Complete Spotify application authorization and applicable account requirements.'},
 {id:'dropbox',title:'Dropbox',catalogIds:['official:vendor-dropbox'],setupRoute:'/market?tab=official&q=vendor-dropbox',serverNames:['vendor-dropbox'],display:/^Dropbox(?:\s[0-9].*)?$/i,note:'Review the publisher setup guide and grant only necessary scopes.'},
 {id:'zoom',title:'Zoom',catalogIds:['official:vendor-zoom'],setupRoute:'/market?tab=official&q=vendor-zoom',serverNames:['vendor-zoom'],display:/^Zoom(?: Workplace| Meetings)?(?:\s[0-9].*)?$/i,note:'Provider authorization is separate from the desktop installation.'},
 {id:'postman',title:'Postman',catalogIds:['official:vendor-postman-postman-mcp-server'],setupRoute:'/market?tab=official&q=vendor-postman-postman-mcp-server',serverNames:['vendor-postman-postman-mcp-server'],display:/^Postman(?:\s[0-9].*)?$/i,note:'Follow the official server instructions and use scoped credentials.'},
 {id:'gitkraken',title:'GitKraken',catalogIds:['official:vendor-gitkraken-gk-cli'],setupRoute:'/market?tab=official&q=vendor-gitkraken-gk-cli',serverNames:['vendor-gitkraken-gk-cli'],display:/^GitKraken(?: Desktop)?(?:\s[0-9].*)?$/i,note:'The GitKraken CLI and authorization are separate prerequisites.'},
];
export type InventoryInput={displayNames:string[];packages:string[];services:string[];complete:boolean};
export type DetectedApp=AppMatch&{presence:'detected'|'not_detected'|'unknown'};
export interface AppInventory {platform:string;complete:boolean;checkedAt:string;apps:DetectedApp[]}
export function matchInstalledApps(input:InventoryInput):DetectedApp[]{
 return rules.map(({display,packages,services,...app})=>{
  const found=input.displayNames.some(n=>display.test(n))||input.packages.some(n=>packages?.test(n))||input.services.some(n=>services?.test(n));
  return {...app,presence:found?'detected':input.complete?'not_detected':'unknown'};
 });
}
// Fixed, read-only script. No caller input, installed-program execution, credentials,
// file contents, browser profiles or network calls. Never return raw inventory.
const script=String.raw`
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = New-Object System.Text.UTF8Encoding($false)
$complete = $true
$display = @()
$packages = @()
$services = @()
$keys = @('HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall','HKLM:\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall','HKCU:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall','HKCU:\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall')
foreach ($key in $keys) {
  try {
    if (Test-Path -LiteralPath $key) {
      $display += @(Get-ItemProperty -Path ($key + '\*') -ErrorAction SilentlyContinue | ForEach-Object { if ($_.DisplayName) { [string]$_.DisplayName } })
    }
  } catch { $complete = $false }
}
try { $packages = @(Get-AppxPackage | ForEach-Object { [string]$_.Name }) } catch { $complete = $false }
try { $services = @(Get-Service | ForEach-Object { [string]$_.Name }) } catch { $complete = $false }
@{displayNames=@($display);packages=@($packages);services=@($services);complete=$complete} | ConvertTo-Json -Compress -Depth 3
`;
const blank=():InventoryInput=>({displayNames:[],packages:[],services:[],complete:false});
let cache:AppInventory|undefined;
let pending:Promise<AppInventory>|undefined;
function readWindows():Promise<InventoryInput>{
 const exe=path.join(process.env.SystemRoot||'C:\\Windows','System32','WindowsPowerShell','v1.0','powershell.exe');
 return new Promise(resolve=>{
  execFile(exe,['-NoLogo','-NoProfile','-NonInteractive','-Command',script],{windowsHide:true,timeout:15000,maxBuffer:2*1024*1024,encoding:'utf8'},(error,stdout)=>{
   if(error){resolve(blank());return;}
   try{
    const parsed=JSON.parse(stdout.trim());
    const strings=(v:unknown)=>Array.isArray(v)?v.filter((x):x is string=>typeof x==='string').slice(0,20000):[];
    resolve({displayNames:strings(parsed.displayNames),packages:strings(parsed.packages),services:strings(parsed.services),complete:parsed.complete===true});
   }catch{resolve(blank());}
  });
 });
}
export async function getInstalledAppInventory():Promise<AppInventory>{
 if(cache&&Date.now()-Date.parse(cache.checkedAt)<25000)return cache;
 if(pending)return pending;
 pending=(async()=>{
  const input=process.platform==='win32'?await readWindows():blank();
  const result:AppInventory={platform:process.platform,complete:input.complete,checkedAt:new Date().toISOString(),apps:matchInstalledApps(input)};
  cache=result;return result;
 })().finally(()=>{pending=undefined;});
 return pending;
}
