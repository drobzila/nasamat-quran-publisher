"use client";

import { useEffect, useState } from "react";

export default function RegisterPage() {
  const [error, setError] = useState("");
  useEffect(() => {
    setError(new URLSearchParams(window.location.search).get("error") || "");
  }, []);

  return (
    <main dir="rtl" className="flex min-h-screen items-center justify-center bg-[#f6f8f5] px-4 py-10 text-slate-900">
      <section className="w-full max-w-md rounded-3xl border border-slate-100 bg-white p-7 shadow-sm sm:p-9">
        <a href="/" className="text-sm font-black text-emerald-800">نسمات ستوديو</a>
        <h1 className="mt-7 text-2xl font-black">إنشاء حساب مجاني</h1>
        <p className="mt-2 text-sm leading-7 text-slate-500">أنشئ مساحة عمل مستقلة باسم مستخدم وكلمة مرور.</p>
        {error && <p role="alert" className="mt-5 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">{error === "exists" ? "اسم المستخدم مستخدم بالفعل. اختر اسماً آخر." : "تحقق من اسم المستخدم وكلمة المرور: الاسم 3–30 حرفاً، وكلمة المرور 10 أحرف على الأقل."}</p>}
        <form action="/api/studio/auth/register" method="post" className="mt-7 space-y-4">
          <label className="block text-sm font-bold">اسم المستخدم
            <input name="username" required minLength={3} maxLength={30} autoComplete="username" className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-emerald-700" />
            <span className="mt-1 block text-xs font-normal text-slate-400">3 إلى 30 حرفاً أو رقماً؛ العربية واللاتينية مقبولتان.</span>
          </label>
          <label className="block text-sm font-bold">كلمة المرور
            <input name="password" type="password" required minLength={10} maxLength={128} autoComplete="new-password" className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-emerald-700" />
            <span className="mt-1 block text-xs font-normal text-slate-400">10 أحرف على الأقل. استخدم كلمة مرور فريدة لا تستعملها في حسابات أخرى.</span>
          </label>
          <button className="w-full rounded-xl bg-emerald-800 px-5 py-3.5 text-sm font-bold text-white hover:bg-emerald-900">إنشاء الحساب</button>
        </form>
        <p className="mt-6 text-center text-sm text-slate-500">لديك حساب؟ <a href="/login" className="font-bold text-emerald-800">تسجيل الدخول</a></p>
      </section>
    </main>
  );
}
