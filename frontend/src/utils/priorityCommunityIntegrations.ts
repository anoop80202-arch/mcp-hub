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
export const priorityCommunityIntegrations: readonly PriorityIntegration[] = [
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
