export async function onRequest(context) {
  const { request, env } = context;

  if (request.method !== "POST") {
    return new Response("Method Not Allowed", {
      status: 405,
      headers: { Allow: "POST" },
    });
  }

  if (!env.OAUTH_WORKER || !env.TIKTOK_UPLOAD_SECRET) {
    return Response.json(
      { success: false, message: "TikTok upload service is not configured." },
      { status: 503 },
    );
  }

  const contentType = request.headers.get("Content-Type") || "";
  const contentLength = Number(request.headers.get("Content-Length") || "0");

  if (!contentType.toLowerCase().startsWith("video/mp4")) {
    return Response.json(
      { success: false, message: "Only MP4 video uploads are supported." },
      { status: 415 },
    );
  }

  if (!Number.isFinite(contentLength) || contentLength < 1 || contentLength > 64 * 1024 * 1024) {
    return Response.json(
      { success: false, message: "Video size must be between 1 byte and 64 MiB." },
      { status: 413 },
    );
  }

  const headers = new Headers(request.headers);
  headers.set("X-Nasamat-Upload-Key", env.TIKTOK_UPLOAD_SECRET);

  const workerRequest = new Request(
    "https://internal.nasamat/api/tiktok/upload",
    {
      method: "POST",
      headers,
      body: request.body,
      // Required for streaming a request body through a Pages Function.
      // Cloudflare Workers supports this option in its runtime.
      duplex: "half",
    },
  );

  try {
    const response = await env.OAUTH_WORKER.fetch(workerRequest);
    const responseHeaders = new Headers(response.headers);
    responseHeaders.set("Cache-Control", "no-store");
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers: responseHeaders,
    });
  } catch {
    return Response.json(
      { success: false, message: "Could not reach the TikTok upload service." },
      { status: 502 },
    );
  }
}
