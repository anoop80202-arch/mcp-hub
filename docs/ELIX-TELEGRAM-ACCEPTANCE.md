# Telegram acceptance checklist

The pinned local WireCat connector is intentionally read-only for new ELIX sessions. Its three generic MCP tools are not three Telegram actions: the catalogue provides command schemas. CI installs the real connector on Windows and tests the actual generated stdio wrapper using initialize, tools/list and metadata-only tg_tools_search calls. No login, account read or write is attempted in CI.

## Live acceptance after Telegram permits registration

1. Start only one local pairing attempt. If Telegram rate limits it, stop; never auto-retry.
2. Complete the registration prompt locally if needed, scan the live QR and complete 2FA if enabled.
3. Confirm one registered Telegram server and successful live tool discovery.
4. Test account identity, chat listing, individual chat, recent messages, message context, contacts, reactions, polls and attachments metadata using a small user-approved scope.
5. Confirm writes are disabled by ELIX and upstream permissions. No message sends, edits, forwards, pins, reactions or polls are performed in this release.
6. Verify local restart preserves the authorized profile and does not require new registration.

Do not label a command as live-tested from a CLI help check or a catalogue result. Account access and any later write permissions need separate verification and compliance with Telegram's terms.
