import {vendorCatalog} from './elixVendorCatalog.js';

const vendorIcons:Record<string,string>={github:'github',notion:'notion',figma:'figma',linear:'linear',stripe:'stripe',sentry:'sentry',supabase:'supabase',atlassian:'atlassian','cloudflare-docs':'cloudflare',cloudflare:'cloudflare','paypal-sandbox':'paypal',playwright:'playwright','google-workspace':'google',aws:'amazonaws'};
// App association is only a visual hint. It does not change publisher verification.
const aliases:[string,string][]=[
 ['adobe','adobe'],['canva','canva'],['shopify','shopify'],['hubspot','hubspot'],['salesforce','salesforce'],['zoom','zoom'],['asana','asana'],['docusign','docusign'],['oracle','oracle'],['vercel','vercel'],['netlify','netlify'],['terraform','terraform'],['firebase','firebase'],['clickhouse','clickhouse'],
  ["google maps","googlemaps"],["google search console","googlesearchconsole"],["mongodb","mongodb"],["mongo","mongodb"],["redis","redis"],["mysql","mysql"],["sqlite","sqlite"],["neo4j","neo4j"],["obsidian","obsidian"],["airtable","airtable"],["postman","postman"],["kubernetes","kubernetes"],["xero","xero"],["unity","unity"],["gitlab","gitlab"],["snowflake","snowflake"],["dropbox","dropbox"],["jira","jira"],["confluence","confluence"],["trello","trello"],["circleci","circleci"],["blender","blender"],["elasticsearch","elasticsearch"],["grafana","grafana"],["prometheus","prometheus"],["brave","brave"],["openai","openai"],["anthropic","anthropic"],["claude","anthropic"],
 ['google calendar','googlecalendar'],['google drive','googledrive'],['google docs','googledocs'],['google sheets','googlesheets'],['google slides','googleslides'],['microsoft teams','microsoftteams'],['amazon web services','amazonaws'],['whatsapp','whatsapp'],['github','github'],['notion','notion'],['figma','figma'],['linear','linear'],['stripe','stripe'],['sentry','sentry'],['supabase','supabase'],['atlassian','atlassian'],['cloudflare','cloudflare'],['paypal','paypal'],['playwright','playwright'],['slack','slack'],['discord','discord'],['telegram','telegram'],['gmail','gmail'],['docker','docker'],['postgresql','postgresql'],['postgres','postgresql'],['youtube','youtube'],['spotify','spotify'],['google workspace','google'],['aws','amazonaws'],['microsoft','microsoft'],['git','git']
];
export function resolveAppIcon(name:string,identity='',vendorId=''):string|undefined{
  if(vendorId&&Object.prototype.hasOwnProperty.call(vendorIcons,vendorId))return vendorIcons[vendorId];
  const id=identity.toLowerCase().replace(/^io\.github\./,'');
  const vendor=vendorCatalog.find(v=>v.identities.includes(id));
  if(vendor&&vendorIcons[vendor.id])return vendorIcons[vendor.id];
  // Match whole tokens only, not a random substring inside a package name.
  const tokens=' '+(name+' '+identity).toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()+' ';
  return aliases.find(([alias])=>tokens.includes(' '+alias+' '))?.[1];
}
export function safePublisherIcon(url?:string):string|undefined{
  if(!url||url.length>350000)return;
  if(/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/i.test(url))return url;
  try{const u=new URL(url);if(u.protocol==='https:'&&!u.username&&!u.password)return u.href;}catch{}
}
