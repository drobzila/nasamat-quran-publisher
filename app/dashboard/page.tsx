"use client";

import NasamatLoader from "../../components/NasamatLoader";
import { useEffect, useMemo, useState, type FormEvent } from "react";

type Section = "overview" | "library" | "calendar" | "accounts" | "analytics" | "settings";
type Video = { id: number; title: string; category: string; status: "منشور" | "مجدول" | "مسودة"; date: string; views: string; color: string };

const initialVideos: Video[] = [];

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
  return <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><div className="dashboard-section-eyebrow"><span className="dashboard-title-mark"><img src="/nasamat-icon.png" alt="" /></span><p className="text-xs font-bold text-forest">{eyebrow}</p></div><h1 className="mt-2 text-2xl font-black text-ink sm:text-3xl">{title}</h1><p className="mt-2 text-sm leading-7 text-slate-500">{description}</p></div>{action}</div>;
}

export default function DashboardPage() {
  const [active, setActive] = useState<Section>("overview");
  const [videos, setVideos] = useState(initialVideos);
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState("");
  const [showUpload, setShowUpload] = useState(false);
  const [selectedFile, setSelectedFile] = useState("");
  const [mobileNav, setMobileNav] = useState(false);
  const [authState, setAuthState] = useState<"loading" | "signed-in" | "signed-out" | "unavailable">("loading");
  const [authMessage, setAuthMessage] = useState("");
  const [accountName, setAccountName] = useState("حسابي");
  const [connections, setConnections] = useState({ youtube: false, meta: false, instagram: false });
  const [socialStats, setSocialStats] = useState<any>(null);
  const [statsLoading, setStatsLoading] = useState(false);
  const [statsError, setStatsError] = useState("");
  const [settings, setSettings] = useState({
    display_name: "",
    locale: "ar",
    timezone: "Africa/Algiers",
    default_reciter: "",
    default_style: "midnight",
    default_aspect_ratio: "9:16",
  });
  const [savingSettings, setSavingSettings] = useState(false);

  useEffect(() => {
    const connected = new URLSearchParams(window.location.search).get("connected");
    if (connected === "meta-pending") setNotice("اكتمل تسجيل الدخول إلى Facebook واستلمنا بيانات صفحاتك. طلبك قيد مراجعة مسؤول نسمات ولن يتم تفعيل الربط قبل الموافقة.");
    else if (connected === "meta") setNotice("تم ربط Facebook بنجاح.");
    else if (connected === "instagram-pending") setNotice("اكتمل تسجيل الدخول إلى Instagram واستلمنا الحسابات التي شاركتها. طلبك قيد مراجعة مسؤول نسمات ولن يتم تفعيل الربط قبل الموافقة.");
    else if (connected === "instagram") setNotice("تم ربط Instagram بنجاح عبر Unified Login.");
  }, []);

  useEffect(() => {
    let active = true;
    async function loadAccount() {
      try {
        const response = await fetch("/api/studio/auth/me", { credentials: "same-origin", cache: "no-store" });
        if (response.status === 401) {
          if (active) setAuthState("signed-out");
          return;
        }
        const account = await response.json();
        if (!response.ok) throw new Error(account.error || "تعذر التحقق من جلسة الحساب.");
        if (!active) return;
        setAccountName(account.username || "حسابي");
        setAuthState("signed-in");

        const connectionResponse = await fetch("/api/connection-status", { credentials: "same-origin", cache: "no-store" });
        if (connectionResponse.ok) {
          const connectionStatus = await connectionResponse.json();
          if (active) setConnections({ youtube: connectionStatus.youtube === true, meta: connectionStatus.meta === true, instagram: connectionStatus.instagram === true });
        }
        try {
          if (active) setStatsLoading(true);
          const statsResponse = await fetch("/api/social-stats", { credentials: "same-origin", cache: "no-store" });
          const statsPayload = await statsResponse.json();
          if (!statsResponse.ok) throw new Error(statsPayload.error || "تعذر تحميل إحصائيات الحسابات.");
          if (active) setSocialStats(statsPayload);
        } catch (error) {
          if (active) setStatsError(error instanceof Error ? error.message : "تعذر تحميل الإحصائيات.");
        } finally {
          if (active) setStatsLoading(false);
        }

        const settingsResponse = await fetch("/api/studio/settings", { credentials: "same-origin", cache: "no-store" });
        if (settingsResponse.ok) {
          const payload = await settingsResponse.json();
          if (active && payload.settings) {
            setSettings({
              display_name: payload.settings.display_name || "",
              locale: payload.settings.locale || "ar",
              timezone: payload.settings.timezone || "Africa/Algiers",
              default_reciter: payload.settings.default_reciter || "",
              default_style: payload.settings.default_style || "midnight",
              default_aspect_ratio: payload.settings.default_aspect_ratio || "9:16",
            });
          }
        }
      } catch (error) {
        if (active) {
          setAuthMessage(error instanceof Error ? error.message : "تعذر الاتصال بخدمة الحسابات.");
          setAuthState("unavailable");
        }
      }
    }
    loadAccount();
    return () => { active = false; };
  }, []);

  async function saveSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSavingSettings(true);
    try {
      const response = await fetch("/api/studio/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(settings),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "تعذر حفظ الإعدادات.");
      setSettings({
        display_name: payload.settings.display_name || "",
        locale: payload.settings.locale || "ar",
        timezone: payload.settings.timezone || "Africa/Algiers",
        default_reciter: payload.settings.default_reciter || "",
        default_style: payload.settings.default_style || "midnight",
        default_aspect_ratio: payload.settings.default_aspect_ratio || "9:16",
      });
      setNotice("تم حفظ إعدادات الاستوديو في حسابك.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "تعذر حفظ الإعدادات.");
    } finally {
      setSavingSettings(false);
    }
  }

  const filteredVideos = useMemo(() => videos.filter((video) => video.title.toLowerCase().includes(query.toLowerCase())), [videos, query]);

  function addDraft() {
    if (!selectedFile) { setNotice("اختر ملفاً أولاً لإضافته إلى قائمة المعاينة."); return; }
    setVideos((current) => [{ id: Date.now(), title: selectedFile, category: "ملف جديد", status: "مسودة", date: "لم يحدد", views: "—", color: "from-teal-800 to-emerald-500" }, ...current]);
    setSelectedFile("");
    setShowUpload(false);
    setNotice("أُضيف الملف إلى قائمة المعاينة المحلية فقط. لم يتم رفعه إلى خادم.");
  }

  const currentLabel = navItems.find((item) => item.id === active)?.label ?? "نظرة عامة";

  if (authState === "loading") {
    return <NasamatLoader fullScreen title="جارٍ التحقق من حسابك" message="نجهّز مساحة العمل ونتأكد من اتصال حسابك بأمان." variant="orbit" />;
  }
  if (authState === "signed-out") {
    return <main dir="rtl" className="flex min-h-screen items-center justify-center bg-[#f6f8f5] p-6"><section className="w-full max-w-md rounded-3xl bg-white p-8 text-center shadow-sm"><h1 className="text-2xl font-black">سجّل الدخول إلى نسمات ستوديو</h1><p className="mt-3 text-sm leading-7 text-slate-500">لوحة العمل مخصصة لحسابك. سجّل الدخول أو أنشئ حساباً مجانياً للمتابعة.</p><div className="mt-6 flex gap-3"><a href="/login" className="flex-1 rounded-xl bg-emerald-800 px-4 py-3 text-sm font-bold text-white">تسجيل الدخول</a><a href="/register" className="flex-1 rounded-xl border border-emerald-800/20 px-4 py-3 text-sm font-bold text-emerald-800">حساب جديد</a></div></section></main>;
  }
  if (authState === "unavailable") {
    return <main dir="rtl" className="flex min-h-screen items-center justify-center bg-[#f6f8f5] p-6"><section className="w-full max-w-xl rounded-3xl bg-white p-8 text-center shadow-sm"><h1 className="text-2xl font-black">خدمة الحسابات غير متاحة</h1><p className="mt-3 text-sm leading-7 text-slate-500">{authMessage}</p><p className="mt-3 text-xs leading-6 text-slate-400">يلزم ربط خدمة nasamat-quran-stats مع Pages باسم STUDIO_API. لا تُدخل بيانات الدخول قبل إتمام هذا الربط.</p><a href="/" className="mt-6 inline-flex rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold">العودة للرئيسية</a></section></main>;
  }

  return (
    <main className="nasamat-dashboard min-h-screen bg-[#f6f8f5] text-ink" dir="rtl">
      <div className="flex min-h-screen">
        {mobileNav && <button aria-label="إغلاق القائمة" onClick={() => setMobileNav(false)} className="fixed inset-0 z-30 bg-slate-950/30 lg:hidden" />}
        <aside className={`dashboard-sidebar fixed inset-y-0 right-0 z-40 flex w-72 flex-col border-l border-slate-100 bg-white px-5 py-6 transition-transform lg:static lg:translate-x-0 ${mobileNav ? "translate-x-0" : "translate-x-full lg:translate-x-0"}`}>
          <a href="/" className="mb-9 flex items-center gap-3 px-2">
            <span className="dashboard-brand-mark"><img src="/nasamat-icon.png" alt="" /></span>
            <span><span className="block text-lg font-black">نسمات</span><span className="text-xs text-slate-400">مساحة صُنّاع القرآن</span></span>
          </a>
          <p className="mb-3 px-3 text-[11px] font-bold text-slate-400">مساحة العمل</p>
          <nav className="space-y-1">
            {navItems.map((item) => <button key={item.id} onClick={() => { setMobileNav(false); if (item.id === "library") { window.location.href = "/dashboard/library"; return; } setActive(item.id); }} className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-right text-sm font-bold transition ${active === item.id ? "bg-mint text-forest" : "text-slate-500 hover:bg-slate-50 hover:text-ink"}`}><span className="w-6 text-center text-lg">{item.icon}</span>{item.label}{active === item.id && <span className="mr-auto h-1.5 w-1.5 rounded-full bg-forest" />}</button>)}
          </nav>
          <div className="mt-auto rounded-2xl bg-[#f2f7f3] p-4">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-forest">✧</div>
            <p className="mt-3 text-sm font-black">مساحة آمنة لمحتواك</p>
            <p className="mt-1 text-xs leading-6 text-slate-500">نعمل على حماية بياناتك واحترام صلاحيات كل منصة.</p>
            <span className="mt-3 inline-flex rounded-full bg-white px-3 py-1 text-[10px] font-bold text-forest">نسخة تجريبية</span>
          </div>
          <div className="mt-5 flex items-center gap-3 border-t border-slate-100 pt-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 font-black text-forest">ن</div>
            <div className="min-w-0 flex-1"><p className="truncate text-sm font-bold">{accountName}</p><p className="text-xs text-slate-400">حساب مسجل</p></div>
            <form action="/api/studio/auth/logout" method="post"><button className="rounded-lg px-2 py-1 text-xs font-bold text-slate-400 hover:bg-slate-50 hover:text-red-600">خروج</button></form>
          </div>
        </aside>

        <section className="min-w-0 flex-1">
          <header className="dashboard-topbar sticky top-0 z-20 flex h-[76px] items-center justify-between border-b border-slate-100 bg-white/90 px-4 backdrop-blur sm:px-8">
            <div className="flex items-center gap-3">
              <button onClick={() => setMobileNav(true)} className="rounded-xl border border-slate-200 px-3 py-2 text-lg lg:hidden" aria-label="فتح القائمة">☰</button>
              <div><p className="text-[11px] text-slate-400">مساحة العمل / {currentLabel}</p><p className="mt-1 text-sm font-black">{currentLabel}</p></div>
            </div>
            <div className="flex items-center gap-2 sm:gap-4">
              <span className="hidden rounded-full bg-amber-50 px-3 py-1.5 text-[11px] font-bold text-amber-700 sm:inline-flex">وضع المعاينة</span>
              <button onClick={() => setNotice("لا توجد إشعارات جديدة في البيانات التجريبية.")} className="relative rounded-xl border border-slate-100 p-2.5 text-slate-500" aria-label="الإشعارات">♧<span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-emerald-500" /></button>
              <div className="dashboard-topbar-mark"><img src="/nasamat-icon.png" alt="نسمات" /></div>
            </div>
          </header>

          <div className="dashboard-content mx-auto max-w-[1440px] p-4 sm:p-8">
            {notice && <div role="status" className="animate-notice mb-5 flex items-center justify-between gap-3 rounded-xl border border-emerald-200/70 bg-emerald-50/90 px-4 py-3 text-sm text-emerald-900 shadow-sm backdrop-blur"><span>{notice}</span><button onClick={() => setNotice("")} className="font-bold transition hover:opacity-70">إغلاق</button></div>}

            {active === "overview" && <div key={active} className="animate-section-enter">
              <SectionTitle eyebrow="أهلاً بك في نسمات" title="مساحتك المتكاملة لصناعة المحتوى القرآني." description="أنشئ مقاطعك، نظّم مكتبتك، وتابع حساباتك من لوحة واحدة تجمع أدوات نسمات." action={<a href="/dashboard/create" className="dashboard-btn rounded-xl bg-forest px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#12563c]">إنشاء فيديو قرآني</a>} />
              <div className="mb-7 rounded-2xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-xs leading-6 text-emerald-900">ابدأ باختيار الآيات والقارئ والتصميم المناسب، ثم أنشئ الفيديو واحفظه في مكتبتك لمراجعته قبل النشر.</div>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {[{ label: "الفيديوهات في المكتبة", value: String(videos.length), note: "مقاطعك المحفوظة", icon: "▤" }, { label: "الفيديوهات المنشورة", value: String(videos.filter(v => v.status === "منشور").length), note: "من حساباتك المتصلة", icon: "✓" }, { label: "المواعيد المجدولة", value: String(videos.filter(v => v.status === "مجدول").length), note: "ضمن خطة النشر", icon: "◷" }, { label: "المنصات المتصلة", value: String(Number(connections.youtube) + Number(connections.meta) + Number(connections.instagram)), note: connections.youtube || connections.meta || connections.instagram ? "الحسابات المرتبطة بنجاح" : "لم يتم ربط أي حساب", icon: "◎" }].map((stat, idx) => <div key={stat.label} className={`dashboard-stat-card dashboard-card stagger-${Math.min(idx + 1, 4)} rounded-2xl border border-slate-100 bg-white p-5 shadow-sm`}><div className="flex items-center justify-between"><span className="text-sm text-slate-500">{stat.label}</span><span className="dashboard-stat-icon flex h-10 w-10 items-center justify-center rounded-xl bg-mint text-lg text-forest">{stat.icon}</span></div><p className="mt-4 text-3xl font-black tabular-nums">{stat.value}</p><p className="mt-1 text-xs text-slate-400">{stat.note}</p></div>)}
              </div>
              <div className="mt-8 grid gap-6 xl:grid-cols-[1.55fr_1fr]">
                <div className="rounded-2xl border border-slate-100 bg-white p-5 sm:p-6">
                  <div className="mb-5 flex items-center justify-between"><div><h2 className="font-black">أحدث أعمالك</h2><p className="mt-1 text-xs text-slate-400">تابع آخر المقاطع التي أضفتها إلى مكتبتك</p></div><a href="/dashboard/library" className="text-xs font-bold text-forest">عرض جميع المقاطع ←</a></div>
                  <div className="space-y-3">{videos.length === 0 ? <div className="dashboard-empty-state"><span className="dashboard-empty-icon">▤</span><p className="font-bold text-ink">مكتبتك بانتظار أول فيديو</p><p className="mt-1 text-xs text-slate-400">أنشئ مقطعك الأول وسيظهر هنا بعد حفظه.</p><a href="/dashboard/create" className="dashboard-btn mt-4 inline-flex rounded-xl bg-forest px-4 py-2.5 text-xs font-bold text-white">ابدأ الإنشاء</a></div> : videos.slice(0, 3).map((video) => <div key={video.id} className="flex items-center gap-3 rounded-xl border border-slate-100 p-3"><div className={`h-12 w-16 shrink-0 rounded-lg bg-gradient-to-br ${video.color} flex items-center justify-center text-xl text-white`}>▶</div><div className="min-w-0 flex-1"><p className="truncate text-sm font-bold">{video.title}</p><p className="mt-1 text-xs text-slate-400">{video.category} · {video.date}</p></div><Status value={video.status} /></div>)}</div>
                </div>
                <div className="rounded-2xl border border-slate-100 bg-white p-5 sm:p-6"><h2 className="font-black">حساباتك الاجتماعية</h2><p className="mt-1 text-xs text-slate-400">تابع حالة الاتصال بحساباتك الاجتماعية</p><div className="mt-5 space-y-4">{platforms.map(p => <div key={p.name} className="flex items-center gap-3"><span className={`flex h-10 w-10 items-center justify-center rounded-xl text-lg font-black ${p.tone}`}>{p.icon}</span><div className="flex-1"><p className="text-sm font-bold">{p.name}</p><p className="text-[11px] text-slate-400">{p.subtitle}</p></div><span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${(p.name === "YouTube" && connections.youtube) || ((p.name === "Facebook" && connections.meta) || (p.name === "Instagram" && connections.instagram)) ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>{p.name === "YouTube" && connections.youtube ? "متصل" : (p.name === "Facebook" || p.name === "Instagram") && connections.meta ? "متصل" : p.name === "TikTok" ? "إدارة الحساب" : "غير متصل"}</span></div>)}</div><button onClick={() => setActive("accounts")} className="dashboard-btn mt-6 w-full rounded-xl border border-forest/15 py-3 text-xs font-bold text-forest hover:bg-mint">إدارة الحسابات</button></div>
              </div>
              <div className="mt-6 rounded-2xl border border-slate-100 bg-white p-5 sm:p-6"><div className="flex items-center justify-between"><div><h2 className="font-black">مواعيد النشر القادمة</h2><p className="mt-1 text-xs text-slate-400">نظرة على خطة النشر الخاصة بك</p></div><button onClick={() => setActive("calendar")} className="text-xs font-bold text-forest">فتح التقويم ←</button></div><div className="mt-5 flex flex-col gap-3 sm:flex-row"><div className="flex flex-1 items-center gap-3 rounded-xl bg-sand p-4"><span className="rounded-lg bg-white px-3 py-2 text-center text-xs font-black text-forest">18:00</span><div><p className="text-sm font-bold">آيات من سورة مريم</p><p className="text-xs text-slate-400">اليوم · معاينة</p></div></div><div className="flex flex-1 items-center gap-3 rounded-xl bg-sand p-4"><span className="rounded-lg bg-white px-3 py-2 text-center text-xs font-black text-forest">—</span><div><p className="text-sm font-bold">سورة طه — الآية 135</p><p className="text-xs text-slate-400">مسودة · دون موعد</p></div></div></div></div>
            </div>}
            

            {active === "library" && <div key={active} className="animate-section-enter">
              <SectionTitle eyebrow="إدارة الملفات" title="مكتبة المحتوى" description="نظّم المقاطع والمسودات والوصف قبل تجهيزها للنشر." action={<a href="/dashboard/library" className="rounded-xl bg-forest px-5 py-3 text-sm font-bold text-white">فتح المكتبة الفعلية</a>} />
              <div className="mb-5 flex flex-col gap-3 sm:flex-row"><input value={query} onChange={e => setQuery(e.target.value)} placeholder="ابحث عن مقطع..." className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-forest" /><select className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600"><option>كل الحالات</option><option>منشور</option><option>مجدول</option><option>مسودة</option></select></div>
              <div className="overflow-hidden rounded-2xl border border-slate-100 bg-white"><div className="hidden grid-cols-[minmax(0,2fr)_1fr_1fr_1fr] gap-4 border-b border-slate-100 bg-slate-50/70 px-5 py-4 text-xs font-bold text-slate-400 sm:grid"><span>المحتوى</span><span>التصنيف</span><span>الحالة</span><span>التاريخ</span></div>{filteredVideos.map(video => <div key={video.id} className="grid gap-3 border-b border-slate-50 p-4 last:border-0 sm:grid-cols-[minmax(0,2fr)_1fr_1fr_1fr] sm:items-center sm:gap-4 sm:px-5"><div className="flex min-w-0 items-center gap-3"><div className={`flex h-12 w-16 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br text-white ${video.color}`}>▶</div><p className="truncate text-sm font-bold">{video.title}</p></div><span className="text-xs text-slate-500">{video.category}</span><div><Status value={video.status} /></div><span className="text-xs text-slate-500">{video.date}</span></div>)}{filteredVideos.length === 0 && <p className="p-8 text-center text-sm text-slate-400">لا توجد نتائج مطابقة.</p>}</div>
              {showUpload && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4"><div className="animate-modal w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"><div className="flex items-center justify-between"><h2 className="text-lg font-black">إضافة محتوى تجريبي</h2><button onClick={() => setShowUpload(false)} className="text-xl text-slate-400">×</button></div><p className="mt-2 text-sm leading-6 text-slate-500">اختر ملفاً لإظهار اسمه في مكتبة المعاينة. لن يتم رفع الملف أو تخزينه.</p><input type="file" accept="video/*,audio/*,image/*" onChange={e => setSelectedFile(e.target.files?.[0]?.name ?? "")} className="mt-5 block w-full rounded-xl border border-dashed border-slate-300 p-4 text-xs" /><div className="mt-5 flex gap-3"><button onClick={addDraft} className="flex-1 rounded-xl bg-forest py-3 text-sm font-bold text-white">إضافة للمعاينة</button><button onClick={() => setShowUpload(false)} className="rounded-xl bg-slate-100 px-5 py-3 text-sm font-bold text-slate-600">إلغاء</button></div></div></div>}
            </div>}
            

            {active === "calendar" && <div key={active} className="animate-section-enter">
              <SectionTitle eyebrow="التخطيط" title="جدولة النشر" description="رتّب خطة النشر وتابع المواعيد المقترحة عبر الأسبوع." action={<span className="rounded-full bg-amber-50 px-4 py-2 text-xs font-bold text-amber-700">تقويم تجريبي</span>} />
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-white p-4"><div><p className="font-black">ديسمبر 2026</p><p className="mt-1 text-xs text-slate-400">عرض أسبوعي توضيحي</p></div><div className="flex gap-2"><button className="rounded-lg border border-slate-200 px-3 py-2 text-sm">→</button><button className="rounded-lg border border-slate-200 px-3 py-2 text-sm">اليوم</button><button className="rounded-lg border border-slate-200 px-3 py-2 text-sm">←</button></div></div>
              <div className="overflow-x-auto rounded-2xl border border-slate-100 bg-white"><div className="grid min-w-[680px] grid-cols-7"><div className="col-span-7 grid grid-cols-7 border-b border-slate-100 bg-slate-50 text-center text-xs font-bold text-slate-500">{["الأحد","الإثنين","الثلاثاء","الأربعاء","الخميس","الجمعة","السبت"].map(d => <div key={d} className="py-4">{d}</div>)}</div>{Array.from({length: 35}, (_, i) => <div key={i} className="min-h-28 border-b border-l border-slate-100 p-2"><span className={`text-xs ${i === 19 ? "flex h-6 w-6 items-center justify-center rounded-full bg-forest font-bold text-white" : "text-slate-400"}`}>{i < 4 ? 27 + i : i - 3}</span>{false && <div className="mt-2 rounded-lg bg-blue-50 p-2 text-[10px] font-bold leading-5 text-blue-700">18:00<br/>آيات من سورة مريم</div>}{false && <div className="mt-2 rounded-lg bg-emerald-50 p-2 text-[10px] font-bold leading-5 text-emerald-700">10:00<br/>مقطع تجريبي</div>}</div>)}</div></div>
              <p className="mt-4 text-xs leading-6 text-slate-400">الأحداث الظاهرة أمثلة توضيحية فقط. لا توجد مهام نشر مجدولة في الخلفية.</p>
            </div>}
            

            {active === "accounts" && <div key={active} className="animate-section-enter">
              <SectionTitle eyebrow="الاتصال بالمنصات" title="حساباتك الاجتماعية" description="اربط قنواتك من صفحات التفويض الرسمية، وراجع كل فيديو قبل نشره." />
              {statsLoading && <p className="mb-4 text-xs text-slate-400">جارٍ تحميل بيانات الحسابات من المنصات...</p>}
              {statsError && <p role="status" className="mb-4 rounded-xl bg-amber-50 px-4 py-3 text-xs leading-6 text-amber-800">{statsError} — حالة الربط المحفوظة لا تتأثر بهذا الخطأ.</p>}
              <div className="grid gap-4 md:grid-cols-2">
                {platforms.map(p => (
                  <div key={p.name} className="dashboard-card rounded-2xl border border-slate-100 bg-white p-6">
                    <div className="flex items-start gap-4">
                      <span className={`flex h-12 w-12 items-center justify-center rounded-2xl text-xl font-black ${p.tone}`}>{p.icon}</span>
                      <div className="flex-1"><h2 className="font-black">{p.name}</h2><p className="mt-1 text-xs text-slate-400">{p.subtitle}</p></div>
                      <span className={`rounded-full px-3 py-1 text-[10px] font-bold ${((p.name === "YouTube" && connections.youtube) || ((p.name === "Facebook" && connections.meta) || (p.name === "Instagram" && connections.instagram))) ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>{p.name === "YouTube" && connections.youtube ? "متصل" : p.name === "Facebook" && connections.meta ? "متصل" : p.name === "Instagram" && connections.instagram ? "متصل" : p.name === "YouTube" || p.name === "Facebook" || p.name === "Instagram" ? "ربط متاح" : p.name === "TikTok" ? "إدارة متاحة" : "قريباً"}</span>
                    </div>
                    {p.name === "YouTube" && socialStats?.youtube?.connected && <div className="mt-4 rounded-xl bg-slate-50 p-3 text-xs leading-6"><p className="font-bold text-ink">{socialStats.youtube.name || "قناة YouTube"}</p><p className="text-slate-500">المشتركون: {socialStats.youtube.subscribers == null ? "مخفي" : Number(socialStats.youtube.subscribers).toLocaleString("ar")} · المشاهدات: {Number(socialStats.youtube.views || 0).toLocaleString("ar")} · الفيديوهات: {Number(socialStats.youtube.videos || 0).toLocaleString("ar")}</p></div>}
                    {p.name === "Facebook" && socialStats?.facebook?.connected && <div className="mt-4 rounded-xl bg-slate-50 p-3 text-xs leading-6"><p className="font-bold text-ink">{socialStats.facebook.name || "صفحة Facebook"}</p><p className="text-slate-500">المتابعون: {socialStats.facebook.followers == null ? "غير متاح" : Number(socialStats.facebook.followers).toLocaleString("ar")}</p></div>}
                    {p.name === "Instagram" && socialStats?.instagram?.connected && <div className="mt-4 rounded-xl bg-slate-50 p-3 text-xs leading-6"><p className="font-bold text-ink">@{socialStats.instagram.name || "Instagram"}</p><p className="text-slate-500">المتابعون: {Number(socialStats.instagram.followers || 0).toLocaleString("ar")} · المنشورات: {Number(socialStats.instagram.posts || 0).toLocaleString("ar")}</p></div>}
                    <p className="mt-5 text-sm leading-7 text-slate-500">
                      {p.name === "YouTube" ? "اربط قناتك عبر Google، واختر فيديو من مكتبتك ثم وافق على رفعه يدوياً." : p.name === "TikTok" ? "إدارة ربط TikTok والنشر المباشر مع تأكيد مستقل لكل فيديو." : p.name === "Facebook" ? "اربط صفحة Facebook عبر Meta OAuth. يشمل التفويض أيضاً صلاحيات حساب Instagram الاحترافي المرتبط بالصفحة." : "اربط حساب Instagram الاحترافي مباشرة عبر تسجيل الدخول الموحد من Meta، دون اشتراط ربط صفحة Facebook."}
                    </p>
                    {p.name === "YouTube" ? (
                      <a href="/dashboard/youtube" className="mt-4 block w-full rounded-xl bg-forest py-3 text-center text-xs font-bold text-white hover:bg-[#12563c]">{connections.youtube ? "إدارة قناة YouTube المتصلة" : "ربط وإدارة قناة YouTube"}</a>
                    ) : p.name === "TikTok" ? (
                      <a href="/tiktok" className="mt-4 block w-full rounded-xl border border-forest/20 py-3 text-center text-xs font-bold text-forest hover:bg-mint">إدارة TikTok</a>
                    ) : p.name === "Instagram" ? (
                      <a href="/connect/instagram" className="mt-4 block w-full rounded-xl bg-forest py-3 text-center text-xs font-bold text-white hover:bg-[#12563c]">{connections.instagram ? "إعادة ربط Instagram" : "ربط Instagram عبر Unified Login"}</a>
                    ) : p.name === "Facebook" ? (
                      <a href={connections.meta ? "/dashboard/meta" : "/connect/meta"} className="mt-4 block w-full rounded-xl bg-forest py-3 text-center text-xs font-bold text-white hover:bg-[#12563c]">{connections.meta ? "إدارة صفحة Facebook المتصلة" : "ربط Facebook عبر Meta"}</a>
                    ) : (
                      <button onClick={() => setNotice(`ربط ${p.name} غير متاح بعد؛ سيُفعّل بعد إعداد OAuth واختبار صلاحيات النشر.`)} className="mt-4 w-full rounded-xl border border-slate-200 py-3 text-xs font-bold text-slate-400">قريباً</button>
                    )}
                  </div>
                ))}
              </div>
            </div>}
            
            
            {active === "analytics" && <div key={active} className="animate-section-enter">
              <SectionTitle eyebrow="الأداء" title="تحليلات المحتوى" description="ستعرض هذه المساحة أداء منشوراتك بعد ربط المنصات واستيراد الإحصاءات." />
              <div className="grid gap-4 sm:grid-cols-3">
                {[{label:"مشاهدات YouTube",value:socialStats?.youtube?.connected ? Number(socialStats.youtube.views || 0).toLocaleString("ar") : "—",note:socialStats?.youtube?.connected ? "إجمالي مشاهدات القناة" : "لا توجد قناة متصلة"},{label:"متابعو Instagram",value:socialStats?.instagram?.connected ? Number(socialStats.instagram.followers || 0).toLocaleString("ar") : "—",note:socialStats?.instagram?.connected ? "عدد المتابعين الحالي" : "لا يوجد حساب متصل"},{label:"متابعو Facebook",value:socialStats?.facebook?.connected ? Number(socialStats.facebook.followers || 0).toLocaleString("ar") : "—",note:socialStats?.facebook?.connected ? "متابعو الصفحة" : "لا توجد صفحة متصلة"}].map((stat) => <div key={stat.label} className="dashboard-card rounded-2xl border border-slate-100 bg-white p-5"><p className="text-sm text-slate-500">{stat.label}</p><p className="mt-4 text-3xl font-black tabular-nums">{statsLoading ? "…" : stat.value}</p><p className="mt-2 text-xs text-slate-400">{stat.note}</p></div>)}
              </div>
              <p className="mt-3 text-xs text-slate-400">آخر تحديث: {socialStats?.updatedAt ? new Date(socialStats.updatedAt).toLocaleString("ar") : "لم تُحمّل البيانات بعد"}</p>
              <div className="mt-6 rounded-2xl border border-slate-100 bg-white p-8 text-center"><div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-mint text-2xl text-forest">▥</div><h2 className="mt-5 text-lg font-black">ستظهر إحصاءاتك هنا</h2><p className="mx-auto mt-2 max-w-md text-sm leading-7 text-slate-500">بعد ربط الحسابات ومنح أذونات التحليلات، سنعرض مقارنة الأداء واتجاهات المشاهدة والتفاعل دون اختلاق بيانات.</p></div>
            </div>}
            

            {active === "settings" && <div key={active} className="animate-section-enter">
              <SectionTitle eyebrow="تفضيلات الحساب" title="إعدادات الاستوديو" description="تُحفظ هذه التفضيلات في حسابك، ويمكن تعديلها لاحقاً." />
              <form onSubmit={saveSettings} className="max-w-3xl space-y-5 rounded-2xl border border-slate-100 bg-white p-5 sm:p-7">
                <div><label className="block text-sm font-bold">اسم مساحة العمل</label><input value={settings.display_name} onChange={e => setSettings(s => ({ ...s, display_name: e.target.value }))} maxLength={60} placeholder={accountName} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-forest" /></div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div><label className="block text-sm font-bold">لغة الواجهة</label><select value={settings.locale} onChange={e => setSettings(s => ({ ...s, locale: e.target.value }))} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm"><option value="ar">العربية</option><option value="fr">Français</option><option value="en">English</option></select></div>
                  <div><label className="block text-sm font-bold">المنطقة الزمنية</label><input value={settings.timezone} onChange={e => setSettings(s => ({ ...s, timezone: e.target.value }))} maxLength={64} required className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-forest" /></div>
                </div>
                <div><label className="block text-sm font-bold">القارئ الافتراضي (اختياري)</label><input value={settings.default_reciter} onChange={e => setSettings(s => ({ ...s, default_reciter: e.target.value }))} maxLength={120} placeholder="اختره لاحقاً من قائمة القراء" className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-forest" /></div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div><label className="block text-sm font-bold">النمط البصري الافتراضي</label><select value={settings.default_style} onChange={e => setSettings(s => ({ ...s, default_style: e.target.value }))} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm">{[["midnight","ليلي"],["green","أخضر"],["royal","ملكي"],["ocean","محيطي"],["sand","رملي"],["slate","رمادي"],["burgundy","عنابي"],["ivory","عاجي"],["obsidian","أسود"],["plum","برقوقي"]].map(([value,label]) => <option key={value} value={value}>{label}</option>)}</select></div>
                  <div><label className="block text-sm font-bold">أبعاد الفيديو الافتراضية</label><select value={settings.default_aspect_ratio} onChange={e => setSettings(s => ({ ...s, default_aspect_ratio: e.target.value }))} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm"><option value="9:16">عمودي 9:16</option><option value="1:1">مربع 1:1</option><option value="16:9">أفقي 16:9</option></select></div>
                </div>
                <div className="flex flex-col justify-between gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center"><p className="text-xs leading-6 text-slate-400">لا يتم تفعيل النشر التلقائي أو جدولة النشر من هذه الإعدادات.</p><button disabled={savingSettings} className="dashboard-btn rounded-xl bg-forest px-6 py-3 text-sm font-bold text-white disabled:opacity-50">{savingSettings ? "جارٍ الحفظ..." : "حفظ الإعدادات"}</button></div>
              </form>
            </div>}
            
            <footer className="dashboard-footer mt-10 border-t border-slate-200/70 pt-5 text-center text-[11px] text-slate-400">نسمات ستوديو · مساحة عملك لصناعة المحتوى القرآني</footer>
          </div>
        </section>
      </div>
    </main>
  );
}
