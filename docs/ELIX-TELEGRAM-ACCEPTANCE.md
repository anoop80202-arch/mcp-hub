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

## Registration failure before QR

AUTH_PHONE_SUBMITTED / exit 11 / provider_error is consistent with the pinned upstream registration parser receiving a response other than the expected random_hash. It does not identify the exact provider response and is not proof of a new rate limit. ELIX now captures only allowlisted registration hints from either CLI output stream. Raw messages, page titles, phone numbers, codes, and credentials are not exposed or stored. No automatic retry or provider restriction bypass. This diagnostic update is not proof that Telegram accepts registration.

## Developer-provisioned QR route
The developer/operator may provision ELIX's own legitimate registered Telegram application in the existing local integrations/telegram-application.json configuration (never commit it, never collect it in the browser). When present and valid, WireCat receives the documented TG_API_ID/TG_API_HASH environment only for the Telegram client login, live account verification and its private MCP child. These values are not passed to npm, written to the server settings, or placed in arguments. The QR login skips automatic my.telegram.org registration using upstream's documented credential precedence. No provider request has been made by CI using real credentials. Without a valid operator registration, the old automatic route remains dependent on Telegram accepting the request. Existing paired sessions and other integrations are unchanged. Do not bypass provider restrictions or enable broad AI processing of chats without applicable Telegram permissions and consent.

## Registration prompt submission
Each CLI prompt now has a random non-secret identifier. The frontend must submit the current identifier with the answer. The server consumes the prompt before forwarding the answer, so duplicate and stale requests cannot write a second answer. The backend distinguishes locally invalid input, stale/no pending prompts and uncertain submission. Surrounding whitespace is trimmed from opaque registration codes; case and punctuation are retained. A rejected format keeps the masked input for the same prompt, whereas a changed prompt or uncertain submission clears it. Polling reconciles the state after a lost response, without resending. A local accepted status means the answer was forwarded, not that Telegram verified it. The actual provider login remains a live acceptance test; do not claim that synthetic prompt tests verify Telegram registration.
