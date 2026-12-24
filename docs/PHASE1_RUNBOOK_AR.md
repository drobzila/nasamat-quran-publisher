# Nasamat Studio — Integration runbook (verified baseline)

## Purpose

This runbook replaces the earlier assumption that Studio should immediately create a new Supabase project and D1 database. The existing ecosystem already contains identity, token, rendering, and platform-specific services. Reconcile them before provisioning anything new.

## Verified source-level state

- `nasamat-quran-publisher` contains the Next.js UI prototype, TikTok Pages routes, and the source for the separate TikTok OAuth Worker.
- The existing TikTok Worker is `calm-rice-36cb`; preserve its secrets, KV/R2 bindings, and deployed service.
- `telegram_bot` contains Telegram registration, PostgreSQL, YouTube OAuth (including upload scope), refresh-token handling, channel verification, manual uploads, and render-then-upload.
- The bot's `handlers/sync.py` explicitly reports that scheduled publishing is not ready. Do not present its `youtube_settings` or `upload_queue` tables as a functioning scheduler.
- `quran-app` has a separate session/API and D1-backed implementation. It is not automatically linked to Telegram bot users or their PostgreSQL records.
- `Quran_rendering` is a separate rendering engine.
- Proposed SQL migration files in this repository do not prove that a remote D1 database exists or has been migrated.

## Do not do these things yet

1. Do not create a new Supabase project or a second D1/PostgreSQL database.
2. Do not run `wrangler d1 migrations apply` for the proposed Studio schema.
3. Do not copy Telegram IDs, user rows, OAuth tokens, or refresh tokens into another service.
4. Do not expose the Telegram bot's existing handlers directly as web endpoints.
5. Do not replace or rename the TikTok Worker, its service binding, KV namespace, R2 bucket, secrets, or OAuth routes.
6. Do not advertise YouTube scheduling, Meta publishing, or TikTok public posting as complete.

## Required read-only deployment reconciliation

Before code connects services, record (without revealing secret values):

- Which production service currently owns Studio sign-in and session cookies.
- The actual D1 database binding used by `quran-app`, and the PostgreSQL service used by `telegram_bot`.
- The deployed Worker names and bindings for Pages → TikTok OAuth.
- The deployed renderer URL and authentication mechanism.
- The hosting process for `telegram_bot` and whether it can support a separate internal API/worker process.
- Whether database backups and migrations are in place.

Do not print credentials, cookies, access tokens, refresh tokens, or encryption keys in logs or chat.

## Safe implementation order

1. Select one authoritative Studio session service after deployment verification.
2. Add a one-time account-link flow that proves control of both the Studio identity and Telegram account. Bind the resulting mapping server-side; allow revocation and audit it.
3. Add a private server-to-server YouTube adapter. Authenticate every request and resolve the Telegram owner from the verified mapping; never accept an arbitrary Telegram ID from the browser.
4. Define a versioned render job contract and persist output before introducing scheduling.
5. Complete TikTok upload/draft/status operations through the existing Worker only after verifying account ownership and scopes.
6. Add Meta only after the actual app permissions and end-to-end publish lifecycle are confirmed.
7. Build durable scheduling with idempotency, retry/backoff, worker liveness, and provider-confirmed completion.

## Acceptance criteria

- Two test users cannot access or modify each other's media or connected accounts.
- Account linking requires proof of control of both identities and cannot be replayed.
- Provider tokens never reach browser code or logs.
- Repeated job delivery does not create duplicate posts.
- Failed, pending, and confirmed provider states are represented accurately.
- Existing Telegram bot and TikTok OAuth workflows continue working after each change.
