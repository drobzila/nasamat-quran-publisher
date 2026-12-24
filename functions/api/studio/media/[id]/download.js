import { proxyStudio } from "../../../../_lib/studio-proxy.js";

export async function onRequest(context) {
  const id = encodeURIComponent(String(context.params.id || ""));
  return proxyStudio(context, `/api/studio/media/${id}/download`, ["GET"]);
}
