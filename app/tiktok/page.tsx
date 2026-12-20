"use client";

import { useEffect, useState } from "react";

type Visibility = "PUBLIC_TO_EVERYONE" | "MUTUAL_FOLLOW_FRIENDS" | "SELF_ONLY";

const visibilityLabels: Record<Visibility, string> = {
  PUBLIC_TO_EVERYONE: "عام — الجميع",
  MUTUAL_FOLLOW_FRIENDS: "الأصدقاء",
  SELF_ONLY: "خاص — أنا فقط",
};

export default function TikTokPublisherPage() {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [caption, setCaption] = useState("");
  const [visibility, setVisibility] = useState<Visibility>("SELF_ONLY");
  const [allowComments, setAllowComments] = useState(true);
  const [allowDuet, setAllowDuet] = useState(false);
  const [allowStitch, setAllowStitch] = useState(false);
  const [reviewed, setReviewed] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!file) {
      setPreviewUrl("");
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const [uploading, setUploading] = useState(false);

  async function uploadDraft() {
    if (!file) {
      setNotice("اختر ملف فيديو أولاً.");
      return;
    }
    if (file.type !== "video/mp4") {
      setNotice("يرجى اختيار ملف MP4 صالح.");
      return;
    }
    if (file.size < 1 || file.size > 64 * 1024 * 1024) {
      setNotice("يجب ألا يتجاوز حجم الفيديو 64 ميغابايت.");
      return;
    }
    if (!reviewed) {
      setNotice("يرجى تأكيد مراجعة الفيديو وإعدادات الخصوصية أولاً.");
      return;
    }

    setUploading(true);
    setNotice("جارٍ رفع الفيديو إلى TikTok Inbox كمسودة...");
    try {
      const response = await fetch("/api/tiktok/upload", {
        method: "POST",
        headers: { "Content-Type": "video/mp4" },
        body: file,
      });
      const result = await response.json();
      if (!response.ok || result.success !== true || result.status !== "uploaded_to_inbox") {
        throw new Error(result.message || "تعذر تأكيد رفع المسودة.");
      }
      setNotice("نجح رفع الفيديو إلى TikTok Inbox كمسودة. افتح تطبيق TikTok لمراجعته وإكمال النشر يدوياً.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "حدث خطأ أثناء رفع الفيديو.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <main dir="rtl" className="min-h-screen bg-[#f6f8f5] px-4 py-8 text-ink sm:px-8">
      <div className="mx-auto max-w-5xl">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <a href="/dashboard" className="text-sm font-bold text-forest hover:underline">← العودة إلى لوحة التحكم</a>
          <span className="rounded-full bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-800">رفع المسودات — النشر المباشر غير متاح</span>
        </header>

        <section className="mb-8 rounded-3xl bg-[#173d2d] p-6 text-white sm:p-9">
          <p className="text-sm font-bold text-emerald-200">Nasamat Quran Publisher · TikTok</p>
          <h1 className="mt-3 text-3xl font-black sm:text-4xl">إعداد فيديو للنشر</h1>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-emerald-50/80">
            اربط حساب TikTok، اختر المقطع القرآني، ثم راجع الوصف والخصوصية وخيارات التفاعل قبل أي إرسال.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a href="/api/tiktok/login" className="rounded-xl bg-white px-5 py-3 text-sm font-black text-[#173d2d] transition hover:bg-emerald-50">
              ربط حساب TikTok
            </a>
            <span className="inline-flex items-center rounded-xl border border-white/20 px-4 py-3 text-sm text-emerald-50/90">
              حالة الربط: تحتاج إلى التحقق
            </span>
          </div>
        </section>

        <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <section className="space-y-6 rounded-3xl border border-slate-100 bg-white p-5 shadow-sm sm:p-7">
            <div>
              <h2 className="text-xl font-black">١. اختيار الفيديو</h2>
              <p className="mt-2 text-sm leading-6 text-slate-500">اختر ملف MP4 من جهازك لمعاينته محلياً.</p>
              <label className="mt-4 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-emerald-200 bg-emerald-50/50 px-5 py-9 text-center transition hover:bg-emerald-50">
                <span className="text-3xl">▧</span>
                <span className="mt-3 text-sm font-black text-forest">{file ? file.name : "اختر ملف فيديو"}</span>
                <span className="mt-1 text-xs text-slate-500">MP4 · سيتم رفعه كمسودة بعد تأكيدك</span>
                <input
                  type="file"
                  accept="video/mp4"
                  className="sr-only"
                  onChange={(event) => {
                    setFile(event.target.files?.[0] ?? null);
                    setReviewed(false);
                    setNotice("");
                  }}
                />
              </label>
              {file && <p className="mt-2 text-xs text-slate-500">الحجم: {(file.size / (1024 * 1024)).toFixed(2)} MB</p>}
              {previewUrl && (
                <video src={previewUrl} controls playsInline className="mt-4 mx-auto max-h-[440px] rounded-2xl bg-black" />
              )}
            </div>

            <div>
              <h2 className="text-xl font-black">٢. وصف الفيديو</h2>
              <textarea
                value={caption}
                onChange={(event) => setCaption(event.target.value)}
                maxLength={2200}
                rows={4}
                placeholder="اكتب وصف المقطع والوسوم المناسبة..."
                className="mt-4 w-full rounded-2xl border border-slate-200 p-4 text-sm leading-7 outline-none transition focus:border-forest"
              />
              <p className="mt-1 text-left text-xs text-slate-400">{caption.length} / 2200</p>
            </div>
          </section>

          <section className="space-y-6 rounded-3xl border border-slate-100 bg-white p-5 shadow-sm sm:p-7">
            <div>
              <h2 className="text-xl font-black">٣. إعدادات الخصوصية</h2>
              <p className="mt-2 text-sm leading-6 text-slate-500">اختر من يمكنه مشاهدة الفيديو. الإعداد الافتراضي خاص.</p>
              <select
                value={visibility}
                onChange={(event) => { setVisibility(event.target.value as Visibility); setReviewed(false); }}
                className="mt-4 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold outline-none focus:border-forest"
              >
                {Object.entries(visibilityLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </div>

            <div>
              <h2 className="text-xl font-black">٤. خيارات التفاعل</h2>
              <div className="mt-4 space-y-3">
                {[
                  { label: "السماح بالتعليقات", value: allowComments, set: setAllowComments },
                  { label: "السماح بالـ Duet", value: allowDuet, set: setAllowDuet },
                  { label: "السماح بالـ Stitch", value: allowStitch, set: setAllowStitch },
                ].map((item) => (
                  <label key={item.label} className="flex cursor-pointer items-center justify-between rounded-xl bg-slate-50 px-4 py-3 text-sm font-semibold">
                    {item.label}
                    <input type="checkbox" checked={item.value} onChange={(event) => { item.set(event.target.checked); setReviewed(false); }} className="h-4 w-4 accent-emerald-700" />
                  </label>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs leading-6 text-amber-900">
              زر الإرسال يرفع الفيديو إلى Inbox كمسودة فقط عبر خادم آمن. لا ينشره علناً ولا يرسل الوصف أو إعدادات التفاعل؛ أكمل مراجعتها داخل TikTok.
            </div>

            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-4 text-sm leading-6">
              <input type="checkbox" checked={reviewed} onChange={(event) => setReviewed(event.target.checked)} className="mt-1 h-4 w-4 accent-emerald-700" />
              <span>راجعت الفيديو. أوافق على رفعه إلى صندوق TikTok كمسودة لأراجعه وأكمل نشره يدوياً.</span>
            </label>

            <button onClick={uploadDraft} disabled={uploading || !file || !reviewed} className="w-full rounded-xl bg-forest px-5 py-3.5 text-sm font-black text-white transition hover:bg-[#12563c] disabled:cursor-not-allowed disabled:opacity-50">
              {uploading ? "جارٍ الرفع..." : "رفع إلى TikTok Inbox كمسودة"}
            </button>
            {notice && <p role="status" className="rounded-xl bg-emerald-50 px-4 py-3 text-sm leading-6 text-emerald-800">{notice}</p>}
          </section>
        </div>
      </div>
    </main>
  );
}
