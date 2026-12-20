export async function onRequest(context) {
  return context.env.OAUTH_WORKER.fetch(context.request);
}