"use client";

import { useCallback, useEffect, useState } from "react";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { ui } from "@/lib/diagnostic/ui";
import { Banknote, Pencil, Ban, Lock, Wallet, Coins, Receipt, Hourglass, Percent, HandCoins, RotateCcw, CalendarDays, FlaskConical, Stethoscope, TrendingUp, CheckCircle2, ListChecks } from "lucide-react";

type Exp = { id: string; date: string; category: string; amount: number; method: string; note: string | null; voidedAt: string | null; voidReason: string | null };
type Data = {
  range: { from: string; to: string };
  kpi: Record<string, number>;
  method: Record<string, { in: number; refund: number }>;
  daily: { d: string; v: number }[];
  expensesByCat: { category: string; amount: number }[];
  topTests: { name: string; count: number; revenue: number }[];
  topReferrers: { name: string; type: string; orders: number; amount: number }[];
  dues: { id: string; orderNo: string; date: string; due: number; patient: string | null; phone: string | null }[];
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
const WRAP = "rounded-3xl border border-slate-100 bg-white p-5 shadow-[0_10px_40px_-12px_rgba(15,23,42,.10)]";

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
    if (!ef.category || !(Number(ef.amount) > 0)) return setMsg("Enter a category and amount");
    const body = { category: ef.category, amount: Number(ef.amount), method: ef.method, note: ef.note, ...(ef.date ? { date: ef.date } : {}) };
    let ok = false;
    if (editId) {
      const reason = window.prompt("Reason for edit:");
      if (!reason || reason.trim().length < 3) return;
      ok = await call(`/api/diagnostic/accounts/expenses/${editId}`, "PATCH", { action: "EDIT", reason, ...body });
    } else ok = await call("/api/diagnostic/accounts/expenses", "POST", body);
    if (ok) { setEf(EMPTY); setEditId(null); load(); }
  }
  async function voidExp(e: Exp) {
    const reason = window.prompt(`${e.category} ${tk(e.amount)} , reason for voiding:`);
    if (!reason || reason.trim().length < 3) return;
    if (await call(`/api/diagnostic/accounts/expenses/${e.id}`, "PATCH", { action: "VOID", reason })) load();
  }
  async function closeDay() {
    if (!data || actual === "") return setMsg("Enter the actual cash");
    if (await call("/api/diagnostic/accounts/closing", "POST", { date: data.closeDay.date, actual: Number(actual), note: cnote })) load();
  }

  if (loading || !user) return <div className="p-6 text-slate-500">Loading…</div>;
  const k = data?.kpi;
  const maxV = Math.max(1, ...(data?.daily.map((x) => Math.abs(x.v)) ?? [1]));
  const preset = (a: string, b: string) => { setFrom(a); setTo(b); };
  const cd = data?.closeDay;
  const liveDiff = cd && actual !== "" ? Number(actual) - cd.expected : null;
  const methodTotal = Math.max(1, ...Object.values(data?.method ?? {}).map((v) => v.in));

  const tiles = k ? [
    { l: "Collection", v: k.collection, ic: Banknote, c: "from-emerald-400 to-teal-500", bg: "from-emerald-50 to-white" },
    { l: "Refund", v: k.refunds, ic: RotateCcw, c: "from-rose-400 to-rose-500", bg: "from-rose-50 to-white" },
    { l: "Expense", v: k.expenseTotal, ic: Wallet, c: "from-red-400 to-rose-600", bg: "from-red-50 to-white" },
    { l: "Commission paid", v: k.commissionPaid, ic: HandCoins, c: "from-amber-400 to-orange-500", bg: "from-amber-50 to-white" },
    { l: "Billed", v: k.billed, ic: Receipt, c: "from-blue-500 to-blue-600", bg: "from-blue-50 to-white" },
    { l: "Discount", v: k.discount, ic: Percent, c: "from-violet-400 to-purple-500", bg: "from-violet-50 to-white" },
    { l: "Due (this range)", v: k.rangeDue, ic: Hourglass, c: "from-orange-400 to-orange-500", bg: "from-orange-50 to-white" },
    { l: "Commission earned", v: k.commissionEarned, ic: Coins, c: "from-yellow-400 to-amber-500", bg: "from-yellow-50 to-white" },
  ] : [];
  const presets: [string, string, string][] = [["Today", shift(0), shift(0)], ["Yesterday", shift(-1), shift(-1)], ["7 days", shift(-6), shift(0)], ["Monthly", shift(0).slice(0, 8) + "01", shift(0)], ["Yearly", shift(0).slice(0, 4) + "-01-01", shift(0)]];

  return (
    <div className="space-y-5">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#0a2a78] via-[#0d3fa8] to-[#1383c9] px-6 py-7 text-white shadow-[0_20px_50px_-15px_rgba(10,42,120,.6)] min-[900px]:px-8">
        <Banknote size={170} strokeWidth={0.8} className="pointer-events-none absolute -bottom-8 right-6 text-white/10" />
        <div className="relative flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-black uppercase tracking-[.2em] text-cyan-200">Diagnostic Panel</p>
            <h1 className="mt-1 text-[30px] font-black tracking-tight">Accounts</h1>
            <p className="mt-1 text-sm text-blue-100">Collection, expenses, commission and cash closing</p>
          </div>
          {k && (
            <div className="rounded-2xl bg-white/10 px-5 py-3 ring-1 ring-white/20 backdrop-blur">
              <p className="text-xs font-bold text-blue-100">Net (collection − refund − expense − commission paid)</p>
              <p className={`text-[30px] font-black leading-tight ${k.net < 0 ? "text-rose-200" : ""}`}>{tk(k.net)}</p>
            </div>
          )}
        </div>
      </div>

      <section className="flex flex-wrap items-center gap-2 rounded-3xl border border-slate-100 bg-white p-3.5 shadow-[0_10px_40px_-12px_rgba(15,23,42,.10)]">
        {presets.map(([l, a, b]) => (
          <button key={l} onClick={() => preset(a, b)} className={`flex items-center gap-2 rounded-full px-4 py-2 text-[13px] font-bold transition ${from === a && to === b ? "bg-gradient-to-r from-blue-600 to-blue-500 text-white shadow-md shadow-blue-500/30" : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"}`}>
            <CalendarDays size={14} className={from === a && to === b ? "text-white" : "text-blue-600"} />{l}
          </button>
        ))}
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <input type="date" className={ui.field + " !w-auto !rounded-full"} value={from} onChange={(e) => setFrom(e.target.value)} />
          <span className="text-xs font-bold text-slate-400">to</span>
          <input type="date" className={ui.field + " !w-auto !rounded-full"} value={to} onChange={(e) => setTo(e.target.value)} />
        </div>
      </section>
      {msg && <div className="flex items-center gap-2 rounded-2xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white"><CheckCircle2 size={16} />{msg}<button onClick={() => setMsg("")} className="ml-auto text-xs text-white/60">Dismiss</button></div>}

      {k && data && (
        <>
          <div className="grid grid-cols-2 gap-4 min-[900px]:grid-cols-4">
            {tiles.map((t) => (
              <div key={t.l} className={`flex items-center gap-2 rounded-3xl border border-white bg-gradient-to-br ${t.bg} p-3 min-[900px]:gap-3 min-[900px]:p-4 shadow-[0_10px_40px_-12px_rgba(15,23,42,.12)]`}>
                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-lg min-[900px]:h-[50px] min-[900px]:rounded-2xl min-[900px]:w-[50px] ${t.c}`}><t.ic size={22} /></span>
                <div className="min-w-0"><p className="truncate text-[11px] font-bold text-slate-600 min-[900px]:text-[12px]">{t.l}</p><p className="truncate text-[16px] font-black leading-tight text-slate-900 min-[900px]:text-[21px]">{tk(t.v)}</p></div>
              </div>
            ))}
          </div>
          <p className="px-1 text-xs text-slate-500">{k.orders} orders ({k.cancelled} cancelled)</p>

          <div className="grid gap-5 min-[900px]:grid-cols-[1.4fr_1fr]">
            <div className={WRAP}>
              <h3 className="mb-3 flex items-center gap-2 text-[17px] font-black text-slate-900"><TrendingUp size={19} className="text-blue-600" />Daily collection <span className="text-xs font-semibold text-slate-400">(net of refund)</span></h3>
              <div className="flex h-40 items-end gap-1">
                {data.daily.map((x) => (
                  <div key={x.d} className="flex h-full flex-1 flex-col items-center justify-end" title={`${x.d}: ${tk(x.v)}`}>
                    <div className={`w-full rounded-t ${x.v < 0 ? "bg-rose-400" : "bg-gradient-to-t from-blue-600 to-teal-400"}`} style={{ height: `${Math.max(2, (Math.abs(x.v) / maxV) * 100)}%` }} />
                  </div>
                ))}
              </div>
              <div className="mt-1.5 flex justify-between text-[10px] font-semibold text-slate-400"><span>{data.daily[0]?.d}</span><span>{data.daily[data.daily.length - 1]?.d}</span></div>
            </div>

            <div className={WRAP}>
              <h3 className="mb-3 flex items-center gap-2 text-[17px] font-black text-slate-900"><Wallet size={19} className="text-blue-600" />Payment method-wise</h3>
              {Object.keys(data.method).length === 0 && <p className="text-sm text-slate-500">No payments</p>}
              <div className="space-y-3">
                {Object.entries(data.method).map(([m, v]) => (
                  <div key={m}>
                    <div className="flex justify-between text-sm"><span className="font-bold text-slate-700">{m}</span><span className="font-black text-slate-900">{tk(v.in)}{v.refund > 0 && <span className="ml-1 text-xs font-semibold text-rose-600">- {tk(v.refund)}</span>}</span></div>
                    <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-gradient-to-r from-blue-600 to-teal-400" style={{ width: `${Math.max(3, (v.in / methodTotal) * 100)}%` }} /></div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="grid gap-5 min-[900px]:grid-cols-2">
            <div className={WRAP}>
              <h3 className="mb-3 flex items-center gap-2 text-[17px] font-black text-slate-900"><FlaskConical size={19} className="text-blue-600" />Top tests (revenue)</h3>
              <div className="divide-y divide-slate-50">
                {data.topTests.map((t, i) => (
                  <div key={t.name} className="flex items-center justify-between gap-2 py-2 text-sm">
                    <span className="flex min-w-0 items-center gap-2"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-50 text-[11px] font-black text-blue-700">{i + 1}</span><span className="truncate font-semibold text-slate-800">{t.name}</span><span className="text-xs text-slate-400">×{t.count}</span></span>
                    <span className="font-black text-slate-900">{tk(t.revenue)}</span>
                  </div>
                ))}
                {data.topTests.length === 0 && <div className="text-sm text-slate-500">—</div>}
              </div>
            </div>
            <div className={WRAP}>
              <h3 className="mb-3 flex items-center gap-2 text-[17px] font-black text-slate-900"><Stethoscope size={19} className="text-blue-600" />Top doctor / agent (commission)</h3>
              <div className="divide-y divide-slate-50">
                {data.topReferrers.map((r) => (
                  <div key={r.name + r.type} className="flex items-center justify-between gap-2 py-2 text-sm">
                    <span className="min-w-0 truncate"><span className="font-semibold text-slate-800">{r.name}</span> <span className="text-xs text-slate-400">{r.type} ×{r.orders}</span></span>
                    <span className="font-black text-slate-900">{tk(r.amount)}</span>
                  </div>
                ))}
                {data.topReferrers.length === 0 && <div className="text-sm text-slate-500">—</div>}
              </div>
            </div>
          </div>

          <div className={WRAP}>
            <h3 className="mb-3 flex items-center gap-2 text-[17px] font-black text-slate-900"><Lock size={19} className="text-blue-600" />Cash closing</h3>
            {cd && (
              <div className="space-y-3">
                <div className="rounded-2xl bg-slate-50 p-3 text-sm text-slate-600">
                  Date: <b className="text-slate-900">{cd.date}</b> (last day of the range) · Cash in {tk(cd.cashIn)} − refund {tk(cd.cashRefund)} − expense {tk(cd.cashExp)} − commission {tk(cd.cashComm)}
                </div>
                <div className="flex items-center justify-between rounded-2xl bg-gradient-to-r from-blue-50 to-teal-50 p-4"><span className="text-sm font-semibold text-slate-700">Expected cash</span><span className="text-2xl font-black text-slate-900">{tk(cd.expected)}</span></div>
                <div className="grid gap-3 min-[900px]:grid-cols-2">
                  <div><label className={ui.label}>Actual cash (ginte pawa)</label><input className={ui.field} inputMode="decimal" value={actual} onChange={(e) => setActual(e.target.value)} /></div>
                  <div><label className={ui.label}>{cd.record ? "Reason for edit" : "Note"}</label><input className={ui.field} value={cnote} onChange={(e) => setCnote(e.target.value)} /></div>
                </div>
                {liveDiff !== null && <div className={`inline-flex rounded-full px-3 py-1.5 text-sm font-bold ${liveDiff === 0 ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}>Difference: {tk(liveDiff)} {liveDiff === 0 ? "✓ matches" : liveDiff > 0 ? "(over)" : "(short)"}</div>}
                <div><button className={ui.btn} onClick={closeDay}><Lock size={14} className="mr-1 inline" />{cd.record ? "Update closing" : "Close day"}</button></div>
              </div>
            )}
            {data.closings.length > 0 && (
              <div className="mt-4 divide-y divide-slate-100 border-t border-slate-100 pt-2 text-sm">
                {data.closings.map((x) => (
                  <div key={x.date} className="flex flex-wrap justify-between gap-x-3 py-1.5"><span className="font-semibold text-slate-700">{x.date}</span><span>Exp {tk(x.expected)} · Act {tk(x.actual)} · <b className={x.difference === 0 ? "text-emerald-600" : "text-rose-600"}>{tk(x.difference)}</b></span></div>
                ))}
              </div>
            )}
          </div>

          <div className="grid gap-5 min-[900px]:grid-cols-[1fr_1.15fr] min-[900px]:items-start">
            <div className={WRAP + " min-[900px]:sticky min-[900px]:top-24"}>
              <h3 className="mb-3 flex items-center gap-2 text-[17px] font-black text-slate-900"><Wallet size={19} className="text-blue-600" />{editId ? "Expense edit" : "Expense add"}</h3>
              <datalist id="cats">{CATS.map((c) => <option key={c} value={c} />)}</datalist>
              <div className="grid grid-cols-2 gap-3">
                <div><label className={ui.label}>Category</label><input list="cats" className={ui.field} value={ef.category} onChange={(e) => setEf({ ...ef, category: e.target.value })} /></div>
                <div><label className={ui.label}>Amount (৳)</label><input className={ui.field} inputMode="decimal" value={ef.amount} onChange={(e) => setEf({ ...ef, amount: e.target.value })} /></div>
                <div><label className={ui.label}>Method</label><select className={ui.field} value={ef.method} onChange={(e) => setEf({ ...ef, method: e.target.value })}>{METHODS.map((m) => <option key={m}>{m}</option>)}</select></div>
                <div><label className={ui.label}>Date (khali = ekhon)</label><input type="date" className={ui.field} value={ef.date} onChange={(e) => setEf({ ...ef, date: e.target.value })} /></div>
                <div className="col-span-2"><label className={ui.label}>Note</label><input className={ui.field} value={ef.note} onChange={(e) => setEf({ ...ef, note: e.target.value })} /></div>
              </div>
              <div className="mt-4 flex gap-2"><button className={ui.btn} onClick={saveExpense}>{editId ? "Update" : "Add expense"}</button>{editId && <button className={ui.btnGhost} onClick={() => { setEditId(null); setEf(EMPTY); }}>Cancel</button>}</div>
            </div>

            <div className={WRAP}>
              <h3 className="mb-3 flex items-center gap-2 text-[17px] font-black text-slate-900"><ListChecks size={19} className="text-blue-600" />Expenses</h3>
              {data.expensesByCat.length > 0 && <div className="mb-3 flex flex-wrap gap-2 text-xs">{data.expensesByCat.map((c) => <span key={c.category} className="rounded-full bg-slate-100 px-3 py-1">{c.category}: <b>{tk(c.amount)}</b></span>)}</div>}
              {data.expenses.length === 0 && <p className="text-sm text-slate-500">No expenses in this range.</p>}
              {data.expenses.map((e) => (
                <div key={e.id} className={`flex items-center justify-between gap-3 border-b border-slate-100 py-2.5 text-sm last:border-0 ${e.voidedAt ? "opacity-50" : ""}`}>
                  <div className="min-w-0">
                    <div className={`font-semibold ${e.voidedAt ? "line-through" : ""}`}>{e.category} · {tk(e.amount)} · {e.method}</div>
                    <div className="text-xs text-slate-500">{e.date.slice(0, 10)}{e.note ? ` · ${e.note}` : ""}</div>
                    {e.voidedAt && <div className="text-xs text-rose-600">VOID: {e.voidReason}</div>}
                  </div>
                  {!e.voidedAt && (
                    <div className="flex shrink-0 gap-3 text-xs font-semibold">
                      <button className="text-blue-600" onClick={() => { setEditId(e.id); setEf({ category: e.category, amount: String(e.amount), method: e.method, note: e.note || "", date: e.date.slice(0, 10) }); window.scrollTo({ top: document.body.scrollHeight / 2, behavior: "smooth" }); }}><Pencil size={13} className="inline" /> Edit</button>
                      <button className="text-rose-600" onClick={() => voidExp(e)}><Ban size={13} className="inline" /> Void</button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className={WRAP}>
            <h3 className="mb-3 flex items-center gap-2 text-[17px] font-black text-slate-900"><Hourglass size={19} className="text-blue-600" />Baki (due) orders</h3>
            {data.dues.length === 0 && <div className="text-sm text-slate-500">No dues ✓</div>}
            {data.dues.map((o) => (
              <div key={o.id} className="flex justify-between border-b border-slate-100 py-2 text-sm last:border-0">
                <span>{o.orderNo} · {o.patient || "—"} {o.phone && <span className="text-slate-400">{o.phone}</span>}</span>
                <span className="font-black text-rose-600">{tk(o.due)}</span>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
