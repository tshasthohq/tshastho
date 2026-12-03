"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

const card =
  "rounded-3xl border border-white/70 bg-white/95 backdrop-blur-xl shadow-[0_8px_30px_rgba(30,64,175,0.08)]";
const STATUS: Record<string, string> = {
  ORDERED: "bg-amber-100 text-amber-700",
  SAMPLE_COLLECTED: "bg-blue-100 text-blue-700",
  COMPLETED: "bg-emerald-100 text-emerald-700",
};
const LABEL: Record<string, string> = {
  ORDERED: "Waiting for sample",
  SAMPLE_COLLECTED: "Processing",
  COMPLETED: "Report ready",
};

export default function MyLabReportsPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/hospital-lab/my", { credentials: "include" });
        const d = await res.json();
        if (!res.ok) setError(d.error || d.message || "Could not load");
        else setOrders(d.orders || []);
      } catch {
        setError("Network error");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <main className="mx-auto max-w-3xl px-4 py-6 pb-20">
      <Link href="/dashboard" className="text-sm font-semibold text-blue-700 print:hidden">
        ← Dashboard
      </Link>
      <div className="mt-2 flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-slate-900">My lab reports</h1>
        <button onClick={() => window.print()} className="rounded-2xl bg-slate-800 px-4 py-2 text-sm font-semibold text-white print:hidden">
          Print
        </button>
      </div>
      {error && <p className="mt-3 rounded-2xl bg-red-50 px-4 py-2 text-sm text-red-700">{error}</p>}
      {loading && <p className="mt-6 text-sm text-slate-600">Loading…</p>}
      {!loading && orders.length === 0 && !error && <p className="mt-6 text-sm text-slate-600">No lab reports yet.</p>}

      <div className="mt-4 space-y-4">
        {orders.map((o) => (
          <div key={o.id} className={`${card} p-5`}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-semibold text-slate-900">{o.hospitalName}</p>
                <p className="text-xs text-slate-500">
                  {o.branchName} · {o.orderNo} · {new Date(o.createdAt).toLocaleDateString("en-GB")}
                  {o.doctorName ? ` · Dr. ${o.doctorName}` : ""}
                </p>
              </div>
              <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${STATUS[o.status] || ""}`}>{LABEL[o.status] || o.status}</span>
            </div>
            <div className="mt-3 space-y-2">
              {o.items.map((i: any) => (
                <div key={i.id} className="rounded-2xl border border-blue-100 px-3 py-2 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-slate-900">{i.testName}</span>
                    {i.resultValue !== null ? (
                      <span className={`font-semibold ${i.isAbnormal ? "text-red-700" : "text-emerald-700"}`}>
                        {i.resultValue}
                        {i.unit ? " " + i.unit : ""}
                      </span>
                    ) : (
                      <span className="text-xs text-slate-400">Pending</span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500">
                    {i.referenceRange ? `Reference ${i.referenceRange}` : ""}
                    {i.isAbnormal ? " · Abnormal" : ""}
                    {i.remarks ? ` · ${i.remarks}` : ""}
                  </p>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}
