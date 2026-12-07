import type { ServerConfig } from '../types/index.js';
export interface VendorEntry { id:string; title:string; publisher:string; description:string; docs:string; identities:string[]; setup:string; config?:ServerConfig }
export const vendorCatalog: VendorEntry[] = [
  {
    "id": "github",
    "title": "GitHub",
    "publisher": "GitHub",
    "description": "Repository, issues and pull requests",
    "docs": "https://docs.github.com/en/copilot/how-tos/copilot-in-your-ide/customize-copilot/extend-copilot-chat-with-mcp/set-up-the-github-mcp-server",
    "identities": [
      "github/github-mcp-server",
      "com.github/mcp"
    ],
    "setup": "OAuth or scoped PAT",
    "config": {
      "type": "streamable-http",
      "url": "https://api.githubcopilot.com/mcp/",
      "description": "Repository, issues and pull requests",
      "documentationUrl": "https://docs.github.com/en/copilot/how-tos/copilot-in-your-ide/customize-copilot/extend-copilot-chat-with-mcp/set-up-the-github-mcp-server"
    }
  },
  {
    "id": "notion",
    "title": "Notion",
    "publisher": "Notion",
    "description": "Pages, databases and workspace search",
    "docs": "https://developers.notion.com/guides/mcp/overview",
    "identities": [
      "makenotion/notion-mcp-server",
      "com.notion/mcp"
    ],
    "setup": "OAuth",
    "config": {
      "type": "streamable-http",
      "url": "https://mcp.notion.com/mcp",
      "description": "Pages, databases and workspace search",
      "documentationUrl": "https://developers.notion.com/guides/mcp/overview"
    }
  },
  {
    "id": "figma",
    "title": "Figma",
    "publisher": "Figma",
    "description": "Design context and supported design actions",
    "docs": "https://developers.figma.com/docs/figma-mcp-server/remote-server-installation/",
    "identities": [
      "figma/figma-mcp-server",
      "com.figma/mcp"
    ],
    "setup": "OAuth; supported-client restrictions may apply",
    "config": {
      "type": "streamable-http",
      "url": "https://mcp.figma.com/mcp",
      "description": "Design context and supported design actions",
      "documentationUrl": "https://developers.figma.com/docs/figma-mcp-server/remote-server-installation/"
    }
  },
  {
    "id": "linear",
    "title": "Linear",
    "publisher": "Linear",
    "description": "Issues and projects",
    "docs": "https://linear.app/docs/mcp",
    "identities": [
      "app.linear/linear"
    ],
    "setup": "OAuth or restricted API key",
    "config": {
      "type": "streamable-http",
      "url": "https://mcp.linear.app/mcp",
      "description": "Issues and projects",
      "documentationUrl": "https://linear.app/docs/mcp"
    }
  },
  {
    "id": "stripe",
    "title": "Stripe",
    "publisher": "Stripe",
    "description": "Payment and account tools; use sandbox or restricted permissions",
    "docs": "https://docs.stripe.com/mcp",
    "identities": [
      "com.stripe/mcp"
    ],
    "setup": "OAuth or restricted API key",
    "config": {
      "type": "streamable-http",
      "url": "https://mcp.stripe.com",
      "description": "Payment and account tools; use sandbox or restricted permissions",
      "documentationUrl": "https://docs.stripe.com/mcp"
    }
  },
  {
    "id": "sentry",
    "title": "Sentry",
    "publisher": "Sentry",
    "description": "Errors, issues and project diagnostics",
    "docs": "https://mcp.sentry.dev/",
    "identities": [
      "getsentry/sentry-mcp",
      "dev.sentry/mcp"
    ],
    "setup": "OAuth",
    "config": {
      "type": "streamable-http",
      "url": "https://mcp.sentry.dev/mcp",
      "description": "Errors, issues and project diagnostics",
      "documentationUrl": "https://mcp.sentry.dev/"
    }
  },
  {
    "id": "supabase",
    "title": "Supabase",
    "publisher": "Supabase",
    "description": "Database and project tools; read-only by default",
    "docs": "https://supabase.com/docs/guides/ai-tools/mcp",
    "identities": [
      "supabase/mcp",
      "com.supabase/mcp"
    ],
    "setup": "OAuth",
    "config": {
      "type": "streamable-http",
      "url": "https://mcp.supabase.com/mcp?read_only=true",
      "description": "Database and project tools; read-only by default",
      "documentationUrl": "https://supabase.com/docs/guides/ai-tools/mcp"
    }
  },
  {
    "id": "atlassian",
    "title": "Atlassian Rovo",
    "publisher": "Atlassian",
    "description": "Jira and Confluence",
    "docs": "https://developer.atlassian.com/cloud/rovo-mcp/guides/getting-started/",
    "identities": [
      "com.atlassian/rovo-mcp",
      "atlassian/atlassian-mcp-server"
    ],
    "setup": "OAuth; organization controls apply",
    "config": {
      "type": "streamable-http",
      "url": "https://mcp.atlassian.com/v2/mcp",
      "description": "Jira and Confluence",
      "documentationUrl": "https://developer.atlassian.com/cloud/rovo-mcp/guides/getting-started/"
    }
  },
  {
    "id": "cloudflare-docs",
    "title": "Cloudflare Documentation",
    "publisher": "Cloudflare",
    "description": "Developer documentation",
    "docs": "https://developers.cloudflare.com/agents/model-context-protocol/cloudflare/servers-for-cloudflare/",
    "identities": [
      "cloudflare/mcp-server-cloudflare"
    ],
    "setup": "Provider-dependent",
    "config": {
      "type": "streamable-http",
      "url": "https://docs.mcp.cloudflare.com/mcp",
      "description": "Developer documentation",
      "documentationUrl": "https://developers.cloudflare.com/agents/model-context-protocol/cloudflare/servers-for-cloudflare/"
    }
  },
  {
    "id": "paypal-sandbox",
    "title": "PayPal Sandbox",
    "publisher": "PayPal",
    "description": "Merchant tools in sandbox",
    "docs": "https://developer.paypal.com/ai-tools/mcp-server/",
    "identities": [
      "com.paypal/mcp",
      "paypal/paypal-mcp-server"
    ],
    "setup": "Provider authorization",
    "config": {
      "type": "streamable-http",
      "url": "https://mcp.sandbox.paypal.com/http",
      "description": "Merchant tools in sandbox",
      "documentationUrl": "https://developer.paypal.com/ai-tools/mcp-server/"
    }
  },
  {
    "id": "playwright",
    "title": "Playwright",
    "publisher": "Microsoft",
    "description": "Browser automation",
    "docs": "https://github.com/microsoft/playwright-mcp",
    "identities": [
      "microsoft/playwright-mcp"
    ],
    "setup": "Node.js and supported browser; review local execution",
    "config": {
      "type": "stdio",
      "command": "npx",
      "args": [
        "-y",
        "@playwright/mcp@latest"
      ],
      "repositoryUrl": "https://github.com/microsoft/playwright-mcp"
    }
  },
  {
    "id": "google-workspace",
    "title": "Google Workspace",
    "publisher": "Google",
    "description": "Gmail, Drive, Docs, Sheets, Slides, Calendar, Chat, Tasks and People MCP servers",
    "docs": "https://developers.google.com/workspace/guides/configure-mcp-servers/",
    "identities": [],
    "setup": "Select a product and configure its Google Cloud and OAuth client access."
  },
  {
    "id": "aws",
    "title": "AWS MCP servers",
    "publisher": "Amazon Web Services",
    "description": "AWS-managed and open-source MCP servers",
    "docs": "https://github.com/awslabs/mcp",
    "identities": [
      "awslabs/mcp"
    ],
    "setup": "Choose a server and configure AWS IAM."
  },
  {
    "id": "cloudflare",
    "title": "Cloudflare MCP collection",
    "publisher": "Cloudflare",
    "description": "Full managed MCP directory",
    "docs": "https://developers.cloudflare.com/agents/model-context-protocol/cloudflare/servers-for-cloudflare/",
    "identities": [],
    "setup": "Choose a server and authorize your account."
  }
];
export function findVendors(query:string): VendorEntry[] {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return vendorCatalog.filter(v => words.every(w => [v.title,v.publisher,v.description,v.id,...v.identities].join(' ').toLowerCase().includes(w)));
}
