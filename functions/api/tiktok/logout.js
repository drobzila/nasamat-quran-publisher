export async function onRequest(context) {
  if (!context.env.OAUTH_WORKER) {
    return Response.json(
      { success: false, error: "TikTok service is not configured." },
      { status: 503 },
    );
  }
  return context.env.OAUTH_WORKER.fetch(context.request);
}
