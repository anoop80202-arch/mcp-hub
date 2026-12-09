import type { ServerConfig } from '../types/index.js';
import type { DetectedApp } from './installedApps.js';

export type ConnectorPlan = {
  recipeVersion: 1;
  kind: 'official-remote' | 'managed-bridge' | 'review-required';
  authorization: 'oauth' | 'qr' | 'provider-specific';
  description: string;
  serverName?: string;
  endpoint?: string;
  setupRoute?: string;
};
type RemoteRecipe = { serverName: string; endpoint: string; documentationUrl: string };

// Reviewed endpoints already present in ELIX's vendor catalog. No caller-supplied
// URLs, executable names, packages, arguments, credentials or installation scripts.
const remoteRecipes: Readonly<Record<string, RemoteRecipe>> = Object.freeze({
  notion: { serverName: 'notion', endpoint: 'https://mcp.notion.com/mcp', documentationUrl: 'https://developers.notion.com/guides/mcp/overview' },
  figma: { serverName: 'figma', endpoint: 'https://mcp.figma.com/mcp', documentationUrl: 'https://developers.figma.com/docs/figma-mcp-server/remote-server-installation/' },
});

function remoteRecipe(id: string): RemoteRecipe | undefined {
  return Object.prototype.hasOwnProperty.call(remoteRecipes, id) ? remoteRecipes[id] : undefined;
}

export function connectorPlan(app: DetectedApp): ConnectorPlan {
  const recipe = remoteRecipe(app.id);
  if (recipe) return {
    recipeVersion: 1, kind: 'official-remote', authorization: 'oauth',
    serverName: recipe.serverName, endpoint: recipe.endpoint,
    description: 'Connect directly to the publisher MCP endpoint. No desktop application or connector software is installed. Provider consent and client eligibility are still required.',
  };
  if (app.id === 'whatsapp') return {
    recipeVersion: 1, kind: 'managed-bridge', authorization: 'qr',
    serverName: 'whatsapp', setupRoute: app.setupRoute,
    description: 'Use the existing ELIX-managed community bridge with explicit consent and linked-device pairing. This is not an official Meta API or reuse of the desktop login.',
  };
  return {
    recipeVersion: 1, kind: 'review-required', authorization: 'provider-specific',
    setupRoute: app.setupRoute,
    description: 'An automatic managed recipe is not yet available. Detection is not a connection or authorization.',
  };
}

export function buildDetectedAppSetup(apps: readonly DetectedApp[], id: string): { name: string; config: ServerConfig } | undefined {
  const recipe = remoteRecipe(id);
  if (!recipe || !apps.some(app => app.id === id && app.presence === 'detected')) return undefined;
  return {
    name: recipe.serverName,
    config: {
      type: 'streamable-http', url: recipe.endpoint,
      documentationUrl: recipe.documentationUrl, visibility: 'private', enabled: true,
      description: 'ELIX installed-app connector (recipe v1)',
    },
  };
}
