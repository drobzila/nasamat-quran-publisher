"use client";

import { useEffect, useState } from "react";

type Visibility = "PUBLIC_TO_EVERYONE" | "MUTUAL_FOLLOW_FRIENDS" | "FOLLOWER_OF_CREATOR" | "SELF_ONLY";
type CreatorInfo = {
  creator_username?: string;
  creator_nickname?: string;
  creator_avatar_url?: string;
  privacy_level_options: Visibility[];
  comment_disabled: boolean;
  duet_disabled: boolean;
  stitch_disabled: boolean;
  max_video_post_duration_sec?: number;
};
type NoticeKind = "info" | "success" | "error";

const privacyLabels: Record<Visibility, string> = {
  PUBLIC_TO_EVERYONE: "Public — Everyone",
  MUTUAL_FOLLOW_FRIENDS: "Friends — Mutual followers",
  FOLLOWER_OF_CREATOR: "Followers",
  SELF_ONLY: "Private — Only me",
};
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export default function TikTokPublisherPage() {
  const [creator, setCreator] = useState<CreatorInfo | null>(null);
  const [creatorLoading, setCreatorLoading] = useState(true);
  const [creatorError, setCreatorError] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [caption, setCaption] = useState("");
  const [privacy, setPrivacy] = useState<Visibility | "">("");
  const [allowComments, setAllowComments] = useState(false);
  const [allowDuet, setAllowDuet] = useState(false);
  const [allowStitch, setAllowStitch] = useState(false);
  const [commercialContent, setCommercialContent] = useState(false);
  const [promotesOwnBrand, setPromotesOwnBrand] = useState(false);
  const [brandedContent, setBrandedContent] = useState(false);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [kind, setKind] = useState<NoticeKind>("info");
  const [duration, setDuration] = useState<number | null>(null);
  const [pendingCount, setPendingCount] = useState(0);
  const [importing, setImporting] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [postUrl, setPostUrl] = useState("");
  const [publishId, setPublishId] = useState("");

  async function loadCreatorInfo() {
    setCreatorLoading(true);
    setCreatorError("");
    try {
      const response = await fetch("/api/tiktok/creator-info", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok || data.success !== true) {
        const message = data.message || data.error || "Unable to load TikTok creator information.";
        throw new Error(message);
      }
      const info = data.creator as CreatorInfo;
      if (!info || !Array.isArray(info.privacy_level_options)) {
        throw new Error("TikTok returned incomplete creator permissions. Please refresh and try again.");
      }
      setCreator(info);
      // TikTok requires a manual choice. Never preselect privacy or interactions.
      setPrivacy("");
      setAllowComments(false);
      setAllowDuet(false);
      setAllowStitch(false);
      setCreatorError("");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to load TikTok creator information.";
      setCreator(null);
      setCreatorError(message);
      setKind("error");
      setNotice(message);
    } finally {
      setCreatorLoading(false);
    }
  }

  useEffect(() => {
    void loadCreatorInfo();
    // Creator information must be fetched freshly whenever this page is rendered.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!file) {
      setPreview("");
      setDuration(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    setDuration(null);
    const probe = document.createElement("video");
    probe.preload = "metadata";
    probe.onloadedmetadata = () => {
      setDuration(Number.isFinite(probe.duration) ? probe.duration : null);
    };
    probe.onerror = () => setDuration(null);
    probe.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const connected = Boolean(creator);
  const maxDuration = creator?.max_video_post_duration_sec;
  const durationOk = duration !== null && (maxDuration === undefined || duration <= maxDuration);
  const privacyOptions = creator?.privacy_level_options || [];
  const commercialSelectionValid = !commercialContent || promotesOwnBrand || brandedContent;
  const brandedPrivacyValid = !(commercialContent && brandedContent && privacy === "SELF_ONLY");
  const canPublish = Boolean(
    connected && file && duration !== null && consent && privacy &&
    privacyOptions.includes(privacy) && commercialSelectionValid &&
    brandedPrivacyValid && !busy && durationOk
  );

  async function logoutTikTok() {
    setLoggingOut(true);
    setKind("info");
    setNotice("Signing out of TikTok...");
    try {
      const response = await fetch("/api/tiktok/logout", { method: "POST", cache: "no-store" });
      const result = await response.json();
      if (!response.ok || result.success !== true) {
        throw new Error(result.error || "Unable to sign out.");
      }
      setCreator(null);
      setFile(null);
      setCaption("");
      setConsent(false);
      setPrivacy("");
      setAllowComments(false);
      setAllowDuet(false);
      setAllowStitch(false);
      setCommercialContent(false);
      setPromotesOwnBrand(false);
      setBrandedContent(false);
      setPendingCount(0);
      setPostUrl("");
      setPublishId("");
      setKind("success");
      setNotice("You have signed out of TikTok. You can connect another account.");
    } catch (error) {
      setKind("error");
      setNotice(error instanceof Error ? error.message : "Unable to sign out.");
    } finally {
      setLoggingOut(false);
    }
  }

  async function importLatestVideo() {
    setImporting(true);
    setKind("info");
    setNotice("Looking for the latest video from Quran_rendering...");
    try {
      const listResponse = await fetch("/api/tiktok/pending", { cache: "no-store" });
      const list = await listResponse.json();
      if (!listResponse.ok || list.success !== true) throw new Error(list.error || "Unable to load available videos.");
      const videos = Array.isArray(list.videos) ? list.videos : [];
      setPendingCount(videos.length);
      if (!videos.length) throw new Error("There are no pending videos. Create a video in Quran_rendering first.");
      const latest = videos[0];
      const videoResponse = await fetch("/api/tiktok/pending/" + encodeURIComponent(latest.id), { cache: "no-store" });
      if (!videoResponse.ok) throw new Error("Unable to download the video from Nasamat storage.");
      const blob = await videoResponse.blob();
      const imported = new File([blob], "Quran_TikTok.mp4", { type: "video/mp4" });
      setFile(imported);
      setCaption(latest.title || "A new Quran recitation");
      setConsent(false);
      setPostUrl("");
      setPublishId("");
      setKind("success");
      setNotice("The latest video was imported. Preview it, edit the caption, choose every setting, and confirm before posting.");
    } catch (error) {
      setKind("error");
      setNotice(error instanceof Error ? error.message : "Unable to import the video.");
    } finally {
      setImporting(false);
    }
  }

  async function publishNow() {
    if (!creator || !file) return;
    if (file.type !== "video/mp4" && !file.name.toLowerCase().endsWith(".mp4")) {
      setKind("error"); setNotice("Please choose an MP4 video."); return;
    }
    if (file.size < 1 || file.size > 64 * 1024 * 1024) {
      setKind("error"); setNotice("The video must not exceed 64 MiB."); return;
    }
    if (duration === null) {
      setKind("error"); setNotice("Wait for the video duration to load before publishing."); return;
    }
    if (!durationOk) {
      setKind("error"); setNotice("This video is longer than the maximum duration allowed by your TikTok account."); return;
    }
    if (!privacy || !privacyOptions.includes(privacy)) {
      setKind("error"); setNotice("Please manually select one of the privacy levels returned by TikTok."); return;
    }
    if (commercialContent && !promotesOwnBrand && !brandedContent) {
      setKind("error"); setNotice("Select Your brand, Branded content, or both before publishing."); return;
    }
    if (commercialContent && brandedContent && privacy === "SELF_ONLY") {
      setKind("error"); setNotice("Branded content cannot be posted with Only me visibility. Choose Public or Friends."); return;
    }
    if (!consent) {
      setKind("error"); setNotice("Please confirm TikTok's required posting declaration before publishing."); return;
    }

    setBusy(true);
    setPostUrl("");
    setPublishId("");
    setKind("info");
    setNotice("Sending your video to TikTok. Processing may take a few minutes...");
    try {
      const form = new FormData();
      form.set("video", file, file.name);
      form.set("title", caption);
      form.set("privacy_level", privacy);
      form.set("allow_comment", String(allowComments));
      form.set("allow_duet", String(allowDuet));
      form.set("allow_stitch", String(allowStitch));
      form.set("commercial_content", String(commercialContent));
      form.set("brand_organic_toggle", String(commercialContent && promotesOwnBrand));
      form.set("brand_content_toggle", String(commercialContent && brandedContent));
      form.set("consent", "yes");
      form.set("request_id", crypto.randomUUID());

      const response = await fetch("/api/tiktok/publish", { method: "POST", body: form });
      const initial = await response.json();
      if (!response.ok || initial.success !== true || !initial.publish_id) {
        throw new Error(initial.message || initial.error || "Unable to start the TikTok post.");
      }

      setPublishId(initial.publish_id);
      setNotice("TikTok received the video. Waiting for TikTok to finish processing it...");
      for (let i = 0; i < 20; i += 1) {
        await wait(3000);
        const statusResponse = await fetch("/api/tiktok/status", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ publish_id: initial.publish_id }),
          cache: "no-store",
        });
        const status = await statusResponse.json();
        if (!statusResponse.ok || status.success !== true) {
          throw new Error(status.error || "Unable to verify the TikTok post status.");
        }
        if (status.status === "PUBLISH_COMPLETE") {
          const postId = Array.isArray(status.publicly_available_post_ids)
            ? status.publicly_available_post_ids[0]
            : "";
          const username = creator.creator_username || "";
          const verifiedPostUrl = postId && username
            ? "https://www.tiktok.com/@" + encodeURIComponent(username) + "/video/" + encodeURIComponent(postId)
            : username ? "https://www.tiktok.com/@" + encodeURIComponent(username) : "https://www.tiktok.com/";
          setPostUrl(verifiedPostUrl);
          setKind("success");
          setNotice("TikTok confirmed that the video was published. Open TikTok to verify it on the creator profile.");
          setConsent(false);
          return;
        }
        if (status.status === "FAILED") {
          throw new Error("TikTok could not publish the video: " + (status.fail_reason || "No failure reason was provided."));
        }
      }
      setKind("info");
      setNotice("TikTok is still processing this post. Do not upload it again. Save the Publish ID and check the status later: " + initial.publish_id);
    } catch (error) {
      setKind("error");
      setNotice(error instanceof Error ? error.message : "An error occurred while publishing.");
    } finally {
      setBusy(false);
    }
  }

  const disclosureLabel = brandedContent
    ? "Your photo/video will be labeled as 'Paid partnership'."
    : promotesOwnBrand
      ? "Your photo/video will be labeled as 'Promotional content'."
      : "";
  const declaration = commercialContent && brandedContent
    ? "By posting, you agree to TikTok's Branded Content Policy and Music Usage Confirmation."
    : "By posting, you agree to TikTok's Music Usage Confirmation.";

  return (
    <main lang="en" dir="ltr" className="min-h-screen bg-[#f6f8f5] px-4 py-8 text-ink sm:px-8">
      <div className="mx-auto max-w-5xl">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <a href="/dashboard" className="text-sm font-bold text-forest hover:underline">← Back to Dashboard</a>
          <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800">TikTok Direct Post</span>
        </header>

        <section className="mb-8 rounded-3xl bg-[#173d2d] p-6 text-white sm:p-9">
          <p className="text-sm font-bold text-emerald-200">Nasamat Studio · TikTok</p>
          <h1 className="mt-3 text-3xl font-black sm:text-4xl">Post to TikTok</h1>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-emerald-50/80">
            Review your video, caption, account, privacy, and interaction settings. Nothing is sent to TikTok until you confirm the declaration and select Publish.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <a href="/api/tiktok/login" className="rounded-xl bg-white px-5 py-3 text-sm font-black text-[#173d2d] hover:bg-emerald-50">
              {connected ? "Reconnect TikTok account" : "Connect TikTok account"}
            </a>
            <button type="button" onClick={() => void loadCreatorInfo()} disabled={!connected || creatorLoading || busy}
              className="rounded-xl border border-white/30 px-4 py-3 text-sm font-bold text-white hover:bg-white/10 disabled:opacity-50">
              {creatorLoading ? "Refreshing..." : "Refresh creator settings"}
            </button>
            {creator && (
              <>
                <span className="inline-flex items-center gap-2 rounded-xl border border-white/20 px-4 py-3 text-sm text-emerald-50/90">
                  {creator.creator_avatar_url && <img src={creator.creator_avatar_url} alt="" className="h-7 w-7 rounded-full" />}
                  <span>Posting to: <strong>{creator.creator_nickname || creator.creator_username || "TikTok creator"}</strong>
                    {creator.creator_username ? " (@" + creator.creator_username + ")" : ""}
                  </span>
                </span>
                <button type="button" onClick={logoutTikTok} disabled={loggingOut || busy}
                  className="rounded-xl border border-white/30 px-5 py-3 text-sm font-bold text-white hover:bg-white/10 disabled:opacity-50">
                  {loggingOut ? "Signing out..." : "Disconnect"}
                </button>
              </>
            )}
          </div>
          {creatorLoading && <p className="mt-4 text-sm text-emerald-100">Loading the latest TikTok creator settings...</p>}
          {!connected && !creatorLoading && <p className="mt-4 text-sm text-amber-100">{creatorError || "Connect TikTok and authorize the video.publish permission to continue."}</p>}
        </section>

        <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <section className="space-y-6 rounded-3xl border border-slate-100 bg-white p-5 shadow-sm sm:p-7">
            <div>
              <h2 className="text-xl font-black">1. Select video</h2>
              <p className="mt-2 text-sm leading-6 text-slate-500">Choose the MP4 video you want to publish.</p>
              <label className="mt-4 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-emerald-200 bg-emerald-50/50 px-5 py-9 text-center hover:bg-emerald-50">
                <span className="text-3xl">▧</span>
                <span className="mt-3 text-sm font-black text-forest">{file ? file.name : "Choose a video file"}</span>
                <span className="mt-1 text-xs text-slate-500">MP4 · Maximum 64 MiB</span>
                <input type="file" accept="video/mp4,.mp4" className="sr-only" disabled={!connected || busy}
                  onChange={(event) => {
                    setFile(event.target.files?.[0] ?? null);
                    setConsent(false);
                    setPostUrl("");
                    setPublishId("");
                    setNotice("");
                  }} />
              </label>
              <button type="button" onClick={importLatestVideo} disabled={!connected || busy || importing}
                className="mt-3 w-full rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-black text-forest hover:bg-emerald-100 disabled:opacity-50">
                {importing ? "Importing video..." : "Import latest video from Quran_rendering"}
              </button>
              <p className="mt-1 text-xs text-slate-500">Pending videos in Nasamat storage: {pendingCount}</p>
              {file && <p className="mt-2 text-xs text-slate-500">
                Size: {(file.size / (1024 * 1024)).toFixed(2)} MB
                {duration !== null ? " · Duration: " + duration.toFixed(1) + " seconds" : " · Reading video duration..."}
                {maxDuration ? " · TikTok limit: " + maxDuration + " seconds" : ""}
              </p>}
              {file && duration !== null && !durationOk && <p className="mt-2 rounded-lg bg-rose-50 p-3 text-xs text-rose-800">
                This video exceeds the maximum duration allowed by this TikTok account.
              </p>}
              {preview && <video src={preview} controls playsInline className="mx-auto mt-4 max-h-[440px] rounded-2xl bg-black" />}
            </div>

            <div>
              <h2 className="text-xl font-black">2. Caption</h2>
              <p className="mt-2 text-sm leading-6 text-slate-500">Edit the caption and hashtags before publishing.</p>
              <textarea value={caption} onChange={(event) => { setCaption(event.target.value); setConsent(false); setPostUrl(""); }} maxLength={2200} rows={5}
                disabled={!connected || busy} placeholder="Write your video caption and hashtags..."
                className="mt-4 w-full rounded-2xl border border-slate-200 p-4 text-sm leading-7 outline-none focus:border-forest" />
              <p className="mt-1 text-left text-xs text-slate-400">{caption.length} / 2,200</p>
            </div>
          </section>

          <section className="space-y-6 rounded-3xl border border-slate-100 bg-white p-5 shadow-sm sm:p-7">
            <div>
              <h2 className="text-xl font-black">3. Privacy</h2>
              <p className="mt-2 text-sm leading-6 text-slate-500">Choose one of the privacy levels returned by TikTok. No option is selected for you.</p>
              <select value={privacy} onChange={(event) => { setPrivacy(event.target.value as Visibility | ""); setConsent(false); }}
                disabled={!connected || busy || privacyOptions.length === 0}
                className="mt-4 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold">
                <option value="">Select privacy level</option>
                {privacyOptions.map((value) => <option key={value} value={value}
                  disabled={commercialContent && brandedContent && value === "SELF_ONLY"}
                  title={commercialContent && brandedContent && value === "SELF_ONLY" ? "Branded content visibility cannot be set to private." : undefined}>
                  {privacyLabels[value] || value}
                </option>)}
              </select>
              {commercialContent && brandedContent && privacy === "SELF_ONLY" && <p className="mt-2 text-xs text-rose-700">Branded content visibility cannot be set to private. Choose Public or Friends.</p>}
            </div>

            <div>
              <h2 className="text-xl font-black">4. Interactions</h2>
              <p className="mt-2 text-xs leading-6 text-slate-500">Turn on the interactions you want to allow. All options start unchecked. Options disabled in your TikTok account settings remain unavailable.</p>
              <div className="mt-4 space-y-3">
                {[
                  { label: "Allow comments", value: allowComments, set: setAllowComments, forced: creator?.comment_disabled },
                  { label: "Allow Duet", value: allowDuet, set: setAllowDuet, forced: creator?.duet_disabled },
                  { label: "Allow Stitch", value: allowStitch, set: setAllowStitch, forced: creator?.stitch_disabled },
                ].map((item) => (
                  <label key={item.label} className={"flex items-center justify-between rounded-xl px-4 py-3 text-sm font-semibold " + (item.forced ? "bg-slate-100 text-slate-400" : "bg-slate-50")}>
                    <span>{item.label}{item.forced ? " — Disabled in TikTok settings" : ""}</span>
                    <input type="checkbox" checked={item.value} disabled={!connected || busy || Boolean(item.forced)}
                      onChange={(event) => { item.set(event.target.checked); setConsent(false); }}
                      className="h-4 w-4 accent-emerald-700" />
                  </label>
                ))}
              </div>
            </div>

            <div className="space-y-3 rounded-2xl border border-slate-200 p-4">
              <h2 className="text-lg font-black">5. Content disclosure</h2>
              <label className="flex items-start gap-3 text-sm leading-6">
                <input type="checkbox" checked={commercialContent} disabled={!connected || busy}
                  onChange={(event) => {
                    setCommercialContent(event.target.checked);
                    setPromotesOwnBrand(false);
                    setBrandedContent(false);
                    setConsent(false);
                  }} className="mt-1 h-4 w-4 accent-emerald-700" />
                <span>Disclose commercial content — this video promotes a brand, product, or service.</span>
              </label>
              {commercialContent && <>
                <label className="flex items-start gap-3 text-sm leading-6">
                  <input type="checkbox" checked={promotesOwnBrand} disabled={!connected || busy}
                    onChange={(event) => { setPromotesOwnBrand(event.target.checked); setConsent(false); }}
                    className="mt-1 h-4 w-4 accent-emerald-700" />
                  <span>Your brand — I am promoting myself or my own business.</span>
                </label>
                <label title={privacy === "SELF_ONLY" ? "Branded content visibility cannot be set to private." : undefined}
                  className={"flex items-start gap-3 text-sm leading-6 " + (privacy === "SELF_ONLY" ? "text-slate-400" : "")}>
                  <input type="checkbox" checked={brandedContent} disabled={!connected || busy || privacy === "SELF_ONLY"}
                    onChange={(event) => { setBrandedContent(event.target.checked); setConsent(false); }}
                    className="mt-1 h-4 w-4 accent-emerald-700" />
                  <span>Branded content — I am promoting another brand or a third party.
                    {privacy === "SELF_ONLY" && <span className="block text-xs">Unavailable while privacy is set to Only me.</span>}
                  </span>
                </label>
                {disclosureLabel && <p className="rounded-lg bg-amber-50 p-3 text-xs leading-5 text-amber-900">{disclosureLabel}</p>}
                {!promotesOwnBrand && !brandedContent && <p title="You need to indicate if your content promotes yourself, a third party, or both."
                  className="rounded-lg bg-rose-50 p-3 text-xs leading-5 text-rose-800">
                  You need to indicate if your content promotes yourself, a third party, or both.
                </p>}
              </>}
            </div>

            <div className="rounded-2xl border border-sky-200 bg-sky-50 p-4 text-xs leading-6 text-sky-900">
              After you publish, TikTok may need a few minutes to process the video before it appears on your profile. Before this app passes the Direct Post audit, TikTok restricts posts to private viewing.
            </div>

            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-4 text-sm leading-6">
              <input type="checkbox" checked={consent} disabled={!connected || !file || duration === null || busy}
                onChange={(event) => setConsent(event.target.checked)} className="mt-1 h-4 w-4 accent-emerald-700" />
              <span>
                I have reviewed the video, caption, and posting settings, and I expressly agree to send this video to TikTok.
                <strong className="mt-2 block">{declaration}</strong>
              </span>
            </label>

            <button onClick={publishNow} disabled={!canPublish}
              className="w-full rounded-xl bg-forest px-5 py-3.5 text-sm font-black text-white hover:bg-[#12563c] disabled:cursor-not-allowed disabled:opacity-50">
              {busy ? "Publishing..." : "Publish to TikTok"}
            </button>

            {publishId && <p className="break-all text-xs text-slate-500">Publish ID: {publishId}</p>}
            {postUrl && <a href={postUrl} target="_blank" rel="noreferrer"
              className="block rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-center text-sm font-bold text-emerald-900 hover:bg-emerald-100">
              Open TikTok to verify the published video ↗
            </a>}
            {notice && <p role="status" aria-live="polite" className={"rounded-xl px-4 py-3 text-sm leading-6 " +
              (kind === "success" ? "bg-emerald-50 text-emerald-800" : kind === "error" ? "bg-rose-50 text-rose-800" : "bg-sky-50 text-sky-800")}>{notice}</p>}
          </section>
        </div>
      </div>
    </main>
  );
}
