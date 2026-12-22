export async function onRequest(context) {
  const { request, env, params } = context;
  if (!env.OAUTH_WORKER) {
    return Response.json({ success: false, error: "TikTok service is not configured." }, { status: 503 });
  }
  const id = String(params.id || "");
  const target = new URL("/api/tiktok/pending/" + encodeURIComponent(id), "https://worker.internal");
  const proxyRequest = new Request(target, request);
  return env.OAUTH_WORKER.fetch(proxyRequest);
}
