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

const labels: Record<Visibility, string> = {
  PUBLIC_TO_EVERYONE: "عام — الجميع",
  MUTUAL_FOLLOW_FRIENDS: "الأصدقاء — متابعة متبادلة",
  FOLLOWER_OF_CREATOR: "المتابعون",
  SELF_ONLY: "خاص — أنا فقط",
};
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export default function TikTokPublisherPage() {
  const [creator, setCreator] = useState<CreatorInfo | null>(null);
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
  const [disableComments, setDisableComments] = useState(false);
  const [disableDuet, setDisableDuet] = useState(false);
  const [disableStitch, setDisableStitch] = useState(false);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [kind, setKind] = useState<"info" | "success" | "error">("info");
  const [duration, setDuration] = useState<number | null>(null);
  const [pendingCount, setPendingCount] = useState(0);
  const [importing, setImporting] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/tiktok/creator-info", { cache: "no-store" })
      .then(async (r) => {
        const data = await r.json();
        if (!r.ok || data.success !== true) throw new Error("not_connected");
        if (cancelled) return;
        const info = data.creator as CreatorInfo;
        setCreator(info);
        // TikTok requires the user to choose privacy and interactions manually.
        setPrivacy("");
        setAllowComments(false);
        setAllowDuet(false);
        setAllowStitch(false);
      })
      .catch(() => { if (!cancelled) setCreator(null); });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!file) {
      setPreview("");
      setDuration(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    const probe = document.createElement("video");
    probe.preload = "metadata";
    probe.onloadedmetadata = () => setDuration(Number.isFinite(probe.duration) ? probe.duration : null);
    probe.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const connected = Boolean(creator);
  const maxDuration = creator?.max_video_post_duration_sec;
  const durationOk = duration === null || maxDuration === undefined || duration <= maxDuration;
  const privacyOptions = creator?.privacy_level_options || [];
  const commercialSelectionValid = !commercialContent || promotesOwnBrand || brandedContent;
  const brandedPrivacyValid = !(commercialContent && brandedContent && privacy === "SELF_ONLY");
  const canPublish = Boolean(connected && file && consent && privacy && commercialSelectionValid && brandedPrivacyValid && !busy && durationOk);


  async function logoutTikTok() {
    setLoggingOut(true);
    setKind("info");
    setNotice("جارٍ تسجيل الخروج من نسمات...");
    try {
      const response = await fetch("/api/tiktok/logout", {
        method: "POST",
        cache: "no-store",
      });
      const result = await response.json();
      if (!response.ok || result.success !== true) {
        throw new Error(result.error || "تعذر تسجيل الخروج.");
      }
      setCreator(null);
      setFile(null);
      setCaption("");
      setConsent(false);
      setPrivacy("");
      setCommercialContent(false);
      setPromotesOwnBrand(false);
      setBrandedContent(false);
      setPendingCount(0);
      setKind("success");
      setNotice("تم تسجيل الخروج من نسمات. يمكنك ربط حساب TikTok من جديد.");
    } catch (error) {
      setKind("error");
      setNotice(error instanceof Error ? error.message : "تعذر تسجيل الخروج.");
    } finally {
      setLoggingOut(false);
    }
  }

  async function importLatestVideo() {
    setImporting(true);
    setKind("info");
    setNotice("جارٍ البحث عن أحدث فيديو أرسله نظام الرندر...");
    try {
      const listResponse = await fetch("/api/tiktok/pending", { cache: "no-store" });
      const list = await listResponse.json();
      if (!listResponse.ok || list.success !== true) throw new Error(list.error || "تعذر تحميل قائمة الفيديوهات.");
      const videos = Array.isArray(list.videos) ? list.videos : [];
      setPendingCount(videos.length);
      if (!videos.length) throw new Error("لا توجد فيديوهات معلّقة حالياً. شغّل Workflow TikTok من مستودع Quran_rendering أولاً.");
      const latest = videos[0];
      const videoResponse = await fetch("/api/tiktok/pending/" + encodeURIComponent(latest.id), { cache: "no-store" });
      if (!videoResponse.ok) throw new Error("تعذر تنزيل الفيديو من مساحة نسمات.");
      const blob = await videoResponse.blob();
      const imported = new File([blob], "Quran_TikTok.mp4", { type: "video/mp4" });
      setFile(imported);
      setCaption(latest.title || "تلاوة قرآنية جديدة");
      setConsent(false);
      setKind("success");
      setNotice("تم استيراد أحدث فيديو تلقائياً من Quran_rendering. راجعه ثم وافق على النشر.");
    } catch (error) {
      setKind("error");
      setNotice(error instanceof Error ? error.message : "تعذر استيراد الفيديو.");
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
    if (!privacy || !privacyOptions.includes(privacy)) {
      setKind("error"); setNotice("اختر مستوى الخصوصية يدوياً من الخيارات التي يوفرها TikTok."); return;
    }
    if (commercialContent && !promotesOwnBrand && !brandedContent) {
      setKind("error"); setNotice("حدد ما إذا كان المحتوى يروّج لعلامتك أو لعلامة تجارية أخرى."); return;
    }
    if (commercialContent && brandedContent && privacy === "SELF_ONLY") {
      setKind("error"); setNotice("لا يمكن نشر المحتوى ذي الشراكة التجارية بخصوصية «أنا فقط». اختر الأصدقاء أو العام."); return;
    }
    if (!consent) {
      setKind("error"); setNotice("يجب تأكيد الموافقة على شروط استخدام الموسيقى قبل النشر."); return;
    }

    setBusy(true);
    setKind("info");
    setNotice("جارٍ إرسال الفيديو إلى TikTok للنشر المباشر...");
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
        throw new Error(initial.message || initial.error || "تعذر بدء النشر.");
      }

      setNotice("تم رفع الفيديو. ننتظر اكتمال المعالجة...");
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
          throw new Error(status.error || "تعذر التحقق من حالة النشر.");
        }
        if (status.status === "PUBLISH_COMPLETE") {
          setKind("success");
          setNotice("تم نشر الفيديو بنجاح على TikTok.");
          setConsent(false);
          setFile(null);
          setCaption("");
          return;
        }
        if (status.status === "FAILED") {
          throw new Error("فشل النشر: " + (status.fail_reason || "سبب غير محدد"));
        }
      }
      setKind("info");
      setNotice("تم إرسال الفيديو وما زالت المعالجة جارية. معرّف النشر: " + initial.publish_id + ". لا تعِد رفعه؛ تحقق من الحالة لاحقاً.");
    } catch (error) {
      setKind("error");
      setNotice(error instanceof Error ? error.message : "حدث خطأ أثناء النشر.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main dir="rtl" className="min-h-screen bg-[#f6f8f5] px-4 py-8 text-ink sm:px-8">
      <div className="mx-auto max-w-5xl">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <a href="/dashboard" className="text-sm font-bold text-forest hover:underline">← العودة إلى لوحة التحكم</a>
          <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800">TikTok Direct Post</span>
        </header>

        <section className="mb-8 rounded-3xl bg-[#173d2d] p-6 text-white sm:p-9">
          <p className="text-sm font-bold text-emerald-200">Nasamat Quran Publisher · TikTok</p>
          <h1 className="mt-3 text-3xl font-black sm:text-4xl">النشر المباشر</h1>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-emerald-50/80">
            اختر الفيديو، راجع الحساب والوصف والخصوصية، ثم وافق على نشره الآن. لن يُرسل أي فيديو قبل تأكيدك.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <a href="/api/tiktok/login" className="rounded-xl bg-white px-5 py-3 text-sm font-black text-[#173d2d] hover:bg-emerald-50">
              {connected ? "إعادة ربط الحساب وتحديث الصلاحيات" : "ربط حساب TikTok"}
            </a>
            {creator && (
              <>
                <span className="inline-flex items-center gap-2 rounded-xl border border-white/20 px-4 py-3 text-sm text-emerald-50/90">
                  {creator.creator_avatar_url && <img src={creator.creator_avatar_url} alt="" className="h-7 w-7 rounded-full" />}
                  الحساب: @{creator.creator_username || creator.creator_nickname || "TikTok"}
                </span>
                <button type="button" onClick={logoutTikTok} disabled={loggingOut || busy}
                  className="rounded-xl border border-white/30 px-5 py-3 text-sm font-bold text-white hover:bg-white/10 disabled:opacity-50">
                  {loggingOut ? "جارٍ تسجيل الخروج..." : "تسجيل الخروج"}
                </button>
              </>
            )}
          </div>
          {!connected && <p className="mt-4 text-sm text-amber-100">اربط الحساب ووافق على صلاحية النشر المباشر video.publish.</p>}
        </section>

        <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <section className="space-y-6 rounded-3xl border border-slate-100 bg-white p-5 shadow-sm sm:p-7">
            <div>
              <h2 className="text-xl font-black">١. اختيار الفيديو</h2>
              <p className="mt-2 text-sm leading-6 text-slate-500">اختر ملف MP4 الذي تريد نشره الآن.</p>
              <label className="mt-4 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-emerald-200 bg-emerald-50/50 px-5 py-9 text-center hover:bg-emerald-50">
                <span className="text-3xl">▧</span>
                <span className="mt-3 text-sm font-black text-forest">{file ? file.name : "اختر ملف فيديو"}</span>
                <span className="mt-1 text-xs text-slate-500">MP4 · الحد الأقصى 64 MiB</span>
                <input type="file" accept="video/mp4,.mp4" className="sr-only" disabled={!connected || busy}
                  onChange={(event) => { setFile(event.target.files?.[0] ?? null); setConsent(false); setNotice(""); }} />
              </label>
              <button type="button" onClick={importLatestVideo} disabled={!connected || busy || importing}
                className="mt-3 w-full rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-black text-forest hover:bg-emerald-100 disabled:opacity-50">
                {importing ? "جارٍ استيراد الفيديو..." : "استيراد أحدث فيديو من Quran_rendering"}
              </button>
              <p className="mt-1 text-xs text-slate-500">الفيديوهات المعلّقة في مساحة نسمات: {pendingCount}</p>
              {file && <p className="mt-2 text-xs text-slate-500">
                الحجم: {(file.size / (1024 * 1024)).toFixed(2)} MB
                {duration !== null ? " · المدة: " + duration.toFixed(1) + " ثانية" : ""}
                {maxDuration ? " · الحد: " + maxDuration + " ثانية" : ""}
              </p>}
              {preview && <video src={preview} controls playsInline className="mx-auto mt-4 max-h-[440px] rounded-2xl bg-black" />}
            </div>

            <div>
              <h2 className="text-xl font-black">٢. وصف الفيديو</h2>
              <textarea value={caption} onChange={(event) => setCaption(event.target.value)} maxLength={2200} rows={4}
                disabled={!connected || busy} placeholder="اكتب وصف المقطع والوسوم المناسبة..."
                className="mt-4 w-full rounded-2xl border border-slate-200 p-4 text-sm leading-7 outline-none focus:border-forest" />
              <p className="mt-1 text-left text-xs text-slate-400">{caption.length} / 2200</p>
            </div>
          </section>

          <section className="space-y-6 rounded-3xl border border-slate-100 bg-white p-5 shadow-sm sm:p-7">
            <div>
              <h2 className="text-xl font-black">٣. الخصوصية</h2>
              <p className="mt-2 text-sm leading-6 text-slate-500">الخيارات التالية مأخوذة مباشرة من حساب TikTok.</p>
              <select value={privacy} onChange={(event) => { setPrivacy(event.target.value as Visibility | ""); setConsent(false); }}
                disabled={!connected || busy || privacyOptions.length === 0}
                className="mt-4 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold">
                <option value="">اختر مستوى الخصوصية يدوياً</option>
                {privacyOptions.map((value) => <option key={value} value={value}
                  disabled={commercialContent && brandedContent && value === "SELF_ONLY"}>{labels[value]}</option>)}
              </select>
            </div>

            <div>
              <h2 className="text-xl font-black">٤. التفاعل</h2>
              <p className="mt-2 text-xs leading-6 text-slate-500">فعّل يدوياً ما تسمح به للآخرين. الخيارات التي عطّلها صاحب الحساب في إعداداته ستبقى غير متاحة.</p>
              <div className="mt-4 space-y-3">
                {[
                  { label: "السماح بالتعليقات", value: allowComments, set: setAllowComments, forced: creator?.comment_disabled },
                  { label: "السماح بـ Duet", value: allowDuet, set: setAllowDuet, forced: creator?.duet_disabled },
                  { label: "السماح بـ Stitch", value: allowStitch, set: setAllowStitch, forced: creator?.stitch_disabled },
                ].map((item) => (
                  <label key={item.label} className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3 text-sm font-semibold">
                    <span>{item.label}{item.forced ? " — غير متاح حسب إعدادات الحساب" : ""}</span>
                    <input type="checkbox" checked={item.value} disabled={!connected || busy || Boolean(item.forced)}
                      onChange={(event) => { item.set(event.target.checked); setConsent(false); }} className="h-4 w-4 accent-emerald-700" />
                  </label>
                ))}
              </div>
            </div>

            <div className="space-y-3 rounded-2xl border border-slate-200 p-4">
              <h2 className="text-lg font-black">٥. الإفصاح عن المحتوى التجاري</h2>
              <label className="flex items-start gap-3 text-sm leading-6">
                <input type="checkbox" checked={commercialContent} disabled={!connected || busy}
                  onChange={(event) => { setCommercialContent(event.target.checked); setPromotesOwnBrand(false); setBrandedContent(false); setConsent(false); }}
                  className="mt-1 h-4 w-4 accent-emerald-700" />
                <span>هذا المحتوى يروّج لعلامة تجارية أو منتج أو خدمة (بما في ذلك نشاطي التجاري).</span>
              </label>
              {commercialContent && <>
                <label className="flex items-start gap-3 text-sm leading-6">
                  <input type="checkbox" checked={promotesOwnBrand} disabled={!connected || busy}
                    onChange={(event) => { setPromotesOwnBrand(event.target.checked); setConsent(false); }}
                    className="mt-1 h-4 w-4 accent-emerald-700" />
                  <span>علامتي التجارية / نشاطي الخاص</span>
                </label>
                <label className="flex items-start gap-3 text-sm leading-6">
                  <input type="checkbox" checked={brandedContent} disabled={!connected || busy}
                    onChange={(event) => { setBrandedContent(event.target.checked); setConsent(false); }}
                    className="mt-1 h-4 w-4 accent-emerald-700" />
                  <span>محتوى بعلامة تجارية لطرف ثالث أو شراكة مدفوعة</span>
                </label>
                {promotesOwnBrand && <p className="rounded-lg bg-amber-50 p-3 text-xs leading-5 text-amber-900">سيُصنّف الفيديو على أنه «محتوى ترويجي».</p>}
                {brandedContent && <p className="rounded-lg bg-amber-50 p-3 text-xs leading-5 text-amber-900">سيُصنّف الفيديو على أنه «شراكة مدفوعة». لا يمكن اختيار خصوصية «أنا فقط» لهذا النوع.</p>}
                {!promotesOwnBrand && !brandedContent && <p className="text-xs text-rose-700">اختر نوع الترويج للمتابعة، أو أوقف الإفصاح إذا لم يكن المحتوى تجارياً.</p>}
              </>}
            </div>

            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs leading-6 text-amber-900">
              قبل اجتياز مراجعة TikTok Content Posting API قد تُقيّد المنشورات إلى الوضع الخاص فقط، حتى عند اختيار خصوصية أخرى.
            </div>

            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-4 text-sm leading-6">
              <input type="checkbox" checked={consent} disabled={!connected || !file || busy}
                onChange={(event) => setConsent(event.target.checked)} className="mt-1 h-4 w-4 accent-emerald-700" />
              <span>راجعت الفيديو والوصف وإعدادات النشر أعلاه، وأوافق على إرسال هذا الفيديو الآن. By posting, you agree to TikTok's {brandedContent ? "Branded Content Policy and Music Usage Confirmation" : "Music Usage Confirmation"}.</span>
            </label>

            <button onClick={publishNow} disabled={!canPublish}
              className="w-full rounded-xl bg-forest px-5 py-3.5 text-sm font-black text-white hover:bg-[#12563c] disabled:cursor-not-allowed disabled:opacity-50">
              {busy ? "جارٍ النشر..." : "موافقة ونشر الفيديو الآن"}
            </button>
            {notice && <p role="status" className={"rounded-xl px-4 py-3 text-sm leading-6 " +
              (kind === "success" ? "bg-emerald-50 text-emerald-800" : kind === "error" ? "bg-rose-50 text-rose-800" : "bg-sky-50 text-sky-800")}>{notice}</p>}
          </section>
        </div>
      </div>
    </main>
  );
}
