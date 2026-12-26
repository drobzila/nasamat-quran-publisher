"use client";

import NasamatLoader from "../../../components/NasamatLoader";
import { useEffect, useMemo, useState, type FormEvent } from "react";

type Catalog = {
  surahs: { number: number; name: string; english_name: string; ayah_count: number }[];
  reciters: { id: string; name: string }[];
  styles: { id: string; name: string }[];
  motifs: string[];
  max_ayahs_per_video: number;
};
type RenderJob = {
  id: string;
  status: "queued" | "rendering" | "uploading" | "ready" | "failed" | "cancelled";
  progress: number;
  stage?: string;
  message?: string;
  options: { surah: number; ayah_start: number; ayah_end: number };
  output_asset_id?: string | null;
  error_message?: string | null;
};
type MediaAsset = {
  id: string;
  filename: string;
  content_type: string;
  size_bytes: number;
  duration_ms: number | null;
  width: number | null;
  height: number | null;
};

const styleNames: Record<string, string> = {
  green: "زمردي", midnight: "ليلي", royal: "ملكي", ocean: "فيروزي",
  sand: "صحراوي", slate: "رصين", burgundy: "عنابي", ivory: "عاجي",
  obsidian: "فضي", plum: "بنفسجي هادئ",
};
const motifNames: Record<string, string> = {
  rosette: "وردة هندسية", eight_point_star: "نجمة ثمانية",
  nested_medallion: "زخرفة دائرية", diamond_lattice: "شبكة هندسية",
  flower: "زهرة", archwork: "أقواس",
};
const statusNames: Record<RenderJob["status"], string> = {
  queued: "في قائمة الانتظار", rendering: "جارٍ إنشاء الفيديو",
  uploading: "جارٍ حفظ الفيديو في مكتبتك", ready: "اكتمل الفيديو",
  failed: "تعذر إنشاء الفيديو", cancelled: "أُلغيت المهمة",
};

function jobMessage(job: RenderJob) {
  if (job.message) return job.message;
  if (job.status === "queued") return "تم استلام طلبك. سيبدأ المحرك العمل عليه عندما يصبح دوره متاحاً.";
  if (job.status === "rendering") return "يجري بناء المشاهد القرآنية وتجهيز الصورة والتلاوة. قد تستغرق هذه المرحلة بعض الوقت؛ يمكنك البقاء هنا أو العودة لاحقاً.";
  if (job.status === "uploading") return "اكتمل إنشاء الفيديو، ويجري الآن نقله إلى مكتبتك الخاصة والتحقق من حفظه.";
  if (job.status === "ready") return "أصبح الفيديو جاهزاً في مكتبتك. يمكنك معاينته وتنزيله، ولن يُنشر دون موافقتك.";
  if (job.status === "failed") return "لم تكتمل المعالجة. احتفظ بمعرّف المهمة أدناه عند طلب المساعدة، ويمكنك مراجعة سبب التعذر.";
  return "تم إيقاف مهمة إنشاء الفيديو.";
}

function jobStage(job: RenderJob) {
  if (job.status === "ready") return 3;
  if (job.status === "uploading") return 2;
  if (job.status === "rendering") return 1;
  return 0;
}

export default function CreateVideoPage() {
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [surah, setSurah] = useState(1);
  const [ayahStart, setAyahStart] = useState(1);
  const [ayahEnd, setAyahEnd] = useState(1);
  const [reciter, setReciter] = useState("ar.husary");
  const [style, setStyle] = useState("midnight");
  const [motif, setMotif] = useState("archwork");
  const [job, setJob] = useState<RenderJob | null>(null);
  const [asset, setAsset] = useState<MediaAsset | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [connectionNotice, setConnectionNotice] = useState("");
  const [pollFailures, setPollFailures] = useState(0);
  const [estimatedDuration, setEstimatedDuration] = useState<number | null>(null);
  const [estimatingDuration, setEstimatingDuration] = useState(false);
  const [estimateError, setEstimateError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const account = await fetch("/api/studio/auth/me", { credentials: "same-origin", cache: "no-store" });
        if (account.status === 401) {
          window.location.href = "/login";
          return;
        }
        if (!account.ok) throw new Error("تعذر التحقق من جلسة Studio.");
        const response = await fetch("/api/studio/catalog", { credentials: "same-origin", cache: "no-store" });
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error || "تعذر تحميل خيارات محرك القرآن.");
        if (active) {
          setCatalog(payload);
          if (payload.reciters?.[0]) setReciter(payload.reciters[0].id);
          if (payload.styles?.some((item: { id: string }) => item.id === "midnight")) setStyle("midnight");

          // Restore the most recent render after refresh instead of losing the UI state.
          try {
            const jobsResponse = await fetch("/api/studio/render-jobs", {
              credentials: "same-origin",
              cache: "no-store",
            });
            if (jobsResponse.ok) {
              const jobsPayload = await jobsResponse.json();
              const jobs: RenderJob[] = Array.isArray(jobsPayload.jobs) ? jobsPayload.jobs : [];
              const latest = jobs.find((item) =>
                ["queued", "rendering", "uploading"].includes(item.status)
              ) || jobs[0];

              if (latest && active) {
                const detailResponse = await fetch(
                  "/api/studio/render-jobs/" + encodeURIComponent(latest.id),
                  { credentials: "same-origin", cache: "no-store" },
                );
                if (detailResponse.ok) {
                  const detail = await detailResponse.json();
                  if (active && detail.job) setJob(detail.job);
                  if (active && detail.asset) setAsset(detail.asset);
                } else if (active) {
                  setJob(latest);
                }
              }
            }
          } catch {
            // Catalog remains usable even if previous-job restoration is temporarily unavailable.
          }
        }
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : "حدث خطأ أثناء تحميل الاستوديو.");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, []);

  const selectedSurah = useMemo(
    () => catalog?.surahs.find((item) => item.number === surah),
    [catalog, surah],
  );

  useEffect(() => {
    if (!catalog || !selectedSurah || ayahStart < 1 || ayahEnd < ayahStart ||
        ayahEnd > selectedSurah.ayah_count || ayahEnd - ayahStart + 1 > catalog.max_ayahs_per_video) {
      setEstimatedDuration(null);
      setEstimatingDuration(false);
      setEstimateError("");
      return;
    }

    const controller = new AbortController();
    setEstimatedDuration(null);
    setEstimateError("");
    setEstimatingDuration(true);
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch("/api/studio/estimate", {
          method: "POST",
          credentials: "same-origin",
          cache: "no-store",
          signal: controller.signal,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ surah, ayah_start: ayahStart, ayah_end: ayahEnd, reciter }),
        });
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error || "تعذر تقدير مدة الفيديو.");
        setEstimatedDuration(Number(payload.estimated_duration_seconds));
      } catch (cause) {
        if (!controller.signal.aborted) {
          setEstimateError(cause instanceof Error ? cause.message : "تعذر حساب المدة حالياً.");
        }
      } finally {
        if (!controller.signal.aborted) setEstimatingDuration(false);
      }
    }, 350);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [catalog, selectedSurah, surah, ayahStart, ayahEnd, reciter]);

  useEffect(() => {
    if (!selectedSurah) return;
    if (ayahStart > selectedSurah.ayah_count) setAyahStart(selectedSurah.ayah_count);
    if (ayahEnd > selectedSurah.ayah_count) setAyahEnd(selectedSurah.ayah_count);
  }, [selectedSurah, ayahStart, ayahEnd]);

  useEffect(() => {
    if (!job || ["ready", "failed", "cancelled"].includes(job.status)) return;
    let active = true;
    const timer = window.setInterval(async () => {
      try {
        const response = await fetch("/api/studio/render-jobs/" + encodeURIComponent(job.id), {
          credentials: "same-origin", cache: "no-store",
        });
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error || "تعذر تحديث حالة المهمة.");
        if (!active) return;
        setJob(payload.job);
        setConnectionNotice("");
        setPollFailures(0);
        if (payload.asset) setAsset(payload.asset);
      } catch (cause) {
        if (active) {
          setPollFailures((count) => count + 1);
          setConnectionNotice(cause instanceof Error ? cause.message : "تعذر تحديث الحالة مؤقتاً. سنحاول مجدداً تلقائياً.");
        }
      }
    }, 3500);
    return () => { active = false; window.clearInterval(timer); };
  }, [job?.id, job?.status]);

  async function createVideo(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setConnectionNotice("");
    setPollFailures(0);
    setAsset(null);
    if (!catalog || !selectedSurah) return;
    if (ayahEnd < ayahStart || ayahEnd - ayahStart + 1 > catalog.max_ayahs_per_video) {
      setError("اختر نطاقاً من آية واحدة إلى خمس آيات متتابعة.");
      return;
    }
    setSubmitting(true);
    try {
      const response = await fetch("/api/studio/render-jobs", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": crypto.randomUUID(),
        },
        body: JSON.stringify({
          surah, ayah_start: ayahStart, ayah_end: ayahEnd,
          reciter, style, motif, aspect_ratio: "9:16",
        }),
      });
      const payload = await response.json();
      if (!response.ok && !payload.job) throw new Error(payload.error || "تعذر بدء إنشاء الفيديو.");
      setJob(payload.job);
      setConnectionNotice("");
      if (payload.job?.status === "failed") setError(payload.job.error_message || "تعذر بدء محرك الرندر.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "حدث خطأ أثناء إرسال طلب الإنشاء.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return <NasamatLoader fullScreen title="جارٍ تجهيز استوديو الفيديو" message="نحمّل خيارات التلاوة والتصميم ونستعيد آخر مهمة." />;
  }

  return (
    <main dir="rtl" className="min-h-screen bg-[#f7f9f6] px-4 py-8 text-slate-900 sm:px-8">
      {submitting && <NasamatLoader fullScreen variant="orbit" title="جارٍ إرسال طلب الإنشاء" message="نرسل اختياراتك إلى محرك نسمات ونجهّز مهمة الفيديو." />}
      <div className="mx-auto max-w-6xl">
        <header className="relative mb-8 flex flex-wrap items-center justify-between gap-5 overflow-hidden rounded-[2rem] border border-[#24533e] bg-[radial-gradient(ellipse_at_82%_20%,#1b6045_0%,transparent_48%),linear-gradient(125deg,#06251d_0%,#0a392b_58%,#06271e_100%)] px-6 py-7 text-white shadow-[0_24px_65px_rgba(6,37,29,.16)] sm:px-9 sm:py-9">
          <div>
            <a href="/dashboard" className="text-sm font-bold text-[#f0d895] transition hover:text-white">← العودة إلى لوحة التحكم</a>
            <p className="mt-4 text-xs font-bold tracking-wide text-[#f0d895]">نسمات ستوديو · مساحة صناعة المحتوى</p>
            <h1 className="mt-2 text-3xl font-black sm:text-4xl">أنشئ فيديوك القرآني</h1>
            <p className="mt-2 max-w-2xl text-sm leading-7 text-emerald-50/75">اختر الآيات والتلاوة والهوية البصرية، ثم تابع مراحل المعالجة حتى يصل الفيديو إلى مكتبتك الخاصة.</p>
          </div>
          <span className="rounded-full border border-[#e5bd62]/35 bg-white/5 px-4 py-2 text-xs font-bold text-[#f0d895] backdrop-blur">عمودي 1080 × 1920 · لا نشر تلقائي</span>
        </header>

        {error && <div role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-700">{error}</div>}

        {!catalog ? (
          <section className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm leading-7 text-amber-900">
            لم يتمكن الاستوديو من الوصول إلى محرك الفيديو. يلزم إعداد عنوان خدمة الرندر ومفتاحها وربط مخزن الوسائط في خدمة الحسابات.
          </section>
        ) : (
          <div className="grid gap-6 lg:grid-cols-[1.15fr_.85fr]">
            <form onSubmit={createVideo} className="space-y-6 rounded-3xl border border-[#e4ebe5] bg-white p-5 shadow-[0_18px_50px_rgba(24,48,37,.045)] sm:p-7">
              <section>
                <h2 className="text-lg font-black">١. اختيار الآيات</h2>
                <p className="mt-1 text-xs leading-6 text-slate-400">يمكنك اختيار آية واحدة أو خمس آيات متتابعة من السورة نفسها.</p>
                <label className="mt-5 block text-sm font-bold">السورة</label>
                <select value={surah} onChange={(event) => { setSurah(Number(event.target.value)); setAyahStart(1); setAyahEnd(1); }} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm">
                  {catalog.surahs.map((item) => <option key={item.number} value={item.number}>{item.number}. {item.name} — {item.ayah_count} آية</option>)}
                </select>
                <div className="mt-4 grid grid-cols-2 gap-4">
                  <div><label className="block text-sm font-bold">من الآية</label><input type="number" min={1} max={selectedSurah?.ayah_count || 1} value={ayahStart} onChange={(event) => setAyahStart(Number(event.target.value))} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm" /></div>
                  <div><label className="block text-sm font-bold">إلى الآية</label><input type="number" min={ayahStart} max={selectedSurah?.ayah_count || 1} value={ayahEnd} onChange={(event) => setAyahEnd(Number(event.target.value))} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm" /></div>
                </div>
                <p className="mt-2 text-xs text-slate-400">عدد الآيات المختارة: {Math.max(0, ayahEnd - ayahStart + 1)} / {catalog.max_ayahs_per_video}</p>
              </section>

              <div className="border-t border-slate-100 pt-5">
                <h2 className="text-lg font-black">٢. اختيار التلاوة</h2>
                <label className="mt-4 block text-sm font-bold">القارئ</label>
                <select value={reciter} onChange={(event) => setReciter(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm">
                  {catalog.reciters.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                </select>
              </div>

              <div className="border-t border-slate-100 pt-5">
                <h2 className="text-lg font-black">٣. التصميم</h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div><label className="block text-sm font-bold">النمط البصري</label><select value={style} onChange={(event) => setStyle(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm">{catalog.styles.map((item) => <option key={item.id} value={item.id}>{styleNames[item.id] || item.name}</option>)}</select></div>
                  <div><label className="block text-sm font-bold">الزخرفة</label><select value={motif} onChange={(event) => setMotif(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm">{catalog.motifs.map((item) => <option key={item} value={item}>{motifNames[item] || item}</option>)}</select></div>
                </div>
              </div>

              <div className="rounded-xl bg-[#f2f7f3] p-4 text-xs leading-6 text-slate-600">
                النص القرآني يُقرأ من بيانات محرك Quran_rendering، والصوت يُحمّل للقارئ المحدد لكل آية. لا يتم نشر الفيديو تلقائياً.
              </div>
              <div aria-live="polite" className={`rounded-2xl border p-4 ${estimatedDuration !== null && estimatedDuration >= 60 ? "border-amber-200 bg-amber-50 text-amber-950" : "border-emerald-100 bg-emerald-50 text-emerald-950"}`}>
                <p className="text-sm font-black">المدة المتوقعة قبل الإنشاء</p>
                {estimatingDuration ? (
                  <p className="mt-2 text-xs leading-6">نحسب مدة التلاوة للقارئ والآيات المختارة...</p>
                ) : estimatedDuration !== null ? (
                  <>
                    <p className="mt-1 text-2xl font-black tabular-nums">{estimatedDuration} ثانية</p>
                    <p className="mt-1 text-xs leading-6">
                      {estimatedDuration >= 60
                        ? "ننصح بتقليل عدد الآيات ليكون الفيديو أقل من دقيقة إذا كنت تستهدف Shorts أو Reels."
                        : "المدة أقل من دقيقة؛ خيار مناسب لمقطع قصير."}
                    </p>
                  </>
                ) : (
                  <p className="mt-2 text-xs leading-6">{estimateError || "اختر السورة والآيات والقارئ لعرض المدة المتوقعة."}</p>
                )}
                <p className="mt-2 text-[11px] opacity-75">التقدير محسوب من ملفات التلاوة الفعلية، وقد يختلف الناتج النهائي بفارق بسيط.</p>
              </div>
              <button disabled={submitting || Boolean(job && !["ready", "failed", "cancelled"].includes(job.status))} className="w-full rounded-xl bg-emerald-800 px-5 py-4 text-sm font-black text-white transition hover:bg-emerald-900 disabled:cursor-not-allowed disabled:opacity-50">
                {submitting ? "جارٍ إرسال الطلب..." : job && !["ready", "failed", "cancelled"].includes(job.status) ? "المهمة قيد التنفيذ..." : "إنشاء الفيديو وحفظه في المكتبة"}
              </button>
            </form>

            <aside className="space-y-5">
              <section className="rounded-3xl border border-slate-100 bg-white p-6 shadow-sm">
                <h2 className="font-black text-[#173a2b]">رحلة إنشاء الفيديو</h2>
                <p className="mt-1 text-xs leading-6 text-slate-400">سنوضح لك ما تم وما يجري حالياً، مع تحديث الحالة تلقائياً.</p>
                {!job ? (
                  <div className="mt-5 rounded-2xl bg-slate-50 p-8 text-center"><div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-2xl text-emerald-800">▶</div><p className="mt-4 text-sm font-bold">لم تبدأ أي مهمة بعد</p><p className="mt-2 text-xs leading-6 text-slate-400">بعد إرسال الطلب ستظهر هنا حالة الرندر والتقدم.</p></div>
                ) : (
                  <div className="mt-5">
                    <div className="flex items-center justify-between gap-3"><span className="text-sm font-bold">{statusNames[job.status]}</span><span className="text-sm font-black tabular-nums">{job.progress}%</span></div>
                    <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-gradient-to-l from-[#d5aa4f] to-[#176b4e] transition-all duration-700" style={{ width: job.progress + "%" }} /></div>
                    <p className="mt-3 rounded-xl border border-[#e8eee9] bg-[#f7f9f6] px-3 py-3 text-xs leading-6 text-[#496254]">{jobMessage(job)}</p>
                    <p className="mt-2 text-[11px] font-bold text-[#98752e]">{({preparing_audio:"المرحلة: تجهيز التلاوة",rendering_scene:"المرحلة: بناء المشهد القرآني",encoding_video:"المرحلة: ترميز الفيديو",validating_video:"المرحلة: فحص الملف النهائي",uploading:"المرحلة: الحفظ في المكتبة",completed:"اكتمل الحفظ"} as Record<string,string>)[job.stage || ""] || "المرحلة: بدء المهمة"}</p>
                    {["queued", "rendering", "uploading"].includes(job.status) && <NasamatLoader compact title={statusNames[job.status]} message={jobMessage(job)} variant="book" />}
                    <div className="mt-4 space-y-3">
                      {[{ title: "استلام طلبك", detail: "تم تسجيل إعدادات الفيديو", step: 0 }, { title: "إنشاء المشاهد والتلاوة", detail: "يعالج محرك القرآن التصميم والصوت", step: 1 }, { title: "حفظ الفيديو", detail: "نقل الملف والتحقق من وجوده في المكتبة", step: 2 }].map((item) => {
                        const currentStage = jobStage(job);
                        const complete = job.status === "ready" || currentStage > item.step;
                        const current = currentStage === item.step && !["ready", "failed", "cancelled"].includes(job.status);
                        return <div key={item.step} className="flex items-center gap-3">
                          <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-black ${complete ? "bg-[#eaf4ed] text-[#176b4e]" : current ? "bg-[#f8f0dc] text-[#8b6825]" : "bg-slate-100 text-slate-400"}`}>{complete ? "✓" : item.step + 1}</span>
                          <div className="min-w-0 flex-1"><p className={`text-xs font-bold ${complete || current ? "text-[#173a2b]" : "text-slate-400"}`}>{item.title}</p><p className="mt-0.5 text-[11px] text-slate-400">{item.detail}</p></div>
                          {current && <span className="h-2 w-2 animate-pulse rounded-full bg-[#c79b3e]" />}
                        </div>;
                      })}
                    </div>
                    {connectionNotice && <p role="status" className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-6 text-amber-800">{connectionNotice} {pollFailures > 1 ? `(محاولة تحديث رقم ${pollFailures})` : ""}</p>}
                    <p className="mt-3 break-all text-[10px] text-slate-400">معرّف المهمة: {job.id}</p>
                    {job.status === "failed" && <p className="mt-3 rounded-xl bg-red-50 p-3 text-xs leading-6 text-red-700">{job.error_message || "تعذر إنشاء الفيديو."}</p>}
                    {job.error_message && job.status !== "failed" && <p role="status" className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-6 text-amber-800">{job.error_message} سنحاول حفظ الفيديو تلقائياً دون إعادة إنشاء المشاهد.</p>}
                    {job.status === "ready" && <p className="mt-3 rounded-xl border border-emerald-100 bg-emerald-50 p-3 text-xs leading-6 text-emerald-800">اكتمل الفيديو وحُفظ في مكتبتك الخاصة. راجعه قبل تنزيله أو استخدامه على أي منصة.</p>}
                  </div>
                )}
              </section>

              {asset && <section className="rounded-3xl border border-slate-100 bg-white p-5 shadow-sm">
                <h2 className="font-black">معاينة الفيديو</h2>
                <video key={asset.id} controls playsInline preload="metadata" className="mt-4 aspect-[9/16] max-h-[560px] w-full rounded-2xl bg-black" src={"/api/studio/media/" + encodeURIComponent(asset.id) + "/download"} />
                <p className="mt-3 break-words text-sm font-bold">{asset.filename}</p>
                <p className="mt-1 text-xs text-slate-400">{(asset.size_bytes / (1024 * 1024)).toFixed(1)} MB · {asset.width || 1080}×{asset.height || 1920}</p>
                {asset.duration_ms != null && (() => {
                  const seconds = Math.round(asset.duration_ms / 1000);
                  return (
                    <div className={`mt-3 rounded-xl border px-4 py-3 ${seconds >= 60 ? "border-amber-200 bg-amber-50 text-amber-900" : "border-emerald-100 bg-emerald-50 text-emerald-900"}`}>
                      <p className="text-sm font-black">مدة الفيديو الفعلية: {seconds} ثانية</p>
                      <p className="mt-1 text-xs leading-6">
                        {seconds >= 60
                          ? "هذه المدة تتجاوز دقيقة. ننصحك بتقصير المقطع إلى أقل من 60 ثانية إذا كان الهدف نشره كفيديو قصير (Short/Reel)، مع اختيار آيات أقل عند الحاجة."
                          : "ممتاز! المدة أقل من دقيقة، وهي مناسبة أكثر لمقطع قصير وسهل المشاهدة."}
                      </p>
                    </div>
                  );
                })()}
                <a href={"/api/studio/media/" + encodeURIComponent(asset.id) + "/download"} download className="mt-4 block rounded-xl border border-emerald-800/20 px-4 py-3 text-center text-sm font-bold text-emerald-800">تنزيل الفيديو</a>
                <a href="/dashboard" className="mt-2 block rounded-xl bg-emerald-800 px-4 py-3 text-center text-sm font-bold text-white">العودة إلى المكتبة</a>
              </section>}
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}
