import type {Server,ServerConfig} from '../types/index.js';
export interface PriorityIntegration {
 id:string; title:string; repository:string; description:string; requirements:string;
 config:ServerConfig; expectedTools:readonly string[];
}
const npmEnv={npm_config_ignore_scripts:'true',npm_config_audit:'false',npm_config_fund:'false',npm_config_registry:'https://registry.npmjs.org/'};
const disabled=(names:string[])=>Object.fromEntries(names.map(name=>[name,{enabled:false}]));
// Fixed versions; use existing Node/npm. npm may fetch/cache the packages on first consent.
// No user-entered secrets, global installs, additional runtimes or paid MCP services.
export const priorityCommunityIntegrations:readonly PriorityIntegration[]=[
 {
  id:'reddit',title:'Reddit',repository:'https://github.com/jordanburke/reddit-mcp-server',
  description:'Public Reddit posts, comments and subreddit searches from the Arctic Shift archive.',
  requirements:'No Reddit login or API key. Archive reads may be incomplete, delayed or unranked; this is not live personal-account access. Search is subreddit-scoped. Reddit has retired RSS according to the publisher; no guarantee of archive uptime.',
  expectedTools:['test_reddit_mcp_server','get_reddit_post','get_post_comments','search_reddit','browse_subreddit','get_subreddit_info'],
  config:{type:'stdio',command:'npx',args:['-y','reddit-mcp-server@2.0.3'],visibility:'private',enabled:true,
   env:{...npmEnv,REDDIT_AUTH_MODE:'auto',REDDIT_CLIENT_ID:'',REDDIT_CLIENT_SECRET:'',REDDIT_USERNAME:'',REDDIT_PASSWORD:'',REDDIT_SAFE_MODE:'strict',REDDIT_MAX_RETRIES:'0',TRANSPORT_TYPE:'stdio'},
   options:{timeout:120000},description:'Reddit keyless archive research — read only',repositoryUrl:'https://github.com/jordanburke/reddit-mcp-server',
   tools:disabled(['get_me','get_my_overview','get_my_saved','get_trending_subreddits','get_post_flairs','create_post','reply_to_post','delete_post','delete_comment','edit_post','edit_comment','save_content','unsave_content'])
  }
 },
 {
  id:'steam',title:'Steam',repository:'https://github.com/Grinv/steam-games-mcp',
  description:'Public game search, store prices, reviews, discounts, charts and compatibility.',
  requirements:'No Steam login or API key for store research. Uses Steam public endpoints, not an extra hosted account. Private library, purchases and game launches remain outside this MCP. Store prices use India by default.',
  expectedTools:['search_games','get_game','get_items','get_game_reviews','get_prices','get_specials','get_current_players','get_charts'],
  config:{type:'stdio',command:'npx',args:['-y','steam-games-mcp@0.18.0'],visibility:'private',enabled:true,
   env:{...npmEnv,STEAM_API_KEY:'',STEAM_ID:'',STEAM_COUNTRY:'IN',STEAM_LANGUAGE:'english'},
   options:{timeout:120000},description:'Steam public store research — keyless read only',repositoryUrl:'https://github.com/Grinv/steam-games-mcp',
   tools:disabled(['get_game_achievements','resolve_vanity_url','get_player_summary','get_player_bans','get_owned_games','get_recently_played','get_recommended_games','get_player_achievements','get_friend_list','find_friends_who_own','compare_players']),
   prompts:disabled(['what_should_i_play'])
  }
 }
];
const normalized=(s?:string)=>(s||'').replace(/^github:/i,'').replace(/^https:\/\/github\.com\//i,'').replace(/\.git\/?$/i,'').replace(/\/$/,'').toLowerCase();
export function priorityForCatalog(row:{id:string;identity?:string;repo?:string}){
 return priorityCommunityIntegrations.find(app=>[row.id,row.identity,row.repo].some(value=>normalized(value)===normalized(app.repository)));
}
export function priorityServer(app:PriorityIntegration,servers:Server[]){
 return servers.find(s=>s.name===app.id||normalized(s.config?.repositoryUrl)===normalized(app.repository)||(
  s.config?.command===app.config.command&&JSON.stringify(s.config?.args||[])===JSON.stringify(app.config.args||[])
 ));
}
export const deferredCommunityApps=[
 {title:'Discord',reason:'Personal-account automation is not supported by the reviewed bot connectors. A legitimate bot requires developer registration and server permissions.'},
 {title:'Signal',reason:'Reviewed local connector requires signal-cli and Python. No new runtimes under the current setup policy.'},
 {title:'Instagram',reason:'Reviewed Graph API connectors need professional accounts and registered app authorization.'},
 {title:'X / Twitter',reason:'PostOnce needs a separate hosted account; direct API alternatives need developer credentials.'},
 {title:'LinkedIn',reason:'Reviewed connectors need developer OAuth, a separate service or private browser-session handling.'},
 {title:'Facebook',reason:'Reviewed connectors focus on business Pages, not personal accounts; app authorization is required.'},
 {title:'Threads',reason:'Reviewed publishing connectors require a separate service or registered API access.'},
 {title:'Spotify',reason:'Keyless Spotify CLI connector is confirmed on macOS only; Windows support is unverified.'},
 {title:'Amazon',reason:'Reviewed order-history connectors need additional dependencies and authentication; public scrapers do not provide personal account access.'}
] as const;
