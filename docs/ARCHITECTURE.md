# Nasamat Studio — Architecture (verified integration baseline)

## Product contract

Nasamat Studio is a free creator workspace. Each creator configures and generates their own Quran videos, reviews them, and manages the social accounts they have explicitly connected. No paid tiers are planned.

## Repository and service ownership

| Component | Responsibility | Integration rule |
|---|---|---|
| `drobzila/nasamat-quran-publisher` | Main Studio web application, Arabic RTL UI, current TikTok Pages routes and TikTok OAuth Worker source | This is the product repository. Keep the existing TikTok OAuth path and bindings intact. |
| `drobzila/telegram_bot` | Existing Telegram registration, PostgreSQL user records, YouTube OAuth/token refresh, manual YouTube uploads, and the current renderer-to-YouTube flow | Treat as a legacy execution service, not a public web API. Its identity is currently Telegram-based. Do not expose it to browser requests. |
| `drobzila/quran-app` / Worker `nasamat-quran-stats` | Existing account registration, signed sessions, D1-backed settings, and provider read integrations | Studio now proxies sign-in/session/settings through a Pages Service Binding named `STUDIO_API`. Do not assume these users are the same people as Telegram users. |
| `drobzila/Quran_rendering` | Quran video rendering engine | Reuse through a documented server-to-server job contract. Do not run Manim/FFmpeg inside a web request. |
| Cloudflare TikTok Worker `calm-rice-36cb` | Existing TikTok OAuth/token and video workflow, with its existing KV/R2 resources | Preserve its service name, secrets, KV/R2 bindings, routes, and current authorization behavior. Changes require a separate review and end-to-end test. |

## Studio account proxy added\n\n- Pages Functions now proxy registration, login, logout, current-user lookup, and Studio settings to the existing `nasamat-quran-stats` Worker through a required Service Binding named `STUDIO_API`.\n- Session cookies are issued by the existing Worker and returned through the Pages origin; the browser never receives D1 credentials or provider tokens. Mutating proxy requests enforce same-origin checks and a small request-body limit.\n- The dashboard now requires a valid Studio session and persists creator preferences through the existing `/api/studio/settings` endpoint. Its media library, calendar, analytics, and publishing actions remain prototypes.\n- Production activation still requires the Cloudflare Pages Service Binding and end-to-end verification; source code alone does not prove the binding is configured.\n\n## Important verified boundaries

- The Telegram bot has working code paths for Telegram registration, YouTube OAuth, token refresh, channel verification, manual upload, and render-then-upload.
- The bot's current sync handler explicitly says scheduled publishing is not implemented. A settings table and an upload queue table do not constitute a running scheduler.
- The Telegram bot's YouTube OAuth includes upload permission. The separate `quran-app` YouTube OAuth path previously inspected requests read-only access; do not use it for uploads without a deliberate scope and approval change.
- The Telegram bot uses PostgreSQL. The `quran-app` Worker uses its own D1 binding. They are separate stores today.
- The current Studio dashboard is a prototype; its local/demo state is not authenticated or persistent.
- TikTok OAuth routes already exist in this repository and must not be overwritten while building general Studio functionality.
- The D1 migrations in this repository are proposed schema artifacts only. Their existence does not prove a D1 database was created, bound, or migrated. Do not apply them or create Supabase/D1 resources as part of routine code changes.

## Target architecture — incremental, not a rewrite

1. **Studio UI:** keep Next.js/React/TypeScript and the current Cloudflare deployment.
2. **Server-side API boundary:** add authenticated API routes only after choosing the authoritative identity/session service and proving its production configuration. Browser code must never receive provider secrets or refresh tokens.
3. **Identity bridge:** design an explicit, one-time account-link flow between a Studio identity and an existing Telegram bot account. Verify control of both identities, store only the resulting mapping, support unlink/revoke, and audit changes. Never link accounts by matching usernames, email strings, or client-supplied Telegram IDs.
4. **YouTube execution:** initially delegate to a narrowly scoped server-to-server adapter around the existing bot capabilities. Do not expose the bot's Telegram-only handlers as a public API. The adapter must authorize the mapped owner on every operation.
5. **Rendering:** reuse `Quran_rendering` behind a job contract with job IDs, status, cancellation/timeout policy, output validation, and private media storage. Keep rendering separate from the request lifecycle.
6. **TikTok:** preserve the existing OAuth Worker and only expose its supported operations through authenticated Studio server routes. Keep upload/draft/review distinct from public posting; platform approval and granted scopes govern what can be enabled.
7. **Meta and other platforms:** add only after confirming the current app permissions, token ownership, upload requirements, and end-to-end behavior. Do not infer support from UI labels or old credentials.

## Data ownership and tenancy

- Do not create a new identity database until the existing identity stores and deployed bindings are reconciled.
- Keep each provider's credentials in its current secure server-side store during the transition. Never copy tokens into the browser or a new database as a shortcut.
- Every new Studio API request must derive the signed-in user from a verified server-side session, then authorize the requested resource against that user.
- A Telegram ID, workspace ID, media ID, or social account ID supplied by the browser is not proof of ownership.
- Before multi-user release, add tests proving that one user cannot read, modify, publish, or unlink another user's resources.
- Retain audit events for account linking, provider authorization, publishing, deletion, and administrative actions.
- Do not run the existing D1 migrations until a concrete decision identifies which service owns Studio data and how it relates to existing PostgreSQL/D1 data.

## Delivery sequence

1. Reconcile deployed services, bindings, schemas, and current auth ownership (read-only audit).
2. Choose one authoritative Studio session and implement the verified identity-link flow.
3. Add a server-only adapter for the existing YouTube/render workflow, with ownership checks and contract tests.
4. Persist generated media and jobs using the selected existing storage/database boundary; do not duplicate data stores.
5. Complete the existing TikTok flow's account ownership, upload/draft, and status checks without changing its OAuth foundation.
6. Add Meta only after permissions and end-to-end tests are verified.
7. Build durable scheduling only after media persistence, job idempotency, retries, and a continuously running scheduler are available.

## Security and release rules

- Never place secrets in source control, client bundles, `NEXT_PUBLIC_*`, or logs.
- Use one-time, expiring OAuth state bound to the initiating signed-in user.
- Use secure, HTTP-only, SameSite cookies and CSRF/origin protections for state-changing web requests.
- Provider tokens remain server-side and encrypted at rest by the owning service.
- Apply rate limits, bounded file sizes, content validation, and idempotency keys.
- A job is marked published only after the platform confirms success.
- Do not claim an integration is live until authorization, upload, status confirmation, revocation, and cross-user isolation pass end-to-end tests.
