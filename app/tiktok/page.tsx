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
      setKind("error"); setNotice("يرجى اختيار ملف MP4."); return;
    }
    if (file.size < 1 || file.size > 64 * 1024 * 1024) {
      setKind("error"); setNotice("حجم الفيديو يجب ألا يتجاوز 64 ميغابايت."); return;
    }
    if (!durationOk) {
      setKind("error"); setNotice("مدة الفيديو تتجاوز الحد الذي يسمح به حساب TikTok."); return;
    }
    if (!consent) {
      setKind("error"); setNotice("يجب تأكيد موافقتك قبل رفع الفيديو إلى مسودات TikTok."); return;
    }
    setBusy(true);
    setKind("info");
    setNotice("جارٍ رفع الفيديو إلى صندوق وارد TikTok كمسودة...");
    try {
      const form = new FormData();
      form.set("video", file, file.name);
      form.set("consent", "yes");
      const response = await fetch("/api/tiktok/draft", { method: "POST", body: form });
      const result = await response.json();
      if (!response.ok || result.success !== true) throw new Error(result.message || result.error || "تعذر رفع الفيديو إلى TikTok.");
      setKind("success");
      setNotice("تم رفع الفيديو إلى TikTok كمسودة. افتح تطبيق TikTok لمراجعته وإضافة الوصف والإعدادات ثم نشره بنفسك. لم يُنشر تلقائياً.");
      setConsent(false); setFile(null); setCaption("");
    } catch (error) {
      setKind("error");
      setNotice(error instanceof Error ? error.message : "حدث خطأ أثناء رفع المسودة.");
    } finally { setBusy(false); }
  }

  return (
    <main lang="en" dir="ltr" className="min-h-screen bg-[#f6f8f5] px-4 py-8 text-ink sm:px-8">
      <div className="mx-auto max-w-5xl">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <a href="/dashboard" className="text-sm font-bold text-forest hover:underline">← Back to Dashboard</a>
          <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800">TikTok Draft Upload</span>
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
              <h2 className="text-xl font-black">٢. رفع إلى TikTok كمسودة</h2>
              <p className="mt-2 text-sm leading-7 text-slate-600">
                سيرسل نسمات الفيديو إلى صندوق وارد TikTok فقط. لن يُنشر تلقائياً؛ افتح TikTok لمراجعته وإضافة الوصف والإعدادات ثم اضغط نشر بنفسك.
              </p>
            </div>
            <div className="rounded-2xl border border-sky-200 bg-sky-50 p-4 text-sm leading-7 text-sky-900">
              <strong>طريقة العمل المؤقتة:</strong> Upload to TikTok (Draft Upload). لا تتطلب تدقيق Direct Post، لكنها لا تنشر الفيديو مباشرة من نسمات.
            </div>
            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-4 text-sm leading-7">
              <input type="checkbox" checked={consent} disabled={!connected || !file || busy}
                onChange={(event) => setConsent(event.target.checked)} className="mt-1 h-4 w-4 accent-emerald-700" />
              <span>راجعت الفيديو وأوافق على رفعه إلى حساب TikTok المرتبط كمسودة ليكمل المستخدم مراجعته ونشره داخل TikTok.</span>
            </label>
            <button onClick={publishNow} disabled={!canPublish}
              className="w-full rounded-xl bg-forest px-5 py-3.5 text-sm font-black text-white hover:bg-[#12563c] disabled:cursor-not-allowed disabled:opacity-50">
              {busy ? "جارٍ الرفع إلى TikTok..." : "رفع إلى TikTok كمسودة"}
            </button>
            {notice && <p role="status" className={"rounded-xl px-4 py-3 text-sm leading-6 " +
              (kind === "success" ? "bg-emerald-50 text-emerald-800" : kind === "error" ? "bg-rose-50 text-rose-800" : "bg-sky-50 text-sky-800")}>{notice}</p>}
          </section>
        </div>
      </div>
    </main>
  );
}
