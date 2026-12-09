import type { ServerConfig } from '../types/index.js';
export interface PriorityIntegration {
  id: string;
  title: string;
  repository: string;
  description: string;
  requirements: string;
  config: ServerConfig;
}
// Only actionable presets. No fake entries for apps that still require
// a managed runtime or a secure, application-specific authorization flow.
export const YOUTUBE_MCP_ENDPOINT='https://api.transcriptout.com/mcp';
export const YOUTUBE_MCP_REPOSITORY='https://github.com/artemchuikin/youtube-mcp';
export const YOUTUBE_MCP_ID='youtube-transcriptout';
export function isManagedYouTube(row:{id:string;identity?:string;repo?:string;endpoint?:string}):boolean{
 return row.endpoint===YOUTUBE_MCP_ENDPOINT||[row.id,row.identity,row.repo].some(value=>!!value&&/^(?:github:)?(?:https:\/\/github\.com\/)?artemchuikin\/youtube-mcp(?:\.git)?\/?$/i.test(value));
}
export const priorityCommunityIntegrations: readonly PriorityIntegration[] = [
  {
    id: YOUTUBE_MCP_ID,
    title: 'YouTube',
    repository: YOUTUBE_MCP_REPOSITORY,
    description: 'TranscriptOut: search public videos, retrieve transcripts and metadata, browse channel and playlist videos.',
    requirements: 'Hosted third-party service, not your local YouTube account. Sign in to TranscriptOut using MCP OAuth; no manual API key is needed if OAuth succeeds. The publisher advertises 100 introductory free credits; later usage may cost money. Requests are sent to TranscriptOut. Bulk transcript jobs are initially disabled to avoid accidental credit consumption. No likes, comments, subscriptions or private playlists.',
    config: {
      type: 'streamable-http',
      url: YOUTUBE_MCP_ENDPOINT,
      visibility: 'private',
      enabled: true,
      description: 'YouTube public research — TranscriptOut hosted community MCP',
      repositoryUrl: YOUTUBE_MCP_REPOSITORY,
      documentationUrl: 'https://transcriptout.com/docs',
      tools: { submit_transcripts_job: {enabled:false}, cancel_transcripts_job: {enabled:false} },
    },
  },
  {
    id: 'reddit',
    title: 'Reddit',
    repository: 'https://github.com/jordanburke/reddit-mcp-server',
    description: 'Search and read public Reddit archive data.',
    requirements: 'Uses a third-party archive in keyless mode; data may be incomplete or stale. ELIX starts the pinned npm connector using its existing Node runtime. No Reddit account is connected.',
    config: {
      type: 'stdio',
      command: 'npx',
      args: ['-y', 'reddit-mcp-server@2.0.3'],
      env: {
        REDDIT_AUTH_MODE: 'anonymous',
        REDDIT_CLIENT_ID: '',
        REDDIT_CLIENT_SECRET: '',
        REDDIT_USERNAME: '',
        REDDIT_PASSWORD: '',
      },
      visibility: 'private',
      description: 'Reddit community integration — keyless archive reads',
      repositoryUrl: 'https://github.com/jordanburke/reddit-mcp-server',
    },
  },
  {
    id: 'x-postonce',
    title: 'X / Twitter',
    repository: 'https://github.com/postoncehq/x-mcp',
    description: 'Publishing via the community PostOnce integration.',
    requirements: 'A separate PostOnce account and authorization are required. Publishing may require a paid plan; this is not a direct local X account bridge. Review the service privacy terms before authorizing.',
    config: {
      type: 'streamable-http',
      url: 'https://postonce.to/mcp',
      visibility: 'private',
      description: 'X community integration — PostOnce hosted service',
      repositoryUrl: 'https://github.com/postoncehq/x-mcp',
    },
  },
];
