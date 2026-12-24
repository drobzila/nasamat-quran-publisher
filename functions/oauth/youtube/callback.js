import { proxyStudio } from "../../_lib/studio-proxy.js";

export async function onRequest(context) {
  return proxyStudio(context, "/oauth/youtube/callback", ["GET"], { preserveSearch: true });
}
