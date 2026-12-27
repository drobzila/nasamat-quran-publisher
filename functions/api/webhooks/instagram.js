export async function onRequest(context) {
  const { request, env } = context;
  if (!["GET", "POST"].includes(request.method)) {
    return new Response("Method Not Allowed", { status: 405, headers: { Allow: "GET, POST" } });
  }
  if (!env.STUDIO_API || typeof env.STUDIO_API.fetch !== "function") {
    return new Response(JSON.stringify({ error: "خدمة الحسابات غير متاحة حالياً." }), {
      status: 503,
      headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
    });
  }
  const target = new URL(request.url);
  target.pathname = "/webhooks/instagram";
  const init = { method: request.method, headers: new Headers(request.headers), redirect: "manual" };
  if (request.method === "POST") {
    const body = await request.arrayBuffer();
    if (body.byteLength > 1024 * 1024) {
      return new Response(JSON.stringify({ error: "حجم إشعار Meta أكبر من الحد المسموح." }), {
        status: 413,
        headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
      });
    }
    init.body = body;
  }
  try {
    const response = await env.STUDIO_API.fetch(new Request(target.toString(), init));
    const headers = new Headers(response.headers);
    headers.set("cache-control", "no-store");
    headers.delete("content-length");
    return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
  } catch (error) {
    console.error("Instagram webhook proxy failed", error instanceof Error ? error.message : String(error));
    return new Response(JSON.stringify({ error: "تعذر تمرير إشعار Instagram إلى خدمة الحسابات." }), {
      status: 502,
      headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
    });
  }
}
