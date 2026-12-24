# ربط YouTube والنشر من المتصفح — نسمات

## ما الذي أصبح متاحاً في الكود؟

- بدء تفويض Google من صفحة نسمات: `/connect/youtube`.
- استقبال OAuth callback عبر Pages على النطاق نفسه.
- ربط القناة بحساب Studio الحالي؛ لا يعتمد الربط على Telegram.
- تخزين رموز Google مشفّرة في خدمة الحسابات `nasamat-quran-stats`.
- اختيار فيديو جاهز من مكتبة Studio وإرساله إلى YouTube بعد موافقة المستخدم.
- الخصوصية الافتراضية للفيديو `private`. لا توجد جدولة أو عملية نشر تلقائي.

## إعداد Google Cloud (مرة واحدة)

1. افتح Google Cloud Console واختر مشروع Google OAuth المستخدم حالياً في تكامل YouTube.
2. تأكد من تفعيل **YouTube Data API v3**.
3. في OAuth consent screen، أضف نطاقي الصلاحيات:
   - `https://www.googleapis.com/auth/youtube.readonly`
   - `https://www.googleapis.com/auth/youtube.upload`
4. إذا كان التطبيق في وضع Testing، أضف حساب Google الذي سيختبر الربط ضمن Test users.
5. في OAuth Client من نوع Web application، أضف عنوان العودة التالي حرفياً ضمن Authorized redirect URIs:

   `https://nasamat-quran-publisher.pages.dev/oauth/youtube/callback`

لا تضع Google Client Secret في الواجهة أو GitHub أو المحادثة.

## إعداد Cloudflare Worker

في إعدادات Worker `nasamat-quran-stats` → Settings → Variables and Secrets، تحقق من وجود المتغيرات التالية:

- `GOOGLE_CLIENT_ID` — Client ID الموجود.
- `GOOGLE_CLIENT_SECRET` — Client Secret الموجود، كـ Secret.
- `GOOGLE_REDIRECT_URI` — يجب أن يساوي عنوان Pages أعلاه حرفياً.
- `TOKEN_ENCRYPTION_KEY` — مفتاح التشفير الحالي؛ لا تستبدله ولا تنشئ مفتاحاً جديداً أثناء وجود رموز مشفّرة محفوظة.

لا تحذف متغيرات OAuth الحالية ولا تغيّر قاعدة D1 أو مخزن R2.

## الاستخدام

1. افتح `https://nasamat-quran-publisher.pages.dev` وسجّل الدخول.
2. افتح لوحة التحكم → الحسابات الاجتماعية → ربط وإدارة قناة YouTube.
3. اضغط «ربط حساب YouTube عبر Google»، واختر القناة الصحيحة ووافق على الصلاحيات.
4. بعد العودة إلى نسمات، اختر فيديو جاهزاً من المكتبة.
5. راجع العنوان والوصف والخصوصية، ثم فعّل مربع الموافقة واضغط «موافقة ورفع الفيديو الآن».

كل عملية نشر تتطلب موافقة مستقلة. لا يتم النشر بمجرد إنشاء الفيديو أو حفظه في المكتبة.

## حدود وملاحظات

- النشر يستخدم فيديوهات MP4 الجاهزة في مكتبة Studio، حتى 200 ميغابايت.
- الخصوصية الافتراضية خاصة. قد تفرض Google/YouTube قيوداً إضافية على المشاريع التي لم تستكمل مراجعة OAuth.
- لا توجد جدولة YouTube أو إعادة نشر تلقائية في هذه المرحلة.
- لا ترسل Client Secret أو رموز الوصول/التجديد إلى أي شخص أو تضعها في ملفات الواجهة.
