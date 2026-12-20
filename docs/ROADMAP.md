# Product roadmap

## Milestone 1 — Public foundation
- [x] Create the repository and project overview.
- [x] Add the Next.js + TypeScript starter.
- [x] Add an Arabic RTL landing page.
- [x] Add an interactive dashboard UI prototype.
- [ ] Deploy a preview environment.
- [ ] Add real contact details and verified public policy pages.

## Milestone 2 — Identity and workspace
- [ ] Select and configure Supabase project.
- [ ] Authentication and email verification.
- [ ] User-owned workspaces and row-level security.
- [ ] Replace demo profile and settings with real account data.

## Milestone 3 — Content management
- [x] Prototype the media library, content statuses, and publishing calendar UI.
- [ ] Secure media storage and actual uploads.
- [ ] Drafts, captions, and per-platform metadata.
- [ ] Persist the calendar and publishing history.

## Milestone 4 — Platform integrations
- [ ] OAuth state validation and secure callback handling.
- [ ] Server-side token encryption and refresh lifecycle.
- [ ] YouTube, Meta, and TikTok integrations according to granted scopes.
- [ ] Respect platform review, approval, rate limits, and publishing restrictions.

## Release requirements
- No real user data until access controls and row-level security are tested.
- No real OAuth credentials in source control or client-side code.
- Terms of Service and Privacy Policy must accurately describe the shipped product.
- Do not advertise a platform as supported until its integration has passed end-to-end tests and required platform approval.

> Current dashboard content and interactions are local demo state only. They are not stored on a server and do not publish to social platforms.
