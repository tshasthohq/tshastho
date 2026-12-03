"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";

const card =
  "rounded-3xl border border-white/70 bg-white/95 backdrop-blur-xl shadow-[0_8px_30px_rgba(30,64,175,0.08)]";
const input =
  "rounded-2xl border border-blue-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500";

const STATUS: Record<string, string> = {
  ORDERED: "bg-amber-100 text-amber-700",
  SAMPLE_COLLECTED: "bg-blue-100 text-blue-700",
  COMPLETED: "bg-emerald-100 text-emerald-700",
  CANCELLED: "bg-slate-200 text-slate-600",
};
const LABEL: Record<string, string> = {
  ORDERED: "Waiting for sample",
  SAMPLE_COLLECTED: "Sample collected",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

export default function LabOrdersPage() {
  const { id } = useParams<{ id: string }>();
  const [orders, setOrders] = useState<any[]>([]);
  const [status, setStatus] = useState("");
  const [q, setQ] = useState("");
  const [applied, setApplied] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    (async () => {
      setLoading(true);
      try {
        const p = new URLSearchParams();
        if (status) p.set("status", status);
        if (applied) p.set("q", applied);
        const res = await fetch(`/api/hospitals/${id}/lab-orders?${p.toString()}`, { credentials: "include" });
        const d = await res.json();
        if (!alive) return;
        if (!res.ok) setError(d.error || d.message || "Could not load");
        else {
          setError("");
          setOrders(d.orders || []);
        }
      } catch {
        if (alive) setError("Network error");
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [id, status, applied]);

  return (
    <main className="mx-auto max-w-3xl px-4 py-6 pb-20">
      <Link href="/hospital" className="text-sm font-semibold text-blue-700">
        ← Dashboard
      </Link>
      <div className="mt-2 flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-slate-900">Lab orders</h1>
        <Link href={`/hospital/${id}/lab/new`} className="rounded-2xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white">
          + New order
        </Link>
      </div>
      <Link href={`/hospital/${id}/lab/tests`} className="mt-1 inline-block text-sm font-semibold text-blue-700">
        Test list &amp; prices →
      </Link>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          setApplied(q.trim());
        }}
        className="mt-4 flex gap-2"
      >
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Patient, phone or LAB-no" className={`${input} min-w-0 flex-1`} />
        <select value={status} onChange={(e) => setStatus(e.target.value)} className={input}>
          <option value="">All</option>
          {Object.keys(LABEL).map((s) => (
            <option key={s} value={s}>
              {LABEL[s]}
            </option>
          ))}
        </select>
      </form>

      {error && <p className="mt-3 rounded-2xl bg-red-50 px-4 py-2 text-sm text-red-700">{error}</p>}
      {loading && <p className="mt-6 text-sm text-slate-600">Loading…</p>}
      {!loading && orders.length === 0 && !error && <p className="mt-6 text-sm text-slate-600">No lab orders.</p>}

      <div className="mt-4 space-y-3">
        {orders.map((o) => (
          <Link key={o.id} href={`/hospital/${id}/lab/${o.id}`} className={`${card} block p-4`}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-semibold text-slate-900">
                  {o.patientName} <span className="text-xs font-normal text-slate-500">{o.orderNo}</span>
                </p>
                <p className="text-xs text-slate-500">
                  {o.patientPhone || "No phone"} · {new Date(o.createdAt).toLocaleString("en-GB")}
                </p>
                <p className="mt-1 truncate text-sm text-slate-700">{o.tests.join(", ")}</p>
              </div>
              <div className="shrink-0 text-right">
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${STATUS[o.status] || ""}`}>{LABEL[o.status] || o.status}</span>
                <p className="mt-1 text-sm font-semibold text-slate-900">৳{o.total.toLocaleString("en-US")}</p>
                <p className="text-xs text-slate-500">
                  {o.doneCount}/{o.itemCount} results
                </p>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </main>
  );
}
