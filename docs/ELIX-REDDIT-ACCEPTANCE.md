# Managed Reddit replacement

One preferred Reddit entry in the curated Explore/Third-party catalog. The old keyless npm preset is retired from batch setup. The public registry remains a general discovery interface; no upstream repos are deleted. Existing legacy server removal requires the explicit local Remove old Reddit MCP button, matched by name and exact known preset identity. No local data is modified by the Git update alone.

## Developer provisioning
For a local development/test installation, provision a dedicated, least-privilege Composio project key as the backend process environment variable ELIX_COMPOSIO_PROJECT_KEY. This is a Composio credential, not a Reddit developer API key. Do not distribute a production project key inside a desktop installer or ask end users to enter it. Production needs a secure developer-operated provisioning backend. No key is committed or returned by the setup status endpoint. Server config uses an environment reference, not the literal secret.

The implementation uses documented v3.1 session creation and link APIs, explicitly restricts toolkits to Reddit, disables workbench and connection-management and rejects unexpected response scopes/URLs. Open the returned authorization link and verify the ACTIVE account before registering. The connector is private. Tool discovery and actual action testing are separate gates. No automatic posts, edits or deletes. The link and pending attempt are in memory for ten minutes; restarting the backend interrupts this attempt. Provider endpoint/schema compatibility and credentials are unverified until live acceptance.

References: https://docs.composio.dev/reference/api-reference/tool-router/postToolRouterSession and https://docs.composio.dev/reference/api-reference/tool-router/postToolRouterSessionBySessionIdLink
