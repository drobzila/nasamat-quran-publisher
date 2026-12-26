"use client";

import NasamatLoader from "../../../components/NasamatLoader";
import { useEffect, useState } from "react";

type MediaAsset = {
  id: string;
  kind: string;
  filename: string;
  content_type: string;
  size_bytes: number;
  duration_ms: number | null;
  width: number | null;
  height: number | null;
  created_at: number;
};
type RenderJob = {
  id: string;
  status: string;
  progress: number;
  options: { surah?: number; ayah_start?: number; ayah_end?: number };
  error_message?: string | null;
  created_at: number;
};
const jobLabels: Record<string, string> = {
  queued: "في الانتظار", rendering: "جارٍ الإنشاء", uploading: "جارٍ الحفظ",
  ready: "مكتمل", failed: "فشل", cancelled: "ملغى",
};

function formatDate(value: number) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("ar-DZ", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

export default function LibraryPage() {
  const [media, setMedia] = useState<MediaAsset[]>([]);
  const [jobs, setJobs] = useState<RenderJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const account = await fetch("/api/studio/auth/me", { credentials: "same-origin", cache: "no-store" });
        if (account.status === 401) { window.location.href = "/login"; return; }
        if (!account.ok) throw new Error("تعذر التحقق من حسابك.");
        const [mediaResponse, jobsResponse] = await Promise.all([
          fetch("/api/studio/media", { credentials: "same-origin", cache: "no-store" }),
          fetch("/api/studio/render-jobs", { credentials: "same-origin", cache: "no-store" }),
        ]);
        const [mediaPayload, jobsPayload] = await Promise.all([mediaResponse.json(), jobsResponse.json()]);
        if (!mediaResponse.ok) throw new Error(mediaPayload.error || "تعذر تحميل مكتبة الفيديو.");
        if (!jobsResponse.ok) throw new Error(jobsPayload.error || "تعذر تحميل سجل المهام.");
        if (active) { setMedia(mediaPayload.media || []); setJobs(jobsPayload.jobs || []); }
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : "حدث خطأ أثناء تحميل المكتبة.");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, []);

  return (
    <main dir="rtl" className="min-h-screen bg-[#f6f8f5] px-4 py-8 text-slate-900 sm:px-8">
      <div className="mx-auto max-w-6xl">
        <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <a href="/dashboard" className="text-sm font-bold text-emerald-800">← لوحة التحكم</a>
            <p className="mt-4 text-xs font-bold text-emerald-800">مساحة المحتوى الخاصة بك</p>
            <h1 className="mt-2 text-3xl font-black">مكتبة الفيديوهات</h1>
            <p className="mt-2 text-sm leading-7 text-slate-500">كل فيديو تنشئه يُحفظ في مساحة خاصة بحسابك، ويمكنك معاينته أو تنزيله.</p>
          </div>
          <a href="/dashboard/create" className="rounded-xl bg-emerald-800 px-5 py-3 text-sm font-bold text-white">＋ إنشاء فيديو جديد</a>
        </header>

        {error && <div role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
        {loading ? <NasamatLoader title="جارٍ تحميل مكتبتك" message="نرتّب فيديوهاتك وسجل المهام لتكون جاهزة للعرض." variant="orbit" /> : (
          <>
            <section>
              <div className="mb-4 flex items-center justify-between"><h2 className="text-lg font-black">الفيديوهات المحفوظة</h2><span className="text-xs text-slate-400">{media.length} ملف</span></div>
              {media.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center">
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-2xl text-emerald-800">▶</div>
                  <h3 className="mt-5 text-lg font-black">مكتبتك جاهزة لأول فيديو</h3>
                  <p className="mt-2 text-sm leading-7 text-slate-500">أنشئ فيديوك الأول وسيظهر هنا تلقائياً بعد اكتمال الرندر والحفظ.</p>
                  <a href="/dashboard/create" className="mt-5 inline-flex rounded-xl bg-emerald-800 px-5 py-3 text-sm font-bold text-white">ابدأ إنشاء فيديو</a>
                </div>
              ) : (
                <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                  {media.map((item) => {
                    const url = "/api/studio/media/" + encodeURIComponent(item.id) + "/download";
                    return <article key={item.id} className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
                      <video controls playsInline preload="metadata" className="aspect-[9/16] max-h-[520px] w-full bg-black object-contain" src={url} />
                      <div className="p-4">
                        <h3 className="break-words text-sm font-black">{item.filename}</h3>
                        <p className="mt-2 text-xs text-slate-400">{(item.size_bytes / (1024 * 1024)).toFixed(1)} MB · {item.width || 1080}×{item.height || 1920}</p>
                        <p className="mt-1 text-xs text-slate-400">{formatDate(item.created_at)}</p>
                        <a href={url} download className="mt-4 block rounded-xl border border-emerald-800/20 px-4 py-3 text-center text-xs font-bold text-emerald-800">تنزيل الفيديو</a>
                      </div>
                    </article>;
                  })}
                </div>
              )}
            </section>

            <section className="mt-10">
              <h2 className="mb-4 text-lg font-black">سجل إنشاء الفيديوهات</h2>
              {jobs.length === 0 ? <p className="rounded-2xl bg-white p-6 text-sm text-slate-400">لا توجد مهام إنشاء سابقة.</p> : (
                <div className="overflow-hidden rounded-2xl border border-slate-100 bg-white">
                  {jobs.map((item) => <div key={item.id} className="flex flex-wrap items-center gap-3 border-b border-slate-100 p-4 last:border-0">
                    <div className="min-w-0 flex-1"><p className="text-sm font-bold">السورة {item.options?.surah ?? "—"} · الآيات {item.options?.ayah_start ?? "—"}–{item.options?.ayah_end ?? "—"}</p><p className="mt-1 break-all text-[10px] text-slate-400">{item.id} · {formatDate(item.created_at)}</p></div>
                    <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-600">{jobLabels[item.status] || item.status}</span>
                    <span className="text-xs font-bold tabular-nums text-slate-500">{item.progress}%</span>
                    {item.status === "failed" && <p className="w-full text-xs leading-6 text-red-700">{item.error_message || "تعذر إنشاء الفيديو."}</p>}
                  </div>)}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </main>
  );
}
