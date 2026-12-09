# Community integration acceptance

Scope: all compatible remaining apps from the reviewed everyday-app list, excluding WhatsApp, Telegram and YouTube. No paid service, additional runtime or manual API-key entry. First setup of a community MCP still downloads its pinned npm package into the npm cache after explicit consent; it is not a zero-download solution.

- Reddit: jordanburke/reddit-mcp-server 2.0.3, archive only without credentials. Public search needs subreddit scope; archive data is not current account data.
- Steam: Grinv/steam-games-mcp 0.18.0, public store/search/price/review tools. No private account linking, purchases or launches.
- Remaining apps: reviewed and explicitly deferred in the setup screen. No fabricated connector entries. Native/browser fallback belongs to ELIX's separate execution layer and is not implemented by this hub change.
- TranscriptOut and PostOnce are removed from the managed quick-setup presets. The general catalog remains available. Any existing user-created configuration is preserved; manage or disconnect it manually in Servers.
- Setup all eligible performs explicit consent and sequential independent registration; no automatic retry on uncertain outcomes. Existing exact connectors are managed rather than duplicated.

## User acceptance
Open MCP Store > Third-party > Everyday community integrations. Review and consent. Test each connector in Servers; a saved configuration or tool-list result is not proof of actual upstream access.

Reddit: status, public subreddit search, archived post, archived comments.
Steam: search a public game, get its details, prices, reviews and charts. Do not request private account actions in either MCP.

CI checks real package startup and schemas on Windows. It does not guarantee live provider data or the user's PC runtime. Do not claim those as tested unless there are actual execution results.
