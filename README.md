# Nasamat Quran Publisher

A multi-platform publishing and content management platform for Quran creators.

منصة لإدارة محتوى قنوات القرآن الكريم وتجهيز المنشورات وجدولتها عبر منصات التواصل الاجتماعي.

## Product vision

Help Quran creators manage their media, captions, publishing schedule, and connected social accounts from one clear dashboard.

## Initial technology

- Next.js App Router
- React + TypeScript
- Tailwind CSS
- Supabase (planned for authentication and database)
- Cloudflare Workers (planned for secure integration endpoints where appropriate)

## Current status

**Foundation stage.** The repository contains an Arabic RTL landing page and the initial application scaffold. Authentication, database, media storage, OAuth, and publishing integrations are not implemented yet.

TikTok publishing depends on the permissions and approval granted to the developer application. The same principle applies to every connected platform.

## Run locally

Requirements: Node.js LTS and Git.

```bash
npm install
npm run dev
```

Open http://localhost:3000.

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

See [docs/ROADMAP.md](docs/ROADMAP.md) for milestones and release requirements.
