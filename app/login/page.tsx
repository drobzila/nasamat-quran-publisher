"use client";

import { useEffect, useState } from "react";

export default function LoginPage() {
  const [error, setError] = useState("");
  useEffect(() => {
    setError(new URLSearchParams(window.location.search).get("error") || "");
  }, []);

  return (
    <main dir="rtl" className="flex min-h-screen items-center justify-center bg-[#f6f8f5] px-4 py-10 text-slate-900">
      <section className="w-full max-w-md rounded-3xl border border-slate-100 bg-white p-7 shadow-sm sm:p-9">
        <a href="/" className="text-sm font-black text-emerald-800">نسمات ستوديو</a>
        <h1 className="mt-7 text-2xl font-black">تسجيل الدخول</h1>
        <p className="mt-2 text-sm leading-7 text-slate-500">ادخل باسم المستخدم وكلمة المرور. سيتم توجيه مسؤول المنصة تلقائياً إلى لوحة الإدارة.</p>
        {error && <p role="alert" className="mt-5 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">{error === "1" ? "اسم المستخدم أو كلمة المرور غير صحيحين." : "تعذر إتمام العملية. تحقق من البيانات وحاول مجدداً."}</p>}
        <form action="/api/studio/auth/login" method="post" className="mt-7 space-y-4">
          <label className="block text-sm font-bold">اسم المستخدم
            <input name="username" required minLength={3} maxLength={30} autoComplete="username" className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-emerald-700" />
          </label>
          <label className="block text-sm font-bold">كلمة المرور
            <input name="password" type="password" required minLength={10} maxLength={128} autoComplete="current-password" className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-emerald-700" />
          </label>
          <button className="w-full rounded-xl bg-emerald-800 px-5 py-3.5 text-sm font-bold text-white hover:bg-emerald-900">دخول</button>
        </form>
        <p className="mt-6 text-center text-sm text-slate-500">ليس لديك حساب؟ <a href="/register" className="font-bold text-emerald-800">أنشئ حساباً مجانياً</a></p>
        <p className="mt-5 text-center text-xs text-slate-400">تسجيل الحسابات متاح مجاناً. لا نطلب كلمات مرور حسابات التواصل الاجتماعي.</p>
      </section>
    </main>
  );
}
