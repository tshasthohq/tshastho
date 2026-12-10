"use client";

import { useCallback, useEffect, useState } from "react";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { ui } from "@/lib/diagnostic/ui";
import { Wallet, ArrowLeft, Printer, Ban, ChevronRight, Search, Stethoscope, Briefcase, HandCoins, CheckCircle2, Hourglass, Coins, Receipt } from "lucide-react";

type Row = { id: string; name: string; type: string; phone: string | null; isActive: boolean; earned: number; paid: number; balance: number; orders: number };
type Com = { id: string; orderNo: string; patient: string; date: string; base: number; amount: number; paid: number; status: string; cancelled: boolean };
type Pay = { id: string; amount: number; method: string; reference: string | null; note: string | null; paidAt: string; voidedAt: string | null; voidReason: string | null };
type Detail = { referrer: { id: string; name: string; type: string; phone: string | null }; earned: number; paid: number; balance: number; commissions: Com[]; payouts: Pay[] };

const tk = (n: number) => "৳" + Number(n || 0).toLocaleString("en-US", { maximumFractionDigits: 2 });
const day = (s: string) => new Date(s).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
const esc = (s: unknown) => String(s ?? "").replace(/[&<>"]/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[m] as string));
const METHODS = ["CASH", "BKASH", "NAGAD", "ROCKET", "BANK", "CHEQUE", "OTHER"];
const stCls: Record<string, string> = {
  PAID: "bg-emerald-100 text-emerald-700",
  PARTIAL: "bg-amber-100 text-amber-700",
  DUE: "bg-rose-100 text-rose-700",
  CANCELLED: "bg-slate-100 text-slate-500",
};
const WRAP = "rounded-3xl border border-slate-100 bg-white p-5 shadow-[0_10px_40px_-12px_rgba(15,23,42,.10)]";

function printStatement(d: Detail) {
  const w = window.open("", "_blank");
  if (!w) return;
  const rows = d.commissions.filter((c) => !c.cancelled)
    .map((c) => `<tr><td>${esc(day(c.date))}</td><td>${esc(c.orderNo)}</td><td class=r>${tk(c.base)}</td><td class=r>${tk(c.amount)}</td><td class=r>${tk(c.paid)}</td><td>${c.status}</td></tr>`).join("");
  const pr = d.payouts.filter((p) => !p.voidedAt)
    .map((p) => `<tr><td>${esc(day(p.paidAt))}</td><td>${p.method}</td><td>${esc(p.reference || "")}</td><td class=r>${tk(p.amount)}</td></tr>`).join("");
  w.document.write(`<html><head><title>Commission Statement</title><style>
body{font:13px system-ui,sans-serif;padding:24px;color:#0f172a}h1{font-size:18px;margin:0}
table{width:100%;border-collapse:collapse;margin:8px 0 18px}th,td{border-bottom:1px solid #e2e8f0;padding:5px 6px;text-align:left}
th{background:#f1f5f9}.r{text-align:right}.s{display:flex;gap:24px;margin:12px 0}.s b{display:block;font-size:16px}</style></head><body>
<h1>Commission Statement</h1><div>${esc(d.referrer.type)}: <b>${esc(d.referrer.name)}</b> ${esc(d.referrer.phone || "")}</div>
<div>Printed: ${esc(day(new Date().toISOString()))} · Internal copy</div>
<div class=s><div>Earned<b>${tk(d.earned)}</b></div><div>Paid<b>${tk(d.paid)}</b></div><div>Balance<b>${tk(d.balance)}</b></div></div>
<h3>Orders</h3><table><tr><th>Date</th><th>Order</th><th class=r>Bill</th><th class=r>Commission</th><th class=r>Paid</th><th>Status</th></tr>${rows}</table>
<h3>Payments</h3><table><tr><th>Date</th><th>Method</th><th>Ref</th><th class=r>Amount</th></tr>${pr}</table></body></html>`);
  w.document.close();
  w.focus();
  w.print();
}

export default function CommissionPage() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER", "SUPER_ADMIN"]);
  const [tab, setTab] = useState("DOCTOR");
  const [rows, setRows] = useState<Row[]>([]);
  const [sel, setSel] = useState<string | null>(null);
  const [det, setDet] = useState<Detail | null>(null);
  const [form, setForm] = useState({ amount: "", method: "CASH", reference: "", note: "" });
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [q, setQ] = useState("");

  const loadList = useCallback(async () => {
    const r = await fetch(`/api/diagnostic/commission?role=${tab}`, { credentials: "include" });
    const d = await r.json();
    if (d.success) setRows(d.rows);
  }, [tab]);

  const loadDet = useCallback(async (id: string) => {
    const r = await fetch(`/api/diagnostic/commission?referrerId=${id}`, { credentials: "include" });
    const d = await r.json();
    if (d.success) setDet(d);
  }, []);

  useEffect(() => { if (user) loadList(); }, [user, loadList]);
  useEffect(() => { if (sel) loadDet(sel); else setDet(null); }, [sel, loadDet]);

  async function pay() {
    if (!det) return;
    const amount = Number(form.amount);
    if (!(amount > 0)) return setMsg("Amount din");
    let allowOverpay = false;
    if (amount > det.balance) {
      if (!window.confirm(`Balance ${tk(det.balance)}, kintu apni ${tk(amount)} dichchen. Advance hishebe dibo?`)) return;
      allowOverpay = true;
    }
    setBusy(true); setMsg("");
    const r = await fetch("/api/diagnostic/commission", {
      method: "POST", credentials: "include", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ referrerId: det.referrer.id, amount, method: form.method, reference: form.reference, note: form.note, allowOverpay }),
    });
    const d = await r.json();
    setBusy(false);
    if (!r.ok) return setMsg(d.message || "Hoyni");
    setForm({ amount: "", method: "CASH", reference: "", note: "" });
    setMsg("Payment saved ✓");
    loadDet(det.referrer.id); loadList();
  }

  async function voidPay(p: Pay) {
    const reason = window.prompt(`${tk(p.amount)} payout: enter a reason for the void:`);
    if (!reason || reason.trim().length < 3) return;
    const r = await fetch(`/api/diagnostic/commission/payouts/${p.id}`, {
      method: "PATCH", credentials: "include", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason }),
    });
    const d = await r.json();
    if (!r.ok) return setMsg(d.message || "Hoyni");
    if (det) loadDet(det.referrer.id);
    loadList();
  }

  if (loading || !user) return <div className="p-6 text-slate-500">Loading…</div>;

  const sum = (k: "earned" | "paid" | "balance") => rows.reduce((s, r) => s + r[k], 0);
  const Tile = ({ t, v, c, ic: Ic, g, bg }: { t: string; v: number; c: string; ic: any; g: string; bg: string }) => (
    <div className={`flex items-center gap-2.5 rounded-3xl border border-white bg-gradient-to-br ${bg} p-3.5 shadow-[0_10px_40px_-12px_rgba(15,23,42,.12)] min-[900px]:gap-3 min-[900px]:p-4`}>
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-lg min-[900px]:h-[50px] min-[900px]:w-[50px] min-[900px]:rounded-2xl ${g}`}><Ic size={21} /></span>
      <div className="min-w-0"><p className="truncate text-[11px] font-bold text-slate-600 min-[900px]:text-[12px]">{t}</p><p className={`truncate text-[17px] font-black leading-tight min-[900px]:text-[22px] ${c}`}>{tk(v)}</p></div>
    </div>
  );
  const shown = rows.filter((r) => !q.trim() || r.name.toLowerCase().includes(q.trim().toLowerCase()) || (r.phone || "").includes(q.trim()));

  return (
    <div className="space-y-5">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#0a2a78] via-[#0d3fa8] to-[#1383c9] px-6 py-7 text-white shadow-[0_20px_50px_-15px_rgba(10,42,120,.6)] min-[900px]:px-8">
        <Wallet size={160} strokeWidth={0.8} className="pointer-events-none absolute -bottom-6 right-6 text-white/10" />
        <div className="relative">
          <p className="text-[11px] font-black uppercase tracking-[.2em] text-cyan-200">Diagnostic Panel</p>
          <h1 className="mt-1 text-[30px] font-black tracking-tight">Commission Ledger</h1>
          <p className="mt-1 text-sm text-blue-100">Doctor ar agent-er commission due, paid ar balance</p>
        </div>
      </div>

      {!det && (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex rounded-full bg-white p-1 shadow-sm ring-1 ring-slate-100">
              {[["DOCTOR", "Doctors", Stethoscope], ["AGENT", "Agents", Briefcase]].map(([k, l, I]: any) => (
                <button key={k} onClick={() => setTab(k)} className={`inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-sm font-bold transition ${tab === k ? "bg-gradient-to-r from-blue-600 to-cyan-500 text-white shadow-md shadow-blue-500/30" : "text-slate-600"}`}><I size={15} />{l}</button>
              ))}
            </div>
            <div className="relative min-w-[220px] flex-1">
              <Search size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name or phone..." className="h-11 w-full rounded-full border border-slate-200 bg-white pl-11 pr-4 text-sm font-medium text-slate-900 outline-none placeholder:text-slate-400 focus:border-blue-400 focus:ring-4 focus:ring-blue-100 [color-scheme:light]" />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3 min-[900px]:gap-4">
            <Tile t="Total earned" v={sum("earned")} c="text-slate-900" ic={Coins} g="from-blue-500 to-blue-600" bg="from-blue-50 to-white" />
            <Tile t="Paid" v={sum("paid")} c="text-emerald-600" ic={CheckCircle2} g="from-emerald-400 to-teal-500" bg="from-emerald-50 to-white" />
            <Tile t="Balance due" v={sum("balance")} c="text-rose-600" ic={Hourglass} g="from-orange-400 to-rose-500" bg="from-orange-50 to-white" />
          </div>
          <div className="grid gap-3 min-[900px]:grid-cols-2">
            {rows.length === 0 && <div className="rounded-3xl border border-dashed border-slate-200 bg-white p-8 text-center text-sm text-slate-500 min-[900px]:col-span-2">No records</div>}
            {rows.length > 0 && shown.length === 0 && <div className="rounded-3xl border border-dashed border-slate-200 bg-white p-8 text-center text-sm text-slate-500 min-[900px]:col-span-2">No match for “{q}”</div>}
            {shown.map((r) => (
              <button key={r.id} onClick={() => { setSel(r.id); setMsg(""); }}
                className="flex w-full items-center justify-between gap-3 rounded-3xl border border-slate-100 bg-white p-4 text-left shadow-[0_10px_40px_-12px_rgba(15,23,42,.10)] transition hover:-translate-y-0.5 hover:border-blue-200">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-cyan-500 text-base font-black text-white">{r.name.trim().charAt(0).toUpperCase()}</span>
                  <div className="min-w-0">
                    <div className="truncate font-black text-slate-900">{r.name}</div>
                    <div className="text-xs text-slate-500">{r.phone || "—"} · {r.orders} orders</div>
                    <div className="mt-0.5 text-xs text-slate-500">Earned {tk(r.earned)} · Paid {tk(r.paid)}</div>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <div className={`rounded-full px-3 py-1 text-sm font-black ${r.balance > 0 ? "bg-rose-50 text-rose-600" : "bg-emerald-50 text-emerald-600"}`}>{tk(r.balance)}</div>
                  <ChevronRight size={16} className="text-slate-400" />
                </div>
              </button>
            ))}
          </div>
        </>
      )}

      {det && (
        <>
          <div className="flex items-center justify-between">
            <button onClick={() => setSel(null)} className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-sm font-bold text-blue-600 shadow-sm ring-1 ring-slate-100"><ArrowLeft size={16} /> Back</button>
            <button onClick={() => printStatement(det)} className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-4 py-2 text-sm font-bold text-white"><Printer size={14} /> Statement</button>
          </div>
          <div className={WRAP + " flex items-center gap-4"}>
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-cyan-500 text-xl font-black text-white">{det.referrer.name.trim().charAt(0).toUpperCase()}</span>
            <div><div className="text-xl font-black text-slate-900">{det.referrer.name}</div><div className="text-xs font-semibold text-slate-500">{det.referrer.type} · {det.referrer.phone || "—"}</div></div>
          </div>
          <div className="grid grid-cols-3 gap-3 min-[900px]:gap-4">
            <Tile t="Earned" v={det.earned} c="text-slate-900" ic={Coins} g="from-blue-500 to-blue-600" bg="from-blue-50 to-white" />
            <Tile t="Paid" v={det.paid} c="text-emerald-600" ic={CheckCircle2} g="from-emerald-400 to-teal-500" bg="from-emerald-50 to-white" />
            <Tile t="Balance" v={det.balance} c={det.balance > 0 ? "text-rose-600" : "text-emerald-600"} ic={Hourglass} g="from-orange-400 to-rose-500" bg="from-orange-50 to-white" />
          </div>

          <div className="grid gap-5 min-[900px]:grid-cols-2 min-[900px]:items-start">
            <div className={WRAP + " space-y-3"}>
              <div className="flex items-center gap-2 text-[17px] font-black text-slate-900"><HandCoins size={19} className="text-blue-600" />Pay / Payment dien</div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className={ui.label}>Amount (৳)</label>
                  <input className={ui.field} inputMode="decimal" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} /></div>
                <div><label className={ui.label}>Method</label>
                  <select className={ui.field} value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value })}>
                    {METHODS.map((m) => <option key={m}>{m}</option>)}</select></div>
                <div><label className={ui.label}>TrxID / Ref</label>
                  <input className={ui.field} value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} /></div>
                <div><label className={ui.label}>Note</label>
                  <input className={ui.field} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} /></div>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <button className={ui.btn} disabled={busy} onClick={pay}>{busy ? "Saving…" : "Save payment"}</button>
                {det.balance > 0 && <button className={ui.btnGhost} onClick={() => setForm({ ...form, amount: String(det.balance) })}>Full balance {tk(det.balance)}</button>}
                {msg && <span className="text-sm font-semibold text-slate-600">{msg}</span>}
              </div>
            </div>

            <div className={WRAP}>
              <div className="mb-2 flex items-center gap-2 text-[17px] font-black text-slate-900"><Wallet size={19} className="text-blue-600" />Payment history</div>
              {det.payouts.length === 0 && <div className="text-sm text-slate-500">Ekhono kono payment hoyni</div>}
              {det.payouts.map((p) => (
                <div key={p.id} className={`flex items-center justify-between border-b border-slate-100 py-2.5 text-sm last:border-0 ${p.voidedAt ? "opacity-50" : ""}`}>
                  <div>
                    <div className={`font-semibold ${p.voidedAt ? "line-through" : ""}`}>{tk(p.amount)} · {p.method}</div>
                    <div className="text-xs text-slate-500">{day(p.paidAt)}{p.reference ? ` · ${p.reference}` : ""}{p.note ? ` · ${p.note}` : ""}</div>
                    {p.voidedAt && <div className="text-xs text-rose-600">VOID: {p.voidReason}</div>}
                  </div>
                  {!p.voidedAt && <button onClick={() => voidPay(p)} className="flex items-center gap-1 text-xs font-semibold text-rose-600"><Ban size={13} /> Void</button>}
                </div>
              ))}
            </div>
          </div>

          <div className={WRAP}>
            <div className="mb-3 flex items-center gap-2 text-[17px] font-black text-slate-900"><Receipt size={19} className="text-blue-600" />Orders</div>
            <div className="hidden overflow-x-auto min-[900px]:block">
              <table className="w-full text-sm">
                <thead><tr className="text-left text-xs text-slate-500"><th className="py-1">Date</th><th>Order</th><th className="text-right">Bill</th><th className="text-right">Comm.</th><th className="text-right">Paid</th><th className="pl-2">Status</th></tr></thead>
                <tbody>
                  {det.commissions.map((c) => (
                    <tr key={c.id} className="border-t border-slate-100">
                      <td className="py-2">{day(c.date)}</td><td>{c.orderNo}</td>
                      <td className="text-right">{tk(c.base)}</td><td className="text-right font-semibold">{tk(c.amount)}</td><td className="text-right">{tk(c.paid)}</td>
                      <td className="pl-2"><span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${stCls[c.status]}`}>{c.status}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="space-y-2.5 min-[900px]:hidden">
              {det.commissions.map((c) => (
                <div key={c.id} className="rounded-2xl bg-slate-50 p-3 text-sm">
                  <div className="flex items-center justify-between"><span className="font-black text-slate-900">{c.orderNo}</span><span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${stCls[c.status]}`}>{c.status}</span></div>
                  <div className="text-xs text-slate-500">{day(c.date)}</div>
                  <div className="mt-1.5 grid grid-cols-3 text-xs"><span>Bill<b className="block text-slate-900">{tk(c.base)}</b></span><span>Comm.<b className="block text-slate-900">{tk(c.amount)}</b></span><span>Paid<b className="block text-emerald-600">{tk(c.paid)}</b></span></div>
                </div>
              ))}
            </div>
            {det.commissions.length === 0 && <div className="text-sm text-slate-500">No orders yet</div>}
          </div>
        </>
      )}
    </div>
  );
}
