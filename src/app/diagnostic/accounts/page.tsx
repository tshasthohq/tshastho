"use client";

import { useCallback, useEffect, useState } from "react";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { ui } from "@/lib/diagnostic/ui";
import { Banknote, Pencil, Ban, Lock } from "lucide-react";

type Exp = { id: string; date: string; category: string; amount: number; method: string; note: string | null; voidedAt: string | null; voidReason: string | null };
type Data = {
  range: { from: string; to: string };
  kpi: Record<string, number>;
  method: Record<string, { in: number; refund: number }>;
  daily: { d: string; v: number }[];
  expensesByCat: { category: string; amount: number }[];
  topTests: { name: string; count: number; revenue: number }[];
  topReferrers: { name: string; type: string; orders: number; amount: number }[];
  dues: { id: string; orderNo: string; date: string; due: number; patient: string; phone: string }[];
  expenses: Exp[];
  closings: { date: string; expected: number; actual: number; difference: number; note: string | null }[];
  closeDay: { date: string; expected: number; cashIn: number; cashRefund: number; cashExp: number; cashComm: number; record: { actual: number; expected: number; difference: number; note: string | null } | null };
};

const tk = (n: number) => "৳" + Number(n || 0).toLocaleString("en-US", { maximumFractionDigits: 2 });
const ymd = (d: Date) => new Date(d.getTime() + 6 * 3600 * 1000).toISOString().slice(0, 10);
const shift = (k: number) => ymd(new Date(Date.now() + k * 86400000));
const METHODS = ["CASH", "BKASH", "NAGAD", "ROCKET", "BANK", "CHEQUE", "OTHER"];
const CATS = ["Rent", "Salary", "Reagent / Kit", "Electricity", "Internet", "Transport", "Maintenance", "Marketing", "Other"];
const EMPTY = { category: "", amount: "", method: "CASH", note: "", date: "" };

export default function AccountsPage() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER", "SUPER_ADMIN"]);
  const [from, setFrom] = useState(shift(0));
  const [to, setTo] = useState(shift(0));
  const [data, setData] = useState<Data | null>(null);
  const [msg, setMsg] = useState("");
  const [ef, setEf] = useState<Record<string, string>>(EMPTY);
  const [editId, setEditId] = useState<string | null>(null);
  const [actual, setActual] = useState("");
  const [cnote, setCnote] = useState("");

  const load = useCallback(async () => {
    const r = await fetch(`/api/diagnostic/accounts?from=${from}&to=${to}`, { credentials: "include" });
    const d = await r.json();
    if (d.success) { setData(d); setActual(d.closeDay.record ? String(d.closeDay.record.actual) : ""); setCnote(""); }
  }, [from, to]);
  useEffect(() => { if (user) load(); }, [user, load]);

  const call = async (url: string, method: string, body: unknown) => {
    const r = await fetch(url, { method, credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const d = await r.json();
    if (!r.ok) { setMsg(d.message || "Hoyni"); return false; }
    setMsg("Saved ✓");
    return true;
  };

  async function saveExpense() {
    if (!ef.category || !(Number(ef.amount) > 0)) return setMsg("Category ar amount din");
    const body = { category: ef.category, amount: Number(ef.amount), method: ef.method, note: ef.note, ...(ef.date ? { date: ef.date } : {}) };
    let ok = false;
    if (editId) {
      const reason = window.prompt("Edit-er karon likhun:");
      if (!reason || reason.trim().length < 3) return;
      ok = await call(`/api/diagnostic/accounts/expenses/${editId}`, "PATCH", { action: "EDIT", reason, ...body });
    } else ok = await call("/api/diagnostic/accounts/expenses", "POST", body);
    if (ok) { setEf(EMPTY); setEditId(null); load(); }
  }
  async function voidExp(e: Exp) {
    const reason = window.prompt(`${e.category} ${tk(e.amount)} void-er karon:`);
    if (!reason || reason.trim().length < 3) return;
    if (await call(`/api/diagnostic/accounts/expenses/${e.id}`, "PATCH", { action: "VOID", reason })) load();
  }
  async function closeDay() {
    if (!data || actual === "") return setMsg("Actual cash din");
    if (await call("/api/diagnostic/accounts/closing", "POST", { date: data.closeDay.date, actual: Number(actual), note: cnote })) load();
  }

  if (loading || !user) return <div className="p-6 text-slate-500">Loading…</div>;
  const k = data?.kpi;
  const maxV = Math.max(1, ...(data?.daily.map((x) => Math.abs(x.v)) ?? [1]));
  const Card = ({ t, v, c = "text-slate-800" }: { t: string; v: number; c?: string }) => (
    <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
      <div className="text-[11px] font-medium text-slate-500">{t}</div>
      <div className={`mt-0.5 text-lg font-bold ${c}`}>{tk(v)}</div>
    </div>
  );
  const Box = ({ t, children }: { t: string; children: React.ReactNode }) => (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"><div className="mb-2 font-semibold text-slate-800">{t}</div>{children}</div>
  );
  const preset = (a: string, b: string) => { setFrom(a); setTo(b); };
  const cd = data?.closeDay;
  const liveDiff = cd && actual !== "" ? Number(actual) - cd.expected : null;

  return (
    <div className="mx-auto max-w-4xl space-y-4 p-4">
      <div className="rounded-3xl bg-gradient-to-r from-blue-600 to-teal-500 p-5 text-white shadow-lg">
        <div className="flex items-center gap-2 text-lg font-bold"><Banknote size={20} /> Accounts</div>
        <div className="text-sm text-white/80">Collection, expense, commission ar cash closing</div>
        {k && <div className="mt-3"><div className="text-xs text-white/80">Net (collection − refund − expense − commission paid)</div><div className="text-3xl font-bold">{tk(k.net)}</div></div>}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {[["Today", shift(0), shift(0)], ["Yesterday", shift(-1), shift(-1)], ["7 days", shift(-6), shift(0)], ["This month", shift(0).slice(0, 8) + "01", shift(0)]].map(([l, a, b]) => (
          <button key={l} onClick={() => preset(a, b)} className={`rounded-full px-3 py-1.5 text-sm font-semibold ${from === a && to === b ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-600"}`}>{l}</button>
        ))}
        <input type="date" className={ui.field + " !w-auto"} value={from} onChange={(e) => setFrom(e.target.value)} />
        <input type="date" className={ui.field + " !w-auto"} value={to} onChange={(e) => setTo(e.target.value)} />
      </div>
      {msg && <div className="text-sm text-slate-600">{msg}</div>}

      {k && data && (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Card t="Collection" v={k.collection} c="text-emerald-600" />
            <Card t="Refund" v={k.refunds} c="text-rose-600" />
            <Card t="Expense" v={k.expenseTotal} c="text-rose-600" />
            <Card t="Commission paid" v={k.commissionPaid} c="text-amber-600" />
            <Card t="Billed" v={k.billed} />
            <Card t="Discount" v={k.discount} />
            <Card t="Due (this range)" v={k.rangeDue} c="text-rose-600" />
            <Card t="Commission earned" v={k.commissionEarned} c="text-amber-600" />
          </div>
          <div className="text-xs text-slate-500">{k.orders} orders ({k.cancelled} cancelled)</div>

          <Box t="Daily collection (net of refund)">
            <div className="flex h-28 items-end gap-1">
              {data.daily.map((x) => (
                <div key={x.d} className="flex flex-1 flex-col items-center justify-end" title={`${x.d}: ${tk(x.v)}`}>
                  <div className={`w-full rounded-t ${x.v < 0 ? "bg-rose-400" : "bg-gradient-to-t from-blue-600 to-teal-400"}`} style={{ height: `${Math.max(2, (Math.abs(x.v) / maxV) * 100)}%` }} />
                </div>
              ))}
            </div>
            <div className="mt-1 flex justify-between text-[10px] text-slate-400"><span>{data.daily[0]?.d}</span><span>{data.daily[data.daily.length - 1]?.d}</span></div>
          </Box>

          <Box t="Payment method-wise">
            {Object.keys(data.method).length === 0 && <div className="text-sm text-slate-500">Kono payment nai</div>}
            {Object.entries(data.method).map(([m, v]) => (
              <div key={m} className="flex justify-between border-b border-slate-100 py-1.5 text-sm last:border-0">
                <span className="font-medium">{m}</span><span>{tk(v.in)}{v.refund > 0 && <span className="text-rose-600"> − {tk(v.refund)}</span>}</span>
              </div>
            ))}
          </Box>

          <div className="grid gap-4 sm:grid-cols-2">
            <Box t="Top tests (revenue)">
              {data.topTests.map((t) => (<div key={t.name} className="flex justify-between py-1 text-sm"><span className="truncate pr-2">{t.name} <span className="text-slate-400">×{t.count}</span></span><span className="font-semibold">{tk(t.revenue)}</span></div>))}
              {data.topTests.length === 0 && <div className="text-sm text-slate-500">—</div>}
            </Box>
            <Box t="Top doctor / agent (commission)">
              {data.topReferrers.map((r) => (<div key={r.name + r.type} className="flex justify-between py-1 text-sm"><span className="truncate pr-2">{r.name} <span className="text-slate-400">{r.type} ×{r.orders}</span></span><span className="font-semibold">{tk(r.amount)}</span></div>))}
              {data.topReferrers.length === 0 && <div className="text-sm text-slate-500">—</div>}
            </Box>
          </div>

          <Box t="Cash closing">
            {cd && (
              <div className="space-y-3">
                <div className="text-sm text-slate-600">Date: <b>{cd.date}</b> (range-er sesh din) · Cash in {tk(cd.cashIn)} − refund {tk(cd.cashRefund)} − expense {tk(cd.cashExp)} − commission {tk(cd.cashComm)}</div>
                <div className="flex items-center justify-between rounded-xl bg-slate-50 p-3"><span className="text-sm font-medium">Expected cash</span><span className="text-xl font-bold">{tk(cd.expected)}</span></div>
                <div className="grid grid-cols-2 gap-3">
                  <div><label className={ui.label}>Actual cash (ginte pawa)</label><input className={ui.field} inputMode="decimal" value={actual} onChange={(e) => setActual(e.target.value)} /></div>
                  <div><label className={ui.label}>{cd.record ? "Edit-er karon" : "Note"}</label><input className={ui.field} value={cnote} onChange={(e) => setCnote(e.target.value)} /></div>
                </div>
                {liveDiff !== null && <div className={`text-sm font-semibold ${liveDiff === 0 ? "text-emerald-600" : "text-rose-600"}`}>Difference: {tk(liveDiff)} {liveDiff === 0 ? "✓ mile geche" : liveDiff > 0 ? "(beshi)" : "(kom)"}</div>}
                <button className={ui.btn} onClick={closeDay}><Lock size={14} className="mr-1 inline" />{cd.record ? "Update closing" : "Close day"}</button>
              </div>
            )}
            {data.closings.length > 0 && (
              <div className="mt-3 border-t border-slate-100 pt-2 text-sm">
                {data.closings.map((x) => (<div key={x.date} className="flex justify-between py-1"><span>{x.date}</span><span>Exp {tk(x.expected)} · Act {tk(x.actual)} · <b className={x.difference === 0 ? "text-emerald-600" : "text-rose-600"}>{tk(x.difference)}</b></span></div>))}
              </div>
            )}
          </Box>

          <Box t={editId ? "Expense edit" : "Expense add"}>
            <datalist id="cats">{CATS.map((c) => <option key={c} value={c} />)}</datalist>
            <div className="grid grid-cols-2 gap-3">
              <div><label className={ui.label}>Category</label><input list="cats" className={ui.field} value={ef.category} onChange={(e) => setEf({ ...ef, category: e.target.value })} /></div>
              <div><label className={ui.label}>Amount (৳)</label><input className={ui.field} inputMode="decimal" value={ef.amount} onChange={(e) => setEf({ ...ef, amount: e.target.value })} /></div>
              <div><label className={ui.label}>Method</label><select className={ui.field} value={ef.method} onChange={(e) => setEf({ ...ef, method: e.target.value })}>{METHODS.map((m) => <option key={m}>{m}</option>)}</select></div>
              <div><label className={ui.label}>Date (khali = ekhon)</label><input type="date" className={ui.field} value={ef.date} onChange={(e) => setEf({ ...ef, date: e.target.value })} /></div>
              <div className="col-span-2"><label className={ui.label}>Note</label><input className={ui.field} value={ef.note} onChange={(e) => setEf({ ...ef, note: e.target.value })} /></div>
            </div>
            <div className="mt-3 flex gap-2"><button className={ui.btn} onClick={saveExpense}>{editId ? "Update" : "Add expense"}</button>{editId && <button className={ui.btnGhost} onClick={() => { setEditId(null); setEf(EMPTY); }}>Cancel</button>}</div>
            <div className="mt-3">
              {data.expensesByCat.length > 0 && <div className="mb-2 flex flex-wrap gap-2 text-xs">{data.expensesByCat.map((c) => <span key={c.category} className="rounded-full bg-slate-100 px-2 py-1">{c.category}: {tk(c.amount)}</span>)}</div>}
              {data.expenses.map((e) => (
                <div key={e.id} className={`flex items-center justify-between border-b border-slate-100 py-2 text-sm last:border-0 ${e.voidedAt ? "opacity-50" : ""}`}>
                  <div><div className={`font-semibold ${e.voidedAt ? "line-through" : ""}`}>{e.category} · {tk(e.amount)} · {e.method}</div>
                    <div className="text-xs text-slate-500">{e.date.slice(0, 10)}{e.note ? ` · ${e.note}` : ""}</div>
                    {e.voidedAt && <div className="text-xs text-rose-600">VOID: {e.voidReason}</div>}</div>
                  {!e.voidedAt && <div className="flex gap-3 text-xs font-semibold">
                    <button className="text-blue-600" onClick={() => { setEditId(e.id); setEf({ category: e.category, amount: String(e.amount), method: e.method, note: e.note || "", date: e.date.slice(0, 10) }); window.scrollTo({ top: document.body.scrollHeight / 2, behavior: "smooth" }); }}><Pencil size={13} className="inline" /> Edit</button>
                    <button className="text-rose-600" onClick={() => voidExp(e)}><Ban size={13} className="inline" /> Void</button></div>}
                </div>
              ))}
            </div>
          </Box>

          <Box t="Baki (due) orders">
            {data.dues.length === 0 && <div className="text-sm text-slate-500">Kono due nai ✓</div>}
            {data.dues.map((o) => (<div key={o.id} className="flex justify-between border-b border-slate-100 py-1.5 text-sm last:border-0"><span>{o.orderNo} · {o.patient || "—"} {o.phone && <span className="text-slate-400">{o.phone}</span>}</span><span className="font-semibold text-rose-600">{tk(o.due)}</span></div>))}
          </Box>
        </>
      )}
    </div>
  );
}
