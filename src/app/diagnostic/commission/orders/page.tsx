"use client";
import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { ui } from "@/lib/diagnostic/ui";
import { ArrowLeft, Loader2, Download, Printer } from "lucide-react";

const todayD = () => new Date(Date.now() + 6 * 3600000).toISOString().slice(0, 10);
const add = (s: string, k: number) => {
  const d = new Date(s + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + k);
  return d.toISOString().slice(0, 10);
};
const money = (v: number) => (v < 0 ? "-" : "") + "৳" + Math.round(Math.abs(v)).toLocaleString("en-US");
const PRESETS: [string, string][] = [["today", "Aj"], ["7d", "7 din"], ["15d", "15 din"], ["month", "Ei mash"], ["lastmonth", "Gato mash"], ["3m", "3 mash"], ["year", "Ei bochhor"], ["custom", "Custom"]];
function rangeFor(k: string, t: string): [string, string] {
  switch (k) {
    case "today": return [t, t];
    case "7d": return [add(t, -6), t];
    case "15d": return [add(t, -14), t];
    case "lastmonth": { const e = add(t.slice(0, 8) + "01", -1); return [e.slice(0, 8) + "01", e]; }
    case "3m": return [add(t, -89), t];
    case "year": return [t.slice(0, 4) + "-01-01", t];
    default: return [t.slice(0, 8) + "01", t];
  }
}
const STAT: [string, string][] = [["all", "Shob"], ["due", "Commission baki"], ["paid", "Commission shesh"]];

function Stat({ label, v, tone }: { label: string; v: number; tone?: string }) {
  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-3 shadow-sm">
      <div className="text-[11px] text-slate-500">{label}</div>
      <div className={"text-lg font-black " + (tone || "")}>{money(v)}</div>
    </div>
  );
}

export default function CommissionBoard() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER"]);
  const init = rangeFor("month", todayD());
  const [preset, setPreset] = useState("month");
  const [from, setFrom] = useState(init[0]);
  const [to, setTo] = useState(init[1]);
  const [referrerId, setReferrerId] = useState("");
  const [status, setStatus] = useState("all");
  const [d, setD] = useState<any>(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setBusy(true); setMsg("");
    const p = new URLSearchParams({ from, to, status });
    if (referrerId) p.set("referrerId", referrerId);
    const r = await fetch("/api/diagnostic/commission/orders?" + p.toString(), { credentials: "include" });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (r.ok) setD(j); else setMsg(j.message || "Load hoyni");
  }, [from, to, status, referrerId]);
  useEffect(() => { if (user) load(); }, [user, load]);

  function pick(k: string) {
    setPreset(k);
    if (k !== "custom") { const [a, b] = rangeFor(k, todayD()); setFrom(a); setTo(b); }
  }
  function csv() {
    if (!d) return;
    const L: any[][] = [["Memo", "Date", "Patient", "Bill", "Discount", "Commission", "Paid", "Due", "Retained", "Patient due", "Parties"]];
    for (const r of d.rows) L.push([r.orderNo, String(r.date).slice(0, 10), r.patient, r.total, r.discount, r.commission, r.commissionPaid, r.commissionDue, r.retained, r.orderDue, r.parties.map((p: any) => p.role + ":" + p.name + ":" + p.amount).join(" | ")]);
    const body = L.map((r) => r.map((x) => '"' + String(x).replace(/"/g, '""') + '"').join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([body], { type: "text/csv" }));
    a.download = `commission-orders-${from}_${to}.csv`;
    a.click();
  }

  if (loading || !user) return <div className="p-10 flex justify-center"><Loader2 className="animate-spin" /></div>;
  const t = d?.totals;

  return (
    <div className="mx-auto max-w-3xl space-y-4 p-4">
      <Link href="/diagnostic/commission" className="inline-flex items-center gap-1 text-sm text-slate-500 print:hidden"><ArrowLeft size={14} /> Commission</Link>
      <div className="rounded-3xl bg-gradient-to-r from-blue-600 to-teal-500 p-5 text-white">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-lg font-semibold">Order-wise Commission</div>
            <div className="text-sm opacity-90">Prottek order-e bill, commission ar amader hate koto thaklo</div>
          </div>
          <div className="flex gap-2 print:hidden">
            <button className="rounded-2xl bg-white/20 p-2" onClick={csv} title="CSV"><Download size={16} /></button>
            <button className="rounded-2xl bg-white/20 p-2" onClick={() => window.print()} title="Print"><Printer size={16} /></button>
          </div>
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1 print:hidden">
        {PRESETS.map(([k, l]) => <button key={k} onClick={() => pick(k)} className={(preset === k ? ui.btn : ui.btnGhost) + " whitespace-nowrap"}>{l}</button>)}
      </div>
      {preset === "custom" && (
        <div className="flex items-center gap-2 print:hidden">
          <input type="date" className={ui.field} value={from} onChange={(e) => setFrom(e.target.value)} />
          <span className="text-slate-400">–</span>
          <input type="date" className={ui.field} value={to} onChange={(e) => setTo(e.target.value)} />
        </div>
      )}
      <div className="grid grid-cols-2 gap-2 print:hidden">
        <select className={ui.field} value={referrerId} onChange={(e) => setReferrerId(e.target.value)}>
          <option value="">Shob referrer</option>
          {d?.referrers?.map((r: any) => <option key={r.id} value={r.id}>{r.name} ({r.type})</option>)}
        </select>
        <select className={ui.field} value={status} onChange={(e) => setStatus(e.target.value)}>
          {STAT.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
      </div>
      {msg && <div className={ui.card + " text-sm"}>{msg}</div>}
      {busy && !d && <div className="flex justify-center p-6"><Loader2 className="animate-spin" /></div>}

      {d && t && (
        <>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            <Stat label={t.orders + " ta order-er bill"} v={t.bill} />
            <Stat label="Discount" v={t.discount} />
            <Stat label="Commission (mot)" v={t.commission} />
            <Stat label="Commission deya hoyeche" v={t.paid} tone="text-emerald-700" />
            <Stat label="Commission baki" v={t.due} tone="text-amber-700" />
            <Stat label="Amader hate (commission-er por)" v={t.retained} tone="text-blue-700" />
          </div>
          {t.heldDue > 0 && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
              <b>{money(t.heldDue)}</b> commission baki ache emon order-e patient-er taka ekhono due. Patient puro na dile ei commission dewa uchit na.
            </div>
          )}
          {d.rows.length === 0 && <div className={ui.card + " text-sm text-slate-500"}>Kono order nai</div>}
          {d.rows.map((r: any) => (
            <div key={r.orderId} className={ui.card + " space-y-2"}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-sm font-semibold">Memo {r.orderNo} <span className="text-xs font-normal text-slate-400">{String(r.date).slice(0, 10)}</span></div>
                  <div className="text-xs text-slate-500">{r.patient}</div>
                </div>
                <div className="text-right">
                  <div className="text-lg font-black">{money(r.total)}</div>
                  {r.discount > 0 && <div className="text-[11px] text-slate-400">discount {money(r.discount)}</div>}
                </div>
              </div>
              <div className="space-y-1">
                {r.parties.map((p: any) => (
                  <div key={p.id} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-1.5 text-xs">
                    <span>{p.role === "AGENT" ? "Agent" : "Dr."} {p.name}</span>
                    <span>
                      <b>{money(p.amount)}</b>{" "}
                      <span className={p.due <= 0 ? "text-emerald-700" : p.paid > 0 ? "text-amber-700" : "text-rose-600"}>
                        {p.due <= 0 ? "Paid" : p.paid > 0 ? "Partial, baki " + money(p.due) : "Baki"}
                      </span>
                    </span>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2 text-xs">
                <span className="text-slate-500">Commission {money(r.commission)} · deya {money(r.commissionPaid)}</span>
                <span className="font-semibold text-blue-700">Amader hate {money(r.retained)}</span>
              </div>
              {r.held && <div className="rounded-lg bg-amber-50 px-2 py-1 text-[11px] text-amber-800">Patient-er due {money(r.orderDue)} ache, commission dewar age shotorko</div>}
            </div>
          ))}
          {d.count > d.rows.length && <div className="text-xs text-slate-400">Prothom {d.rows.length} ta dekhano hocche (mot {d.count})</div>}
        </>
      )}
    </div>
  );
}
