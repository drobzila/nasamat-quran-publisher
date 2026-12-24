# Nasamat Studio — Architecture

## Product decision

Nasamat Studio is a completely free, multi-user creator platform. Every creator generates their own personalized Quran videos; there is no shared-feed-only model and no paid subscription tier in the product plan.

The existing `drobzila/nasamat-quran-publisher` repository is the product application. Keep `drobzila/quran-app` untouched. Reuse the proven rendering logic from `drobzila/Quran_rendering` as an isolated rendering engine rather than copying its publishing workflows or credentials into the web application.

## System boundaries

- **Web application:** Next.js App Router, TypeScript, Arabic RTL. Cloudflare Pages hosts the public UI.
- **Application API:** Cloudflare Pages Functions / Workers. All authorization, database access, OAuth callbacks, and job creation happen server-side.
- **Identity:** managed authentication provider (initially Supabase Auth, free tier) with verified identity. The database stores the provider subject, never passwords.
- **Database:** Cloudflare D1 for workspaces, membership, assets, generation jobs, social connections, and publishing jobs.
- **Media:** Cloudflare R2 for generated videos, thumbnails, and uploaded user assets. Store object keys in D1; use short-lived signed access or authenticated download endpoints.
- **Rendering:** a separate Python rendering worker based on `Quran_rendering`. It consumes queued generation tasks and writes completed media to R2. Do not run Manim/FFmpeg inside a request handler or a Cloudflare Worker.
- **Queue and scheduling:** Cloudflare Queues for generation and publishing tasks; a scheduled Worker dispatches due publishing jobs. Retries must be idempotent.
- **Social integrations:** provider-specific server-side adapters. OAuth state is one-time, short-lived, and bound to the initiating user/workspace. Tokens are encrypted at rest and never returned to the browser.
- **Notifications:** optional Telegram/email notifications, configured per creator.

## Free-first operating model

The product has no paid plans. Protect shared free infrastructure with transparent fair-use controls: maximum concurrent jobs, per-user daily generation limits, file-size/duration limits, queue backpressure, and retention policies. Limits must be configurable and visible; never silently delete a creator's only copy.

## Main workflow

1. Authenticate the creator and resolve their active workspace.
2. Validate the Quran source, reciter, verse range, visual preset, and output profile.
3. Create a `generation_jobs` row and enqueue a job with an opaque job ID.
4. The renderer claims the job, renders to a temporary path, validates audio/video streams, and uploads the result to R2.
5. The renderer updates the job and creates a `media_assets` row. The UI polls or subscribes to job status.
6. The creator reviews the video and platform-specific caption metadata.
7. A publishing job is created for each selected connected account and scheduled time.
8. The publisher checks authorization and platform constraints, submits the media, and records the provider response. A job is marked published only after provider confirmation.

## Tenant isolation and security

- Every user-owned row carries a `workspace_id`; every request must verify active membership before reading or writing it.
- Use D1 foreign keys and composite unique keys to prevent cross-workspace references.
- Never trust a workspace ID, media ID, or social-account ID supplied by the browser without checking membership.
- Keep OAuth client secrets and encryption keys in Worker secrets, not D1, source control, or `NEXT_PUBLIC_*` variables.
- Encrypt provider access/refresh tokens with authenticated encryption; include key versioning for rotation.
- Use CSRF protection, secure HTTP-only cookies, strict origin checks, rate limits, and audit logs for account and publishing actions.
- Keep platform support disabled until the specific app has the required product approval/scopes and end-to-end tests.
- Validate Quran text and hadith metadata against trusted sources; preserve surah/ayah references and attribution in generated assets.

## Initial release sequence

1. D1 schema and migration (this commit).
2. Authentication and workspace membership, then enforce isolation in every API.
3. Upload and media library backed by R2.
4. Generation API + queue contract + Python renderer adapter.
5. OAuth connections and secure token lifecycle, one platform at a time.
6. Publishing queue, scheduler, retries, and per-platform result tracking.
7. Operational dashboards, fair-use limits, accessibility, and security tests.

## Important deployment note

The current Pages site is a static UI prototype. Adding D1/R2 bindings and server-side Functions changes deployment requirements. Do not switch the existing Cloudflare Pages build to a different framework or replace the TikTok OAuth Worker as part of this foundational step. The existing TikTok Worker and its bindings remain separate and must not be overwritten.
