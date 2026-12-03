"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";

type Branch = { id: string; name: string; city: string | null };
type Inv = {
  id: string;
  invoiceNo: string;
  patientName: string;
  patientPhone: string | null;
  total: number;
  paidAmount: number;
  status: string;
  createdAt: string;
  branchId: string;
};

const card =
  "rounded-3xl border border-white/70 bg-white/95 backdrop-blur-xl shadow-[0_8px_30px_rgba(30,64,175,0.08)]";
const input =
  "rounded-2xl border border-blue-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500";
const tone: Record<string, string> = {
  OPEN: "bg-amber-50 text-amber-700",
  PARTIAL: "bg-blue-50 text-blue-700",
  PAID: "bg-emerald-50 text-emerald-700",
  VOID: "bg-slate-100 text-slate-500",
};
const money = (n: number) => "৳" + n.toLocaleString("en-US", { maximumFractionDigits: 2 });

export default function BillingPage() {
  const id = useParams().id as string;
  const [branches, setBranches] = useState<Branch[]>([]);
  const [branch, setBranch] = useState("");
  const [status, setStatus] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<Inv[]>([]);
  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const p = new URLSearchParams({ page: String(page) });
      if (branch) p.set("branchId", branch);
      if (status) p.set("status", status);
      if (q.trim()) p.set("q", q.trim());
      const res = await fetch(`/api/hospitals/${id}/invoices?${p.toString()}`, { credentials: "include" });
      const d = await res.json();
      if (!res.ok) {
        setError(d.message || d.error || "Could not load invoices");
        return;
      }
      setError("");
      setBranches(d.branches || []);
      setRows(d.invoices || []);
      setCount(d.count || 0);
    } catch {
      setError("Network error");
    } finally {
      setLoading(false);
    }
  }, [id, branch, status, q, page]);

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  const pages = Math.max(1, Math.ceil(count / 30));
  const newHref = `/hospital/${id}/billing/new?branch=${branch || branches[0]?.id || ""}`;

  return (
    <main className="mx-auto max-w-3xl px-4 py-6 pb-20">
      <Link href="/hospital" className="text-sm font-semibold text-blue-700">
        ← Dashboard
      </Link>
      <div className="mt-2 flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-slate-900">Billing</h1>
        <Link href={newHref} className="rounded-2xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white">
          + New invoice
        </Link>
      </div>

      <div className={`${card} mt-4 grid gap-2 p-4 sm:grid-cols-3`}>
        <select value={branch} onChange={(e) => { setBranch(e.target.value); setPage(1); }} className={input}>
          <option value="">All branches</option>
          {branches.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
              {b.city ? `, ${b.city}` : ""}
            </option>
          ))}
        </select>
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className={input}>
          <option value="">All status</option>
          <option value="OPEN">Open (unpaid)</option>
          <option value="PARTIAL">Partial</option>
          <option value="PAID">Paid</option>
          <option value="VOID">Void</option>
        </select>
        <input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Search name, phone, invoice no" className={input} />
      </div>

      {error && <p className="mt-3 rounded-2xl bg-red-50 px-4 py-2 text-sm text-red-700">{error}</p>}
      {loading && <p className="mt-6 text-sm text-slate-600">Loading…</p>}
      {!loading && rows.length === 0 && !error && (
        <p className={`${card} mt-4 p-6 text-center text-sm text-slate-600`}>No invoices found.</p>
      )}

      <div className="mt-4 space-y-2">
        {rows.map((r) => (
          <Link key={r.id} href={`/hospital/${id}/billing/${r.id}`} className={`${card} flex items-center gap-3 p-4`}>
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold text-slate-900">{r.patientName}</p>
              <p className="text-xs text-slate-500">
                {r.invoiceNo} · {new Date(r.createdAt).toLocaleDateString("en-GB")}
              </p>
              <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${tone[r.status] || ""}`}>{r.status}</span>
            </div>
            <div className="text-right">
              <p className="font-bold text-slate-900">{money(r.total)}</p>
              {r.status !== "VOID" && r.total - r.paidAmount > 0 && (
                <p className="text-xs text-amber-700">Due {money(r.total - r.paidAmount)}</p>
              )}
            </div>
          </Link>
        ))}
      </div>

      {pages > 1 && (
        <div className="mt-4 flex items-center justify-center gap-3 text-sm">
          <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="rounded-xl bg-white px-3 py-1.5 font-semibold text-blue-700 disabled:opacity-40">
            Prev
          </button>
          <span className="text-slate-600">
            {page} / {pages}
          </span>
          <button disabled={page >= pages} onClick={() => setPage(page + 1)} className="rounded-xl bg-white px-3 py-1.5 font-semibold text-blue-700 disabled:opacity-40">
            Next
          </button>
        </div>
      )}
    </main>
  );
}
