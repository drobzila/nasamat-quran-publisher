# Product roadmap

## Product decisions
- The product is completely free; no paid plans or subscription billing.
- Each creator generates personalized content using their own selected Quran source, reciter, visual template, and output settings.
- The existing `drobzila/nasamat-quran-publisher` repository is the application. Keep `drobzila/quran-app` untouched.
- Reuse the rendering engine from `drobzila/Quran_rendering` as a separate worker.

## Milestone 1 — Public foundation
- [x] Create the repository and project overview.
- [x] Add the Next.js + TypeScript starter.
- [x] Add an Arabic RTL landing page.
- [x] Add an interactive dashboard UI prototype.
- [x] Define the target architecture and trust boundaries (`docs/ARCHITECTURE.md`).
- [x] Add the initial multi-tenant D1 schema (`migrations/0001_initial.sql`).
- [x] Add database-level tenant membership integrity triggers (`migrations/0002_tenant_integrity.sql`).
- [x] Document Phase 1 resource setup and acceptance checks (`docs/PHASE1_RUNBOOK_AR.md`).
- [x] Audit the current static prototype and existing TikTok Pages Functions without changing the TikTok Worker.
- [ ] Deploy a preview environment.
- [ ] Add real contact details and verified public policy pages.

## Milestone 2 — Identity and workspace
- [ ] Configure authentication provider and verified sign-in.
- [ ] Implement user records and workspace creation.
- [ ] Enforce workspace membership checks in every API.
- [ ] Add automated tenant-isolation tests.
- [ ] Replace demo profile and settings with real account data.

## Milestone 3 — Content management and generation
- [x] Prototype the media library, content statuses, and publishing calendar UI.
- [ ] Configure private R2 media storage and authenticated uploads/downloads.
- [ ] Implement drafts, captions, and per-platform metadata.
- [ ] Add generation API, queue contract, and idempotent job lifecycle.
- [ ] Integrate the Python rendering worker from `Quran_rendering`.
- [ ] Persist the calendar and publishing history.

## Milestone 4 — Platform integrations
- [ ] OAuth state validation and secure callback handling.
- [ ] Server-side token encryption and refresh lifecycle.
- [ ] YouTube, Meta, and TikTok integrations according to granted scopes.
- [ ] Respect platform review, approval, rate limits, and publishing restrictions.
- [ ] Add publishing queue, retries, and confirmation-based statuses.

## Milestone 5 — Free public service
- [ ] Add transparent fair-use limits and queue backpressure (no paid tiers).
- [ ] Add retention controls and user-initiated deletion/export.
- [ ] Add operational monitoring, abuse prevention, and incident handling.
- [ ] Complete privacy, security, accessibility, and end-to-end tests.

## Release requirements
- No real user data until authentication and access controls are tested.
- No real OAuth credentials in source control or client-side code.
- Terms of Service and Privacy Policy must accurately describe the shipped product.
- Do not advertise a platform as supported until its integration has passed end-to-end tests and required platform approval.
- Never report a post as published until the provider confirms it.

> The current dashboard content and interactions are still prototype UI. The D1 schema and architecture are the first implementation foundation; authentication, persistent data, media storage, rendering, and publishing are not yet live.
