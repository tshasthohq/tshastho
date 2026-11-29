"use client";

import { useCallback, useEffect, useState } from "react";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { ui } from "@/lib/diagnostic/ui";
import { Wallet, ArrowLeft, Printer, Ban, ChevronRight } from "lucide-react";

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
    const reason = window.prompt(`${tk(p.amount)} payout void korar karon likhun:`);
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
  const Card = ({ t, v, c }: { t: string; v: number; c: string }) => (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="text-xs font-medium text-slate-500">{t}</div>
      <div className={`mt-1 text-xl font-bold ${c}`}>{tk(v)}</div>
    </div>
  );

  return (
    <div className="mx-auto max-w-4xl space-y-4 p-4">
      <div className="rounded-3xl bg-gradient-to-r from-blue-600 to-teal-500 p-5 text-white shadow-lg">
        <div className="flex items-center gap-2 text-lg font-bold"><Wallet size={20} /> Commission Ledger</div>
        <div className="text-sm text-white/80">Doctor ar agent-er commission due, paid ar balance</div>
      </div>

      {!det && (
        <>
          <div className="flex gap-2">
            {[["DOCTOR", "Doctors"], ["AGENT", "Agents"]].map(([k, l]) => (
              <button key={k} onClick={() => setTab(k)}
                className={`rounded-full px-4 py-1.5 text-sm font-semibold ${tab === k ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-600"}`}>{l}</button>
            ))}
          </div>
          <div className="grid grid-cols-3 gap-3">
            <Card t="Total earned" v={sum("earned")} c="text-slate-800" />
            <Card t="Paid" v={sum("paid")} c="text-emerald-600" />
            <Card t="Balance due" v={sum("balance")} c="text-rose-600" />
          </div>
          <div className="space-y-2">
            {rows.length === 0 && <div className="rounded-2xl bg-white p-6 text-center text-sm text-slate-500">Kono record nai</div>}
            {rows.map((r) => (
              <button key={r.id} onClick={() => { setSel(r.id); setMsg(""); }}
                className="flex w-full items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm">
                <div>
                  <div className="font-semibold text-slate-800">{r.name}</div>
                  <div className="text-xs text-slate-500">{r.phone || "—"} · {r.orders} orders · Earned {tk(r.earned)} · Paid {tk(r.paid)}</div>
                </div>
                <div className="flex items-center gap-2">
                  <div className={`text-right text-base font-bold ${r.balance > 0 ? "text-rose-600" : "text-emerald-600"}`}>{tk(r.balance)}</div>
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
            <button onClick={() => setSel(null)} className="flex items-center gap-1 text-sm font-semibold text-blue-600"><ArrowLeft size={16} /> Back</button>
            <button onClick={() => printStatement(det)} className="flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1.5 text-sm font-semibold text-slate-700"><Printer size={14} /> Statement</button>
          </div>
          <div>
            <div className="text-xl font-bold text-slate-800">{det.referrer.name}</div>
            <div className="text-xs text-slate-500">{det.referrer.type} · {det.referrer.phone || "—"}</div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <Card t="Earned" v={det.earned} c="text-slate-800" />
            <Card t="Paid" v={det.paid} c="text-emerald-600" />
            <Card t="Balance" v={det.balance} c={det.balance > 0 ? "text-rose-600" : "text-emerald-600"} />
          </div>

          <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="font-semibold text-slate-800">Pay / Payment dien</div>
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
            <div className="flex items-center gap-3">
              <button className={ui.btn} disabled={busy} onClick={pay}>{busy ? "Saving…" : "Save payment"}</button>
              {det.balance > 0 && <button className={ui.btnGhost} onClick={() => setForm({ ...form, amount: String(det.balance) })}>Full balance {tk(det.balance)}</button>}
              {msg && <span className="text-sm text-slate-600">{msg}</span>}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="mb-2 font-semibold text-slate-800">Payment history</div>
            {det.payouts.length === 0 && <div className="text-sm text-slate-500">Ekhono kono payment hoyni</div>}
            {det.payouts.map((p) => (
              <div key={p.id} className={`flex items-center justify-between border-b border-slate-100 py-2 text-sm last:border-0 ${p.voidedAt ? "opacity-50" : ""}`}>
                <div>
                  <div className={`font-semibold ${p.voidedAt ? "line-through" : ""}`}>{tk(p.amount)} · {p.method}</div>
                  <div className="text-xs text-slate-500">{day(p.paidAt)}{p.reference ? ` · ${p.reference}` : ""}{p.note ? ` · ${p.note}` : ""}</div>
                  {p.voidedAt && <div className="text-xs text-rose-600">VOID: {p.voidReason}</div>}
                </div>
                {!p.voidedAt && <button onClick={() => voidPay(p)} className="flex items-center gap-1 text-xs font-semibold text-rose-600"><Ban size={13} /> Void</button>}
              </div>
            ))}
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="mb-2 font-semibold text-slate-800">Orders</div>
            <table className="w-full text-sm">
              <thead><tr className="text-left text-xs text-slate-500"><th className="py-1">Date</th><th>Order</th><th className="text-right">Bill</th><th className="text-right">Comm.</th><th className="text-right">Paid</th><th className="pl-2">Status</th></tr></thead>
              <tbody>
                {det.commissions.map((c) => (
                  <tr key={c.id} className="border-t border-slate-100">
                    <td className="py-1.5">{day(c.date)}</td><td>{c.orderNo}</td>
                    <td className="text-right">{tk(c.base)}</td><td className="text-right">{tk(c.amount)}</td><td className="text-right">{tk(c.paid)}</td>
                    <td className="pl-2"><span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${stCls[c.status]}`}>{c.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
