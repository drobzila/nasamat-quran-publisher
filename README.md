# Nasamat Quran Publisher

A multi-platform publishing and content management platform for Quran creators.

منصة لإدارة محتوى قنوات القرآن الكريم وتجهيز المنشورات وجدولتها عبر منصات التواصل الاجتماعي.

## Initial technology

- Next.js App Router
- React + TypeScript
- Tailwind CSS
- Supabase (planned for authentication and database)
- Cloudflare Workers (planned for secure integration endpoints where appropriate)

## Current status

**UI prototype stage.** The repository contains an Arabic RTL landing page and an interactive dashboard prototype with overview, media library, publishing calendar, social account screens, analytics, and settings.

The dashboard currently uses sample data and browser-local state only. Authentication, database persistence, real media uploads, OAuth, and publishing integrations are not implemented yet.

TikTok publishing depends on the permissions and approval granted to the developer application. The same principle applies to every connected platform.

## Run locally

Requirements: Node.js and Git.

PowerShell on Windows:
```powershell
npm.cmd install
npm.cmd run dev
```

Then open http://localhost:3000 for the landing page or http://localhost:3000/dashboard for the dashboard preview.

## Environment variables

Copy `.env.example` to `.env.local` when backend services are introduced. Never commit real credentials or expose private secrets through `NEXT_PUBLIC_` variables.

## Development principles

- Never expose client secrets, access tokens, or refresh tokens in browser code, logs, or source control.
- Store credentials only in a secure server-side secret store.
- Request the minimum platform permissions needed.
- Respect each platform's API policies, review requirements, rate limits, and user consent.
- Do not claim a post is published until the platform confirms it.
- Keep each creator's data isolated from other accounts.

## Roadmap

See [docs/ROADMAP.md](docs/ROADMAP.md) for milestones and release requirements. For the verified Phase 1 setup boundary and required Cloudflare/Supabase steps, see [docs/PHASE1_RUNBOOK_AR.md](docs/PHASE1_RUNBOOK_AR.md).

## Deploy the static prototype to Cloudflare Pages

The current prototype uses Next.js static export so the public landing page, dashboard preview, Terms page, and Privacy page can be hosted on Cloudflare Pages without a paid server.

In Cloudflare Pages, connect this GitHub repository and use:

- Production branch: `main`
- Framework preset: `Next.js (Static HTML Export)` (or `None` if that preset is unavailable)
- Build command: `npm run build`
- Build output directory: `out`
- Root directory: `/`

After the first successful deployment, use the assigned `*.pages.dev` address as the temporary public website URL. Verify that `/terms/` and `/privacy/` both load before submitting them to any platform review.

This static deployment is suitable for the current UI and legal-page draft only. It does not provide authentication, database storage, OAuth callbacks, secure token storage, media uploads, or background publishing. Those require a server-side architecture and must be implemented before claiming those capabilities.
