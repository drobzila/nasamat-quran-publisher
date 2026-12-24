import { proxyStudio } from "../../../../_lib/studio-proxy.js";

export async function onRequest(context) {
  return proxyStudio(context, "/api/studio/settings", ["GET", "PUT"]);
}
