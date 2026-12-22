# TikTok Direct Post Worker

This folder contains the Cloudflare Worker source for the existing `calm-rice-36cb` OAuth worker.

## Deploy safely

1. Keep the existing Worker secrets and the existing KV namespace.
2. The committed `wrangler.toml` is already configured with the existing `TIKTOK_TOKENS` namespace ID supplied by the project owner.
3. From this folder, run `npx wrangler deploy`.

Do **not** create a new KV namespace: the existing encrypted OAuth records are stored in the current namespace.

The Worker expects these existing bindings/secrets:
- `TIKTOK_TOKENS` (KV namespace binding)
- `TIKTOK_CLIENT_KEY`
- `TIKTOK_CLIENT_SECRET`
- `TOKEN_ENCRYPTION_KEY`

The old draft-upload route is disabled and returns HTTP 410.

## OAuth reauthorization

The OAuth scope now includes `video.publish`. Existing access tokens do not gain this scope automatically. After deploying the Worker and Pages changes, open the TikTok page and reconnect the account to grant the new scope.

## Direct Post flow

- `GET /api/tiktok/creator-info`: requires the session cookie created by the OAuth callback.
- `POST /api/tiktok/publish`: multipart form upload; requires `consent=yes`, current creator privacy options, and the session cookie.
- `POST /api/tiktok/status`: checks the status of a publish ID owned by the signed-in account.

The Pages callback function transfers the short-lived session cookie from the Worker response to the Pages domain. Access and refresh tokens remain encrypted in KV.

TikTok requires the app to query creator info before each post and obtain explicit consent for each post. The website therefore asks the user to review the target account, caption, privacy, and interaction settings and click the publish button for each video. It does not perform unattended posting from a scheduled workflow.
