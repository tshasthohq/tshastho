"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, Bike, ChevronLeft, Store } from "lucide-react";

const money = (v: any) => `৳${(Number(v) || 0).toFixed(2)}`;
const ago = (d: any) => {
  if (!d) return "—";
  const h = Math.floor((Date.now() - new Date(d).getTime()) / 3600000);
  if (h < 1) return "less than 1 hr ago";
  if (h < 24) return `${h} hr ago`;
  return `${Math.floor(h / 24)} d ago`;
};
const inputCls =
  "w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-base text-slate-900 placeholder:text-slate-500 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100";
const btn = "min-h-[44px] rounded-xl px-4 text-sm font-bold transition active:scale-95 disabled:opacity-50";

async function api(url: string, method = "GET", body?: any) {
  const res = await fetch(url, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || "Request failed");
  return data;
}

type Ask = { title: string; hint: string; field?: string; initial?: string; numeric?: boolean; confirmLabel: string; onSubmit: (text: string) => void } | null;

function AskModal({ a, onClose }: { a: NonNullable<Ask>; onClose: () => void }) {
  const [text, setText] = useState(a.initial || "");
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/60 p-3 sm:items-center" onClick={onClose}>
      <div className="w-full max-w-md rounded-3xl bg-white p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <h3 className="text-lg font-black text-slate-900">{a.title}</h3>
        <p className="mt-1 text-sm text-slate-600">{a.hint}</p>
        {a.field && <input autoFocus value={text} onChange={(e) => setText(e.target.value)} placeholder={a.field} inputMode={a.numeric ? "decimal" : undefined} className={`${inputCls} mt-3`} />}
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button onClick={onClose} className={`${btn} bg-slate-100 text-slate-800`}>Back</button>
          <button onClick={() => { a.onSubmit(text.trim()); onClose(); }} className={`${btn} bg-indigo-600 text-white`}>{a.confirmLabel}</button>
        </div>
      </div>
    </div>
  );
}

export default function SettlementsPage() {
  const [data, setData] = useState<any>(null);
  const [ledger, setLedger] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [ask, setAsk] = useState<Ask>(null);
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const notify = (type: "ok" | "err", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 3500);
  };

  const load = useCallback(async () => {
    try {
      const [d, l] = await Promise.all([
        api("/api/admin/delivery/settlements"),
        api("/api/admin/delivery/rider-ledger"),
      ]);
      setData(d);
      setLedger(l);
      setError("");
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const run = async (key: string, body: any, okText: (r: any) => string, url = "/api/admin/delivery/settlements") => {
    setBusy(key);
    try {
      const r = await api(url, "POST", body);
      await load();
      notify("ok", okText(r));
    } catch (e: any) {
      notify("err", e.message || "Failed");
    } finally {
      setBusy(null);
    }
  };

  const t = data?.totals;
  const tiles = t
    ? [
        { label: "Cash with riders", value: money(t.riderCash), cls: "bg-amber-50 border-amber-200 text-amber-900" },
        { label: "Ready to pay pharmacies", value: money(t.ready), cls: "bg-emerald-50 border-emerald-200 text-emerald-900" },
        { label: "Waiting for rider cash", value: money(t.waiting), cls: "bg-white border-slate-200 text-slate-900" },
        { label: "Rider shortfalls", value: money(ledger?.total || 0), cls: ledger?.total > 0 ? "bg-red-50 border-red-200 text-red-900" : "bg-white border-slate-200 text-slate-900" },
      ]
    : [];

  return (
    <div className="min-h-screen bg-slate-50 pb-24 text-slate-900" style={{ colorScheme: "light" }}>
      <div className="mx-auto max-w-4xl space-y-4 px-4">
        <div className="mt-4 rounded-3xl bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950 p-5 text-white shadow-xl">
          <Link href="/admin/delivery" className="inline-flex items-center gap-1 text-sm font-semibold text-slate-300 hover:text-white">
            <ChevronLeft size={16} /> Delivery
          </Link>
          <h1 className="mt-2 text-3xl font-black tracking-tight">Settlements</h1>
          <p className="mt-1 text-sm text-slate-300">Rider cash and pharmacy payouts for Tshastho delivery</p>
        </div>

        {error && <div className="rounded-2xl border border-red-300 bg-red-50 p-4 text-sm text-red-800">{error}</div>}
        {loading && <div className="h-28 animate-pulse rounded-2xl bg-slate-200" />}

        {t && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {tiles.map((x) => (
              <div key={x.label} className={`rounded-2xl border p-4 ${x.cls}`}>
                <p className="text-xs font-bold uppercase tracking-wide text-slate-600">{x.label}</p>
                <p className="mt-1 text-3xl font-black">{x.value}</p>
              </div>
            ))}
          </div>
        )}

        <p className="rounded-2xl bg-white p-4 text-sm text-slate-600 shadow-sm">
          How it works: the rider delivers and holds the cash. When the rider hands it over, press <b>Receive</b>. That amount then
          becomes <b>ready</b> for the pharmacy. After you pay the pharmacy outside this app (bKash, bank), press <b>Mark paid</b>.
        </p>

        {data && (
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-base font-black text-slate-900"><Bike size={18} /> Cash with riders</h2>
            {data.riders.length === 0 && (
              <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-600">No rider holds any cash right now.</div>
            )}
            {data.riders.map((r: any) => (
              <div key={r.riderId} className="flex items-center gap-3 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-100 text-lg font-black text-amber-800">
                  {(r.name || "?").charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-base font-black text-slate-900">{r.name}</p>
                  <p className="text-sm text-slate-600">{r.count} delivery(s) · oldest {ago(r.oldest)}</p>
                  <p className="text-xl font-black text-amber-800">{money(r.amount)}</p>
                </div>
                <button
                  disabled={busy === r.riderId}
                  onClick={() =>
                    setAsk({
                      title: `Receive ${money(r.amount)} from ${r.name}?`,
                      hint: "Count the cash in your hand and enter exactly what you received. If it is less, the difference is recorded as this rider's shortfall.",
                      field: "Amount you actually received (৳)",
                      initial: String(r.amount),
                      numeric: true,
                      confirmLabel: "Cash received",
                      onSubmit: (val) => {
                        if (val === "") { notify("err", "Enter the amount you received"); return; }
                        run(r.riderId, { action: "receive_rider_cash", riderId: r.riderId, received: val }, (x) =>
                          x.shortfall > 0 ? `Received ${money(x.received)}. Shortfall ${money(x.shortfall)} recorded` : `Received ${money(x.total)}`
                        );
                      },
                    })
                  }
                  className={`${btn} bg-indigo-600 text-white`}
                >
                  Receive
                </button>
              </div>
            ))}

            {ledger && ledger.owing.length > 0 && (
              <>
                <h2 className="flex items-center gap-2 pt-2 text-base font-black text-slate-900"><AlertTriangle size={18} /> Riders who owe Tshastho</h2>
                {ledger.owing.map((o: any) => (
                  <div key={o.riderId} className="flex items-center gap-3 rounded-3xl border border-red-200 bg-white p-4 shadow-sm">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-red-100 text-lg font-black text-red-800">
                      {(o.name || "?").charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-base font-black text-slate-900">{o.name}</p>
                      <p className="text-sm text-slate-600">Short on earlier cash handovers</p>
                      <p className="text-xl font-black text-red-700">{money(o.balance)}</p>
                    </div>
                    <button
                      disabled={busy === "owe" + o.riderId}
                      onClick={() =>
                        setAsk({
                          title: `Repayment from ${o.name}`,
                          hint: `This rider owes ${money(o.balance)}. Enter the amount you received now.`,
                          field: "Amount received (৳)",
                          initial: String(o.balance),
                          numeric: true,
                          confirmLabel: "Record repayment",
                          onSubmit: (val) =>
                            run("owe" + o.riderId, { action: "repay", riderId: o.riderId, amount: val }, (x) => `Repaid ${money(x.paid)}. Still owes ${money(x.remaining)}`, "/api/admin/delivery/rider-ledger"),
                        })
                      }
                      className={`${btn} bg-slate-900 text-white`}
                    >
                      Repaid
                    </button>
                  </div>
                ))}
              </>
            )}

            {ledger && ledger.history.length > 0 && (
              <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
                <p className="mb-1 text-sm font-black text-slate-900">Recent rider shortfalls and repayments</p>
                {ledger.history.slice(0, 8).map((h: any) => (
                  <div key={h.id} className="flex items-start justify-between gap-3 border-t border-slate-100 py-2 text-sm first:border-t-0">
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900">{h.riderName}</p>
                      <p className="text-slate-600">{h.type === "SHORTFALL" ? "Short" : "Repaid"} · {ago(h.createdAt)}</p>
                    </div>
                    <b className={h.type === "SHORTFALL" ? "text-red-700" : "text-emerald-700"}>
                      {h.type === "SHORTFALL" ? "+" : "−"}{money(h.amount)}
                    </b>
                  </div>
                ))}
              </div>
            )}

            <h2 className="flex items-center gap-2 pt-2 text-base font-black text-slate-900"><Store size={18} /> Owed to pharmacies</h2>
            {data.pharmacies.length === 0 && (
              <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-600">No pharmacy is owed anything right now.</div>
            )}
            {data.pharmacies.map((p: any) => (
              <div key={p.pharmacyId} className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-base font-black text-slate-900">{p.shopName}</p>
                    {p.phone && <a href={`tel:${p.phone}`} className="text-sm font-semibold text-indigo-700">{p.phone}</a>}
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Ready to pay</p>
                    <p className="text-2xl font-black text-emerald-700">{money(p.ready)}</p>
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between gap-3">
                  <p className="text-sm text-slate-600">
                    {p.readyJobs} delivery(s) ready{p.waiting > 0 && <> · {money(p.waiting)} still with riders ({p.waitingJobs})</>}
                  </p>
                  <button
                    disabled={p.ready <= 0 || busy === p.pharmacyId}
                    onClick={() =>
                      setAsk({
                        title: `Mark ${money(p.ready)} as paid to ${p.shopName}?`,
                        hint: "Do this after you have sent the money (bKash, bank). Add the transaction ID if you have one.",
                        field: "Transaction ID (optional)",
                        confirmLabel: "Mark paid",
                        onSubmit: (ref) => run(p.pharmacyId, { action: "pay_pharmacy", pharmacyId: p.pharmacyId, reference: ref }, (x) => `Paid ${money(x.total)}`),
                      })
                    }
                    className={`${btn} bg-emerald-600 text-white`}
                  >
                    Mark paid
                  </button>
                </div>
              </div>
            ))}
          </section>
        )}
      </div>

      {toast && (
        <div className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-4">
          <div className={`rounded-2xl px-4 py-3 text-sm font-bold text-white shadow-2xl ${toast.type === "ok" ? "bg-slate-900" : "bg-red-600"}`}>{toast.text}</div>
        </div>
      )}
      {ask && <AskModal a={ask} onClose={() => setAsk(null)} />}
    </div>
  );
}
