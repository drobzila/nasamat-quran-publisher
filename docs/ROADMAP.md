# Nasamat Studio — Product roadmap

## Fixed product decisions

- Free service; no paid plans.
- Every creator generates personalized Quran videos from their own selections.
- `drobzila/nasamat-quran-publisher` is the main Studio application.
- Reuse existing services; do not create duplicate authentication, databases, token stores, or rendering engines.
- Work on `main` in small, tested changes. Preserve the current TikTok OAuth Worker and bindings.

## Existing capabilities (verified in source)

- [x] Arabic RTL landing page and dashboard prototype.
- [x] Existing TikTok OAuth Pages routes and separate Worker source.
- [x] Telegram bot registration and PostgreSQL-backed user records.
- [x] Telegram bot YouTube OAuth with upload scope and token refresh.
- [x] Telegram bot manual YouTube upload and render-then-upload flow.
- [x] Quran rendering engine in a separate repository.

## Known gaps (not yet production features)

- [x] Studio sign-in/register/logout proxy and signed-session gate implemented against the existing `nasamat-quran-stats` Worker.\n- [x] Creator preferences persist through the existing Studio settings API.\n- [ ] Configure the Pages Service Binding `STUDIO_API` and complete production end-to-end validation.
- [ ] Verified identity linking between Studio accounts and Telegram bot accounts.
- [ ] A safe server-to-server YouTube adapter; the Telegram bot is not a public web API.
- [ ] Durable generated-media storage and a Studio-owned media library.
- [ ] A durable generation job contract and status interface.
- [ ] Durable scheduled publishing. The Telegram bot sync handler currently reports that scheduling is not ready.
- [ ] Verified TikTok account ownership and complete upload/draft/status workflow from Studio.
- [ ] Meta integration verification, including current permissions and full publish lifecycle.
- [ ] Cross-user authorization tests, audit logging, operational monitoring, export/deletion, and final policy review.

## Milestone 1 — Correct integration foundation

- [x] Map the existing repositories and service boundaries.
- [x] Record the verified capabilities and explicit gaps.
- [ ] Confirm deployed runtime configuration, production bindings, and database ownership.
- [ ] Decide which existing session service is authoritative for Studio.
- [ ] Stop treating the proposed D1 migrations or Supabase setup as deployed infrastructure.

## Milestone 2 — Identity and account ownership

- [ ] Implement Studio sign-in using the selected existing identity service.
- [ ] Implement one-time verified linking to an existing Telegram bot account.
- [ ] Add unlink/revoke and audit events.
- [ ] Test that users cannot access another user's Telegram/YouTube/TikTok connections.
- [x] Replace profile/settings placeholder with server-backed creator preferences.\n- [ ] Replace demo media/calendar data with a real persisted media/job library.

## Milestone 3 — Personalized video creation

- [ ] Define a versioned request/response contract for Quran rendering.
- [ ] Add server-side validation for surah, ayah range, reciter, visual preset, and output profile.
- [ ] Persist job state and generated media in the selected existing storage boundary.
- [ ] Show generation progress, failure reasons, preview, and media history.
- [ ] Verify Quran text and word/audio timing against trusted source data.

## Milestone 4 — Connected accounts and publishing

- [ ] Add authenticated Studio server routes for provider operations.
- [ ] Complete YouTube delegation through the existing bot service.
- [ ] Verify TikTok account mapping and draft/upload/status lifecycle without replacing its OAuth Worker.
- [ ] Verify Meta permissions and upload/publish lifecycle before enabling it.
- [ ] Add durable queue, idempotency, retries, scheduling worker, and provider-confirmed status.
- [ ] Add cancellation, reconnect, and clear failure states.

## Milestone 5 — Public readiness

- [ ] Fair-use limits and queue backpressure.
- [ ] User-controlled retention, export, and deletion.
- [ ] Security, tenant-isolation, accessibility, and end-to-end tests.
- [ ] Monitoring and incident handling.
- [ ] Ensure Terms and Privacy pages match the features actually shipped.

## Release gates

- No real user data before verified identity and authorization are implemented.
- No public API that trusts a Telegram ID or workspace ID supplied by the browser.
- No new database or auth provider until existing production resources are reconciled.
- No platform marked supported until authorization, upload, provider status, revocation, and cross-user isolation pass end-to-end tests.
- Never report a post as published without provider confirmation.
