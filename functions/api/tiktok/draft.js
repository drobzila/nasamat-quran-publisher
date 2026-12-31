export async function onRequest(context) {
  const { request, env } = context;

  if (request.method !== "POST") {
    return new Response("Method Not Allowed", {
      status: 405,
      headers: { Allow: "POST" },
    });
  }

  if (!env.OAUTH_WORKER || typeof env.OAUTH_WORKER.fetch !== "function") {
    return Response.json(
      { success: false, error: "TikTok service is not configured." },
      { status: 503 },
    );
  }

  const length = Number(request.headers.get("Content-Length") || "0");
  if (Number.isFinite(length) && length > 65 * 1024 * 1024) {
    return Response.json(
      { success: false, error: "Upload exceeds the 64 MiB video limit." },
      { status: 413 },
    );
  }

  return env.OAUTH_WORKER.fetch(request);
}
