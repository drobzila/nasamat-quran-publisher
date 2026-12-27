"use client";

import { useEffect, useState } from "react";

type MetaPage = {
  id: string;
  name: string;
  instagram: { id: string; username: string | null } | null;
};
type RequestRow = {
  user_id: number;
  username: string;
  status: "pending" | "approved" | "rejected";
  created_at: number;
  updated_at: number;
  meta: { pages?: MetaPage[]; error?: string } | null;
  instagram: { accounts?: { id: string; username: string | null }[]; error?: string } | null;
};

export default function OwnerDashboard() {
  const [rows, setRows] = useState<RequestRow[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<number | null>(null);

  async function load() {
    const me = await fetch("/api/owner/me", { credentials: "same-origin", cache: "no-store" });
    if (!me.ok) {
      window.location.href = "/owner/login";
      return;
    }
    const response = await fetch("/api/owner/requests", { credentials: "same-origin", cache: "no-store" });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "تعذر تحميل الطلبات.");
    setRows(data.requests || []);
  }

  useEffect(() => {
    load().catch((e) => setError(e.message || "حدث خطأ")).finally(() => setLoading(false));
  }, []);

  async function decide(user_id: number, status: "approved" | "rejected") {
    setBusy(user_id);
    setError("");
    try {
      const response = await fetch("/api/owner/requests/decision", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ user_id, status }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "تعذر تحديث الطلب.");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "حدث خطأ.");
    } finally {
      setBusy(null);
    }
  }

  async function logout() {
    await fetch("/api/owner/logout", { method: "POST", credentials: "same-origin" });
    window.location.href = "/owner/login";
  }

  const statusLabel = (status: RequestRow["status"]) =>
    status === "pending" ? "قيد المراجعة" : status === "approved" ? "مقبول" : "مرفوض";

  return (
    <main dir="rtl" className="min-h-screen bg-[#f6f8f5] p-4 text-slate-900 sm:p-8">
      <section className="mx-auto max-w-4xl">
        <header className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-bold text-emerald-800">نسمات القرآن</p>
            <h1 className="mt-2 text-2xl font-black">إدارة طلبات ربط الحسابات</h1>
            <p className="mt-2 text-sm text-slate-500">المسؤول: nasamat_owner</p>
          </div>
          <button onClick={logout} className="rounded-xl border bg-white px-4 py-2 text-sm font-bold">تسجيل الخروج</button>
        </header>

        <section className="mt-7 rounded-2xl bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-black">طلبات المستخدمين</h2>
            <button onClick={() => load().catch((e) => setError(e.message))} className="text-sm font-bold text-emerald-800">تحديث</button>
          </div>

          {error && <p role="alert" className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
          {loading ? (
            <p className="py-8 text-sm text-slate-500">جارٍ تحميل الطلبات…</p>
          ) : rows.length === 0 ? (
            <p className="py-8 text-sm text-slate-500">لا توجد طلبات حتى الآن.</p>
          ) : (
            <div className="mt-4 divide-y">
              {rows.map((row) => {
                const pages = row.meta?.pages || [];
                const instagramAccounts = row.instagram?.accounts || [];
                const hasAccountDetails = pages.length > 0 || instagramAccounts.length > 0;
                return (
                  <article key={row.user_id} className="py-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="font-bold">{row.username}</p>
                        <p className="mt-1 text-xs text-slate-500">
                          رقم الحساب: {row.user_id} · الحالة: {statusLabel(row.status)}
                        </p>
                      </div>
                      {row.status === "pending" && (
                        <div className="flex gap-2">
                          <button
                            disabled={busy === row.user_id || !hasAccountDetails}
                            onClick={() => decide(row.user_id, "approved")}
                            title={!hasAccountDetails ? "ينبغي أن يكمل المستخدم تسجيل الدخول إلى Facebook أو Instagram أولاً" : "الموافقة وتفعيل الحسابات"}
                            className="rounded-lg bg-emerald-800 px-4 py-2 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-40"
                          >موافقة وتفعيل</button>
                          <button
                            disabled={busy === row.user_id}
                            onClick={() => decide(row.user_id, "rejected")}
                            className="rounded-lg border border-rose-200 px-4 py-2 text-sm font-bold text-rose-700 disabled:opacity-50"
                          >رفض</button>
                        </div>
                      )}
                    </div>

                    <div className="mt-3 rounded-xl bg-slate-50 p-3">
                      <p className="text-sm font-bold">حسابات Meta التي طلب المستخدم ربطها</p>
                      {row.meta?.error ? (
                        <p className="mt-2 text-sm text-rose-700">{row.meta.error}</p>
                      ) : !hasAccountDetails ? (
                        <p className="mt-2 text-sm text-amber-700">لم يكمل المستخدم تسجيل الدخول أو لم يوافق على صلاحيات Meta بعد.</p>
                      ) : (
                        <div className="mt-2 space-y-3">
                          {pages.length > 0 && (
                            <ul className="space-y-2">
                              {pages.map((page) => (
                                <li key={page.id} className="text-sm">
                                  <span className="font-semibold">Facebook:</span> {page.name}
                                  <span className="mr-2 text-xs text-slate-500">({page.id})</span>
                                  {page.instagram && (
                                    <p className="mr-4 mt-1 text-sm text-slate-700">
                                      <span className="font-semibold">Instagram المرتبط:</span> {page.instagram.username ? "@" + page.instagram.username : "حساب مرتبط"}
                                      <span className="mr-2 text-xs text-slate-500">({page.instagram.id})</span>
                                    </p>
                                  )}
                                </li>
                              ))}
                            </ul>
                          )}
                          {instagramAccounts.length > 0 && (
                            <div className="border-t border-slate-200 pt-3">
                              <p className="text-sm font-semibold">Instagram عبر Unified Login</p>
                              <ul className="mt-2 space-y-1">
                                {instagramAccounts.map((account) => (
                                  <li key={account.id} className="text-sm text-slate-700">
                                    {account.username ? "@" + account.username : "حساب Instagram"}
                                    <span className="mr-2 text-xs text-slate-500">({account.id})</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                          {row.instagram?.error && <p className="text-sm text-rose-700">{row.instagram.error}</p>}
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <p className="mt-5 text-xs leading-6 text-slate-500">
          تُخزّن بيانات التفويض مشفّرة أثناء المراجعة. الموافقة تنقل الاتصال إلى الحساب النشط؛ ولا تتجاوز أدوار تطبيق Meta أو صلاحياته ومراجعة Meta.
        </p>
      </section>
    </main>
  );
}
