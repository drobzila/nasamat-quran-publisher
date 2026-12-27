"use client";

import { useEffect } from "react";

export default function OwnerLoginPage() {
  useEffect(() => {
    window.location.replace("/login");
  }, []);
  return <main dir="rtl" className="flex min-h-screen items-center justify-center bg-[#f6f8f5] text-sm text-slate-500">جارٍ تحويلك إلى صفحة تسجيل الدخول الموحدة…</main>;
}
