const REDIRECT_URI =
  "https://nasamat-quran-publisher.pages.dev/api/tiktok/callback";

const SCOPES = "user.info.basic,video.upload,video.publish";
const STATE_TTL = 600;
const SESSION_TTL = 60 * 60 * 24 * 30;

function response(text, status = 200) {
  return new Response(text, {
    status,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

function getCookie(request, name) {
  const cookies = request.headers.get("Cookie") || "";
  const item = cookies.split(";").map(x => x.trim())
    .find(x => x.startsWith(name + "="));
  return item ? item.substring(name.length + 1) : null;
}

function randomHex(bytes = 32) {
  return [...crypto.getRandomValues(new Uint8Array(bytes))]
    .map(value => value.toString(16).padStart(2, "0")).join("");
}

async function getSessionOpenId(request, env) {
  const token = getCookie(request, "nasamat_tiktok_session");
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  return await env.TIKTOK_TOKENS.get("session:" + token);
}

async function getSessionAccount(request, env) {
  const openId = await getSessionOpenId(request, env);
  if (!openId) return null;
  await refreshStoredAccount(env, openId);
  const encrypted = await env.TIKTOK_TOKENS.get("account:" + openId);
  if (!encrypted) return null;
  const account = await decryptTokens(encrypted, env.TOKEN_ENCRYPTION_KEY);
  if (account.open_id !== openId || !account.access_token) return null;
  return account;
}

async function handleLogout(request, env) {
  const origin = request.headers.get("Origin") || "";
  if (origin !== "https://nasamat-quran-publisher.pages.dev") {
    return jsonResponse({ success: false, error: "Invalid request origin." }, 403);
  }

  const sessionToken = getCookie(request, "nasamat_tiktok_session");
  if (sessionToken && /^[a-f0-9]{64}$/.test(sessionToken)) {
    await env.TIKTOK_TOKENS.delete("session:" + sessionToken);
  }

  return new Response(JSON.stringify({ success: true }), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "Set-Cookie": "nasamat_tiktok_session=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0",
    },
  });
}

class TikTokApiError extends Error {
  constructor(code, message, logId = null) {
    super(message || code || "TikTok API request failed.");
    this.name = "TikTokApiError";
    this.code = code || "unknown";
    this.logId = logId;
  }
}

function creatorInfoErrorResponse(error) {
  const code = error?.code || "creator_info_unavailable";
  const retryable = code === "spam_risk_too_many_posts" ||
    code === "reached_active_user_cap" || code === "rate_limit_exceeded";
  const blocked = code === "spam_risk_user_banned_from_posting";
  const status = retryable ? 429 : blocked ? 403 : 502;
  const message = code === "spam_risk_too_many_posts"
    ? "This TikTok account has reached its posting limit. Please try again later."
    : code === "reached_active_user_cap"
      ? "The app has reached its daily active creator limit. Please try again tomorrow."
      : code === "spam_risk_user_banned_from_posting"
        ? "TikTok currently does not allow this account to publish. No post was started."
        : "TikTok creator permissions could not be loaded. Please refresh and try again.";
  return jsonResponse({ success: false, error: code, message, log_id: error?.logId || null }, status);
}

async function queryCreatorInfo(accessToken) {
  const result = await fetch(
    "https://open.tiktokapis.com/v2/post/publish/creator_info/query/",
    {
      method: "POST",
      headers: {
        Authorization: "Bearer " + accessToken,
        "Content-Type": "application/json; charset=UTF-8",
        "Cache-Control": "no-cache",
      },
    },
  );
  const payload = await result.json();
  if (!result.ok || payload?.error?.code !== "ok" || !payload?.data) {
    throw new TikTokApiError(
      payload?.error?.code || "creator_info_unavailable",
      payload?.error?.message || "TikTok creator info request failed.",
      payload?.error?.log_id || payload?.error?.logid || null,
    );
  }
  return payload.data;
}

async function handleCreatorInfo(request, env) {
  const account = await getSessionAccount(request, env);
  if (!account) {
    return jsonResponse({ success: false, error: "TikTok account session expired. Reconnect the account." }, 401);
  }
  try {
    const creator = await queryCreatorInfo(account.access_token);
    return jsonResponse({ success: true, creator });
  } catch (error) {
    console.error("TikTok creator info unavailable:", { code: error?.code || "unknown", logId: error?.logId || null });
    return creatorInfoErrorResponse(error);
  }
}


async function handleDraftUpload(request, env) {
  const origin = request.headers.get("Origin") || "";
  if (origin !== "https://nasamat-quran-publisher.pages.dev") {
    return jsonResponse({ success: false, error: "Invalid request origin." }, 403);
  }
  const account = await getSessionAccount(request, env);
  if (!account) return jsonResponse({ success: false, error: "TikTok account session expired. Reconnect the account." }, 401);

  let form;
  try { form = await request.formData(); }
  catch { return jsonResponse({ success: false, error: "Invalid upload form." }, 400); }

  const video = form.get("video");
  if (form.get("consent") !== "yes") return jsonResponse({ success: false, error: "Explicit consent is required for every upload." }, 400);
  if (!video || typeof video.arrayBuffer !== "function") return jsonResponse({ success: false, error: "Choose an MP4 video first." }, 400);
  if (video.size < 1 || video.size > 64 * 1024 * 1024) return jsonResponse({ success: false, error: "Video must be between 1 byte and 64 MiB." }, 413);
  if ((video.type || "").toLowerCase() !== "video/mp4" && !String(video.name || "").toLowerCase().endsWith(".mp4")) {
    return jsonResponse({ success: false, error: "MP4 video required." }, 415);
  }

  const videoBytes = await video.arrayBuffer();
  if (videoBytes.byteLength !== video.size || videoBytes.byteLength === 0) {
    return jsonResponse({ success: false, error: "Video size validation failed." }, 400);
  }

  const initResponse = await fetch("https://open.tiktokapis.com/v2/post/publish/inbox/video/init/", {
    method: "POST",
    headers: { Authorization: "Bearer " + account.access_token, "Content-Type": "application/json; charset=UTF-8" },
    body: JSON.stringify({ source_info: {
      source: "FILE_UPLOAD",
      video_size: videoBytes.byteLength,
      chunk_size: videoBytes.byteLength,
      total_chunk_count: 1,
    } }),
  });
  const initResult = await initResponse.json();
  const uploadUrl = initResult?.data?.upload_url;
  const publishId = initResult?.data?.publish_id;
  if (!initResponse.ok || initResult?.error?.code !== "ok" || !uploadUrl || !publishId) {
    console.error("TikTok draft initialization failed:", {
      httpStatus: initResponse.status, apiCode: initResult?.error?.code || "unknown",
      logId: initResult?.error?.log_id || null,
    });
    return jsonResponse({
      success: false,
      error: initResult?.error?.code || "TikTok draft upload initialization failed.",
      message: initResult?.error?.message || "TikTok rejected the draft upload.",
    }, initResponse.status === 403 ? 403 : 502);
  }

  const uploadResponse = await fetch(uploadUrl, {
    method: "PUT",
    headers: {
      "Content-Type": "video/mp4",
      "Content-Length": String(videoBytes.byteLength),
      "Content-Range": "bytes 0-" + (videoBytes.byteLength - 1) + "/" + videoBytes.byteLength,
    },
    body: videoBytes,
  });
  if (!uploadResponse.ok) {
    console.error("TikTok draft media transfer failed:", { httpStatus: uploadResponse.status });
    return jsonResponse({ success: false, error: "TikTok video transfer failed. Check TikTok inbox before retrying." }, 502);
  }
  return jsonResponse({
    success: true, status: "uploaded_to_inbox", publish_id: publishId,
    message: "Video uploaded to TikTok inbox as a draft. Open TikTok to edit and publish it.",
  }, 202);
}

async function handleDirectPost(request, env) {
  const origin = request.headers.get("Origin") || "";
  if (origin !== "https://nasamat-quran-publisher.pages.dev") {
    return jsonResponse({ success: false, error: "Invalid request origin." }, 403);
  }

  const account = await getSessionAccount(request, env);
  if (!account) {
    return jsonResponse({ success: false, error: "TikTok account session expired. Reconnect the account." }, 401);
  }

  let form;
  try {
    form = await request.formData();
  } catch {
    return jsonResponse({ success: false, error: "Invalid upload form." }, 400);
  }

  const consent = form.get("consent");
  const video = form.get("video");
  const title = String(form.get("title") || "").trim();
  const privacyLevel = String(form.get("privacy_level") || "");
  const requestId = String(form.get("request_id") || "");

  if (consent !== "yes") {
    return jsonResponse({ success: false, error: "Explicit consent is required for every post." }, 400);
  }
  if (!requestId || !/^[a-f0-9-]{36}$/i.test(requestId)) {
    return jsonResponse({ success: false, error: "Invalid request identifier." }, 400);
  }
  if (!video || typeof video.arrayBuffer !== "function") {
    return jsonResponse({ success: false, error: "Choose an MP4 video first." }, 400);
  }
  if (video.size < 1 || video.size > 64 * 1024 * 1024) {
    return jsonResponse({ success: false, error: "Video must be between 1 byte and 64 MiB." }, 413);
  }
  if ((video.type || "").toLowerCase() !== "video/mp4" &&
      !String(video.name || "").toLowerCase().endsWith(".mp4")) {
    return jsonResponse({ success: false, error: "MP4 video required." }, 415);
  }
  if (title.length > 2200) {
    return jsonResponse({ success: false, error: "Caption exceeds TikTok's 2,200-character limit." }, 400);
  }

  const idempotencyKey = "direct_post_request:" + account.open_id + ":" + requestId;
  const previous = await env.TIKTOK_TOKENS.get(idempotencyKey, "json");
  if (previous?.publish_id) {
    return jsonResponse({
      success: true,
      status: previous.status || "processing",
      publish_id: previous.publish_id,
      duplicate_request: true,
    });
  }

  let creator;
  try {
    // Refresh creator permissions immediately before every Direct Post attempt.
    creator = await queryCreatorInfo(account.access_token);
  } catch (error) {
    console.error("TikTok posting blocked by creator info:", { code: error?.code || "unknown", logId: error?.logId || null });
    return creatorInfoErrorResponse(error);
  }
  const allowedPrivacy = Array.isArray(creator.privacy_level_options)
    ? creator.privacy_level_options : [];
  if (!allowedPrivacy.includes(privacyLevel)) {
    return jsonResponse({
      success: false,
      error: "Selected privacy level is not allowed for this TikTok account.",
      privacy_level_options: allowedPrivacy,
    }, 400);
  }

  const allowComment = form.get("allow_comment") === "true";
  const allowDuet = form.get("allow_duet") === "true";
  const allowStitch = form.get("allow_stitch") === "true";
  const commercialContent = form.get("commercial_content") === "true";
  const brandOrganicToggle = commercialContent && form.get("brand_organic_toggle") === "true";
  const brandContentToggle = commercialContent && form.get("brand_content_toggle") === "true";
  if (commercialContent && !brandOrganicToggle && !brandContentToggle) {
    return jsonResponse({ success: false, error: "Select whether this commercial content promotes your own brand, a third-party brand, or both." }, 400);
  }
  if (brandContentToggle && privacyLevel === "SELF_ONLY") {
    return jsonResponse({ success: false, error: "Branded content cannot use private-only visibility." }, 400);
  }
  const videoBytes = await video.arrayBuffer();
  const videoSize = videoBytes.byteLength;

  if (!videoSize || videoSize !== video.size) {
    return jsonResponse({ success: false, error: "Video size validation failed." }, 400);
  }

  const initResponse = await fetch(
    "https://open.tiktokapis.com/v2/post/publish/video/init/",
    {
      method: "POST",
      headers: {
        Authorization: "Bearer " + account.access_token,
        "Content-Type": "application/json; charset=UTF-8",
      },
      body: JSON.stringify({
        post_info: {
          title,
          privacy_level: privacyLevel,
          disable_comment: Boolean(creator.comment_disabled || !allowComment),
          disable_duet: Boolean(creator.duet_disabled || !allowDuet),
          disable_stitch: Boolean(creator.stitch_disabled || !allowStitch),
          brand_content_toggle: brandContentToggle,
          brand_organic_toggle: brandOrganicToggle,
        },
        source_info: {
          source: "FILE_UPLOAD",
          video_size: videoSize,
          chunk_size: videoSize,
          total_chunk_count: 1,
        },
      }),
    },
  );

  const initResult = await initResponse.json();
  const uploadUrl = initResult?.data?.upload_url;
  const publishId = initResult?.data?.publish_id;

  if (!initResponse.ok || initResult?.error?.code !== "ok" || !uploadUrl || !publishId) {
    console.error("TikTok Direct Post initialization failed:", {
      httpStatus: initResponse.status,
      apiCode: initResult?.error?.code || "unknown",
      logId: initResult?.error?.log_id || null,
    });
    const apiCode = initResult?.error?.code || "direct_post_initialization_failed";
    const apiMessage = initResult?.error?.message || "TikTok rejected the post initialization.";
    const retryable = apiCode === "spam_risk_too_many_posts" ||
      apiCode === "reached_active_user_cap" || apiCode === "rate_limit_exceeded";
    const blocked = apiCode === "spam_risk_user_banned_from_posting";
    return jsonResponse({
      success: false,
      error: apiCode,
      message: retryable
        ? "TikTok has temporarily limited posting. Please try again later."
        : blocked ? "TikTok currently does not allow this account to publish."
          : apiMessage,
      log_id: initResult?.error?.log_id || null,
    }, retryable ? 429 : blocked ? 403 : initResponse.status === 403 ? 403 : 502);
  }

  const uploadResponse = await fetch(uploadUrl, {
    method: "PUT",
    headers: {
      "Content-Type": "video/mp4",
      "Content-Length": String(videoSize),
      "Content-Range": "bytes 0-" + (videoSize - 1) + "/" + videoSize,
    },
    body: videoBytes,
  });

  if (!uploadResponse.ok) {
    console.error("TikTok Direct Post media transfer failed:", {
      httpStatus: uploadResponse.status,
      publishId,
    });
    return jsonResponse({
      success: false,
      error: "TikTok video transfer failed. Do not retry blindly; check the post status first.",
      publish_id: publishId,
    }, 502);
  }

  await env.TIKTOK_TOKENS.put(
    idempotencyKey,
    JSON.stringify({ publish_id: publishId, status: "processing" }),
    { expirationTtl: 60 * 60 * 24 },
  );
  await env.TIKTOK_TOKENS.put(
    "publish_owner:" + publishId,
    account.open_id,
    { expirationTtl: 60 * 60 * 24 },
  );

  return jsonResponse({
    success: true,
    status: "processing",
    publish_id: publishId,
    creator_username: creator.creator_username || "",
    message: "Video sent to TikTok. Check the post status for completion.",
  }, 202);
}

async function handleDirectPostStatus(request, env) {
  const account = await getSessionAccount(request, env);
  if (!account) {
    return jsonResponse({ success: false, error: "TikTok account session expired. Reconnect the account." }, 401);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ success: false, error: "Invalid status request." }, 400);
  }

  const publishId = String(body?.publish_id || "");
  if (!publishId || publishId.length > 64) {
    return jsonResponse({ success: false, error: "Invalid publish identifier." }, 400);
  }

  const owner = await env.TIKTOK_TOKENS.get("publish_owner:" + publishId);
  if (owner !== account.open_id) {
    return jsonResponse({ success: false, error: "Post not found for this account." }, 404);
  }

  const statusResponse = await fetch(
    "https://open.tiktokapis.com/v2/post/publish/status/fetch/",
    {
      method: "POST",
      headers: {
        Authorization: "Bearer " + account.access_token,
        "Content-Type": "application/json; charset=UTF-8",
      },
      body: JSON.stringify({ publish_id: publishId }),
    },
  );
  const payload = await statusResponse.json();
  if (!statusResponse.ok || payload?.error?.code !== "ok") {
    return jsonResponse({
      success: false,
      error: payload?.error?.code || "TikTok status check failed.",
    }, 502);
  }

  const publicPostIds = Array.isArray(payload?.data?.publicaly_available_post_id)
    ? payload.data.publicaly_available_post_id
    : [];
  return jsonResponse({
    success: true,
    status: payload?.data?.status || "unknown",
    fail_reason: payload?.data?.fail_reason || null,
    publicaly_available_post_id: publicPostIds,
    publicly_available_post_ids: publicPostIds,
  });
}


async function handleIngest(request, env) {
  const suppliedKey = request.headers.get("X-Nasamat-Upload-Key") || "";
  if (!secureKeyMatch(suppliedKey, env.TIKTOK_UPLOAD_SECRET)) {
    return jsonResponse({ success: false, error: "Unauthorized" }, 401);
  }
  if (!env.TIKTOK_VIDEOS) {
    return jsonResponse({ success: false, error: "Video storage is not configured." }, 503);
  }
  const size = Number(request.headers.get("Content-Length") || "0");
  if (!Number.isSafeInteger(size) || size < 1 || size > 64 * 1024 * 1024) {
    return jsonResponse({ success: false, error: "Video must be between 1 byte and 64 MiB." }, 413);
  }
  if (!(request.headers.get("Content-Type") || "").toLowerCase().startsWith("video/mp4")) {
    return jsonResponse({ success: false, error: "MP4 required." }, 415);
  }
  const id = request.headers.get("X-Nasamat-Video-Id") || "";
  if (!/^[a-zA-Z0-9_-]{1,100}$/.test(id)) {
    return jsonResponse({ success: false, error: "Invalid video identifier." }, 400);
  }
  let title = "";
  try {
    let encoded = request.headers.get("X-Nasamat-Video-Title") || "";
    encoded = encoded.replace(/-/g, "+").replace(/_/g, "/");
    while (encoded.length % 4) encoded += "=";
    title = new TextDecoder().decode(Uint8Array.from(atob(encoded), c => c.charCodeAt(0)));
  } catch { title = "تلاوة قرآنية جديدة"; }
  const key = "pending/" + id + ".mp4";
  await env.TIKTOK_VIDEOS.put(key, request.body, {
    httpMetadata: { contentType: "video/mp4" },
    customMetadata: { title: title.slice(0, 2200), createdAt: new Date().toISOString(), source: "Quran_rendering" },
  });
  return jsonResponse({ success: true, id, title: title.slice(0, 2200), size });
}

async function handlePendingList(request, env) {
  const account = await getSessionAccount(request, env);
  if (!account) return jsonResponse({ success: false, error: "Reconnect your TikTok account." }, 401);
  if (!env.TIKTOK_VIDEOS) return jsonResponse({ success: false, error: "Video storage is not configured." }, 503);
  const listed = await env.TIKTOK_VIDEOS.list({ prefix: "pending/", limit: 30 });
  const videos = [];
  for (const item of listed.objects) {
    videos.push({
      id: item.key.slice("pending/".length).replace(/\.mp4$/, ""),
      title: item.customMetadata?.title || "تلاوة قرآنية جديدة",
      created_at: item.customMetadata?.createdAt || item.uploaded?.toISOString?.() || "",
      size: item.size,
    });
  }
  videos.sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
  return jsonResponse({ success: true, videos });
}

async function handlePendingVideo(request, env, id) {
  const account = await getSessionAccount(request, env);
  if (!account) return jsonResponse({ success: false, error: "Reconnect your TikTok account." }, 401);
  if (!env.TIKTOK_VIDEOS) return jsonResponse({ success: false, error: "Video storage is not configured." }, 503);
  if (!/^[a-zA-Z0-9_-]{1,100}$/.test(id)) return jsonResponse({ success: false, error: "Invalid video identifier." }, 400);
  const object = await env.TIKTOK_VIDEOS.get("pending/" + id + ".mp4");
  if (!object) return jsonResponse({ success: false, error: "Pending video not found." }, 404);
  return new Response(object.body, {
    headers: {
      "Content-Type": "video/mp4",
      "Content-Length": String(object.size),
      "Content-Disposition": 'attachment; filename="Quran_TikTok.mp4"',
      "Cache-Control": "private, no-store",
      "X-Nasamat-Video-Title": encodeURIComponent(object.customMetadata?.title || ""),
    },
  });
}

function clearCookie() {
  return "tt_oauth_state=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0";
}

function base64(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

async function encryptTokens(value, secret) {
  const rawKey = Uint8Array.from(
    atob(secret),
    c => c.charCodeAt(0)
  );

  if (rawKey.length !== 32) {
    throw new Error("Invalid encryption key length");
  }

  const key = await crypto.subtle.importKey(
    "raw", rawKey, "AES-GCM", false, ["encrypt"]
  );

  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = new TextEncoder().encode(JSON.stringify(value));

  const encrypted = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    data
  );

  return JSON.stringify({
    version: 1,
    iv: base64(iv),
    ciphertext: base64(new Uint8Array(encrypted)),
  });
}

async function decryptTokens(encryptedValue, secret) {
  const stored = JSON.parse(encryptedValue);

  if (
    stored.version !== 1 ||
    !stored.iv ||
    !stored.ciphertext
  ) {
    throw new Error("Invalid encrypted token record");
  }

  const rawKey = Uint8Array.from(
    atob(secret),
    c => c.charCodeAt(0)
  );

  if (rawKey.length !== 32) {
    throw new Error("Invalid encryption key length");
  }

  const key = await crypto.subtle.importKey(
    "raw", rawKey, "AES-GCM", false, ["decrypt"]
  );

  const decrypted = await crypto.subtle.decrypt(
    {
      name: "AES-GCM",
      iv: Uint8Array.from(
        atob(stored.iv),
        c => c.charCodeAt(0)
      ),
    },
    key,
    Uint8Array.from(
      atob(stored.ciphertext),
      c => c.charCodeAt(0)
    )
  );

  return JSON.parse(
    new TextDecoder().decode(decrypted)
  );
}

async function verifyStoredAccount(env, openId) {
  const key = "account:" + openId;

  const encrypted = await env.TIKTOK_TOKENS.get(key);

  if (!encrypted) {
    return {
      exists: false,
      decryptable: false,
    };
  }

  const account = await decryptTokens(
    encrypted,
    env.TOKEN_ENCRYPTION_KEY
  );

  return {
    exists: true,
    decryptable: true,
    accessTokenPresent: Boolean(account.access_token),
    refreshTokenPresent: Boolean(account.refresh_token),
    expiresInValid: Number.isFinite(account.expires_in),
  };
}

async function refreshStoredAccount(env, openId) {
  const storageKey = "account:" + openId;

  const encrypted = await env.TIKTOK_TOKENS.get(storageKey);

  if (!encrypted) {
    throw new Error("Stored account not found");
  }

  const current = await decryptTokens(
    encrypted,
    env.TOKEN_ENCRYPTION_KEY
  );

  if (current.open_id !== openId || !current.refresh_token) {
    throw new Error("Invalid stored account");
  }

  // لا تجدد الرمز إذا كان ما زال صالحاً لأكثر من 5 دقائق.
  if (
    current.access_expires_at &&
    current.access_expires_at > Date.now() + 5 * 60 * 1000
  ) {
    return { refreshed: false, reason: "token_still_valid" };
  }

  if (
    current.refresh_expires_at &&
    current.refresh_expires_at <= Date.now()
  ) {
    throw new Error("Refresh token expired; authorization required");
  }

  const body = new URLSearchParams({
    client_key: env.TIKTOK_CLIENT_KEY,
    client_secret: env.TIKTOK_CLIENT_SECRET,
    grant_type: "refresh_token",
    refresh_token: current.refresh_token,
  });

  const tokenResponse = await fetch(
    "https://open.tiktokapis.com/v2/oauth/token/",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        "Cache-Control": "no-cache",
      },
      body,
    }
  );

  const result = await tokenResponse.json();

  if (
    !tokenResponse.ok ||
    result.error ||
    !result.access_token ||
    !result.refresh_token ||
    result.open_id !== openId
  ) {
    throw new Error("TikTok token refresh failed");
  }

  const updated = {
    ...result,
    received_at: Date.now(),
    access_expires_at: Date.now() + result.expires_in * 1000,
    refresh_expires_at:
      Date.now() + result.refresh_expires_in * 1000,
  };

  const updatedEncrypted = await encryptTokens(
    updated,
    env.TOKEN_ENCRYPTION_KEY
  );

  await env.TIKTOK_TOKENS.put(
    storageKey,
    updatedEncrypted
  );

  return {
    refreshed: true,
    accessTokenPresent: true,
    refreshTokenRotated: true,
    accountMatches: true,
  };
}

async function verifyTikTokProfile(accessToken, expectedOpenId) {
  const profileResponse = await fetch(
    "https://open.tiktokapis.com/v2/user/info/?fields=open_id,display_name",
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Cache-Control": "no-cache",
      },
    }
  );

  const payload = await profileResponse.json();
  const user = payload?.data?.user;

  return {
    success:
      profileResponse.ok &&
      payload?.error?.code === "ok" &&
      user?.open_id === expectedOpenId,
    httpStatus: profileResponse.status,
    apiCode: payload?.error?.code || "unknown",
    accountMatches: user?.open_id === expectedOpenId,
    displayNamePresent: Boolean(user?.display_name),
  };
}

async function startLogin(env) {
  const state = base64(crypto.getRandomValues(new Uint8Array(32)));

  await env.TIKTOK_TOKENS.put(
    "oauth_state:" + state,
    "pending",
    { expirationTtl: STATE_TTL }
  );

  const url = new URL("https://www.tiktok.com/v2/auth/authorize/");
  url.searchParams.set("client_key", env.TIKTOK_CLIENT_KEY);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("disable_auto_auth", "1");
  url.searchParams.set("scope", SCOPES);
  url.searchParams.set("redirect_uri", REDIRECT_URI);
  url.searchParams.set("state", state);

  return new Response(null, {
    status: 302,
    headers: {
      Location: url.toString(),
      "Set-Cookie":
        `tt_oauth_state=${state}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${STATE_TTL}`,
      "Cache-Control": "no-store",
    },
  });
}

async function handleCallback(request, env) {
  const url = new URL(request.url);
  const state = url.searchParams.get("state");
  const code = url.searchParams.get("code");
  const cookieState = getCookie(request, "tt_oauth_state");

  const headers = { "Set-Cookie": clearCookie() };

  if (url.searchParams.has("error")) {
    return new Response(
      "TikTok authorization was not completed. You can close this page.",
      { status: 400, headers }
    );
  }

  if (!state || !code || !cookieState || state !== cookieState) {
    return new Response(
      "Invalid or expired authorization session. Please try again.",
      { status: 400, headers }
    );
  }

  const stateKey = "oauth_state:" + state;
  const savedState = await env.TIKTOK_TOKENS.get(stateKey);

  if (!savedState) {
    return new Response(
      "Authorization session expired. Please try again.",
      { status: 400, headers }
    );
  }

  await env.TIKTOK_TOKENS.delete(stateKey);

  const body = new URLSearchParams({
    client_key: env.TIKTOK_CLIENT_KEY,
    client_secret: env.TIKTOK_CLIENT_SECRET,
    code,
    grant_type: "authorization_code",
    redirect_uri: REDIRECT_URI,
  });

  const tokenResponse = await fetch(
    "https://open.tiktokapis.com/v2/oauth/token/",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        "Cache-Control": "no-cache",
      },
      body,
    }
  );

  const result = await tokenResponse.json();

  if (!tokenResponse.ok || result.error || !result.access_token) {
    return new Response(
      "TikTok token exchange failed. Please check your app configuration.",
      { status: 502, headers }
    );
  }

  if (!result.open_id) {
    return new Response(
      "TikTok did not return an account identifier.",
      { status: 502, headers }
    );
  }

  const tokenBundle = {
    ...result,
    received_at: Date.now(),
    access_expires_at: Date.now() + result.expires_in * 1000,
    refresh_expires_at:
      Date.now() + result.refresh_expires_in * 1000,
  };

  const encrypted = await encryptTokens(
    tokenBundle,
    env.TOKEN_ENCRYPTION_KEY
  );

  const verified = await decryptTokens(
    encrypted,
    env.TOKEN_ENCRYPTION_KEY
  );

  if (
    verified.access_token !== result.access_token ||
    verified.open_id !== result.open_id
  ) {
    throw new Error("Token encryption verification failed");
  }

  console.log("Token encryption verification:", {
    success: true,
    accountPresent: Boolean(verified.open_id),
    accessTokenPresent: Boolean(verified.access_token),
    refreshTokenPresent: Boolean(verified.refresh_token),
    expiresInPresent: Number.isFinite(verified.expires_in),
  });

  await env.TIKTOK_TOKENS.put(
    "account:" + result.open_id,
    encrypted
  );

  await env.TIKTOK_TOKENS.put(
    "active_account",
    result.open_id
  );

  const verification = await verifyStoredAccount(
    env,
    result.open_id
  );

  console.log("Stored account verification:", verification);

  const profileCheck = await verifyTikTokProfile(
    verified.access_token,
    result.open_id
  );

  console.log("TikTok profile API verification:", profileCheck);

  if (
    !verification.exists ||
    !verification.decryptable ||
    !verification.accessTokenPresent
  ) {
    throw new Error("Stored account verification failed");
  }

  const sessionToken = randomHex(32);
  await env.TIKTOK_TOKENS.put(
    "session:" + sessionToken,
    result.open_id,
    { expirationTtl: SESSION_TTL },
  );

  return new Response(null, {
    status: 302,
    headers: {
      ...headers,
      "Location": "https://nasamat-quran-publisher.pages.dev/tiktok?connected=1",
      "X-Nasamat-Session": sessionToken,
      "X-Nasamat-Session-Ttl": String(SESSION_TTL),
      "Cache-Control": "no-store",
    },
  });
}

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

function secureKeyMatch(a, b) {
  if (!a || !b || a.length !== b.length) return false;

  let difference = 0;
  for (let i = 0; i < a.length; i++) {
    difference |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return difference === 0;
}

async function handleVideoUpload(request, env) {
  const suppliedKey = request.headers.get("X-Nasamat-Upload-Key");

  if (!secureKeyMatch(suppliedKey, env.TIKTOK_UPLOAD_SECRET)) {
    return jsonResponse({ success: false, error: "Unauthorized" }, 401);
  }

  if (!env.TIKTOK_TOKENS || !env.TOKEN_ENCRYPTION_KEY) {
    return jsonResponse({ success: false, error: "Storage unavailable" }, 500);
  }

  const contentType = request.headers.get("Content-Type") || "";
  if (!contentType.toLowerCase().startsWith("video/mp4")) {
    return jsonResponse({ success: false, error: "MP4 required" }, 415);
  }

  const declaredSize = Number(request.headers.get("Content-Length"));
  if (!Number.isSafeInteger(declaredSize) || declaredSize <= 0 ||
      declaredSize > 64 * 1024 * 1024) {
    return jsonResponse({ success: false, error: "Invalid video size; maximum 64 MB" }, 413);
  }

  const openId = await env.TIKTOK_TOKENS.get("active_account");
  if (!openId) {
    return jsonResponse({ success: false, error: "No authorized account" }, 409);
  }

  // تجديد الرمز عند الحاجة، ثم قراءة النسخة المحفوظة.
  await refreshStoredAccount(env, openId);

  const encrypted = await env.TIKTOK_TOKENS.get("account:" + openId);
  if (!encrypted) {
    return jsonResponse({ success: false, error: "Account not found" }, 404);
  }

  const account = await decryptTokens(encrypted, env.TOKEN_ENCRYPTION_KEY);
  if (account.open_id !== openId || !account.access_token) {
    return jsonResponse({ success: false, error: "Invalid account token" }, 401);
  }

  const video = await request.arrayBuffer();
  const videoSize = video.byteLength;

  if (videoSize !== declaredSize || videoSize === 0) {
    return jsonResponse({ success: false, error: "Video size mismatch" }, 400);
  }

  const chunkSize = videoSize;

  // تهيئة رفع مسودة إلى صندوق وارد TikTok.
  const initResponse = await fetch(
    "https://open.tiktokapis.com/v2/post/publish/inbox/video/init/",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${account.access_token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        source_info: {
          source: "FILE_UPLOAD",
          video_size: videoSize,
          chunk_size: chunkSize,
          total_chunk_count: 1,
        },
      }),
    }
  );

  const initResult = await initResponse.json();
  const uploadUrl = initResult?.data?.upload_url;
  const publishId = initResult?.data?.publish_id;

  if (!initResponse.ok || initResult?.error?.code !== "ok" ||
      !uploadUrl || !publishId) {
    console.error("TikTok upload initialization failed:", {
      httpStatus: initResponse.status,
      apiCode: initResult?.error?.code || "unknown",
    });
    return jsonResponse({ success: false, error: "TikTok initialization failed" }, 502);
  }

  // رفع الملف إلى الرابط المؤقت دون تسجيل الرابط أو كشفه.
  const uploadResponse = await fetch(uploadUrl, {
    method: "PUT",
    headers: {
      "Content-Type": "video/mp4",
      "Content-Length": String(videoSize),
      "Content-Range": `bytes 0-${videoSize - 1}/${videoSize}`,
    },
    body: video,
  });

  const uploadText = await uploadResponse.text();

  if (!uploadResponse.ok) {
    console.error("TikTok file transfer failed:", {
      httpStatus: uploadResponse.status,
    });
    return jsonResponse({
      success: false,
      error: "Video transfer failed",
    }, 502);
  }

  return jsonResponse({
    success: true,
    status: "uploaded_to_inbox",
    publish_id: publishId,
    message: "Video uploaded as a TikTok draft.",
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    try {

      if (request.method === "POST" && url.pathname === "/api/tiktok/ingest") {
        return await handleIngest(request, env);
      }
      if (request.method === "GET" && url.pathname === "/api/tiktok/pending") {
        return await handlePendingList(request, env);
      }
      const pendingVideoMatch = url.pathname.match(/^\/api\/tiktok\/pending\/([a-zA-Z0-9_-]{1,100})$/);
      if (request.method === "GET" && pendingVideoMatch) {
        return await handlePendingVideo(request, env, pendingVideoMatch[1]);
      }

      if (request.method === "POST" && url.pathname === "/api/tiktok/logout") {
        return await handleLogout(request, env);
      }

      if (request.method === "GET" && url.pathname === "/api/tiktok/creator-info") {
        return await handleCreatorInfo(request, env);
      }

      if (request.method === "POST" && url.pathname === "/api/tiktok/draft") {
        return await handleDraftUpload(request, env);
      }

      if (request.method === "POST" && url.pathname === "/api/tiktok/publish") {
        return await handleDirectPost(request, env);
      }

      if (request.method === "POST" && url.pathname === "/api/tiktok/status") {
        return await handleDirectPostStatus(request, env);
      }

      if (url.pathname === "/api/tiktok/upload") {
        return jsonResponse({
          success: false,
          error: "Draft uploads are disabled. Use the authenticated Direct Post page.",
        }, 410);
      }

      if (request.method !== "GET") {
        return response("Method not allowed.", 405);
      }

      if (url.pathname === "/api/tiktok/login") {
        if (
          !env.TIKTOK_CLIENT_KEY ||
          !env.TIKTOK_CLIENT_SECRET ||
          !env.TIKTOK_TOKENS ||
          !env.TOKEN_ENCRYPTION_KEY
        ) {
          console.error("OAuth configuration check:", {
            clientKey: Boolean(env.TIKTOK_CLIENT_KEY),
            clientSecret: Boolean(env.TIKTOK_CLIENT_SECRET),
            kvBinding: Boolean(env.TIKTOK_TOKENS),
            encryptionKey: Boolean(env.TOKEN_ENCRYPTION_KEY),
          });
          return response("Worker configuration is incomplete.", 500);
        }

        return await startLogin(env);
      }

      if (url.pathname === "/api/tiktok/callback") {
        return await handleCallback(request, env);
      }

      if (url.pathname === "/") {
        return response("Nasamat Quran Publisher - OAuth service is running.");
      }

      return response("Not found.", 404);
    } catch (error) {
      console.error("OAuth Worker error:", {
        path: url.pathname,
        name: error?.name,
        message: error?.message,
      });

      return response("An internal error occurred.", 500);
    }
  },
};