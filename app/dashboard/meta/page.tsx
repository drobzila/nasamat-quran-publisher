"use client";

import { useEffect, useMemo, useState } from "react";

type MediaAsset = {
  id: string;
  filename: string;
  content_type: string;
  size_bytes: number;
};

type Provider = "instagram" | "facebook";
type PublishResult = { url?: string | null; post_id?: string; account_name?: string; duplicate?: boolean };

const PROVIDERS: { id: Provider; title: string; subtitle: string; max: number }[] = [
  { id: "instagram", title: "Instagram Reels", subtitle: "النشر على حساب Instagram الاحترافي", max: 2200 },
  { id: "facebook", title: "Facebook Reels", subtitle: "النشر على صفحة Facebook المرتبطة", max: 5000 },
];

export default function MetaPublishingPage() {
  const [loading, setLoading] = useState(true);
  const [connected, setConnected] = useState(false);
  const [accounts, setAccounts] = useState<{ instagram?: string; facebook?: string }>({});
  const [pages, setPages] = useState<{ id: string; name: string; instagram?: { id: string; username?: string | null } | null }[]>([]);
  const [selectedPageId, setSelectedPageId] = useState("");
  const [selectingPage, setSelectingPage] = useState(false);
  const [media, setMedia] = useState<MediaAsset[]>([]);
  const [assetId, setAssetId] = useState("");
  const [captions, setCaptions] = useState<Record<Provider, string>>({
    instagram: "#quran #قرآن #reels",
    facebook: "#quran #قرآن",
  });
  const [consents, setConsents] = useState<Record<Provider, boolean>>({ instagram: false, facebook: false });
  const [busy, setBusy] = useState<Provider | "">("");
  const [results, setResults] = useState<Partial<Record<Provider, PublishResult>>>({});
  const [notice, setNotice] = useState("");
  const [noticeKind, setNoticeKind] = useState<"info" | "success" | "error">("info");

  const selectedAsset = useMemo(() => media.find((item) => item.id === assetId) || null, [media, assetId]);
  const providerConnected = (provider: Provider) =>
    connected && (provider === "facebook" ? Boolean(accounts.facebook) : Boolean(accounts.instagram));

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const [statusResponse, mediaResponse, statsResponse, pagesResponse] = await Promise.all([
          fetch("/api/connection-status", { cache: "no-store", credentials: "same-origin" }),
          fetch("/api/studio/media", { cache: "no-store", credentials: "same-origin" }),
          fetch("/api/stats", { cache: "no-store", credentials: "same-origin" }),
          fetch("/api/meta/pages", { cache: "no-store", credentials: "same-origin" }),
        ]);
        if (statusResponse.status === 401 || mediaResponse.status === 401) {
          throw new Error("يرجى تسجيل الدخول إلى نسمات أولاً.");
        }
        const status = await statusResponse.json();
        const mediaPayload = await mediaResponse.json();
        const stats = statsResponse.ok ? await statsResponse.json() : {};
        const pagePayload = pagesResponse.ok ? await pagesResponse.json() : { pages: [] };
        if (!statusResponse.ok) throw new Error(status.error || "تعذر قراءة حالة الحسابات.");
        if (!mediaResponse.ok) throw new Error(mediaPayload.error || "تعذر تحميل مكتبة الفيديو.");
        if (cancelled) return;
        setConnected(status.meta === true);
        const availablePages = Array.isArray(pagePayload.pages) ? pagePayload.pages : [];
        setPages(availablePages);
        setSelectedPageId(String(pagePayload.selected_page_id || ""));
        const activePage = availablePages.find((page: { id: string }) => page.id === String(pagePayload.selected_page_id || ""));
        setAccounts({
          instagram: stats.instagram?.name || stats.instagram?.username || activePage?.instagram?.username || "",
          facebook: stats.facebook?.name || activePage?.name || "",
        });
        const videos = Array.isArray(mediaPayload.media)
          ? mediaPayload.media.filter((item: MediaAsset) => item.content_type?.startsWith("video/"))
          : [];
        setMedia(videos);
        if (videos.length) setAssetId(videos[0].id);
      } catch (error) {
        if (!cancelled) {
          setNotice(error instanceof Error ? error.message : "تعذر تحميل بيانات النشر.");
          setNoticeKind("error");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => { cancelled = true; };
  }, []);

  async function selectPage(pageId: string) {
    if (!pageId || pageId === selectedPageId || selectingPage) return;
    setSelectingPage(true);
    setNotice("جارٍ تحديث الصفحة وحساب Instagram المرتبط...");
    setNoticeKind("info");
    try {
      const response = await fetch("/api/meta/select-page", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ page_id: pageId }),
      });
      const payload = await response.json();
      if (!response.ok || payload.ok !== true) throw new Error(payload.error || "تعذر اختيار الصفحة.");
      setSelectedPageId(pageId);
      const selected = pages.find((page) => page.id === pageId);
      setAccounts({
        facebook: selected?.name || payload.page_name || "",
        instagram: selected?.instagram?.username || "",
      });
      setResults({});
      setConsents({ instagram: false, facebook: false });
      setNotice("تم تحديث الصفحة وحساب Instagram المرتبط بها.");
      setNoticeKind("success");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "تعذر تحديث الصفحة.");
      setNoticeKind("error");
    } finally {
      setSelectingPage(false);
    }
  }

  async function publish(provider: Provider) {
    if (!providerConnected(provider) || !selectedAsset || !consents[provider] || busy) return;
    setBusy(provider);
    setNotice("جارٍ تجهيز الفيديو وإرساله إلى " + (provider === "instagram" ? "Instagram" : "Facebook") + "...");
    setNoticeKind("info");
    try {
      const response = await fetch("/api/meta/" + provider + "/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          asset_id: selectedAsset.id,
          caption: captions[provider],
          consent: true,
          idempotency_key: crypto.randomUUID(),
        }),
      });
      const result = await response.json();
      if (!response.ok || result.success !== true) throw new Error(result.error || "تعذر إتمام النشر.");
      setResults((current) => ({ ...current, [provider]: result }));
      setConsents((current) => ({ ...current, [provider]: false }));
      setNotice("أكدت Meta نجاح النشر على " + (provider === "instagram" ? "Instagram." : "Facebook."));
      setNoticeKind("success");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "حدث خطأ أثناء النشر.");
      setNoticeKind("error");
    } finally {
      setBusy("");
    }
  }

  return (
    <main dir="rtl" className="min-h-screen bg-[#f5f8f5] px-4 py-8 text-[#183b2d] sm:px-8">
      <div className="mx-auto max-w-5xl">
        <header className="mb-7 flex flex-wrap items-center justify-between gap-3">
          <a href="/dashboard/youtube" className="text-sm font-bold text-emerald-800 hover:underline">← العودة إلى نشر YouTube</a>
          <span className="rounded-full border border-emerald-100 bg-white px-4 py-2 text-xs font-bold text-emerald-800">Meta · نشر يدوي</span>
        </header>

        <section className="rounded-3xl bg-[#173d2d] p-6 text-white shadow-sm sm:p-9">
          <p className="text-sm font-bold text-emerald-200">نسمات ستوديو</p>
          <h1 className="mt-3 text-3xl font-black sm:text-4xl">النشر على Instagram وFacebook</h1>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-emerald-50/85">
            اختر فيديو من مكتبتك، وراجع وصف كل منصة، ثم وافق بشكل مستقل. لن ننشر أي شيء تلقائياً.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            {connected ? (
              <span className="rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-sm font-bold">حساب Meta متصل</span>
            ) : (
              <a href="/connect/meta" className="rounded-xl bg-white px-5 py-3 text-sm font-black text-[#173d2d] hover:bg-emerald-50">ربط Facebook وInstagram</a>
            )}
            <a href="/connect/meta" className="rounded-xl border border-white/30 px-5 py-3 text-sm font-bold hover:bg-white/10">
              {connected ? "إعادة الربط وتحديث الصلاحيات" : "إعادة محاولة الربط"}
            </a>
          </div>
          {!connected && <p className="mt-4 text-sm leading-7 text-amber-100">يلزم منح صلاحيات إدارة الصفحة ونشر المحتوى على Instagram أثناء الربط.</p>}
          {connected && !accounts.instagram && <p className="mt-4 text-sm leading-7 text-amber-100">لن يظهر النشر على Instagram حتى تختار صفحة مرتبطة بحساب Instagram احترافي (Business أو Creator).</p>}
        </section>

        {connected && pages.length > 0 && (
          <section className="mt-6 rounded-3xl border border-slate-100 bg-white p-5 shadow-sm sm:p-7">
            <h2 className="text-xl font-black">حسابات Meta المرتبطة</h2>
            <p className="mt-2 text-sm leading-7 text-slate-500">اختر صفحة Facebook التي تريد النشر عليها. سيُستخدم حساب Instagram الاحترافي المرتبط بالصفحة المختارة إن وُجد.</p>
            <label className="mt-4 block text-sm font-bold">صفحة Facebook</label>
            <select value={selectedPageId} onChange={(event) => void selectPage(event.target.value)}
              disabled={selectingPage || !!busy} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm">
              {pages.map((page) => (
                <option key={page.id} value={page.id}>
                  {page.name}{page.instagram?.username ? " · @" + page.instagram.username : " · لا يوجد Instagram مرتبط"}
                </option>
              ))}
            </select>
            {selectingPage && <p className="mt-2 text-xs text-emerald-700">جارٍ حفظ الاختيار...</p>}
          </section>
        )}

        <section className="mt-6 rounded-3xl border border-slate-100 bg-white p-5 shadow-sm sm:p-7">
          <h2 className="text-xl font-black">اختيار الفيديو</h2>
          {loading ? (
            <p className="mt-4 rounded-xl bg-slate-50 p-4 text-sm text-slate-500">جارٍ تحميل مكتبة الفيديو...</p>
          ) : media.length ? (
            <div className="mt-4">
              <label className="block text-sm font-bold">الفيديو المراد نشره</label>
              <select value={assetId} onChange={(event) => { setAssetId(event.target.value); setResults({}); setConsents({ instagram: false, facebook: false }); }}
                disabled={!connected || !!busy} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm">
                {media.map((item) => <option key={item.id} value={item.id}>{item.filename} · {(item.size_bytes / (1024 * 1024)).toFixed(1)} MB</option>)}
              </select>
              {selectedAsset && <p className="mt-2 text-xs text-slate-400">الحجم: {(selectedAsset.size_bytes / (1024 * 1024)).toFixed(2)} MB · MP4 مطلوب للنشر</p>}
            </div>
          ) : (
            <p className="mt-4 rounded-xl bg-emerald-50 p-4 text-sm leading-7 text-emerald-900">
              لا توجد فيديوهات جاهزة. أنشئ فيديو من <a href="/dashboard/create" className="font-black underline">استوديو إنشاء الفيديو</a> ثم ارجع إلى هنا.
            </p>
          )}
        </section>

        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          {PROVIDERS.map((provider) => {
            const result = results[provider.id];
            return (
              <section key={provider.id} className="rounded-3xl border border-slate-100 bg-white p-5 shadow-sm sm:p-7">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-black">{provider.title}</h2>
                    <p className="mt-1 text-xs text-slate-500">{provider.subtitle}</p>
                    <p className="mt-2 text-xs font-bold text-emerald-800">
                      {providerConnected(provider.id) ? accounts[provider.id] : provider.id === "instagram" ? "اربط Instagram احترافياً بصفحة Facebook المختارة" : "اختر صفحة Facebook"}
                    </p>
                  </div>
                  <span className="rounded-xl bg-emerald-50 px-3 py-2 text-xs font-black text-emerald-800">موافقة مستقلة</span>
                </div>

                <label className="mt-6 block text-sm font-bold">الوصف الخاص بهذه المنصة</label>
                <textarea value={captions[provider.id]}
                  onChange={(event) => {
                    setCaptions((current) => ({ ...current, [provider.id]: event.target.value }));
                    setConsents((current) => ({ ...current, [provider.id]: false }));
                  }}
                  maxLength={provider.max} rows={5} disabled={!connected || !!busy}
                  className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm leading-7 outline-none focus:border-emerald-700" />
                <p className="mt-1 text-left text-xs text-slate-400">{captions[provider.id].length}/{provider.max}</p>

                <label className="mt-5 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-7 text-amber-950">
                  <input type="checkbox" checked={consents[provider.id]}
                    onChange={(event) => setConsents((current) => ({ ...current, [provider.id]: event.target.checked }))}
                    disabled={!providerConnected(provider.id) || !selectedAsset || !!busy || !!result} className="mt-1 h-4 w-4 accent-emerald-700" />
                  <span>راجعت الفيديو والوصف، وأوافق على نشر هذا الفيديو الآن على {provider.title} بالحساب المرتبط.</span>
                </label>

                <button type="button" onClick={() => publish(provider.id)}
                  disabled={!providerConnected(provider.id) || !selectedAsset || !consents[provider.id] || !!busy || !!result}
                  className="mt-4 w-full rounded-xl bg-[#174832] px-5 py-3.5 text-sm font-black text-white hover:bg-[#12563c] disabled:cursor-not-allowed disabled:opacity-40">
                  {busy === provider.id ? "جارٍ النشر..." : result ? "تم تأكيد النشر" : "موافقة ونشر على " + (provider.id === "instagram" ? "Instagram" : "Facebook")}
                </button>

                {result && (
                  <div className="mt-4 rounded-xl bg-emerald-50 p-4 text-sm leading-7 text-emerald-900">
                    <p className="font-black">تم تأكيد النشر بنجاح.</p>
                    {result.url ? <a href={result.url} target="_blank" rel="noreferrer" className="mt-2 inline-block font-bold underline">فتح المنشور</a> : <p className="mt-1 text-xs">لم تُرجع المنصة رابطاً مباشراً، لكن تم حفظ معرّف المنشور.</p>}
                  </div>
                )}
              </section>
            );
          })}
        </div>

        {notice && <p role="status" className={"mt-6 rounded-xl px-4 py-3 text-sm leading-7 " + (noticeKind === "success" ? "bg-emerald-50 text-emerald-800" : noticeKind === "error" ? "bg-rose-50 text-rose-800" : "bg-sky-50 text-sky-800")}>{notice}</p>}

        <aside className="mt-6 rounded-2xl border border-emerald-100 bg-emerald-50/70 p-5 text-sm leading-7 text-emerald-950/80">
          <p className="font-black text-emerald-950">تنبيهات مهمة</p>
          <ul className="mt-2 list-disc space-y-1 pr-5">
            <li>النشر إلى Instagram وFacebook عمليتان منفصلتان؛ نجاح إحداهما لا ينشر تلقائياً على الأخرى.</li>
            <li>خصوصية فيديو YouTube لا تتحكم في جمهور منشورات Meta.</li>
            <li>تأكد من مراجعة الفيديو والوصف والحساب المستهدف قبل الموافقة.</li>
            <li>إذا ظهرت رسالة صلاحيات، استخدم «إعادة الربط وتحديث الصلاحيات» ثم وافق على الأذونات المطلوبة.</li>
          </ul>
        </aside>
      </div>
    </main>
  );
}
