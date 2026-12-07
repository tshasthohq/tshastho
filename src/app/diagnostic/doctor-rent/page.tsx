"use client";
import { useCallback, useEffect, useState } from "react";
import { useRequireAuth } from "@/hooks/useRequireAuth";

const inp = "rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400";
const bd = (n: number) => "৳" + Math.round(n).toLocaleString("en-US");
const COLOR: Record<string, string> = { DUE: "bg-rose-50 text-rose-700", PARTIAL: "bg-amber-50 text-amber-700", PAID: "bg-emerald-50 text-emerald-700", WAIVED: "bg-slate-100 text-slate-500" };

export default function DoctorRentPage() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER"]);
  const [month, setMonth] = useState(new Date(Date.now() + 6 * 3600 * 1000).toISOString().slice(0, 7));
  const [data, setData] = useState<any>(null);
  const [msg, setMsg] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const [amt, setAmt] = useState("");
  const [add, setAdd] = useState({ linkId: "", date: "" });

  const load = useCallback(async () => {
    const r = await fetch(`/api/diagnostic/doctor-rent?month=${month}`);
    const j = await r.json().catch(() => ({}));
    if (j.success) setData(j);
  }, [month]);
  useEffect(() => { if (user) load(); }, [user, load]);
  if (loading || !user) return null;

  const call = async (body: any) => {
    const r = await fetch("/api/diagnostic/doctor-rent", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    setMsg(r.ok ? "Hoyeche" : j.message || "Hoyni");
    setTimeout(() => setMsg(""), 3000);
    if (r.ok) { setOpen(null); setAmt(""); load(); }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-4 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-gradient-to-r from-blue-600 to-teal-500 p-5 text-white shadow">
        <h1 className="text-xl font-bold">Doctor Rent Ledger</h1>
        <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="rounded-xl px-3 py-2 text-sm text-slate-800" />
      </div>
      {msg && <div className="rounded-xl bg-teal-50 p-3 text-sm text-teal-800">{msg}</div>}
      {data && (
        <div className="grid grid-cols-3 gap-3 text-center">
          {[["Total rent", data.summary.total], ["Collected", data.summary.paid], ["Due", data.summary.due]].map(([l, v]: any) => (
            <div key={l} className="rounded-2xl border bg-white p-3 shadow-sm"><div className="text-xs text-slate-500">{l}</div><div className="text-lg font-bold text-blue-700">{bd(v)}</div></div>
          ))}
        </div>
      )}
      <div className="rounded-2xl border bg-white p-3 shadow-sm">
        <div className="mb-2 text-sm font-semibold">Manual session joro</div>
        <div className="flex flex-wrap gap-2">
          <select className={inp} value={add.linkId} onChange={(e) => setAdd({ ...add, linkId: e.target.value })}>
            <option value="">Doctor</option>{data?.links.map((l: any) => <option key={l.id} value={l.id}>{l.doctor}</option>)}
          </select>
          <input type="date" className={inp} value={add.date} onChange={(e) => setAdd({ ...add, date: e.target.value })} />
          <button disabled={!add.linkId || !add.date} onClick={() => call({ action: "addSession", ...add })} className="rounded-xl bg-blue-600 px-3 py-2 text-sm text-white disabled:opacity-40">Add</button>
        </div>
      </div>
      <div className="space-y-2">
        {data?.rows.map((r: any) => (
          <div key={r.id} className="rounded-2xl border bg-white p-3 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-medium">{r.doctor} <span className="text-xs text-slate-500">{r.kind === "MONTHLY" ? "Monthly" : `Session ${r.periodKey}`}</span></div>
                <div className="text-xs text-slate-500">Rent {bd(r.amount)} · Paid {bd(r.paid)}</div>
              </div>
              <div className="flex items-center gap-2">
                <span className={`rounded-full px-2 py-1 text-xs ${COLOR[r.status]}`}>{r.status}</span>
                {r.status !== "PAID" && r.status !== "WAIVED" && <button onClick={() => { setOpen(r.id); setAmt(String(r.amount - r.paid)); }} className="rounded-lg bg-teal-600 px-3 py-1.5 text-xs text-white">Receive</button>}
                {r.status === "WAIVED" ? <button onClick={() => call({ action: "unwaive", rentId: r.id })} className="rounded-lg bg-slate-100 px-2 py-1.5 text-xs">Un-waive</button>
                  : r.paid === 0 && <button onClick={() => { if (confirm("Waive korben?")) call({ action: "waive", rentId: r.id }); }} className="rounded-lg bg-slate-100 px-2 py-1.5 text-xs">Waive</button>}
              </div>
            </div>
            {open === r.id && (
              <div className="mt-2 flex gap-2"><input type="number" className={inp} value={amt} onChange={(e) => setAmt(e.target.value)} />
                <button onClick={() => call({ action: "pay", rentId: r.id, amount: Number(amt) })} className="rounded-xl bg-blue-600 px-3 text-sm text-white">Confirm</button></div>
            )}
            {r.payments.map((p: any) => (
              <div key={p.id} className={`mt-1 flex justify-between text-xs ${p.voided ? "text-slate-400 line-through" : "text-slate-600"}`}>
                <span>{new Date(p.paidAt).toLocaleDateString("en-GB")} · {p.method} · {bd(p.amount)}</span>
                {!p.voided && <button onClick={() => { const reason = prompt("Void-er karon?"); if (reason) call({ action: "voidPayment", paymentId: p.id, reason }); }} className="text-rose-500">Void</button>}
              </div>
            ))}
          </div>
        ))}
        {data && data.rows.length === 0 && <div className="rounded-2xl border border-dashed p-8 text-center text-sm text-slate-500">Ei month-e kono rent nai</div>}
      </div>
    </div>
  );
}
