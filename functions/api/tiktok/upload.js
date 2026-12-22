export async function onRequest() {
  return Response.json(
    {
      success: false,
      error: "Draft uploads are disabled. Use the authenticated TikTok Direct Post page.",
    },
    { status: 410 },
  );
}
