export async function onRequest(context) {
  const { request, env } = context;
  if (!env.OAUTH_WORKER) {
    return new Response("TikTok OAuth service is unavailable.", { status: 503 });
  }

  const upstream = await env.OAUTH_WORKER.fetch(request);
  const headers = new Headers(upstream.headers);
  const session = headers.get("X-Nasamat-Session");
  const ttl = Number(headers.get("X-Nasamat-Session-Ttl") || "0");
  headers.delete("X-Nasamat-Session");
  headers.delete("X-Nasamat-Session-Ttl");

  if (session && /^[a-f0-9]{64}$/.test(session) && ttl > 0) {
    headers.append(
      "Set-Cookie",
      "nasamat_tiktok_session=" + session + "; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=" + ttl,
    );
  }

  headers.set("Cache-Control", "no-store");
  return new Response(upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers,
  });
}
