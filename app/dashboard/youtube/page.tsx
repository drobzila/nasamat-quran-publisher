"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";

type MediaAsset = {
  id: string;
  filename: string;
  content_type: string;
  size_bytes: number;
  created_at: number;
};

type YoutubeInfo = {
  connected?: boolean;
  name?: string;
  image?: string;
  subscribers?: number | null;
  views?: number;
  videos?: number;
  error?: string;
};

export default function YouTubeStudioPage() {
  const [loading, setLoading] = useState(true);
  const [connected, setConnected] = useState(false);
  const [channel, setChannel] = useState<YoutubeInfo | null>(null);
  const [media, setMedia] = useState<MediaAsset[]>([]);
  const [assetId, setAssetId] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("#quran #قرآن #shorts");
  const [privacy, setPrivacy] = useState("private");
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);
  const [notice, setNotice] = useState("");
  const [noticeKind, setNoticeKind] = useState<"info" | "success" | "error">("info");
  const [publishedUrl, setPublishedUrl] = useState("");

  const selectedAsset = useMemo(() => media.find((item) => item.id === assetId) || null, [media, assetId]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const [statusResponse, mediaResponse] = await Promise.all([
          fetch("/api/connection-status", { cache: "no-store", credentials: "same-origin" }),
          fetch("/api/studio/media", { cache: "no-store", credentials: "same-origin" }),
        ]);
        if (statusResponse.status === 401 || mediaResponse.status === 401) {
          if (!cancelled) {
            setNotice("يرجى تسجيل الدخول إلى نسمات أولاً.");
            setNoticeKind("error");
          }
          return;
        }
        const status = await statusResponse.json();
        const mediaPayload = await mediaResponse.json();
        if (!statusResponse.ok) throw new Error(status.error || "تعذر قراءة حالة الحسابات.");
        if (!mediaResponse.ok) throw new Error(mediaPayload.error || "تعذر تحميل مكتبة الفيديو.");
        if (cancelled) return;

        const isConnected = status.youtube === true;
        setConnected(isConnected);
        const videos = Array.isArray(mediaPayload.media)
          ? mediaPayload.media.filter((item: MediaAsset) => item.content_type?.startsWith("video/"))
          : [];
        setMedia(videos);
        if (videos.length) setAssetId(videos[0].id);

        if (isConnected) {
          const refreshResponse = await fetch("/api/refresh", {
            method: "POST",
            credentials: "same-origin",
            cache: "no-store",
          });
          const refreshed = await refreshResponse.json();
          if (refreshResponse.ok && !cancelled) setChannel(refreshed.youtube || null);
        }
      } catch (error) {
        if (!cancelled) {
          setNotice(error instanceof Error ? error.message : "تعذر تحميل بيانات YouTube.");
          setNoticeKind("error");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => { cancelled = true; };
  }, []);

  async function disconnect() {
    setDisconnecting(true);
    setNotice("");
    try {
      const response = await fetch("/api/disconnect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ provider: "youtube" }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "تعذر فصل قناة YouTube.");
      setConnected(false);
      setChannel(null);
      setPublishedUrl("");
      setNotice("تم فصل قناة YouTube عن حساب نسمات.");
      setNoticeKind("success");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "تعذر فصل الحساب.");
      setNoticeKind("error");
    } finally {
      setDisconnecting(false);
    }
  }

  async function publish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!connected || !selectedAsset || !consent || busy) return;
    setBusy(true);
    setNotice("جارٍ إرسال الفيديو إلى YouTube...");
    setNoticeKind("info");
    setPublishedUrl("");
    try {
      const response = await fetch("/api/youtube/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          asset_id: selectedAsset.id,
          title,
          description,
          privacy_status: privacy,
          consent: true,
          idempotency_key: crypto.randomUUID(),
        }),
      });
      const result = await response.json();
      if (!response.ok || result.success !== true) throw new Error(result.error || "تعذر نشر الفيديو.");
      setPublishedUrl(result.url || "");
      setConsent(false);
      setNotice("تم رفع الفيديو وتأكيد نشره من YouTube. حالة الخصوصية المختارة: " + privacy + ".");
      setNoticeKind("success");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "حدث خطأ أثناء رفع الفيديو.");
      setNoticeKind("error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main dir="rtl" className="min-h-screen bg-[#f5f8f5] px-4 py-8 text-[#183b2d] sm:px-8">
      <div className="mx-auto max-w-5xl">
        <header className="mb-7 flex flex-wrap items-center justify-between gap-3">
          <a href="/dashboard" className="text-sm font-bold text-emerald-800 hover:underline">← العودة إلى لوحة التحكم</a>
          <span className="rounded-full border border-emerald-100 bg-white px-4 py-2 text-xs font-bold text-emerald-800">YouTube · ربط ونشر يدوي</span>
        </header>

        <section className="rounded-3xl bg-[#173d2d] p-6 text-white shadow-sm sm:p-9">
          <p className="text-sm font-bold text-emerald-200">نسمات ستوديو</p>
          <h1 className="mt-3 text-3xl font-black sm:text-4xl">ربط قناة YouTube</h1>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-emerald-50/85">
            اربط قناتك من صفحة Google الرسمية، ثم اختر فيديو من مكتبتك وراجعه قبل رفعه. لا يتم نشر أي فيديو دون موافقتك الصريحة.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            {connected ? (
              <>
                <span className="rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-sm font-bold">
                  متصل: {channel?.name || "قناة YouTube"}
                </span>
                <a href="/connect/youtube" className="rounded-xl bg-white px-5 py-3 text-sm font-black text-[#173d2d] hover:bg-emerald-50">إعادة ربط وتحديث الصلاحيات</a>
                <button type="button" onClick={disconnect} disabled={disconnecting || busy} className="rounded-xl border border-white/30 px-5 py-3 text-sm font-bold hover:bg-white/10 disabled:opacity-50">
                  {disconnecting ? "جارٍ الفصل..." : "فصل الحساب"}
                </button>
              </>
            ) : (
              <a href="/connect/youtube" className="rounded-xl bg-white px-5 py-3 text-sm font-black text-[#173d2d] hover:bg-emerald-50">
                ربط حساب YouTube عبر Google
              </a>
            )}
          </div>
          {channel?.error && <p className="mt-3 text-sm text-amber-100">{channel.error}</p>}
        </section>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <section className="rounded-3xl border border-slate-100 bg-white p-5 shadow-sm sm:p-7">
            <h2 className="text-xl font-black">رفع فيديو من مكتبتك</h2>
            <p className="mt-2 text-sm leading-7 text-slate-500">اختر فيديو مكتمل الإنشاء محفوظاً في مكتبة نسمات. لن نرفع ملفات تجريبية أو فيديوهات غير جاهزة.</p>

            {loading ? (
              <p className="mt-6 rounded-xl bg-slate-50 p-4 text-sm text-slate-500">جارٍ تحميل حالة الحساب والمكتبة...</p>
            ) : media.length ? (
              <div className="mt-5">
                <label className="block text-sm font-bold">الفيديو</label>
                <select value={assetId} onChange={(event) => { setAssetId(event.target.value); setConsent(false); }} disabled={!connected || busy}
                  className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm">
                  {media.map((item) => (
                    <option key={item.id} value={item.id}>{item.filename} · {(item.size_bytes / (1024 * 1024)).toFixed(1)} MB</option>
                  ))}
                </select>
                {selectedAsset && <p className="mt-2 text-xs text-slate-400">الحجم: {(selectedAsset.size_bytes / (1024 * 1024)).toFixed(2)} MB</p>}
              </div>
            ) : (
              <div className="mt-5 rounded-2xl border border-dashed border-emerald-200 bg-emerald-50/60 p-5 text-sm leading-7 text-emerald-900">
                لا توجد فيديوهات جاهزة في مكتبتك بعد. أنشئ فيديو أولاً من <a href="/dashboard/create" className="font-black underline">استوديو إنشاء الفيديو</a> ثم ارجع إلى هذه الصفحة.
              </div>
            )}

            <form onSubmit={publish} className="mt-6 space-y-5">
              <div>
                <label className="block text-sm font-bold">عنوان الفيديو <span className="font-normal text-slate-400">({title.length}/100)</span></label>
                <input value={title} onChange={(event) => { setTitle(event.target.value); setConsent(false); }} maxLength={100} required disabled={!connected || busy}
                  placeholder="مثال: سورة طه | تلاوة قرآنية"
                  className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-emerald-700" />
              </div>
              <div>
                <label className="block text-sm font-bold">الوصف</label>
                <textarea value={description} onChange={(event) => { setDescription(event.target.value); setConsent(false); }} maxLength={5000} rows={5} disabled={!connected || busy}
                  className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm leading-7 outline-none focus:border-emerald-700" />
                <p className="mt-1 text-left text-xs text-slate-400">{description.length}/5000</p>
              </div>
              <div>
                <label className="block text-sm font-bold">خصوصية الفيديو</label>
                <select value={privacy} onChange={(event) => { setPrivacy(event.target.value); setConsent(false); }} disabled={!connected || busy}
                  className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm">
                  <option value="private">خاص — Private (الاختيار الافتراضي)</option>
                  <option value="unlisted">غير مدرج — Unlisted</option>
                  <option value="public">عام — Public</option>
                </select>
              </div>
              <label className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-7 text-amber-950">
                <input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} disabled={!connected || !selectedAsset || busy} className="mt-1 h-4 w-4 accent-emerald-700" />
                <span>راجعت الفيديو والعنوان والوصف والخصوصية، وأوافق على رفع هذا الفيديو إلى قناة YouTube المرتبطة الآن.</span>
              </label>
              <button type="submit" disabled={!connected || !selectedAsset || !title.trim() || !consent || busy}
                className="w-full rounded-xl bg-[#174832] px-5 py-3.5 text-sm font-black text-white hover:bg-[#12563c] disabled:cursor-not-allowed disabled:opacity-40">
                {busy ? "جارٍ الرفع إلى YouTube..." : "موافقة ورفع الفيديو الآن"}
              </button>
            </form>
            {notice && <p role="status" className={"mt-5 rounded-xl px-4 py-3 text-sm leading-7 " + (noticeKind === "success" ? "bg-emerald-50 text-emerald-800" : noticeKind === "error" ? "bg-rose-50 text-rose-800" : "bg-sky-50 text-sky-800")}>{notice}</p>}
            {publishedUrl && <a href={publishedUrl} target="_blank" rel="noreferrer" className="mt-3 inline-flex text-sm font-bold text-emerald-800 underline">فتح الفيديو على YouTube</a>}
            {publishedUrl && <a href="/dashboard/meta" className="mt-3 mr-4 inline-flex text-sm font-bold text-emerald-800 underline">متابعة النشر على Instagram وFacebook ←</a>}
          </section>

          <aside className="space-y-5">
            <section className="rounded-3xl border border-slate-100 bg-white p-6 shadow-sm">
              <h2 className="font-black">حالة القناة</h2>
              {connected ? (
                <div className="mt-4 flex items-center gap-3">
                  {channel?.image && <img src={channel.image} alt="" className="h-12 w-12 rounded-full" />}
                  <div><p className="font-bold">{channel?.name || "قناة YouTube"}</p><p className="mt-1 text-xs text-emerald-700">تم التحقق من الاتصال</p></div>
                </div>
              ) : <p className="mt-3 text-sm leading-7 text-slate-500">لم يتم ربط قناة بعد. استخدم زر الربط أعلى الصفحة لإكمال التفويض لدى Google.</p>}
              {connected && <div className="mt-5 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl bg-slate-50 p-3"><p className="text-lg font-black">{channel?.subscribers ?? "—"}</p><p className="mt-1 text-[10px] text-slate-400">مشتركون</p></div>
                <div className="rounded-xl bg-slate-50 p-3"><p className="text-lg font-black">{channel?.views ?? "—"}</p><p className="mt-1 text-[10px] text-slate-400">مشاهدات</p></div>
                <div className="rounded-xl bg-slate-50 p-3"><p className="text-lg font-black">{channel?.videos ?? "—"}</p><p className="mt-1 text-[10px] text-slate-400">فيديوهات</p></div>
              </div>}
            </section>
            <section className="rounded-3xl border border-emerald-100 bg-emerald-50/70 p-6">
              <h2 className="font-black text-emerald-950">ملاحظات مهمة</h2>
              <ul className="mt-3 list-disc space-y-2 pr-5 text-sm leading-7 text-emerald-950/80">
                <li>تتم الموافقة على كل فيديو بشكل منفصل؛ لا يوجد نشر تلقائي.</li>
                <li>الخصوصية الافتراضية «خاص» لتتمكن من مراجعة الفيديو بعد رفعه.</li>
                <li>قد تقيّد Google المشاريع غير الموثقة الفيديوهات إلى الوضع الخاص حتى إكمال مراجعة OAuth.</li>
                <li>تُخزّن رموز Google مشفّرة في خدمة الحسابات، ولا تصل إلى المتصفح.</li>
              </ul>
            </section>
          </aside>
        </div>
      </div>
    </main>
  );
}
