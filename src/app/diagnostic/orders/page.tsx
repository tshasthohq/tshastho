"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Search, Plus, Receipt, CircleDollarSign, Coins, Hourglass, Printer, Eye, HandCoins, X, Phone, FlaskConical } from "lucide-react";
import { useRequireAuth } from "@/hooks/useRequireAuth";

const money = (v: any) => `৳${Math.round(Number(v) || 0).toLocaleString("en-IN")}`;
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const when = (iso: string) => {
  const d = new Date(new Date(iso).getTime() + 6 * 3600 * 1000);
  const h = d.getUTCHours();
  return `${d.getUTCDate()} ${MON[d.getUTCMonth()]} · ${h % 12 || 12}:${String(d.getUTCMinutes()).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
};
const label = (s: string) => s.charAt(0) + s.slice(1).toLowerCase().replace(/_/g, " ");
const ST: Record<string, string> = {
  REGISTERED: "bg-slate-100 text-slate-700", SAMPLE_COLLECTED: "bg-sky-50 text-sky-700", IN_PROGRESS: "bg-amber-50 text-amber-700",
  COMPLETED: "bg-emerald-50 text-emerald-700", DELIVERED: "bg-teal-50 text-teal-700", CANCELLED: "bg-rose-50 text-rose-700",
};
const PS: Record<string, string> = { PAID: "bg-emerald-50 text-emerald-700", PARTIAL: "bg-amber-50 text-amber-700", UNPAID: "bg-rose-50 text-rose-700", REFUNDED: "bg-slate-100 text-slate-600" };
const METHODS = [["CASH", "Cash"], ["BKASH", "bKash"], ["NAGAD", "Nagad"], ["CARD", "Card"], ["BANK", "Bank"], ["OTHER", "Other"]];

export default function Orders() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER", "DIAGNOSTIC_STAFF", "SUPER_ADMIN"]);
  const [orders, setOrders] = useState<any[]>([]);
  const [totals, setTotals] = useState<any>({});
  const [ready, setReady] = useState(false);
  const [q, setQ] = useState("");
  const [dueOnly, setDueOnly] = useState(false);
  const [allTime, setAllTime] = useState(false);
  const [status, setStatus] = useState("ALL");
  const [payFor, setPayFor] = useState<any>(null);
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("CASH");
  const [msg, setMsg] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const p = new URLSearchParams();
    if (q.trim()) p.set("q", q.trim());
    if (dueOnly) p.set("due", "1");
    if (allTime) p.set("all", "1");
    const r = await fetch(`/api/diagnostic/orders?${p}`, { credentials: "include" });
    const d = await r.json();
    if (d.success) { setOrders(d.orders); setTotals(d.totals); }
    setReady(true);
  }, [q, dueOnly, allTime]);

  useEffect(() => {
    if (!user) return;
    const t = setTimeout(load, 300);
    return () => clearTimeout(t);
  }, [user, load]);

  const pay = async () => {
    setMsg(""); setSaving(true);
    const r = await fetch(`/api/diagnostic/orders/${payFor.id}/pay`, {
      method: "POST", headers: { "Content-Type": "application/json" }, credentials: "include",
      body: JSON.stringify({ amount: Number(amount), method }),
    });
    const d = await r.json();
    setSaving(false);
    if (r.ok) { setPayFor(null); setAmount(""); load(); } else setMsg(d.message || "Failed");
  };
  const openPay = (o: any) => { setPayFor(o); setAmount(String(Number(o.due))); setMethod("CASH"); setMsg(""); };

  if (loading || !user) return <p className="p-6 text-slate-500">Loading...</p>;

  const statuses = ["ALL", ...Array.from(new Set(orders.map((o) => o.status as string)))];
  const shown = status === "ALL" ? orders : orders.filter((o) => o.status === status);
  const tiles = [
    { l: "Orders", v: String(totals.count ?? 0), ic: Receipt, c: "from-violet-500 to-purple-600", bg: "from-violet-50 to-white" },
    { l: "Total Billed", v: money(totals.total), ic: CircleDollarSign, c: "from-blue-500 to-blue-600", bg: "from-blue-50 to-white" },
    { l: "Paid", v: money(totals.paid), ic: Coins, c: "from-emerald-500 to-green-600", bg: "from-emerald-50 to-white" },
    { l: "Due", v: money(totals.due), ic: Hourglass, c: "from-orange-400 to-orange-500", bg: "from-orange-50 to-white" },
  ];

  const Actions = ({ o }: { o: any }) => (
    <div className="flex flex-wrap items-center justify-end gap-1.5">
      <Link href={`/diagnostic/orders/${o.id}/memo`} className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700 transition hover:bg-blue-100"><Printer size={13} />Memo</Link>
      <Link href={`/diagnostic/orders/${o.id}`} className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-slate-200"><Eye size={13} />Details</Link>
      {Number(o.due) > 0 && o.status !== "CANCELLED" && (
        <button onClick={() => openPay(o)} className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-orange-500 to-amber-500 px-3 py-1.5 text-xs font-black text-white shadow-sm transition hover:brightness-110"><HandCoins size={13} />Collect Due</button>
      )}
    </div>
  );

  return (
    <div className="space-y-5">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#0a2a78] via-[#0d3fa8] to-[#1383c9] px-8 py-7 text-white shadow-[0_20px_50px_-15px_rgba(10,42,120,.6)]">
        <Receipt size={160} strokeWidth={0.8} className="pointer-events-none absolute -bottom-6 right-6 text-white/10" />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div><p className="text-[11px] font-black uppercase tracking-[.2em] text-cyan-200">Diagnostic Panel</p><h1 className="mt-1 text-[30px] font-black tracking-tight">Orders</h1><p className="mt-1 text-sm text-blue-100">{q.trim() || dueOnly || allTime ? "Search results across all time" : "Today's orders"} — memo, details and due collection.</p></div>
          <Link href="/diagnostic/reception" className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-[13px] font-black text-blue-800 shadow-lg transition hover:bg-blue-50"><Plus size={16} />New Order</Link>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 min-[900px]:grid-cols-4">
        {tiles.map((t) => (
          <div key={t.l} className={`flex items-center gap-3 rounded-3xl border border-white bg-gradient-to-br ${t.bg} p-4 shadow-[0_10px_40px_-12px_rgba(15,23,42,.12)]`}>
            <span className={`flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-lg ${t.c}`}><t.ic size={24} /></span>
            <div className="min-w-0"><p className="truncate text-[13px] font-bold text-slate-700">{t.l}</p><p className="truncate text-[22px] font-black leading-tight text-slate-900">{t.v}</p></div>
          </div>
        ))}
      </div>

      <section className="rounded-3xl border border-slate-100 bg-white p-5 shadow-[0_10px_40px_-12px_rgba(15,23,42,.10)]">
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <div className="relative min-w-[240px] flex-1">
            <Search size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Memo no, patient name or phone (all time)" className="h-11 w-full rounded-full border border-slate-200 bg-slate-50 pl-11 pr-4 text-sm font-medium text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100 [color-scheme:light]" />
          </div>
          <div className="flex rounded-full bg-slate-50 p-1">
            {[[false, "Today"], [true, "All time"]].map(([k, l]: any) => (
              <button key={l} onClick={() => setAllTime(k)} className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${allTime === k ? "bg-blue-600 text-white shadow" : "text-slate-600"}`}>{l}</button>
            ))}
          </div>
          <button onClick={() => setDueOnly(!dueOnly)} className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-bold transition ${dueOnly ? "border-amber-300 bg-amber-50 text-amber-700" : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"}`}><Hourglass size={14} />Only with dues</button>
        </div>

        {statuses.length > 2 && (
          <div className="mb-4 flex flex-wrap gap-2">
            {statuses.map((s) => (
              <button key={s} onClick={() => setStatus(s)} className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${status === s ? "bg-slate-900 text-white" : "bg-slate-50 text-slate-600 hover:bg-slate-100"}`}>{s === "ALL" ? "All" : label(s)}{s !== "ALL" && <span className="ml-1.5 opacity-60">{orders.filter((o) => o.status === s).length}</span>}</button>
            ))}
          </div>
        )}

        {ready && shown.length === 0 && <div className="rounded-2xl bg-slate-50 py-14 text-center text-sm text-slate-400">No orders found.</div>}
        {!ready && <div className="space-y-2">{[0, 1, 2, 3].map((i) => <div key={i} className="h-14 animate-pulse rounded-xl bg-slate-50" />)}</div>}

        {shown.length > 0 && (
          <>
            <div className="hidden overflow-x-auto min-[900px]:block">
              <table className="w-full text-left text-[13px]">
                <thead><tr className="text-[11px] font-black uppercase tracking-wider text-slate-400"><th className="pb-3 pl-2">Order</th><th className="pb-3">Patient</th><th className="pb-3 text-center">Tests</th><th className="pb-3">Status</th><th className="pb-3">Payment</th><th className="pb-3 text-right">Total</th><th className="pb-3 text-right">Due</th><th className="pb-3 pr-2 text-right">Actions</th></tr></thead>
                <tbody>
                  {shown.map((o) => (
                    <tr key={o.id} className="border-t border-slate-50 transition hover:bg-blue-50/40">
                      <td className="py-3 pl-2"><p className="font-black text-slate-900">{o.orderNo}</p><p className="text-[11px] text-slate-400">{o.createdAt ? when(o.createdAt) : ""}</p></td>
                      <td className="py-3"><p className="font-bold text-slate-800">{o.patient?.name}</p><p className="flex items-center gap-1 text-[11px] text-slate-400">{o.patient?.phone && <><Phone size={10} />{o.patient.phone}</>}</p></td>
                      <td className="py-3 text-center"><span className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-2.5 py-1 text-xs font-black text-violet-700"><FlaskConical size={11} />{o._count?.items ?? 0}</span></td>
                      <td className="py-3"><span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${ST[o.status] ?? "bg-slate-100 text-slate-600"}`}>{label(o.status)}</span></td>
                      <td className="py-3"><span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${PS[o.payStatus] ?? "bg-slate-100 text-slate-600"}`}>{o.payStatus ? label(o.payStatus) : Number(o.due) > 0 ? "Due" : "Paid"}</span></td>
                      <td className="py-3 text-right font-black text-slate-900">{money(o.total)}</td>
                      <td className={`py-3 text-right font-black ${Number(o.due) > 0 ? "text-rose-600" : "text-slate-300"}`}>{Number(o.due) > 0 ? money(o.due) : "—"}</td>
                      <td className="py-3 pr-2"><Actions o={o} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="space-y-3 min-[900px]:hidden">
              {shown.map((o) => (
                <div key={o.id} className="rounded-2xl border border-slate-100 p-4 shadow-sm">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0"><p className="truncate text-[15px] font-black text-slate-900">{o.patient?.name}</p><p className="text-xs text-slate-500">{o.orderNo} · {o._count?.items ?? 0} test{(o._count?.items ?? 0) === 1 ? "" : "s"}{o.patient?.phone ? ` · ${o.patient.phone}` : ""}</p><p className="mt-0.5 text-[11px] text-slate-400">{o.createdAt ? when(o.createdAt) : ""}</p></div>
                    <div className="shrink-0 text-right"><p className="text-[15px] font-black text-slate-900">{money(o.total)}</p><p className={`text-[11px] font-black ${Number(o.due) > 0 ? "text-rose-600" : "text-emerald-600"}`}>{Number(o.due) > 0 ? `DUE ${money(o.due)}` : "PAID"}</p></div>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5"><span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${ST[o.status] ?? "bg-slate-100 text-slate-600"}`}>{label(o.status)}</span></div>
                  <div className="mt-3 border-t border-slate-50 pt-3"><Actions o={o} /></div>
                </div>
              ))}
            </div>
          </>
        )}
        {shown.length >= 100 && <p className="mt-3 text-center text-xs text-slate-400">Showing the latest 100 orders. Use search to narrow down.</p>}
      </section>

      {payFor && (
        <div className="fixed inset-0 z-[9999] flex items-end justify-center bg-slate-900/60 backdrop-blur-sm min-[900px]:items-center" onClick={() => setPayFor(null)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md space-y-4 rounded-t-3xl bg-white p-6 text-slate-900 shadow-2xl [color-scheme:light] min-[900px]:rounded-3xl">
            <div className="flex items-start justify-between">
              <div><p className="text-[11px] font-black uppercase tracking-wider text-amber-600">Collect due</p><p className="text-xl font-black">{payFor.orderNo}</p><p className="text-sm text-slate-500">{payFor.patient?.name}</p></div>
              <button onClick={() => setPayFor(null)} className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-500 transition hover:bg-slate-200"><X size={17} /></button>
            </div>
            <div className="flex items-center justify-between rounded-2xl bg-amber-50 px-4 py-3"><span className="text-sm font-bold text-amber-800">Outstanding</span><span className="text-xl font-black text-amber-700">{money(payFor.due)}</span></div>
            {msg && <p className="rounded-xl bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-700">{msg}</p>}
            <label className="block"><span className="mb-1 block text-xs font-bold text-slate-600">Amount</span>
              <div className="flex gap-2"><input type="number" min="1" value={amount} onChange={(e) => setAmount(e.target.value)} className="h-12 w-full rounded-xl border border-slate-300 bg-white px-4 text-lg font-black text-slate-900 outline-none focus:border-blue-400 focus:ring-4 focus:ring-blue-100" />
                <button type="button" onClick={() => setAmount(String(Number(payFor.due)))} className="shrink-0 rounded-xl bg-blue-50 px-4 text-xs font-black text-blue-700 transition hover:bg-blue-100">Full due</button></div></label>
            <div><span className="mb-1.5 block text-xs font-bold text-slate-600">Method</span>
              <div className="flex flex-wrap gap-2">{METHODS.map(([k, l]) => <button key={k} type="button" onClick={() => setMethod(k)} className={`rounded-full px-4 py-2 text-xs font-bold transition ${method === k ? "bg-blue-600 text-white shadow-md shadow-blue-500/30" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}>{l}</button>)}</div></div>
            <button onClick={pay} disabled={saving || !Number(amount)} className="h-12 w-full rounded-full bg-gradient-to-r from-blue-600 to-cyan-600 text-sm font-black text-white shadow-lg shadow-blue-500/25 transition hover:brightness-110 disabled:opacity-50">{saving ? "Saving…" : "Save Payment"}</button>
          </div>
        </div>
      )}
    </div>
  );
}
