# Nasamat Quran Publisher

A multi-platform publishing and content management platform for Quran creators.

منصة لإدارة محتوى قنوات القرآن الكريم وتجهيز المنشورات وجدولتها عبر منصات التواصل الاجتماعي.

## Product vision

Help Quran creators manage their media, captions, publishing schedule, and connected social accounts from one clear dashboard.

## Planned MVP

- Arabic-first interface with RTL support.
- Secure user accounts and isolated workspaces.
- Media library and publishing calendar.
- Platform connection flows with explicit user consent.
- Publishing status, history, and useful error messages.
- Public Terms of Service and Privacy Policy pages before any public launch.

## Development principles

- Never expose client secrets, access tokens, or refresh tokens in browser code, logs, or source control.
- Store credentials only in a secure server-side secret store.
- Request the minimum platform permissions needed.
- Respect each platform's API policies, review requirements, rate limits, and user consent.
- Do not claim a post is published until the platform confirms it.
- Keep each creator's data isolated from other accounts.

## Initial architecture

The stack will be selected before implementation. The first milestone is to agree on the application framework, authentication, database, and deployment approach.

## Status

**Planning / initial setup.** No social platform integration is active yet. TikTok publishing depends on the permissions and approval granted to the developer application.

## Contributing

This project is currently being built in stages. Please open an issue before proposing major architectural changes.
