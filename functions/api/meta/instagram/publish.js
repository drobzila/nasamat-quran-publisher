import { proxyStudio } from "../../../_lib/studio-proxy.js";

export async function onRequest(context) {
  return proxyStudio(context, "/api/meta/instagram/publish", ["POST"]);
}
