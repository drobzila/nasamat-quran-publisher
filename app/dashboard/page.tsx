"use client";

import { useMemo, useState } from "react";

type Section = "overview" | "library" | "calendar" | "accounts" | "analytics" | "settings";
type Video = { id: number; title: string; category: string; status: "منشور" | "مجدول" | "مسودة"; date: string; views: string; color: string };

const initialVideos: Video[] = [
  { id: 1, title: "سورة الرحمن — تلاوة خاشعة", category: "تلاوات قصيرة", status: "منشور", date: "اليوم، 10:00", views: "12.8K", color: "from-emerald-800 to-emerald-500" },
  { id: 2, title: "آيات من سورة مريم", category: "آيات مختارة", status: "مجدول", date: "اليوم، 18:00", views: "—", color: "from-sky-900 to-cyan-600" },
  { id: 3, title: "سورة طه — الآية 135", category: "تلاوات قصيرة", status: "مسودة", date: "لم يحدد", views: "—", color: "from-amber-800 to-orange-500" },
  { id: 4, title: "ذكر الصباح", category: "أذكار", status: "منشور", date: "أمس، 08:00", views: "8.4K", color: "from-violet-900 to-purple-500" },
];

const navItems: { id: Section; label: string; icon: string }[] = [
  { id: "overview", label: "نظرة عامة", icon: "⌂" },
  { id: "library", label: "مكتبة المحتوى", icon: "▤" },
  { id: "calendar", label: "جدولة النشر", icon: "▦" },
  { id: "accounts", label: "الحسابات الاجتماعية", icon: "◎" },
  { id: "analytics", label: "التحليلات", icon: "▥" },
  { id: "settings", label: "الإعدادات", icon: "⚙" },
];

const platforms = [
  { name: "YouTube", subtitle: "القنوات ومقاطع Shorts", icon: "▶", tone: "bg-red-50 text-red-600" },
  { name: "Instagram", subtitle: "Reels والمنشورات", icon: "◎", tone: "bg-pink-50 text-pink-600" },
  { name: "Facebook", subtitle: "الصفحات ومقاطع الفيديو", icon: "f", tone: "bg-blue-50 text-blue-600" },
  { name: "TikTok", subtitle: "مقاطع الفيديو القصيرة", icon: "♪", tone: "bg-slate-100 text-slate-900" },
];

function Status({ value }: { value: Video["status"] }) {
  const styles = value === "منشور" ? "bg-emerald-50 text-emerald-700" : value === "مجدول" ? "bg-blue-50 text-blue-700" : "bg-amber-50 text-amber-700";
  return <span className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${styles}`}>{value}</span>;
}

function SectionTitle({ eyebrow, title, description, action }: { eyebrow: string; title: string; description: string; action?: React.ReactNode }) {
  return <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-xs font-bold text-forest">{eyebrow}</p><h1 className="mt-2 text-2xl font-black text-ink sm:text-3xl">{title}</h1><p className="mt-2 text-sm leading-7 text-slate-500">{description}</p></div>{action}</div>;
}

export default function DashboardPage() {
  const [active, setActive] = useState<Section>("overview");
  const [videos, setVideos] = useState(initialVideos);
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState("");
  const [showUpload, setShowUpload] = useState(false);
  const [selectedFile, setSelectedFile] = useState("");
  const [mobileNav, setMobileNav] = useState(false);

  const filteredVideos = useMemo(() => videos.filter((video) => video.title.toLowerCase().includes(query.toLowerCase())), [videos, query]);

  function addDraft() {
    if (!selectedFile) { setNotice("اختر ملفاً أولاً لإضافته إلى قائمة المعاينة."); return; }
    setVideos((current) => [{ id: Date.now(), title: selectedFile, category: "ملف جديد", status: "مسودة", date: "لم يحدد", views: "—", color: "from-teal-800 to-emerald-500" }, ...current]);
    setSelectedFile("");
    setShowUpload(false);
    setNotice("أُضيف الملف إلى قائمة المعاينة المحلية فقط. لم يتم رفعه إلى خادم.");
  }

  const currentLabel = navItems.find((item) => item.id === active)?.label ?? "نظرة عامة";

  return (
    <main className="min-h-screen bg-[#f6f8f5] text-ink" dir="rtl">
      <div className="flex min-h-screen">
        {mobileNav && <button aria-label="إغلاق القائمة" onClick={() => setMobileNav(false)} className="fixed inset-0 z-30 bg-slate-950/30 lg:hidden" />}
        <aside className={`fixed inset-y-0 right-0 z-40 flex w-72 flex-col border-l border-slate-100 bg-white px-5 py-6 transition-transform lg:static lg:translate-x-0 ${mobileNav ? "translate-x-0" : "translate-x-full lg:translate-x-0"}`}>
          <a href="/" className="mb-9 flex items-center gap-3 px-2">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-forest text-xl font-black text-white shadow-sm">ن</span>
            <span><span className="block text-lg font-black">نسمات</span><span className="text-xs text-slate-400">مساحة صُنّاع القرآن</span></span>
          </a>
          <p className="mb-3 px-3 text-[11px] font-bold text-slate-400">مساحة العمل</p>
          <nav className="space-y-1">
            {navItems.map((item) => <button key={item.id} onClick={() => { setActive(item.id); setMobileNav(false); }} className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-right text-sm font-bold transition ${active === item.id ? "bg-mint text-forest" : "text-slate-500 hover:bg-slate-50 hover:text-ink"}`}><span className="w-6 text-center text-lg">{item.icon}</span>{item.label}{active === item.id && <span className="mr-auto h-1.5 w-1.5 rounded-full bg-forest" />}</button>)}
          </nav>
          <div className="mt-auto rounded-2xl bg-[#f2f7f3] p-4">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-forest">✧</div>
            <p className="mt-3 text-sm font-black">مساحة آمنة لمحتواك</p>
            <p className="mt-1 text-xs leading-6 text-slate-500">نعمل على حماية بياناتك واحترام صلاحيات كل منصة.</p>
            <span className="mt-3 inline-flex rounded-full bg-white px-3 py-1 text-[10px] font-bold text-forest">نسخة تجريبية</span>
          </div>
          <div className="mt-5 flex items-center gap-3 border-t border-slate-100 pt-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 font-black text-forest">ن</div>
            <div className="min-w-0 flex-1"><p className="truncate text-sm font-bold">مساحة تجريبية</p><p className="text-xs text-slate-400">لم يتم تسجيل الدخول</p></div>
            <span className="text-slate-300">⋯</span>
          </div>
        </aside>

        <section className="min-w-0 flex-1">
          <header className="sticky top-0 z-20 flex h-[76px] items-center justify-between border-b border-slate-100 bg-white/90 px-4 backdrop-blur sm:px-8">
            <div className="flex items-center gap-3">
              <button onClick={() => setMobileNav(true)} className="rounded-xl border border-slate-200 px-3 py-2 text-lg lg:hidden" aria-label="فتح القائمة">☰</button>
              <div><p className="text-[11px] text-slate-400">مساحة العمل / {currentLabel}</p><p className="mt-1 text-sm font-black">{currentLabel}</p></div>
            </div>
            <div className="flex items-center gap-2 sm:gap-4">
              <span className="hidden rounded-full bg-amber-50 px-3 py-1.5 text-[11px] font-bold text-amber-700 sm:inline-flex">وضع المعاينة</span>
              <button onClick={() => setNotice("لا توجد إشعارات جديدة في البيانات التجريبية.")} className="relative rounded-xl border border-slate-100 p-2.5 text-slate-500" aria-label="الإشعارات">♧<span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-emerald-500" /></button>
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-forest text-sm font-black text-white">ن</div>
            </div>
          </header>

          <div className="mx-auto max-w-[1440px] p-4 sm:p-8">
            {notice && <div role="status" className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"><span>{notice}</span><button onClick={() => setNotice("")} className="font-bold">إغلاق</button></div>}

            {active === "overview" && <>
              <SectionTitle eyebrow="أهلاً بك في نسمات" title="كل محتواك في مكان واحد." description="نظرة سريعة على مكتبة المحتوى وجدول النشر وحساباتك." action={<button onClick={() => { setActive("library"); setShowUpload(true); }} className="rounded-xl bg-forest px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#12563c]">＋ إضافة محتوى جديد</button>} />
              <div className="mb-7 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-6 text-amber-800"><strong>تنبيه:</strong> هذه لوحة تجريبية ببيانات وهمية. لا يوجد تسجيل دخول أو رفع فعلي أو نشر إلى المنصات في هذه المرحلة.</div>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {[{ label: "إجمالي المقاطع", value: String(videos.length), note: "في مكتبة المعاينة", icon: "▤" }, { label: "منشورات منشورة", value: String(videos.filter(v => v.status === "منشور").length), note: "حالة تجريبية", icon: "✓" }, { label: "في جدول النشر", value: String(videos.filter(v => v.status === "مجدول").length), note: "بانتظار الربط", icon: "◷" }, { label: "الحسابات المرتبطة", value: "0", note: "لم يتم ربط أي حساب", icon: "◎" }].map((stat) => <div key={stat.label} className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm"><div className="flex items-center justify-between"><span className="text-sm text-slate-500">{stat.label}</span><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-mint text-lg text-forest">{stat.icon}</span></div><p className="mt-4 text-3xl font-black tabular-nums">{stat.value}</p><p className="mt-1 text-xs text-slate-400">{stat.note}</p></div>)}
              </div>
              <div className="mt-8 grid gap-6 xl:grid-cols-[1.55fr_1fr]">
                <div className="rounded-2xl border border-slate-100 bg-white p-5 sm:p-6">
                  <div className="mb-5 flex items-center justify-between"><div><h2 className="font-black">أحدث المحتوى</h2><p className="mt-1 text-xs text-slate-400">آخر العناصر في مكتبتك التجريبية</p></div><button onClick={() => setActive("library")} className="text-xs font-bold text-forest">عرض المكتبة ←</button></div>
                  <div className="space-y-3">{videos.slice(0, 3).map((video) => <div key={video.id} className="flex items-center gap-3 rounded-xl border border-slate-100 p-3"><div className={`h-12 w-16 shrink-0 rounded-lg bg-gradient-to-br ${video.color} flex items-center justify-center text-xl text-white`}>▶</div><div className="min-w-0 flex-1"><p className="truncate text-sm font-bold">{video.title}</p><p className="mt-1 text-xs text-slate-400">{video.category} · {video.date}</p></div><Status value={video.status} /></div>)}</div>
                </div>
                <div className="rounded-2xl border border-slate-100 bg-white p-5 sm:p-6"><h2 className="font-black">حساباتك الاجتماعية</h2><p className="mt-1 text-xs text-slate-400">اربط حساباتك بعد تفعيل التكاملات</p><div className="mt-5 space-y-4">{platforms.map(p => <div key={p.name} className="flex items-center gap-3"><span className={`flex h-10 w-10 items-center justify-center rounded-xl text-lg font-black ${p.tone}`}>{p.icon}</span><div className="flex-1"><p className="text-sm font-bold">{p.name}</p><p className="text-[11px] text-slate-400">{p.subtitle}</p></div><span className="text-[10px] font-bold text-slate-400">قريباً</span></div>)}</div><button onClick={() => setActive("accounts")} className="mt-6 w-full rounded-xl border border-forest/15 py-3 text-xs font-bold text-forest hover:bg-mint">إدارة الحسابات</button></div>
              </div>
              <div className="mt-6 rounded-2xl border border-slate-100 bg-white p-5 sm:p-6"><div className="flex items-center justify-between"><div><h2 className="font-black">النشاط القادم</h2><p className="mt-1 text-xs text-slate-400">مواعيد تجريبية وليست منشورات مجدولة فعلياً</p></div><button onClick={() => setActive("calendar")} className="text-xs font-bold text-forest">فتح التقويم ←</button></div><div className="mt-5 flex flex-col gap-3 sm:flex-row"><div className="flex flex-1 items-center gap-3 rounded-xl bg-sand p-4"><span className="rounded-lg bg-white px-3 py-2 text-center text-xs font-black text-forest">18:00</span><div><p className="text-sm font-bold">آيات من سورة مريم</p><p className="text-xs text-slate-400">اليوم · معاينة</p></div></div><div className="flex flex-1 items-center gap-3 rounded-xl bg-sand p-4"><span className="rounded-lg bg-white px-3 py-2 text-center text-xs font-black text-forest">—</span><div><p className="text-sm font-bold">سورة طه — الآية 135</p><p className="text-xs text-slate-400">مسودة · لم يحدد موعد</p></div></div></div></div>
            </>}

            {active === "library" && <>
              <SectionTitle eyebrow="إدارة الملفات" title="مكتبة المحتوى" description="نظّم المقاطع والمسودات والوصف قبل تجهيزها للنشر." action={<button onClick={() => setShowUpload(true)} className="rounded-xl bg-forest px-5 py-3 text-sm font-bold text-white">＋ إضافة ملف</button>} />
              <div className="mb-5 flex flex-col gap-3 sm:flex-row"><input value={query} onChange={e => setQuery(e.target.value)} placeholder="ابحث عن مقطع..." className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-forest" /><select className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600"><option>كل الحالات</option><option>منشور</option><option>مجدول</option><option>مسودة</option></select></div>
              <div className="overflow-hidden rounded-2xl border border-slate-100 bg-white"><div className="hidden grid-cols-[minmax(0,2fr)_1fr_1fr_1fr] gap-4 border-b border-slate-100 bg-slate-50/70 px-5 py-4 text-xs font-bold text-slate-400 sm:grid"><span>المحتوى</span><span>التصنيف</span><span>الحالة</span><span>التاريخ</span></div>{filteredVideos.map(video => <div key={video.id} className="grid gap-3 border-b border-slate-50 p-4 last:border-0 sm:grid-cols-[minmax(0,2fr)_1fr_1fr_1fr] sm:items-center sm:gap-4 sm:px-5"><div className="flex min-w-0 items-center gap-3"><div className={`flex h-12 w-16 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br text-white ${video.color}`}>▶</div><p className="truncate text-sm font-bold">{video.title}</p></div><span className="text-xs text-slate-500">{video.category}</span><div><Status value={video.status} /></div><span className="text-xs text-slate-500">{video.date}</span></div>)}{filteredVideos.length === 0 && <p className="p-8 text-center text-sm text-slate-400">لا توجد نتائج مطابقة.</p>}</div>
              {showUpload && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4"><div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"><div className="flex items-center justify-between"><h2 className="text-lg font-black">إضافة محتوى تجريبي</h2><button onClick={() => setShowUpload(false)} className="text-xl text-slate-400">×</button></div><p className="mt-2 text-sm leading-6 text-slate-500">اختر ملفاً لإظهار اسمه في مكتبة المعاينة. لن يتم رفع الملف أو تخزينه.</p><input type="file" accept="video/*,audio/*,image/*" onChange={e => setSelectedFile(e.target.files?.[0]?.name ?? "")} className="mt-5 block w-full rounded-xl border border-dashed border-slate-300 p-4 text-xs" /><div className="mt-5 flex gap-3"><button onClick={addDraft} className="flex-1 rounded-xl bg-forest py-3 text-sm font-bold text-white">إضافة للمعاينة</button><button onClick={() => setShowUpload(false)} className="rounded-xl bg-slate-100 px-5 py-3 text-sm font-bold text-slate-600">إلغاء</button></div></div></div>}
            </>}

            {active === "calendar" && <>
              <SectionTitle eyebrow="التخطيط" title="جدولة النشر" description="رتّب خطة النشر وتابع المواعيد المقترحة عبر الأسبوع." action={<span className="rounded-full bg-amber-50 px-4 py-2 text-xs font-bold text-amber-700">تقويم تجريبي</span>} />
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-white p-4"><div><p className="font-black">ديسمبر 2026</p><p className="mt-1 text-xs text-slate-400">عرض أسبوعي توضيحي</p></div><div className="flex gap-2"><button className="rounded-lg border border-slate-200 px-3 py-2 text-sm">→</button><button className="rounded-lg border border-slate-200 px-3 py-2 text-sm">اليوم</button><button className="rounded-lg border border-slate-200 px-3 py-2 text-sm">←</button></div></div>
              <div className="overflow-x-auto rounded-2xl border border-slate-100 bg-white"><div className="grid min-w-[680px] grid-cols-7"><div className="col-span-7 grid grid-cols-7 border-b border-slate-100 bg-slate-50 text-center text-xs font-bold text-slate-500">{["الأحد","الإثنين","الثلاثاء","الأربعاء","الخميس","الجمعة","السبت"].map(d => <div key={d} className="py-4">{d}</div>)}</div>{Array.from({length: 35}, (_, i) => <div key={i} className="min-h-28 border-b border-l border-slate-100 p-2"><span className={`text-xs ${i === 19 ? "flex h-6 w-6 items-center justify-center rounded-full bg-forest font-bold text-white" : "text-slate-400"}`}>{i < 4 ? 27 + i : i - 3}</span>{i === 22 && <div className="mt-2 rounded-lg bg-blue-50 p-2 text-[10px] font-bold leading-5 text-blue-700">18:00<br/>آيات من سورة مريم</div>}{i === 20 && <div className="mt-2 rounded-lg bg-emerald-50 p-2 text-[10px] font-bold leading-5 text-emerald-700">10:00<br/>مقطع تجريبي</div>}</div>)}</div></div>
              <p className="mt-4 text-xs leading-6 text-slate-400">الأحداث الظاهرة أمثلة توضيحية فقط. لا توجد مهام نشر مجدولة في الخلفية.</p>
            </>}

            {active === "accounts" && <>
              <SectionTitle eyebrow="الاتصال بالمنصات" title="حساباتك الاجتماعية" description="ستتمكن من ربط حساباتك ومنح الصلاحيات المطلوبة بعد تنفيذ التكاملات ومراجعتها." />
              <div className="grid gap-4 md:grid-cols-2">{platforms.map(p => <div key={p.name} className="rounded-2xl border border-slate-100 bg-white p-6"><div className="flex items-start gap-4"><span className={`flex h-12 w-12 items-center justify-center rounded-2xl text-xl font-black ${p.tone}`}>{p.icon}</span><div className="flex-1"><h2 className="font-black">{p.name}</h2><p className="mt-1 text-xs text-slate-400">{p.subtitle}</p></div><span className="rounded-full bg-slate-100 px-3 py-1 text-[10px] font-bold text-slate-500">غير متصل</span></div><p className="mt-5 text-sm leading-7 text-slate-500">سيظهر هنا الحساب المرتبط والصلاحيات وحالة الاتصال عند تفعيل التكامل.</p><button onClick={() => setNotice(`ربط ${p.name} غير متاح بعد؛ لم يتم إعداد OAuth أو الحصول على موافقات المنصة.`)} className="mt-4 w-full cursor-not-allowed rounded-xl border border-slate-200 py-3 text-xs font-bold text-slate-400">الربط غير متاح حالياً</button></div>)}</div>
            </>}

            {active === "analytics" && <>
              <SectionTitle eyebrow="الأداء" title="تحليلات المحتوى" description="ستعرض هذه المساحة أداء منشوراتك بعد ربط المنصات واستيراد الإحصاءات." />
              <div className="grid gap-4 sm:grid-cols-3">{["المشاهدات","التفاعل","نمو الجمهور"].map((label) => <div key={label} className="rounded-2xl border border-slate-100 bg-white p-5"><p className="text-sm text-slate-500">{label}</p><p className="mt-4 text-3xl font-black">—</p><p className="mt-2 text-xs text-slate-400">لا توجد بيانات متصلة بعد</p></div>)}</div>
              <div className="mt-6 rounded-2xl border border-slate-100 bg-white p-8 text-center"><div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-mint text-2xl text-forest">▥</div><h2 className="mt-5 text-lg font-black">ستظهر إحصاءاتك هنا</h2><p className="mx-auto mt-2 max-w-md text-sm leading-7 text-slate-500">بعد ربط الحسابات ومنح أذونات التحليلات، سنعرض مقارنة الأداء واتجاهات المشاهدة والتفاعل دون اختلاق بيانات.</p></div>
            </>}

            {active === "settings" && <>
              <SectionTitle eyebrow="تفضيلات الحساب" title="الإعدادات" description="إعدادات مساحة العمل والخصوصية والتنبيهات." />
              <div className="max-w-3xl space-y-4">{[{ title: "الملف الشخصي", desc: "اسم مساحة العمل ومعلومات صاحب الحساب." }, { title: "اللغة والمنطقة الزمنية", desc: "العربية · توقيت الجزائر (Africa/Algiers)." }, { title: "التنبيهات", desc: "إعدادات إشعارات النشر والأخطاء." }, { title: "الخصوصية والأمان", desc: "الجلسات والصلاحيات وحماية بيانات الحساب." }, { title: "سياسة الاستخدام والخصوصية", desc: "ستضاف الصفحات القانونية قبل الإطلاق العام." }].map((item, index) => <button key={item.title} onClick={() => setNotice("إعداد " + item.title + " سيُفعّل عند بناء نظام الحسابات وقاعدة البيانات.")} className="flex w-full items-center gap-4 rounded-2xl border border-slate-100 bg-white p-5 text-right transition hover:border-emerald-100"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-sand text-forest">{["♙","◷","♧","◇","§"][index]}</span><span className="flex-1"><span className="block text-sm font-black">{item.title}</span><span className="mt-1 block text-xs leading-6 text-slate-400">{item.desc}</span></span><span className="text-slate-300">←</span></button>)}</div>
            </>}
            <footer className="mt-10 border-t border-slate-200/70 pt-5 text-center text-[11px] text-slate-400">نسمات للنشر · نسخة واجهة تجريبية · جميع البيانات المعروضة أمثلة غير حقيقية</footer>
          </div>
        </section>
      </div>
    </main>
  );
}
