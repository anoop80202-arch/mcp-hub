# ELIX MCP Hub

A standalone local MCP management application in the ELIX ecosystem, based on the Apache-2.0 licensed MCPHub project. No ELIX shell or agent process is needed. Future ELIX integration can use the existing MCP endpoints; no integration is implemented by this change.

## Windows standalone mode

1. From the repository root, run `Install ELIX Connect.cmd` if dependencies are not already installed.
2. Stop the development launcher (Ctrl+C in its terminal). Do not run two hub instances against the same settings.
3. Run `npx --yes pnpm@10.34.9 run build` after pulling source changes, before standalone startup.
4. Open `Start ELIX MCP Hub.cmd`. It launches only the compiled backend; that backend serves the compiled dashboard too. Keep the terminal open and visit http://127.0.0.1:3000/ after startup. Ctrl+C stops the service.

The standalone launcher binds to loopback and shares the existing local settings at `data/mcp_settings.dev.json`. It initializes that file only when absent, using the empty-server default configuration. No saved servers, accounts or credentials are reset. Both Windows launchers now open the dashboard without a login prompt in local desktop mode. The existing account configuration is preserved; network deployments must use their normal authentication policy. Local desktop mode trusts programs running on your computer, grants the existing guest administrator permissions, and does not support account-specific credentials. Upstream MCP OAuth and credentials are not disabled. Do not expose this development-oriented local launcher publicly. Set a strong persistent JWT_SECRET in your local environment if persistent login sessions are needed. The launcher requires Node and the installed dependencies; this is not a packaged native executable.

## Automatic Windows development updates (no terminal required)

One-time opt-in: close the old development terminal and any separate Git polling loop, synchronize to this version, and double-click `Enable ELIX Automatic Updates.vbs` in the repository. The confirmation enables an ordinary current-user Windows Startup shortcut. No administrator privileges are required. A hidden Node supervisor checks the exact approved GitHub repository and elix-dev branch approximately every ten seconds. It accepts fast-forward updates only, leaves dirty worktrees and divergent history untouched, hot reloads frontend changes, restarts its own application process tree for backend or launcher changes, and runs the locked install only when dependencies change or are missing. Backend restarts can interrupt active MCP calls. The desktop launcher compiles the backend and starts the normal Node entry point; backend source updates restart it, while frontend edits retain Vite hot reload. The background supervisor checks that the actual login-free backend API is ready and restarts stalled managed processes after a startup grace period. Local data and settings are not reset. The repository is executable software: enabling this opts into running future changes pushed to the approved branch.

Open http://127.0.0.1:5173/ and refresh after a change. The supervisor starts at Windows sign-in. Its diagnostics are in `data/elix-auto-update.log`. To stop the application and remove automatic startup, double-click `Disable ELIX Automatic Updates.vbs`. To start it manually without enabling startup, double-click `Run ELIX Background.vbs`. Do not run the older sync loop or a second launcher at the same time. If ports are already occupied, the updater will not terminate unrelated processes.

## Development mode

Use the existing `Start ELIX Connect.cmd` to run both the backend at port 3000 and the hot-reloading Vite frontend at http://127.0.0.1:5173/ in one foreground terminal, with labeled logs. Keep that terminal open. Ctrl+C stops both services. Both this launcher and `npx --yes pnpm@10.34.9 run dev` enable local desktop mode. Use `pnpm dev:upstream` only for the original authentication-enabled development mode. The frontend waits for confirmed backend auth policy; a failed connection is not treated as a login requirement. The legacy filename is retained for compatibility. Pull changes with `git pull --ff-only` on `elix-dev`. Do not use both launch modes simultaneously. Restart the launcher after this update, because the desktop mode flag is read from the process environment. Do not set ELIX_LOCAL_DESKTOP on a network-facing or reverse-proxied deployment.

## Everyday community integrations

MCP Store → Third-party includes the existing WhatsApp setup and actionable Reddit (keyless archive, pinned npm package) and X (PostOnce hosted service) presets. Review and consent to a connector before it is configured. Existing server controls report actual connection status and tool discovery, not assumed availability. Telegram has a guided local Windows setup using WireCat's automatic registration for new sessions. Existing paired chigwell sessions are retained. See the Telegram pairing section below. Discord, Instagram, YouTube and email remain pending managed-runtime or secure authorization implementation. No new application is automatically installed or account accessed.

### Telegram pairing

New Telegram connections use the pinned published WireCat CLI 0.144.11 (Windows x64; Node 22.19+ or 24+). Choose Third-party → Set up Telegram, consent, and enter a phone number and registration verification code only if prompted locally. The CLI uses automatic app registration and presents a QR code inside ELIX. No manual API-key fields or browser login are used. Existing paired chigwell sessions are preserved. New sessions are read-only and use a private local WireCat profile. The CLI stores its own account credentials and session; do not export or share the local data directory. The backend verifies the live account before it creates one MCP server configuration. Actual Windows installation, registration, QR rendering and tool calls require live verification. The connector uses three upstream MCP tool groups, not a claimed count of individual actions. Review Telegram's current API and content-use terms before deployment.

## MCP Store and WhatsApp pairing

Official displays reviewed company documentation and supported configuration presets, independently of live discovery catalogs. Third-party is the community catalog, with unverified items explicitly labeled. Public Registry and Discovery remain available for additional integrations; no catalog flag alone proves vendor ownership.

For WhatsApp choose Third-party → Set up WhatsApp. Explicit consent is required. ELIX checks Git, Go, UV and GCC, downloads a pinned community revision, patches the REST listener to loopback and produces real QR PNGs from the bridge, builds the Go bridge and prepares the locked Python environment. Install missing prerequisites from their vendor sites. Pair your own phone, then add the MCP server. QR payloads and upstream chat logs are not saved by ELIX. The bridge itself stores WhatsApp session and message history locally under the settings directory. Reopen setup and start the bridge after an ELIX restart; existing session files are preserved. To unlink, use your phone. The bridge's upstream API has no authentication; do not expose it to other devices. Live WhatsApp pairing requires a real account and is not covered by automated CI. Provider-specific OAuth, restricted client allowlists, app registration and other integration requirements vary.

## Compatibility

The original MCPHub package identifier, CLI commands, environment variables, settings schema, routes and Apache-2.0 license are retained. Custom dashboard titles remain supported. Upstream documentation and catalog references retain their upstream identity. No agent integration or native installer is provided yet.

## Previous source snapshot notes

# ELIX MCP Hub — development source snapshot

Based on MCPHub commit `49c58e81c8806788319f9c7a2b745bcbd587b798` (the uploaded Git archive). Original upstream source, documentation and Apache-2.0 LICENSE retained. ELIX modifications are marked in this file and the source. No Git commit or push was made. This source snapshot has no `.git` history, dependencies or runtime account data.

## Windows preview

1. Stop the previous MCPHub frontend and backend (Ctrl+C in their terminals) to free ports 5173 and 3000. Leave the original ELIX project untouched.
2. Extract to a separate directory, e.g. `C:\elix-connect-preview\elix-connect`. Do not extract into the existing Git working tree.
3. Double-click `Install ELIX Connect.cmd` once. This installs the exact pnpm version from package.json (10.34.9) and the original lockfile.
4. Double-click `Start ELIX Connect.cmd`. Keep the launcher terminal open. Browse to http://127.0.0.1:5173/ once both services are ready.
5. Fresh development login is normally admin / admin123; change the password before connecting real services. The launcher binds only to loopback. Do not use this as a public service. Default sample MCP servers are disabled in the fresh configuration to avoid automatically running unreviewed packages; enable them selectively if needed. Fetch requires uvx when enabled.

## Modifications

- Dark ELIX theme and brand; dashboard redesign with live statistics and server cards; removed visible gateway endpoint panel.
- Dashboard, Servers, MCP Store and Settings are the main navigation. Groups are hidden; optional prompts, skills, resources, users, activity and logs are linked from Settings where upstream permissions allow. Gateway endpoint copy controls are under advanced settings for administrators. Backend routes, permissions, MCP endpoints and data model remain in place.
- Server rows are compact, use neutral/blue status symbols with labels, retain error and account actions, and place transport, visibility and context footprint in expandable technical details.
- MCP Store splits current-page results into Official, Third-party and Unverified categories. Catalog official flags and exact known identities are preliminary provenance signals, not cryptographic verification or security endorsement. Unknowns are not automatically labeled official. Catalog-wide indexing and verification (including Adobe) are not implemented. No service accounts have been connected or tested here.
- Windows dev launcher invokes tsx through node.exe to avoid direct pnpm.cmd spawn EINVAL. Local preview scripts and icon added; Vite proxy respects the loopback setting.

## Validation and later Git integration

This is full source, not a compiled installer. Static syntax and archive checks were performed; the dependencies, actual Windows startup, full typecheck/build, live UI and MCP connections require local testing. Keep the original clone at `C:\elix-connect` for future Git commits. When explicitly approved, transfer reviewed source changes only to `feat/koushik-elix-connect`, test, and submit to Anoop; do not overwrite local data or push to upstream. Keep original LICENSE and applicable copyright notices. Individual servers and services retain their own terms.

## ELIX development branch snapshot (2026-12-07)

This import includes the cumulative light-theme, dashboard, initial motion and clean-start changes. The shipped MCP configuration is empty; existing development settings under `data/` are not overwritten. The earlier dark-theme description above is historical. The new repository is `anoop80202-arch/mcp-hub`, with development branch `elix-dev`. A GitHub Actions workflow named ELIX MCP Hub build installs locked dependencies, typechecks the frontend and builds both applications on pushes to this branch. No live backend or build success is claimed until those checks run. Local data and workstation-specific agent settings are excluded. Two credential-shaped catalog examples were replaced with placeholders.

### YouTube community integration

MCP Store → Third-party → YouTube or the exact artemchuikin/youtube-mcp catalog listing now leads to an actionable preset. ELIX registers https://api.transcriptout.com/mcp as a private Streamable HTTP server and reuses the existing OAuth discovery flow. Use Servers to complete authorization and Test connection to discover the live tools. This is a hosted TranscriptOut account with provider credit limits, not a local or logged-in YouTube account. No API key is entered for supported OAuth clients. Bulk job submission and cancellation are initially disabled. No authenticated tool execution or OAuth callback has been verified by this change.
