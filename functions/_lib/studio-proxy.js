const JSON_HEADERS = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store",
};

function jsonError(message, status) {
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: JSON_HEADERS,
  });
}

export async function proxyStudio(context, targetPath, allowedMethods, options = {}) {
  const { request, env } = context;

  if (!allowedMethods.includes(request.method)) {
    return jsonError("طريقة الطلب غير مسموحة.", 405);
  }

  if (!env.STUDIO_API || typeof env.STUDIO_API.fetch !== "function") {
    return jsonError(
      "خدمة الحسابات غير مربوطة بعد. أضف Service Binding باسم STUDIO_API إلى nasamat-quran-stats.",
      503,
    );
  }

  if (request.method !== "GET" && request.method !== "HEAD") {
    const origin = request.headers.get("Origin");
    if (!origin || origin !== new URL(request.url).origin) {
      return jsonError("مصدر الطلب غير صالح.", 403);
    }
  }

  const target = new URL(request.url);
  target.pathname = targetPath;
  target.search = options.preserveSearch ? new URL(request.url).search : "";

  const contentLength = Number(request.headers.get("Content-Length") || "0");
  if (Number.isFinite(contentLength) && contentLength > 32 * 1024) {
    return jsonError("حجم الطلب أكبر من الحد المسموح.", 413);
  }

  const init = {
    method: request.method,
    headers: new Headers(request.headers),
    redirect: "manual",
  };

  if (request.method !== "GET" && request.method !== "HEAD") {
    const body = await request.arrayBuffer();
    if (body.byteLength > 32 * 1024) return jsonError("حجم الطلب أكبر من الحد المسموح.", 413);
    init.body = body;
  }

  try {
    const upstreamRequest = new Request(target.toString(), init);
    const upstreamResponse = await env.STUDIO_API.fetch(upstreamRequest);
    const headers = new Headers(upstreamResponse.headers);
    headers.set("Cache-Control", "no-store");
    headers.delete("Content-Length");

    return new Response(upstreamResponse.body, {
      status: upstreamResponse.status,
      statusText: upstreamResponse.statusText,
      headers,
    });
  } catch (error) {
    console.error("STUDIO_API service binding request failed", {
      targetPath,
      message: error instanceof Error ? error.message : String(error),
    });
    return jsonError("تعذر الاتصال بخدمة الحسابات. تحقق من ربط STUDIO_API ونشر خدمة nasamat-quran-stats.", 502);
  }
}
