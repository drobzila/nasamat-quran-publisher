export async function onRequest(context) {
  const { request, env } = context;
  if (!env.OAUTH_WORKER) {
    return Response.json(
      { success: false, error: "TikTok service is not configured." },
      { status: 503 },
    );
  }
  return env.OAUTH_WORKER.fetch(request);
}
