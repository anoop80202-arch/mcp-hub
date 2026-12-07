import type { ServerConfig } from '../types/index.js';
export interface VendorEntry { id:string; title:string; publisher:string; description:string; docs:string; identities:string[]; setup:string; category?:string; config?:ServerConfig }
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
  },
  {
    "id": "vendor-google-mcp",
    "title": "Google · mcp",
    "publisher": "Google",
    "description": "Google's collection of official MCP servers for Google and Google Cloud services",
    "docs": "https://github.com/google/mcp",
    "identities": [
      "google/mcp"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Cloud and DevOps"
  },
  {
    "id": "vendor-google-cloud-cloud-run-mcp",
    "title": "Google Cloud · cloud run mcp",
    "publisher": "Google Cloud",
    "description": "Deploy apps to Google Cloud Run from your AI assistant",
    "docs": "https://github.com/GoogleCloudPlatform/cloud-run-mcp",
    "identities": [
      "googlecloudplatform/cloud-run-mcp"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Cloud and DevOps"
  },
  {
    "id": "vendor-firebase",
    "title": "Firebase",
    "publisher": "Google",
    "description": "Firebase tools and docs for AI assistants",
    "docs": "https://firebase.google.com/docs/ai-assistance/mcp-server",
    "identities": [],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Cloud and DevOps"
  },
  {
    "id": "vendor-azure",
    "title": "Azure",
    "publisher": "Microsoft",
    "description": "Microsoft's MCP servers including Azure MCP Server",
    "docs": "https://github.com/microsoft/mcp",
    "identities": [
      "microsoft/mcp"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Cloud and DevOps"
  },
  {
    "id": "vendor-gitlab",
    "title": "GitLab",
    "publisher": "GitLab",
    "description": "GitLab projects, issues and merge requests",
    "docs": "https://docs.gitlab.com/user/model_context_protocol/mcp_server",
    "identities": [],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Cloud and DevOps"
  },
  {
    "id": "vendor-aws-cloudtrail",
    "title": "AWS CloudTrail",
    "publisher": "AWS",
    "description": "Query CloudTrail events and Lake for audits",
    "docs": "https://github.com/awslabs/mcp/tree/main/src/cloudtrail-mcp-server",
    "identities": [],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Cloud and DevOps"
  },
  {
    "id": "vendor-google-compute-engine",
    "title": "Google Compute Engine",
    "publisher": "Google",
    "description": "Manage VMs, disks and snapshots on Compute Engine (Claude)",
    "docs": "https://docs.cloud.google.com/compute/docs/use-compute-engine-mcp",
    "identities": [],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Cloud and DevOps"
  },
  {
    "id": "vendor-azure-devops",
    "title": "Azure DevOps",
    "publisher": "Microsoft",
    "description": "Azure DevOps repos, work items and pipelines",
    "docs": "https://github.com/microsoft/azure-devops-mcp",
    "identities": [
      "microsoft/azure-devops-mcp"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Cloud and DevOps"
  },
  {
    "id": "vendor-google-mcp-toolbox",
    "title": "Google · mcp toolbox",
    "publisher": "Google",
    "description": "MCP Toolbox for Databases by Google, connecting agents to SQL and NoSQL stores",
    "docs": "https://github.com/googleapis/mcp-toolbox",
    "identities": [
      "googleapis/mcp-toolbox"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Databases and Data"
  },
  {
    "id": "vendor-oracle",
    "title": "Oracle",
    "publisher": "Oracle",
    "description": "Oracle's official MCP servers",
    "docs": "https://github.com/oracle/mcp",
    "identities": [
      "oracle/mcp"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Databases and Data"
  },
  {
    "id": "vendor-aws-dynamodb",
    "title": "AWS DynamoDB",
    "publisher": "AWS",
    "description": "DynamoDB data modeling guidance and validation",
    "docs": "https://github.com/awslabs/mcp/tree/main/src/dynamodb-mcp-server",
    "identities": [],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Databases and Data"
  },
  {
    "id": "vendor-google-cloud-bigquery",
    "title": "Google Cloud BigQuery",
    "publisher": "Google Cloud",
    "description": "Run BigQuery queries and inspect metadata",
    "docs": "https://github.com/GoogleCloudPlatform/bigquery-remote-mcp",
    "identities": [
      "googlecloudplatform/bigquery-remote-mcp"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Databases and Data"
  },
  {
    "id": "vendor-mongodb",
    "title": "MongoDB",
    "publisher": "MongoDB",
    "description": "Connect to MongoDB databases and Atlas",
    "docs": "https://github.com/mongodb-js/mongodb-mcp-server",
    "identities": [
      "mongodb-js/mongodb-mcp-server"
    ],
    "setup": "Start your existing MongoDB instance. Set MDB_MCP_CONNECTION_STRING to your local connection string or Atlas URI. Read-only mode is enabled for safe testing.",
    "category": "Databases and Data",
    "config": {
      "type": "stdio",
      "command": "npx",
      "args": ["-y", "mongodb-mcp-server@latest", "--readOnly"],
      "env": {"MDB_MCP_CONNECTION_STRING": "mongodb://127.0.0.1:27017"},
      "repositoryUrl": "https://github.com/mongodb-js/mongodb-mcp-server",
      "documentationUrl": "https://www.mongodb.com/docs/mcp-server/"
    }
  },
  {
    "id": "vendor-redis",
    "title": "Redis",
    "publisher": "Redis",
    "description": "Natural language interface for Redis data",
    "docs": "https://github.com/redis/mcp-redis",
    "identities": [
      "redis/mcp-redis"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Databases and Data"
  },
  {
    "id": "vendor-google-analytics",
    "title": "Google Analytics",
    "publisher": "Google",
    "description": "Query Google Analytics reports and properties",
    "docs": "https://github.com/googleanalytics/google-analytics-mcp",
    "identities": [
      "googleanalytics/google-analytics-mcp"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Observability and Analytics"
  },
  {
    "id": "vendor-chrome-devtools",
    "title": "Chrome DevTools",
    "publisher": "Google",
    "description": "Control and inspect Chrome with DevTools",
    "docs": "https://github.com/ChromeDevTools/chrome-devtools-mcp",
    "identities": [
      "chromedevtools/chrome-devtools-mcp"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Browser Automation and Web Data"
  },
  {
    "id": "vendor-salesforce-dx",
    "title": "Salesforce DX",
    "publisher": "Salesforce",
    "description": "Salesforce DX tools for orgs and metadata",
    "docs": "https://github.com/salesforcecli/mcp",
    "identities": [
      "salesforcecli/mcp"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Developer Tools"
  },
  {
    "id": "vendor-microsoft-learn",
    "title": "Microsoft Learn",
    "publisher": "Microsoft",
    "description": "Search official Microsoft Learn documentation",
    "docs": "https://github.com/MicrosoftDocs/mcp",
    "identities": [
      "microsoftdocs/mcp"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Developer Tools"
  },
  {
    "id": "vendor-asana",
    "title": "Asana",
    "publisher": "Asana",
    "description": "Official Asana MCP server for tasks and projects (Claude)",
    "docs": "https://developers.asana.com/docs/using-asanas-mcp-server",
    "identities": [],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Productivity and Project Management"
  },
  {
    "id": "vendor-docusign",
    "title": "Docusign",
    "publisher": "Docusign",
    "description": "Hosted Docusign MCP server for agreements and e-signature (Claude)",
    "docs": "https://developers.docusign.com/platform/mcp-server",
    "identities": [],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Productivity and Project Management"
  },
  {
    "id": "vendor-dropbox",
    "title": "Dropbox",
    "publisher": "Dropbox",
    "description": "Search and manage files in Dropbox (Claude)",
    "docs": "https://help.dropbox.com/integrations/connect-dropbox-to-claude",
    "identities": [],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Productivity and Project Management"
  },
  {
    "id": "vendor-adobe-workfront",
    "title": "Adobe Workfront",
    "publisher": "Adobe",
    "description": "Manage Workfront projects, tasks and requests (Claude)",
    "docs": "https://experienceleague.adobe.com/en/docs/workfront/using/basics/workfront-mcp-server/workfront-mcp-server-overview",
    "identities": [],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Productivity and Project Management"
  },
  {
    "id": "vendor-zoom",
    "title": "Zoom",
    "publisher": "Zoom",
    "description": "Official Zoom MCP servers for meetings, chat, and docs",
    "docs": "https://developers.zoom.us/docs/mcp",
    "identities": [],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Communication and Messaging"
  },
  {
    "id": "vendor-microsoft-markitdown",
    "title": "Microsoft MarkItDown",
    "publisher": "Microsoft",
    "description": "Convert files and documents to Markdown for LLMs",
    "docs": "https://github.com/microsoft/markitdown/tree/main/packages/markitdown-mcp",
    "identities": [],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "AI, Media and Data Visualization"
  },
  {
    "id": "vendor-canva",
    "title": "Canva",
    "publisher": "Canva",
    "description": "Create and edit Canva designs (Claude)",
    "docs": "https://www.canva.dev/docs/apps/mcp",
    "identities": [],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Design and Collaboration"
  },
  {
    "id": "vendor-slack",
    "title": "Slack",
    "publisher": "Slack",
    "description": "Slack messages and channels (Claude)",
    "docs": "https://docs.slack.dev/ai/mcp-server",
    "identities": [],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Design and Collaboration"
  },
  {
    "id": "vendor-hubspot",
    "title": "HubSpot",
    "publisher": "HubSpot",
    "description": "Remote HubSpot MCP server for CRM data (Claude)",
    "docs": "https://developers.hubspot.com/docs/apps/developer-platform/build-apps/integrate-with-the-remote-hubspot-mcp-server",
    "identities": [],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Web, Marketing and Product"
  },
  {
    "id": "vendor-shopify",
    "title": "Shopify",
    "publisher": "Shopify",
    "description": "Shopify docs, API schema, and store tooling for AI (Claude)",
    "docs": "https://shopify.dev/docs/apps/build/devmcp",
    "identities": [],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Web, Marketing and Product"
  },
  {
    "id": "vendor-salesforce",
    "title": "Salesforce",
    "publisher": "Salesforce",
    "description": "Salesforce CRM data and actions via hosted MCP servers",
    "docs": "https://developer.salesforce.com/docs/platform/hosted-mcp-servers/guide/headless-360-mcp.html",
    "identities": [],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Web, Marketing and Product"
  },
  {
    "id": "vendor-tencent-cloud-cloudbase-ai-toolkit",
    "title": "Tencent Cloud · CloudBase AI Toolkit",
    "publisher": "Tencent Cloud",
    "description": "Build and deploy full-stack apps on Tencent CloudBase",
    "docs": "https://github.com/TencentCloudBase/CloudBase-AI-Toolkit",
    "identities": [
      "tencentcloudbase/cloudbase-ai-toolkit"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Cloud and DevOps"
  },
  {
    "id": "vendor-vercel-next-devtools-mcp",
    "title": "Vercel · next devtools mcp",
    "publisher": "Vercel",
    "description": "Next.js development tools, docs and runtime diagnostics for coding agents",
    "docs": "https://github.com/vercel/next-devtools-mcp",
    "identities": [
      "vercel/next-devtools-mcp"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Cloud and DevOps"
  },
  {
    "id": "vendor-tencent-edgeone-makers-mcp",
    "title": "Tencent · edgeone makers mcp",
    "publisher": "Tencent",
    "description": "Deploy HTML and sites to Tencent EdgeOne Pages",
    "docs": "https://github.com/TencentEdgeOne/edgeone-makers-mcp",
    "identities": [
      "tencentedgeone/edgeone-makers-mcp"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Cloud and DevOps"
  },
  {
    "id": "vendor-alibaba-cloud-alibabacloud-devops-mcp-server",
    "title": "Alibaba Cloud · alibabacloud devops mcp server",
    "publisher": "Alibaba Cloud",
    "description": "Alibaba Cloud DevOps (Yunxiao) projects, code and pipelines",
    "docs": "https://github.com/aliyun/alibabacloud-devops-mcp-server",
    "identities": [
      "aliyun/alibabacloud-devops-mcp-server"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Cloud and DevOps"
  },
  {
    "id": "vendor-hostinger-api-mcp-server",
    "title": "Hostinger · api mcp server",
    "publisher": "Hostinger",
    "description": "Manage Hostinger hosting, domains and VPS through the API",
    "docs": "https://github.com/hostinger/api-mcp-server",
    "identities": [
      "hostinger/api-mcp-server"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Cloud and DevOps"
  },
  {
    "id": "vendor-harness-mcp-server",
    "title": "Harness · mcp server",
    "publisher": "Harness",
    "description": "Work with Harness pipelines, services and environments",
    "docs": "https://github.com/harness/mcp-server",
    "identities": [
      "harness/mcp-server"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Cloud and DevOps"
  },
  {
    "id": "vendor-circleci-mcp-server-circleci",
    "title": "CircleCI · mcp server circleci",
    "publisher": "CircleCI",
    "description": "Debug failed builds and manage CircleCI pipelines",
    "docs": "https://github.com/CircleCI-Public/mcp-server-circleci",
    "identities": [
      "circleci-public/mcp-server-circleci"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Cloud and DevOps"
  },
  {
    "id": "vendor-netlify-netlify-mcp",
    "title": "Netlify · netlify mcp",
    "publisher": "Netlify",
    "description": "Create, build and deploy sites on Netlify",
    "docs": "https://github.com/netlify/netlify-mcp",
    "identities": [
      "netlify/netlify-mcp"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Cloud and DevOps"
  },
  {
    "id": "vendor-buildkite-buildkite-mcp-server",
    "title": "Buildkite · buildkite mcp server",
    "publisher": "Buildkite",
    "description": "Inspect Buildkite pipelines, builds and logs",
    "docs": "https://github.com/buildkite/buildkite-mcp-server",
    "identities": [
      "buildkite/buildkite-mcp-server"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Cloud and DevOps"
  },
  {
    "id": "vendor-tencent-cos-mcp",
    "title": "Tencent · cos mcp",
    "publisher": "Tencent",
    "description": "Tencent Cloud COS object storage and data processing",
    "docs": "https://github.com/Tencent/cos-mcp",
    "identities": [
      "tencent/cos-mcp"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Cloud and DevOps"
  },
  {
    "id": "vendor-aiven-mcp-aiven",
    "title": "Aiven · mcp aiven",
    "publisher": "Aiven",
    "description": "Navigate Aiven projects and manage PostgreSQL, Kafka, ClickHouse and OpenSearch",
    "docs": "https://github.com/Aiven-Open/mcp-aiven",
    "identities": [
      "aiven-open/mcp-aiven"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Cloud and DevOps"
  },
  {
    "id": "vendor-vercel",
    "title": "Vercel",
    "publisher": "Vercel",
    "description": "Manage Vercel projects and deployments (Claude)",
    "docs": "https://vercel.com/docs/mcp/vercel-mcp",
    "identities": [],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Cloud and DevOps"
  },
  {
    "id": "vendor-terraform",
    "title": "Terraform",
    "publisher": "HashiCorp",
    "description": "Terraform registry and workspace tools",
    "docs": "https://github.com/hashicorp/terraform-mcp-server",
    "identities": [
      "hashicorp/terraform-mcp-server"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Cloud and DevOps"
  },
  {
    "id": "vendor-docker-mcp-toolkit",
    "title": "Docker MCP Toolkit",
    "publisher": "Docker",
    "description": "Docker's MCP gateway for running MCP servers in containers",
    "docs": "https://github.com/docker/mcp-gateway",
    "identities": [
      "docker/mcp-gateway"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Cloud and DevOps"
  },
  {
    "id": "vendor-railway",
    "title": "Railway",
    "publisher": "Railway",
    "description": "Deploy and manage Railway projects (Claude)",
    "docs": "https://docs.railway.com/ai/mcp-server",
    "identities": [],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Cloud and DevOps"
  },
  {
    "id": "vendor-octopus-deploy",
    "title": "Octopus Deploy",
    "publisher": "Octopus Deploy",
    "description": "Octopus Deploy releases and deployments",
    "docs": "https://github.com/OctopusDeploy/mcp-server",
    "identities": [
      "octopusdeploy/mcp-server"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Cloud and DevOps"
  },
  {
    "id": "vendor-cloudflare-code-mode",
    "title": "Cloudflare Code Mode",
    "publisher": "Cloudflare",
    "description": "Entire Cloudflare API through search and execute tools",
    "docs": "https://github.com/cloudflare/mcp",
    "identities": [
      "cloudflare/mcp"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Cloud and DevOps"
  },
  {
    "id": "vendor-docker-hub",
    "title": "Docker Hub",
    "publisher": "Docker",
    "description": "Search Docker Hub repositories and images",
    "docs": "https://github.com/docker/hub-mcp",
    "identities": [
      "docker/hub-mcp"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Cloud and DevOps"
  },
  {
    "id": "vendor-alibaba-cloud-ops",
    "title": "Alibaba Cloud Ops",
    "publisher": "Alibaba Cloud",
    "description": "Operate Alibaba Cloud resources like ECS and monitoring",
    "docs": "https://github.com/aliyun/alibaba-cloud-ops-mcp-server",
    "identities": [
      "aliyun/alibaba-cloud-ops-mcp-server"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Cloud and DevOps"
  },
  {
    "id": "vendor-render",
    "title": "Render",
    "publisher": "Render",
    "description": "Deploy and manage services, databases and environments on Render (Claude)",
    "docs": "https://render.com/docs/mcp-server",
    "identities": [],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Cloud and DevOps"
  },
  {
    "id": "vendor-buddy",
    "title": "Buddy",
    "publisher": "Buddy",
    "description": "Run pipelines, manage sandboxes and read logs in Buddy",
    "docs": "https://buddy.works/docs/ai-agents/mcp",
    "identities": [],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Cloud and DevOps"
  },
  {
    "id": "vendor-clickhouse-mcp-clickhouse",
    "title": "ClickHouse · mcp clickhouse",
    "publisher": "ClickHouse",
    "description": "Run analytical queries on ClickHouse",
    "docs": "https://github.com/ClickHouse/mcp-clickhouse",
    "identities": [
      "clickhouse/mcp-clickhouse"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Databases and Data"
  },
  {
    "id": "vendor-neon-mcp-server-neon",
    "title": "Neon · mcp server neon",
    "publisher": "Neon",
    "description": "Manage Neon serverless Postgres projects and branches",
    "docs": "https://github.com/neondatabase/mcp-server-neon",
    "identities": [
      "neondatabase/mcp-server-neon"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Databases and Data"
  },
  {
    "id": "vendor-dbt-labs-dbt-mcp",
    "title": "dbt Labs · dbt mcp",
    "publisher": "dbt Labs",
    "description": "Expose dbt models, metrics and the semantic layer to agents",
    "docs": "https://github.com/dbt-labs/dbt-mcp",
    "identities": [
      "dbt-labs/dbt-mcp"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Databases and Data"
  },
  {
    "id": "vendor-chroma-chroma-mcp",
    "title": "Chroma · chroma mcp",
    "publisher": "Chroma",
    "description": "Vector search and collections on Chroma",
    "docs": "https://github.com/chroma-core/chroma-mcp",
    "identities": [
      "chroma-core/chroma-mcp"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Databases and Data"
  },
  {
    "id": "vendor-motherduck-mcp-server-motherduck",
    "title": "MotherDuck · mcp server motherduck",
    "publisher": "MotherDuck",
    "description": "Query DuckDB and MotherDuck",
    "docs": "https://github.com/motherduckdb/mcp-server-motherduck",
    "identities": [
      "motherduckdb/mcp-server-motherduck"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Databases and Data"
  },
  {
    "id": "vendor-zilliz-mcp-server-milvus",
    "title": "Zilliz · mcp server milvus",
    "publisher": "Zilliz",
    "description": "Vector search on Milvus",
    "docs": "https://github.com/zilliztech/mcp-server-milvus",
    "identities": [
      "zilliztech/mcp-server-milvus"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Databases and Data"
  },
  {
    "id": "vendor-meilisearch-meilisearch-mcp",
    "title": "Meilisearch · meilisearch mcp",
    "publisher": "Meilisearch",
    "description": "Manage Meilisearch indexes and run searches",
    "docs": "https://github.com/meilisearch/meilisearch-mcp",
    "identities": [
      "meilisearch/meilisearch-mcp"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Databases and Data"
  },
  {
    "id": "vendor-starrocks-mcp-server-starrocks",
    "title": "StarRocks · mcp server starrocks",
    "publisher": "StarRocks",
    "description": "Query StarRocks analytics databases",
    "docs": "https://github.com/StarRocks/mcp-server-starrocks",
    "identities": [
      "starrocks/mcp-server-starrocks"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Databases and Data"
  },
  {
    "id": "vendor-tinybird-mcp-tinybird",
    "title": "Tinybird · mcp tinybird",
    "publisher": "Tinybird",
    "description": "Query Tinybird data sources and endpoints",
    "docs": "https://github.com/tinybirdco/mcp-tinybird",
    "identities": [
      "tinybirdco/mcp-tinybird"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Databases and Data"
  },
  {
    "id": "vendor-teradata-teradata-mcp-server",
    "title": "Teradata · teradata mcp server",
    "publisher": "Teradata",
    "description": "Teradata data and analytics tools",
    "docs": "https://github.com/Teradata/teradata-mcp-server",
    "identities": [
      "teradata/teradata-mcp-server"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Databases and Data"
  },
  {
    "id": "vendor-unstructured-uns-mcp",
    "title": "Unstructured · UNS MCP",
    "publisher": "Unstructured",
    "description": "Process and ingest unstructured documents with Unstructured",
    "docs": "https://github.com/Unstructured-IO/UNS-MCP",
    "identities": [
      "unstructured-io/uns-mcp"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Databases and Data"
  },
  {
    "id": "vendor-couchbase-mcp-server-couchbase",
    "title": "Couchbase · mcp server couchbase",
    "publisher": "Couchbase",
    "description": "Query and manage Couchbase clusters",
    "docs": "https://github.com/couchbase/mcp-server-couchbase",
    "identities": [
      "couchbase/mcp-server-couchbase"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Databases and Data"
  },
  {
    "id": "vendor-singlestore-mcp-server-singlestore",
    "title": "SingleStore · mcp server singlestore",
    "publisher": "SingleStore",
    "description": "Interact with SingleStore databases and workspaces",
    "docs": "https://github.com/singlestore-labs/mcp-server-singlestore",
    "identities": [
      "singlestore-labs/mcp-server-singlestore"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Databases and Data"
  },
  {
    "id": "vendor-greptime-greptimedb-mcp-server",
    "title": "Greptime · greptimedb mcp server",
    "publisher": "Greptime",
    "description": "Query GreptimeDB time series data",
    "docs": "https://github.com/GreptimeTeam/greptimedb-mcp-server",
    "identities": [
      "greptimeteam/greptimedb-mcp-server"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Databases and Data"
  },
  {
    "id": "vendor-planetscale",
    "title": "PlanetScale",
    "publisher": "PlanetScale",
    "description": "Query and manage PlanetScale databases (Claude)",
    "docs": "https://planetscale.com/docs/connect/mcp",
    "identities": [],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Databases and Data"
  },
  {
    "id": "vendor-xata",
    "title": "Xata",
    "publisher": "Xata",
    "description": "Xata Postgres databases",
    "docs": "https://github.com/xataio/mcp",
    "identities": [
      "xataio/mcp"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Databases and Data"
  },
  {
    "id": "vendor-qdrant",
    "title": "Qdrant",
    "publisher": "Qdrant",
    "description": "Vector search with Qdrant",
    "docs": "https://github.com/qdrant/mcp-server-qdrant",
    "identities": [
      "qdrant/mcp-server-qdrant"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Databases and Data"
  },
  {
    "id": "vendor-airtable",
    "title": "Airtable",
    "publisher": "Airtable",
    "description": "Official Airtable MCP server for bases and records (Claude)",
    "docs": "https://support.airtable.com/articles/9897799762-using-the-airtable-mcp-server",
    "identities": [],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Databases and Data"
  },
  {
    "id": "vendor-kaggle",
    "title": "Kaggle",
    "publisher": "Kaggle",
    "description": "Notebooks, competitions, datasets and models on Kaggle",
    "docs": "https://www.kaggle.com/docs/mcp",
    "identities": [],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Databases and Data"
  },
  {
    "id": "vendor-elasticsearch",
    "title": "Elasticsearch",
    "publisher": "Elastic",
    "description": "Query Elasticsearch data through the Elastic Agent Builder MCP endpoint",
    "docs": "https://www.elastic.co/docs/explore-analyze/ai-features/agent-builder/mcp-server",
    "identities": [],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Databases and Data"
  },
  {
    "id": "vendor-pinecone-assistant",
    "title": "Pinecone Assistant",
    "publisher": "Pinecone",
    "description": "Retrieve context from a Pinecone Assistant",
    "docs": "https://github.com/pinecone-io/assistant-mcp",
    "identities": [
      "pinecone-io/assistant-mcp"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Databases and Data"
  },
  {
    "id": "vendor-prisma",
    "title": "Prisma",
    "publisher": "Prisma",
    "description": "Manage Prisma databases and migrations from AI assistants",
    "docs": "https://github.com/prisma/prisma",
    "identities": [
      "prisma/prisma"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Databases and Data"
  },
  {
    "id": "vendor-convex",
    "title": "Convex",
    "publisher": "Convex",
    "description": "Inspect and query Convex reactive databases",
    "docs": "https://github.com/get-convex/convex-backend",
    "identities": [
      "get-convex/convex-backend"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Databases and Data"
  },
  {
    "id": "vendor-snowflake",
    "title": "Snowflake",
    "publisher": "Snowflake",
    "description": "Snowflake Cortex AI and object management",
    "docs": "https://github.com/Snowflake-Labs/mcp",
    "identities": [
      "snowflake-labs/mcp"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Databases and Data"
  },
  {
    "id": "vendor-grafana-mcp-grafana",
    "title": "Grafana · mcp grafana",
    "publisher": "Grafana",
    "description": "Search dashboards, query datasources and investigate incidents in Grafana",
    "docs": "https://github.com/grafana/mcp-grafana",
    "identities": [
      "grafana/mcp-grafana"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Observability and Analytics"
  },
  {
    "id": "vendor-comet-opik-mcp",
    "title": "Comet · opik mcp",
    "publisher": "Comet",
    "description": "Comet Opik LLM observability and evaluation",
    "docs": "https://github.com/comet-ml/opik-mcp",
    "identities": [
      "comet-ml/opik-mcp"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Observability and Analytics"
  },
  {
    "id": "vendor-langfuse-mcp-server-langfuse",
    "title": "Langfuse · mcp server langfuse",
    "publisher": "Langfuse",
    "description": "Access Langfuse prompt management",
    "docs": "https://github.com/langfuse/mcp-server-langfuse",
    "identities": [
      "langfuse/mcp-server-langfuse"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Observability and Analytics"
  },
  {
    "id": "vendor-pydantic-logfire-mcp",
    "title": "Pydantic · logfire mcp",
    "publisher": "Pydantic",
    "description": "Query traces and metrics from Pydantic Logfire",
    "docs": "https://github.com/pydantic/logfire-mcp",
    "identities": [
      "pydantic/logfire-mcp"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Observability and Analytics"
  },
  {
    "id": "vendor-posthog-mcp",
    "title": "PostHog · mcp",
    "publisher": "PostHog",
    "description": "Product analytics, feature flags and error tracking from PostHog",
    "docs": "https://github.com/PostHog/mcp",
    "identities": [
      "posthog/mcp"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Observability and Analytics"
  },
  {
    "id": "vendor-axiom-mcp-server-axiom",
    "title": "Axiom · mcp server axiom",
    "publisher": "Axiom",
    "description": "Query logs and traces in Axiom",
    "docs": "https://github.com/axiomhq/mcp-server-axiom",
    "identities": [
      "axiomhq/mcp-server-axiom"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Observability and Analytics"
  },
  {
    "id": "vendor-incident-io-incidentio-mcp-golang",
    "title": "incident.io · incidentio mcp golang",
    "publisher": "incident.io",
    "description": "Manage incidents in incident.io",
    "docs": "https://github.com/incident-io/incidentio-mcp-golang",
    "identities": [
      "incident-io/incidentio-mcp-golang"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Observability and Analytics"
  },
  {
    "id": "vendor-ibm-instana-mcp-instana",
    "title": "IBM Instana · mcp instana",
    "publisher": "IBM Instana",
    "description": "IBM Instana application performance monitoring",
    "docs": "https://github.com/instana/mcp-instana",
    "identities": [
      "instana/mcp-instana"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Observability and Analytics"
  },
  {
    "id": "vendor-contentsquare",
    "title": "Contentsquare",
    "publisher": "Contentsquare",
    "description": "Session replay, rage clicks, funnels from Contentsquare (Claude)",
    "docs": "https://contentsquare.com/platform/capabilities/mcp-server",
    "identities": [],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Observability and Analytics"
  },
  {
    "id": "vendor-netdata",
    "title": "Netdata",
    "publisher": "Netdata",
    "description": "Infrastructure monitoring and root cause analysis with Netdata",
    "docs": "https://github.com/netdata/netdata/blob/master/src/web/mcp/README.md",
    "identities": [],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Observability and Analytics"
  },
  {
    "id": "vendor-victoriametrics",
    "title": "VictoriaMetrics",
    "publisher": "VictoriaMetrics",
    "description": "Query VictoriaMetrics instances and read its docs",
    "docs": "https://github.com/VictoriaMetrics/mcp-victoriametrics",
    "identities": [
      "victoriametrics/mcp-victoriametrics"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Observability and Analytics"
  },
  {
    "id": "vendor-arize-phoenix",
    "title": "Arize Phoenix",
    "publisher": "Arize",
    "description": "LLM observability and evaluation with Phoenix",
    "docs": "https://github.com/Arize-ai/phoenix",
    "identities": [
      "arize-ai/phoenix"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Observability and Analytics"
  },
  {
    "id": "vendor-datadog",
    "title": "Datadog",
    "publisher": "Datadog",
    "description": "Query Datadog logs, metrics, traces and incidents (Claude)",
    "docs": "https://docs.datadoghq.com/mcp_server",
    "identities": [],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Observability and Analytics"
  },
  {
    "id": "vendor-browserbase-mcp-server-browserbase",
    "title": "Browserbase · mcp server browserbase",
    "publisher": "Browserbase",
    "description": "Cloud browser sessions and automation with Browserbase",
    "docs": "https://github.com/browserbase/mcp-server-browserbase",
    "identities": [
      "browserbase/mcp-server-browserbase"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Browser Automation and Web Data"
  },
  {
    "id": "vendor-bright-data-brightdata-mcp",
    "title": "Bright Data · brightdata mcp",
    "publisher": "Bright Data",
    "description": "Web access, scraping and unblocking with Bright Data",
    "docs": "https://github.com/brightdata/brightdata-mcp",
    "identities": [
      "brightdata/brightdata-mcp"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Browser Automation and Web Data"
  },
  {
    "id": "vendor-mozilla-firefox-devtools-mcp",
    "title": "Mozilla · firefox devtools mcp",
    "publisher": "Mozilla",
    "description": "Control and debug Firefox through DevTools",
    "docs": "https://github.com/mozilla/firefox-devtools-mcp",
    "identities": [
      "mozilla/firefox-devtools-mcp"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Browser Automation and Web Data"
  },
  {
    "id": "vendor-browserstack-mcp-server",
    "title": "BrowserStack · mcp server",
    "publisher": "BrowserStack",
    "description": "Test on real browsers and devices with BrowserStack",
    "docs": "https://github.com/browserstack/mcp-server",
    "identities": [
      "browserstack/mcp-server"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Browser Automation and Web Data"
  },
  {
    "id": "vendor-oxylabs-oxylabs-mcp",
    "title": "Oxylabs · oxylabs mcp",
    "publisher": "Oxylabs",
    "description": "Web scraping through Oxylabs",
    "docs": "https://github.com/oxylabs/oxylabs-mcp",
    "identities": [
      "oxylabs/oxylabs-mcp"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Browser Automation and Web Data"
  },
  {
    "id": "vendor-screenshotone-mcp",
    "title": "ScreenshotOne · mcp",
    "publisher": "ScreenshotOne",
    "description": "Render website screenshots with ScreenshotOne",
    "docs": "https://github.com/screenshotone/mcp",
    "identities": [
      "screenshotone/mcp"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Browser Automation and Web Data"
  },
  {
    "id": "vendor-decodo-mcp-server",
    "title": "Decodo · mcp server",
    "publisher": "Decodo",
    "description": "Web scraping and proxy tools from Decodo",
    "docs": "https://github.com/Decodo/mcp-server",
    "identities": [
      "decodo/mcp-server"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Browser Automation and Web Data"
  },
  {
    "id": "vendor-apify",
    "title": "Apify",
    "publisher": "Apify",
    "description": "Run Apify Actors for scraping and automation (Claude)",
    "docs": "https://github.com/apify/apify-mcp-server",
    "identities": [
      "apify/apify-mcp-server"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Browser Automation and Web Data"
  },
  {
    "id": "vendor-firecrawl",
    "title": "Firecrawl",
    "publisher": "Firecrawl",
    "description": "Search, scrape and crawl the web; query Firecrawl Alexandria data (Claude)",
    "docs": "https://github.com/firecrawl/firecrawl-mcp-server",
    "identities": [
      "firecrawl/firecrawl-mcp-server"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Browser Automation and Web Data"
  },
  {
    "id": "vendor-scrapfly",
    "title": "Scrapfly",
    "publisher": "Scrapfly",
    "description": "Web scraping and data extraction via Scrapfly",
    "docs": "https://github.com/scrapfly/scrapfly-mcp",
    "identities": [
      "scrapfly/scrapfly-mcp"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Browser Automation and Web Data"
  },
  {
    "id": "vendor-exa-exa-mcp-server",
    "title": "Exa · exa mcp server",
    "publisher": "Exa",
    "description": "AI web search and code context with Exa",
    "docs": "https://github.com/exa-labs/exa-mcp-server",
    "identities": [
      "exa-labs/exa-mcp-server"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Search and Research"
  },
  {
    "id": "vendor-ref-ref-tools-mcp",
    "title": "Ref · ref tools mcp",
    "publisher": "Ref",
    "description": "Up to date docs search for coding agents",
    "docs": "https://github.com/ref-tools/ref-tools-mcp",
    "identities": [
      "ref-tools/ref-tools-mcp"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Search and Research"
  },
  {
    "id": "vendor-kagi-kagimcp",
    "title": "Kagi · kagimcp",
    "publisher": "Kagi",
    "description": "Search the web with Kagi",
    "docs": "https://github.com/kagisearch/kagimcp",
    "identities": [
      "kagisearch/kagimcp"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Search and Research"
  },
  {
    "id": "vendor-serpapi-serpapi-mcp",
    "title": "SerpApi · serpapi mcp",
    "publisher": "SerpApi",
    "description": "Search engine results through SerpApi",
    "docs": "https://github.com/serpapi/serpapi-mcp",
    "identities": [
      "serpapi/serpapi-mcp"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Search and Research"
  },
  {
    "id": "vendor-tavily",
    "title": "Tavily",
    "publisher": "Tavily",
    "description": "Web search and extraction with Tavily (Claude)",
    "docs": "https://github.com/tavily-ai/tavily-mcp",
    "identities": [
      "tavily-ai/tavily-mcp"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Search and Research"
  },
  {
    "id": "vendor-perplexity",
    "title": "Perplexity",
    "publisher": "Perplexity",
    "description": "Web search with Perplexity",
    "docs": "https://github.com/perplexityai/modelcontextprotocol",
    "identities": [
      "perplexityai/modelcontextprotocol"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Search and Research"
  },
  {
    "id": "vendor-parallel-search",
    "title": "Parallel Search",
    "publisher": "Parallel",
    "description": "Web search for AI agents via Parallel (Claude)",
    "docs": "https://github.com/parallel-web/search-mcp",
    "identities": [
      "parallel-web/search-mcp"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Search and Research"
  },
  {
    "id": "vendor-brave-search",
    "title": "Brave Search",
    "publisher": "Brave",
    "description": "Web, local and image search with Brave",
    "docs": "https://github.com/brave/brave-search-mcp-server",
    "identities": [
      "brave/brave-search-mcp-server"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Search and Research"
  },
  {
    "id": "vendor-jina-ai",
    "title": "Jina AI",
    "publisher": "Jina AI",
    "description": "Search, read and embed the web with Jina AI",
    "docs": "https://github.com/jina-ai/MCP",
    "identities": [
      "jina-ai/mcp"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Search and Research"
  },
  {
    "id": "vendor-you-com",
    "title": "You.com",
    "publisher": "You.com",
    "description": "Web search, page contents and research with You.com",
    "docs": "https://github.com/youdotcom-oss/mcp",
    "identities": [
      "youdotcom-oss/mcp"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Search and Research"
  },
  {
    "id": "vendor-jetbrains-mcp-jetbrains",
    "title": "JetBrains · mcp jetbrains",
    "publisher": "JetBrains",
    "description": "Drive JetBrains IDEs from MCP clients",
    "docs": "https://github.com/JetBrains/mcp-jetbrains",
    "identities": [
      "jetbrains/mcp-jetbrains"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Developer Tools"
  },
  {
    "id": "vendor-gitkraken-gk-cli",
    "title": "GitKraken · gk cli",
    "publisher": "GitKraken",
    "description": "GitKraken CLI with a built-in MCP server for Git and issue tracking",
    "docs": "https://github.com/gitkraken/gk-cli",
    "identities": [
      "gitkraken/gk-cli"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Developer Tools"
  },
  {
    "id": "vendor-e2b-mcp-server",
    "title": "E2B · mcp server",
    "publisher": "E2B",
    "description": "Run code in secure E2B sandboxes",
    "docs": "https://github.com/e2b-dev/mcp-server",
    "identities": [
      "e2b-dev/mcp-server"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Developer Tools"
  },
  {
    "id": "vendor-postman-postman-mcp-server",
    "title": "Postman · postman mcp server",
    "publisher": "Postman",
    "description": "Work with Postman collections, workspaces and APIs",
    "docs": "https://github.com/postmanlabs/postman-mcp-server",
    "identities": [
      "postmanlabs/postman-mcp-server"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Developer Tools"
  },
  {
    "id": "vendor-context7",
    "title": "Context7",
    "publisher": "Upstash",
    "description": "Up to date library docs for coding agents (Claude)",
    "docs": "https://github.com/upstash/context7",
    "identities": [
      "upstash/context7"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Developer Tools"
  },
  {
    "id": "vendor-hugging-face",
    "title": "Hugging Face",
    "publisher": "Hugging Face",
    "description": "Hugging Face Hub models, datasets and Spaces (Claude)",
    "docs": "https://github.com/huggingface/hf-mcp-server",
    "identities": [
      "huggingface/hf-mcp-server"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Developer Tools"
  },
  {
    "id": "vendor-stack-overflow",
    "title": "Stack Overflow",
    "publisher": "Stack Overflow",
    "description": "Stack Overflow knowledge for AI assistants (Claude)",
    "docs": "https://github.com/StackExchange/Stack-MCP",
    "identities": [
      "stackexchange/stack-mcp"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Developer Tools"
  },
  {
    "id": "vendor-configcat",
    "title": "ConfigCat",
    "publisher": "ConfigCat",
    "description": "Manage ConfigCat feature flags and settings",
    "docs": "https://github.com/configcat/mcp-server",
    "identities": [
      "configcat/mcp-server"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Developer Tools"
  },
  {
    "id": "vendor-devcycle",
    "title": "DevCycle",
    "publisher": "DevCycle",
    "description": "Create and manage DevCycle feature flags",
    "docs": "https://github.com/DevCycleHQ/cli",
    "identities": [
      "devcyclehq/cli"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Developer Tools"
  },
  {
    "id": "vendor-apollo-graphql",
    "title": "Apollo GraphQL",
    "publisher": "Apollo GraphQL",
    "description": "Expose GraphQL APIs as MCP tools",
    "docs": "https://github.com/apollographql/apollo-mcp-server",
    "identities": [
      "apollographql/apollo-mcp-server"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Developer Tools"
  },
  {
    "id": "vendor-semgrep-mcp",
    "title": "Semgrep · mcp",
    "publisher": "Semgrep",
    "description": "Scan code for security issues with Semgrep",
    "docs": "https://github.com/semgrep/mcp",
    "identities": [
      "semgrep/mcp"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Security and Code Quality"
  },
  {
    "id": "vendor-sonarsource-sonarqube-mcp-server",
    "title": "SonarSource · sonarqube mcp server",
    "publisher": "SonarSource",
    "description": "SonarQube code quality and security analysis",
    "docs": "https://github.com/SonarSource/sonarqube-mcp-server",
    "identities": [
      "sonarsource/sonarqube-mcp-server"
    ],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Security and Code Quality"
  },
  {
    "id": "vendor-1password",
    "title": "1Password",
    "publisher": "1Password",
    "description": "Manage 1Password Environments without exposing secrets",
    "docs": "https://www.1password.dev/environments/mcp-server",
    "identities": [],
    "setup": "Publisher documentation · review requirements before configuring.",
    "category": "Security and Code Quality"
  }
];
export function findVendors(query:string): VendorEntry[] {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return vendorCatalog.filter(v => words.every(w => [v.title,v.publisher,v.description,v.id,...v.identities].join(' ').toLowerCase().includes(w)));
}
