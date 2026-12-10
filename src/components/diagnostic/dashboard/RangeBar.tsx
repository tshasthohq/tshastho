"use client";
import { useState } from "react";
import { CalendarDays, CalendarRange, ArrowRight, RefreshCw } from "lucide-react";

const TZ = 6 * 3600 * 1000;
export const bdToday = () => new Date(Date.now() + TZ).toISOString().slice(0, 10);
const add = (s: string, k: number) => new Date(new Date(`${s}T00:00:00Z`).getTime() + k * 86400000).toISOString().slice(0, 10);
export const PRESETS = [
  { k: "today", label: "Today" }, { k: "yesterday", label: "Yesterday" }, { k: "7d", label: "7 Days" }, { k: "month", label: "This Month" },
  { k: "3m", label: "3 Months" }, { k: "6m", label: "6 Months" }, { k: "year", label: "This Year" },
];
export function rangeFor(k: string): [string, string] {
  const t = bdToday();
  switch (k) {
    case "today": return [t, t];
    case "yesterday": return [add(t, -1), add(t, -1)];
    case "7d": return [add(t, -6), t];
    case "3m": return [add(t, -89), t];
    case "6m": return [add(t, -179), t];
    case "year": return [`${t.slice(0, 4)}-01-01`, t];
    default: return [`${t.slice(0, 8)}01`, t];
  }
}

export default function RangeBar({ initial = "month", from, to, busy, onChange, onRefresh }: {
  initial?: string; from: string; to: string; busy?: boolean; onChange: (f: string, t: string) => void; onRefresh?: () => void;
}) {
  const [preset, setPreset] = useState(initial);
  const [cFrom, setCFrom] = useState(from), [cTo, setCTo] = useState(to);
  const pick = (k: string) => { setPreset(k); if (k === "custom") { setCFrom(from); setCTo(to); return; } const [f, t] = rangeFor(k); onChange(f, t); };
  const custom = preset === "custom";
  return (
    <section className="rounded-3xl border border-white/80 bg-white/80 p-3.5 shadow-[0_10px_40px_-12px_rgba(15,23,42,.10)] backdrop-blur">
      <div className="flex flex-wrap items-center gap-2">
        {PRESETS.map((x) => (
          <button key={x.k} onClick={() => pick(x.k)} className={`flex items-center gap-2 rounded-full px-4 py-2 text-[13px] font-bold transition ${preset === x.k ? "bg-gradient-to-r from-blue-600 to-blue-500 text-white shadow-md shadow-blue-500/30" : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"}`}>
            <CalendarDays size={15} className={preset === x.k ? "text-white" : "text-blue-600"} />{x.label}
          </button>
        ))}
        <button onClick={() => pick("custom")} className={`flex items-center gap-2 rounded-full border px-4 py-2 text-[13px] font-bold transition ${custom ? "border-cyan-300 bg-cyan-50 text-cyan-800" : "border-cyan-200 bg-white text-cyan-800 hover:bg-cyan-50"}`}><CalendarRange size={15} />Custom Date</button>
        <div className="ml-auto flex flex-wrap items-center gap-2.5">
          <div className="flex max-w-full items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-1.5 text-[13px] font-semibold text-slate-700">
            <input type="date" value={custom ? cFrom : from} max={(custom ? cTo : to) || undefined} onChange={(e) => { if (!custom) { setPreset("custom"); setCTo(to); } setCFrom(e.target.value); }} className="w-[112px] min-w-0 bg-transparent outline-none" />
            <ArrowRight size={14} className="text-slate-400" />
            <input type="date" value={custom ? cTo : to} min={(custom ? cFrom : from) || undefined} onChange={(e) => { if (!custom) { setPreset("custom"); setCFrom(from); } setCTo(e.target.value); }} className="w-[112px] min-w-0 bg-transparent outline-none" />
          </div>
          <button onClick={() => cFrom && cTo && onChange(cFrom <= cTo ? cFrom : cTo, cFrom <= cTo ? cTo : cFrom)} disabled={!custom || !cFrom || !cTo} className="h-10 rounded-full bg-gradient-to-r from-blue-600 to-blue-500 px-7 text-[13px] font-black text-white shadow-md shadow-blue-500/30 transition hover:brightness-110 disabled:opacity-60">Apply</button>
          {onRefresh && <button onClick={onRefresh} aria-label="Refresh" className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-50"><RefreshCw size={15} className={busy ? "animate-spin" : ""} /></button>}
        </div>
      </div>
    </section>
  );
}
