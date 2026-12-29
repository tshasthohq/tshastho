"use client";
import { useEffect, useState } from "react";
import { CalendarDays, CalendarRange, ArrowRight, RefreshCw } from "lucide-react";

const TZ = 6 * 3600 * 1000;
export const bdToday = () => new Date(Date.now() + TZ).toISOString().slice(0, 10);
export const bdYmd = (iso: string | Date) => new Date(new Date(iso).getTime() + TZ).toISOString().slice(0, 10);
const add = (s: string, k: number) => new Date(new Date(`${s}T00:00:00Z`).getTime() + k * 86400000).toISOString().slice(0, 10);
export const PRESETS = [
  { k: "today", label: "Today" }, { k: "yesterday", label: "Yesterday" }, { k: "7d", label: "7 Days" },
  { k: "month", label: "Monthly" }, { k: "year", label: "Yearly" },
];
export function rangeFor(k: string): [string, string] {
  const t = bdToday();
  switch (k) {
    case "all": return ["", ""];
    case "today": return [t, t];
    case "yesterday": return [add(t, -1), add(t, -1)];
    case "7d": return [add(t, -6), t];
    case "3m": return [add(t, -89), t];
    case "6m": return [add(t, -179), t];
    case "year": return [`${t.slice(0, 4)}-01-01`, t];
    default: return [`${t.slice(0, 8)}01`, t];
  }
}

/** Shared date filter: Today / Yesterday / 7 Days / Monthly / Yearly / Custom
 *  (+ optional All). Asia/Dhaka boundaries. onChange(from,to,preset);
 *  All = ("",""). Backward compatible with old RangeBar callers. */
export default function RangeBar({ initial = "month", from, to, busy, onChange, onRefresh, allowAll = false, compact = false }: {
  initial?: string; from: string; to: string; busy?: boolean;
  onChange: (f: string, t: string, preset?: string) => void; onRefresh?: () => void;
  allowAll?: boolean; compact?: boolean;
}) {
  const [preset, setPreset] = useState(initial);
  const [cFrom, setCFrom] = useState(from), [cTo, setCTo] = useState(to);
  useEffect(() => { if (preset !== "custom") { setCFrom(from); setCTo(to); } }, [from, to, preset]);
  const pick = (k: string) => {
    setPreset(k);
    if (k === "custom") { setCFrom(from || bdToday()); setCTo(to || bdToday()); return; }
    const [f, t] = rangeFor(k); onChange(f, t, k);
  };
  const custom = preset === "custom";
  const chips = [...(allowAll ? [{ k: "all", label: "All" }] : []), ...PRESETS];
  const chipCls = (on: boolean) => `flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] font-bold transition ${on ? "bg-gradient-to-r from-[#0456a8] via-[#0ea0a9] to-[#20b884] text-white shadow-md shadow-blue-500/30" : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"}`;
  return (
    <section className={`rounded-3xl border border-white/80 bg-white/80 shadow-[0_10px_40px_-12px_rgba(15,23,42,.10)] backdrop-blur ${compact ? "p-2.5" : "p-3.5"}`}>
      <div className="flex flex-wrap items-center gap-2">
        <div className="-mx-1 flex max-w-full gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {chips.map((x) => (
            <button key={x.k} type="button" onClick={() => pick(x.k)} className={chipCls(preset === x.k)}>
              <CalendarDays size={15} className={preset === x.k ? "text-white" : "text-blue-600"} />{x.label}
            </button>
          ))}
          <button type="button" onClick={() => pick("custom")} className={chipCls(custom)}>
            <CalendarRange size={15} className={custom ? "text-white" : "text-cyan-700"} />Custom
          </button>
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          {custom && (
            <>
              <div className="flex max-w-full flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white px-3 py-1.5 text-[13px] font-semibold text-slate-700">
                <input type="date" aria-label="From date" value={cFrom} max={cTo || undefined} onChange={(e) => setCFrom(e.target.value)} className="min-h-[40px] w-[132px] min-w-0 bg-transparent outline-none" />
                <ArrowRight size={14} className="shrink-0 text-slate-400" />
                <input type="date" aria-label="To date" value={cTo} min={cFrom || undefined} onChange={(e) => setCTo(e.target.value)} className="min-h-[40px] w-[132px] min-w-0 bg-transparent outline-none" />
              </div>
              <button type="button" onClick={() => cFrom && cTo && onChange(cFrom <= cTo ? cFrom : cTo, cFrom <= cTo ? cTo : cFrom, "custom")} disabled={!cFrom || !cTo} className="min-h-[44px] rounded-full bg-gradient-to-r from-[#0456a8] via-[#0ea0a9] to-[#20b884] px-6 text-[13px] font-black text-white shadow-md shadow-blue-500/30 transition hover:brightness-110 disabled:opacity-50">Apply</button>
            </>
          )}
          {!custom && preset !== "all" && from && to && (
            <span className="rounded-full bg-slate-50 px-3 py-1.5 text-[12px] font-bold text-slate-600">{from === to ? from : `${from} → ${to}`}</span>
          )}
          {onRefresh && <button type="button" onClick={onRefresh} aria-label="Refresh" className="flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-50"><RefreshCw size={15} className={busy ? "animate-spin" : ""} /></button>}
        </div>
      </div>
    </section>
  );
}
