const platforms = [
  { name: "YouTube", detail: "إدارة وجدولة محتوى قناتك", mark: "▶", tone: "bg-red-50 text-red-600" },
  { name: "Instagram", detail: "الريلز والمنشورات", mark: "◎", tone: "bg-pink-50 text-pink-600" },
  { name: "Facebook", detail: "صفحاتك ومقاطعك", mark: "f", tone: "bg-blue-50 text-blue-600" },
  { name: "TikTok", detail: "مقاطع قصيرة لجمهورك", mark: "♪", tone: "bg-slate-100 text-slate-900" },
];

const features = [
  { number: "01", title: "مساحة موحّدة", text: "اجمع حساباتك ومحتواك في لوحة واحدة واضحة." },
  { number: "02", title: "تنظيم وجدولة", text: "خطّط لمواعيد النشر وتابع حالة كل مقطع." },
  { number: "03", title: "متابعة شفافة", text: "اعرف ما نُشر وما ينتظر وما يحتاج إلى مراجعة." },
];

function BrandMark() {
  return (
    <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-forest text-xl text-white shadow-soft" aria-hidden="true">
      ن
    </div>
  );
}

export default function Home() {
  return (
    <main className="min-h-screen overflow-hidden">
      <header className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
        <a href="#" className="flex items-center gap-3">
          <BrandMark />
          <span className="text-lg font-black tracking-tight">نسمات <span className="font-medium text-forest">للنشر</span></span>
        </a>
        <nav className="hidden items-center gap-8 text-sm font-semibold text-slate-600 md:flex">
          <a href="#features" className="transition hover:text-forest">المميزات</a>
          <a href="#platforms" className="transition hover:text-forest">المنصات</a>
          <a href="#about" className="transition hover:text-forest">عن المشروع</a>
          <a href="/dashboard" className="transition hover:text-forest">لوحة التحكم التجريبية</a>
        </nav>
        <a href="/privacy" className="rounded-full border border-forest/15 bg-white px-5 py-2.5 text-sm font-bold text-forest transition hover:bg-mint">\n          الخصوصية\n        </a>
      </header>

      <section className="relative mx-auto grid max-w-7xl items-center gap-14 px-5 pb-20 pt-14 sm:px-8 md:grid-cols-2 md:pb-28 md:pt-20">
        <div className="absolute -right-28 top-0 -z-10 h-80 w-80 rounded-full bg-emerald-100/60 blur-3xl" />
        <div>
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-forest/10 bg-white px-4 py-2 text-xs font-bold text-forest shadow-sm">
            <span className="h-2 w-2 rounded-full bg-forest" />
            مساحة واحدة لصُنّاع المحتوى القرآني
          </div>
          <h1 className="max-w-2xl text-4xl font-black leading-[1.35] tracking-tight text-ink sm:text-5xl lg:text-6xl">
            انشر الخير،
            <span className="block text-forest">ودع التنظيم علينا.</span>
          </h1>
          <p className="mt-6 max-w-xl text-base leading-8 text-slate-600 sm:text-lg">
            منصة تساعد أصحاب قنوات القرآن الكريم على تنظيم مقاطعهم، وإعداد منشوراتهم، ومتابعة النشر عبر منصات التواصل من مكان واحد.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-3">
            <a href="#features" className="rounded-full bg-forest px-7 py-3.5 text-sm font-bold text-white shadow-soft transition hover:-translate-y-0.5 hover:bg-[#12563c]">
              اكتشف المنصة
            </a>
            <a href="/dashboard" className="rounded-full border border-slate-200 bg-white px-7 py-3.5 text-sm font-bold text-slate-700 transition hover:border-forest/30 hover:text-forest">
              جرّب لوحة التحكم
            </a>
          </div>
          <p className="mt-5 text-xs leading-6 text-slate-400">المشروع في مرحلة التأسيس — ربط الحسابات والنشر سيُتاحان بعد استكمال التطوير والموافقات اللازمة.</p>
        </div>

        <div className="relative mx-auto w-full max-w-lg">
          <div className="absolute -inset-5 rounded-[2.5rem] bg-gradient-to-br from-emerald-100 to-transparent blur-xl" />
          <div className="relative rounded-[2rem] border border-white bg-white p-5 shadow-soft sm:p-7">
            <div className="flex items-center justify-between border-b border-slate-100 pb-5">
              <div>
                <p className="text-xs font-semibold text-slate-400">مساحة العمل</p>
                <h2 className="mt-1 text-lg font-black">لوحة المحتوى</h2>
              </div>
              <span className="rounded-full bg-mint px-3 py-1.5 text-xs font-bold text-forest">نظرة تجريبية</span>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-sand p-4">
                <p className="text-xs text-slate-500">المقاطع</p>
                <p className="mt-2 text-3xl font-black text-ink">—</p>
                <p className="mt-1 text-xs text-slate-400">ستظهر مكتبتك هنا</p>
              </div>
              <div className="rounded-2xl bg-mint p-4">
                <p className="text-xs text-forest/70">المواعيد القادمة</p>
                <p className="mt-2 text-3xl font-black text-forest">—</p>
                <p className="mt-1 text-xs text-forest/60">تقويم النشر</p>
              </div>
            </div>
            <div className="mt-5 rounded-2xl border border-slate-100 p-4">
              <div className="mb-4 flex items-center justify-between">
                <p className="text-sm font-bold">قنوات النشر</p>
                <span className="text-xs text-slate-400">قريباً</span>
              </div>
              <div className="space-y-3">
                {platforms.map((platform) => (
                  <div key={platform.name} className="flex items-center gap-3">
                    <span className={`flex h-9 w-9 items-center justify-center rounded-xl text-lg font-black ${platform.tone}`}>{platform.mark}</span>
                    <div className="flex-1">
                      <p className="text-sm font-bold">{platform.name}</p>
                      <p className="text-xs text-slate-400">{platform.detail}</p>
                    </div>
                    <span className="rounded-full bg-slate-50 px-2.5 py-1 text-[10px] font-bold text-slate-400">غير مربوط</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <div className="absolute -bottom-5 -left-4 rounded-2xl border border-white bg-white px-4 py-3 shadow-soft sm:-left-8">
            <p className="text-xs font-bold text-forest">بإذن الله، خطوة بخطوة</p>
            <p className="mt-1 text-[11px] text-slate-400">منصة تخدم صُنّاع القرآن</p>
          </div>
        </div>
      </section>

      <section id="platforms" className="border-y border-slate-100 bg-white/70 py-12">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <p className="text-center text-xs font-bold tracking-wide text-slate-400">وجهتنا هي جمع أدوات النشر في مكان واحد</p>
          <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {platforms.map((platform) => (
              <div key={platform.name} className="flex items-center justify-center gap-3 rounded-2xl border border-slate-100 bg-white px-3 py-4">
                <span className={`flex h-9 w-9 items-center justify-center rounded-xl text-lg font-black ${platform.tone}`}>{platform.mark}</span>
                <span className="text-sm font-bold">{platform.name}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="features" className="mx-auto max-w-7xl px-5 py-20 sm:px-8 md:py-28">
        <div className="max-w-2xl">
          <p className="text-sm font-bold text-forest">ببساطة ووضوح</p>
          <h2 className="mt-3 text-3xl font-black leading-tight sm:text-4xl">كل ما تحتاجه لإدارة محتواك القرآني.</h2>
          <p className="mt-4 leading-8 text-slate-500">نبني تجربة عملية تساعدك على التركيز في المحتوى، مع إبقاء إدارة النشر مرتبة وواضحة.</p>
        </div>
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {features.map((feature) => (
            <article key={feature.number} className="rounded-3xl border border-slate-100 bg-white p-7 shadow-sm transition hover:-translate-y-1 hover:shadow-soft">
              <span className="text-sm font-black text-forest/50">{feature.number}</span>
              <h3 className="mt-8 text-xl font-black">{feature.title}</h3>
              <p className="mt-3 leading-7 text-slate-500">{feature.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="about" className="mx-5 mb-12 rounded-[2rem] bg-[#173d2d] px-6 py-14 text-center text-white sm:mx-8 sm:px-10 md:py-20">
        <p className="text-sm font-bold text-emerald-200">Nasamat Quran Publisher</p>
        <h2 className="mx-auto mt-4 max-w-2xl text-3xl font-black leading-tight sm:text-4xl">لنجعل نشر المحتوى النافع أكثر سهولة وتنظيماً.</h2>
        <p className="mx-auto mt-5 max-w-xl text-sm leading-8 text-emerald-50/75">نعمل على بناء منصة موثوقة تحترم خصوصية أصحاب القنوات وشروط كل منصة اجتماعية.</p>
      </section>

      <footer className="mx-auto flex max-w-7xl flex-col gap-3 px-5 pb-8 text-center text-xs text-slate-400 sm:px-8 md:flex-row md:items-center md:justify-between">\n        <span>© {new Date().getFullYear()} نسمات للنشر.</span>\n        <nav className="flex justify-center gap-5">\n          <a href="/terms" className="hover:text-forest">شروط الاستخدام</a>\n          <a href="/privacy" className="hover:text-forest">سياسة الخصوصية</a>\n        </nav>\n        <span>مشروع قيد التطوير — لا توجد حالياً خدمة نشر فعّالة.</span>\n      </footer>
    </main>
  );
}
