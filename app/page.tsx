const platforms = [
  { name: "YouTube", detail: "مقاطع Shorts ومحتوى قناتك", mark: "▶", className: "platform-youtube" },
  { name: "Instagram", detail: "Reels ومقاطعك العمودية", mark: "◎", className: "platform-instagram" },
  { name: "Facebook", detail: "صفحاتك ومكتبة الفيديو", mark: "f", className: "platform-facebook" },
  { name: "TikTok", detail: "الفيديوهات القصيرة", mark: "♪", className: "platform-tiktok" },
];

const features = [
  { number: "01", icon: "✦", title: "إنشاء الفيديو القرآني", text: "اختر السورة والآيات والقارئ، ثم حدد النمط البصري والزخرفة لإنتاج فيديو عمودي." },
  { number: "02", icon: "▤", title: "مكتبة خاصة بمحتواك", text: "احتفظ بالفيديوهات التي أنشأتها، عاينها، وتابع سجل مهام الإنشاء ونزّل ملفاتك." },
  { number: "03", icon: "◈", title: "مساحة عمل موحّدة", text: "واجهة عربية تجمع أدوات الاستوديو وإعدادات الحساب، مع قابلية التوسع تدريجياً." },
];

const steps = [
  { number: "١", title: "اختر الآيات", text: "حدد السورة ونطاق الآيات التي تريد تحويلها إلى مقطع." },
  { number: "٢", title: "نسّق التلاوة", text: "اختر القارئ والنمط البصري والزخرفة المناسبة." },
  { number: "٣", title: "أنشئ واحفظ", text: "تابع حالة المعالجة، ثم عاين الفيديو واحفظه في مكتبتك." },
];

function BrandMark() {
  return (
    <span className="nasamat-mark" aria-hidden="true">
      <svg viewBox="0 0 32 32" fill="none">
        <path d="M18.1 3.2a12.4 12.4 0 1 0 10.7 18.4A10.1 10.1 0 0 1 18.1 3.2Z" fill="currentColor" />
        <path d="m24.9 3.3.9 2.4 2.4.9-2.4.9-.9 2.4-.9-2.4-2.4-.9 2.4-.9.9-2.4Z" fill="currentColor" />
      </svg>
    </span>
  );
}

function ArrowIcon() {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-5 w-5"><path d="M5 12h14m-6-6 6 6-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

export default function Home() {
  return (
    <main className="nasamat-home">
      <header className="nasamat-header">
        <div className="nasamat-container nav-inner">
          <a href="/" className="brand-lockup" aria-label="نسمات، الصفحة الرئيسية">
            <BrandMark />
            <span><strong>نسمات</strong><small>لصُنّاع المحتوى القرآني</small></span>
          </a>
          <nav className="desktop-nav" aria-label="التنقل الرئيسي">
            <a href="#features">المميزات</a>
            <a href="#how-it-works">كيف تعمل</a>
            <a href="#platforms">المنصات</a>
            <a href="/privacy">الخصوصية</a>
          </nav>
          <div className="nav-actions">
            <a className="nav-login" href="/login">تسجيل الدخول</a>
            <a className="button button-gold button-small" href="/dashboard/create">ابدأ الآن <ArrowIcon /></a>
          </div>
        </div>
      </header>

      <section className="hero-section">
        <div className="hero-glow hero-glow-one" aria-hidden="true" />
        <div className="hero-glow hero-glow-two" aria-hidden="true" />
        <div className="hero-stars" aria-hidden="true" />
        <div className="nasamat-container hero-grid">
          <div className="hero-copy">
            <div className="eyebrow eyebrow-dark"><span className="eyebrow-dot" /> مساحة هادئة لخدمة كتاب الله</div>
            <h1>اصنع محتواك القرآني<br /><span>بجمالٍ يليق برسالته</span></h1>
            <p className="hero-description">من استوديو إنشاء الفيديو إلى مكتبتك الخاصة؛ أدوات تساعدك على إعداد المقاطع القرآنية وتنظيم عملك في مكان واحد.</p>
            <div className="hero-actions">
              <a className="button button-gold" href="/dashboard/create">أنشئ فيديوك الأول <ArrowIcon /></a>
              <a className="button button-glass" href="#how-it-works">تعرّف على طريقة العمل</a>
            </div>
            <div className="hero-note"><span>✧</span> الإنشاء والحفظ أولاً — لا يتم نشر أي فيديو تلقائياً.</div>
          </div>

          <div className="hero-visual" aria-label="تصور بصري لاستوديو نسمات">
            <div className="visual-orbit orbit-one" />
            <div className="visual-orbit orbit-two" />
            <div className="studio-window">
              <div className="studio-topbar"><div className="window-dots"><i /><i /><i /></div><span>نسمات ستوديو</span><span className="window-status"><b /> مساحة العمل</span></div>
              <div className="studio-body">
                <div className="studio-heading"><div><small>مساحة صناعة المحتوى</small><strong>ابدأ مقطعاً جديداً</strong></div><span className="studio-symbol">✦</span></div>
                <div className="studio-preview">
                  <div className="preview-ornament ornament-top">۞</div>
                  <div className="preview-bismillah">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</div>
                  <div className="preview-rule" />
                  <div className="preview-ayah">وَهُوَ مَعَكُمْ أَيْنَ مَا كُنتُمْ</div>
                  <div className="preview-reference">سورة الحديد · الآية ٤</div>
                  <div className="preview-ornament ornament-bottom">۞</div>
                </div>
                <div className="studio-options"><div><small>السورة والآيات</small><strong>اختيار من القرآن الكريم</strong></div><div><small>النمط البصري</small><strong><span className="gold-swatch" /> ليلي هادئ</strong></div></div>
                <div className="studio-progress"><span /><span /><span /></div>
                <div className="studio-footer"><span>فيديو عمودي · 1080 × 1920</span><span className="studio-ready">جاهز للإعداد</span></div>
              </div>
            </div>
            <div className="floating-chip chip-top"><span>✧</span><div><strong>تصاميم متعددة</strong><small>اختر ما يناسب تلاوتك</small></div></div>
            <div className="floating-chip chip-bottom"><span className="chip-play">▶</span><div><strong>معاينة وحفظ</strong><small>محتواك في مكتبتك الخاصة</small></div></div>
          </div>
        </div>
        <div className="hero-bottom-line" />
      </section>

      <section className="platform-strip" id="platforms">
        <div className="nasamat-container">
          <p>مصمم لصُنّاع المحتوى على المنصات الاجتماعية</p>
          <div className="platform-list">
            {platforms.map((platform) => <div className="platform-item" key={platform.name}><span className={`platform-mark ${platform.className}`}>{platform.mark}</span><span><strong>{platform.name}</strong><small>{platform.detail}</small></span></div>)}
          </div>
          <small className="platform-disclaimer">تظهر المنصات هنا كوجهة للمحتوى؛ ربط الحسابات والنشر يخضع لتوفر التكاملات وموافقاتها.</small>
        </div>
      </section>

      <section className="features-section section-space" id="features">
        <div className="nasamat-container">
          <div className="section-heading">
            <span className="section-kicker">أدواتك في مكان واحد</span>
            <h2>من الفكرة إلى فيديو<br /><span>جاهز لمكتبتك</span></h2>
            <p>تجربة عملية وواضحة تساعدك على إعداد المحتوى القرآني دون تعقيد.</p>
          </div>
          <div className="feature-grid">
            {features.map((feature) => <article className="feature-card" key={feature.number}><div className="feature-card-top"><span className="feature-icon">{feature.icon}</span><span className="feature-number">{feature.number}</span></div><h3>{feature.title}</h3><p>{feature.text}</p><span className="feature-decoration" aria-hidden="true">✧</span></article>)}
          </div>
        </div>
      </section>

      <section className="workflow-section section-space" id="how-it-works">
        <div className="nasamat-container workflow-grid">
          <div className="workflow-intro"><span className="section-kicker section-kicker-light">بخطوات بسيطة</span><h2>رحلتك في نسمات<br /><span>واضحة من البداية</span></h2><p>ابدأ من اختيار الآيات، وخصص شكل الفيديو، ثم تابع إنشاءه حتى يظهر في مكتبتك.</p><a href="/dashboard/create" className="text-link">انتقل إلى استوديو الفيديو <ArrowIcon /></a></div>
          <div className="steps-list">{steps.map((step) => <div className="step-item" key={step.number}><span className="step-number">{step.number}</span><div><h3>{step.title}</h3><p>{step.text}</p></div><span className="step-check">✦</span></div>)}</div>
        </div>
      </section>

      <section className="library-promo section-space">
        <div className="nasamat-container library-panel">
          <div className="library-art" aria-hidden="true"><div className="library-art-back">۞</div><div className="library-art-card"><span>نسمات ستوديو</span><strong>مكتبتك<br />القرآنية</strong><i>✧</i></div><div className="library-art-mini">▶</div></div>
          <div className="library-copy"><span className="section-kicker">مساحة تخصّك</span><h2>كل أعمالك في<br /><span>مكتبة واحدة</span></h2><p>ارجع إلى فيديوهاتك المحفوظة، شاهد المعاينة، نزّل الملف، وتابع سجل مهام الإنشاء من حسابك.</p><a href="/dashboard/library" className="button button-green">افتح مكتبة الفيديوهات <ArrowIcon /></a></div>
        </div>
      </section>

      <section className="closing-section">
        <div className="closing-pattern" aria-hidden="true" />
        <div className="nasamat-container closing-content"><span className="closing-star">✧</span><p>نسمات · لصُنّاع المحتوى القرآني</p><h2>اجعل وقتك للمحتوى،<br /><span>ودع الأدوات ترتّب الباقي.</span></h2><a href="/register" className="button button-gold">أنشئ حسابك <ArrowIcon /></a><small>إنشاء الفيديو وحفظه لا يعني نشره تلقائياً.</small></div>
      </section>

      <footer className="nasamat-footer">
        <div className="nasamat-container footer-inner"><a href="/" className="brand-lockup footer-brand"><BrandMark /><span><strong>نسمات</strong><small>لصُنّاع المحتوى القرآني</small></span></a><p>مساحة هادئة لصناعة محتوى قرآني متقن.</p><nav><a href="/privacy">سياسة الخصوصية</a><a href="/terms">شروط الاستخدام</a><a href="/dashboard">لوحة التحكم</a></nav><small>© {new Date().getFullYear()} نسمات للنشر</small></div>
      </footer>
    </main>
  );
}
