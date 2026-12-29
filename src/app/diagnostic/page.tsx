"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  TrendingUp, TrendingDown, Wallet, Receipt, Users, CalendarClock, FlaskConical, Banknote, ClipboardPlus, TestTube, CalendarCheck,
  Stethoscope, ArrowRight, ShieldCheck, Lock, FileCheck2, CircleDollarSign, Landmark, Hourglass, AlertCircle, RefreshCw, Sparkles,
  CreditCard, ReceiptText, Undo2, CalendarDays, CalendarRange, Scale, Percent, BarChart3, LineChart, AreaChart, Coins,
} from "lucide-react";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { Art } from "@/components/doctors/art";
import { useVisibleNav } from "@/components/diagnostic/dashboard/nav";
import { Spark, MainChart, Donut, money, PALETTE, BLUE, TEAL, AMBER, EXP, type Mode } from "@/components/diagnostic/dashboard/Charts";

const TZ = 6 * 3600 * 1000;
const bdToday = () => new Date(Date.now() + TZ).toISOString().slice(0, 10);
const add = (s: string, k: number) => new Date(new Date(`${s}T00:00:00Z`).getTime() + k * 86400000).toISOString().slice(0, 10);
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const fdate = (s: string) => (s && /^\d{4}-\d{2}-\d{2}/.test(s) ? `${Number(s.slice(8, 10))} ${MON[Number(s.slice(5, 7)) - 1]} ${s.slice(0, 4)}` : s || "—");

const PRESETS = [
  { k: "today", label: "Today" }, { k: "yesterday", label: "Yesterday" }, { k: "7d", label: "7 Days" }, { k: "month", label: "This Month" },
  { k: "3m", label: "3 Months" }, { k: "6m", label: "6 Months" }, { k: "year", label: "This Year" }, { k: "custom", label: "Custom" },
];
function rangeFor(k: string): [string, string] {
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

function Change({ v, invert }: { v: number | null; invert?: boolean }) {
  if (v === null) return <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-bold text-blue-600">New</span>;
  const up = v >= 0, good = invert ? !up : up;
  const Ic = up ? TrendingUp : TrendingDown;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold ${v === 0 ? "bg-slate-100 text-slate-500" : good ? "bg-emerald-50 text-emerald-600" : "bg-rose-50 text-rose-600"}`}>
      {v !== 0 && <Ic size={12} />}{up && v > 0 ? "+" : ""}{v}%
    </span>
  );
}

const Card = ({ className = "", children }: { className?: string; children: React.ReactNode }) => (
  <section className={`rounded-3xl border border-slate-100 bg-white p-6 shadow-[0_10px_40px_-12px_rgba(15,23,42,.10)] ${className}`}>{children}</section>
);
const Head = ({ title, sub, right }: { title: string; sub?: string; right?: React.ReactNode }) => (
  <div className="mb-4 flex items-start justify-between gap-3">
    <div><h3 className="whitespace-nowrap text-[17px] font-black tracking-tight text-slate-900">{title}</h3>{sub && <p className="mt-0.5 text-xs text-slate-500">{sub}</p>}</div>{right}
  </div>
);
const Empty = ({ text }: { text: string }) => <div className="flex h-full min-h-[120px] items-center justify-center rounded-2xl bg-slate-50 px-4 py-8 text-center text-sm text-slate-400">{text}</div>;

const KPI_STYLE: Record<string, { icon: any; color: string; icb: string; bg: string }> = {
  tests: { icon: FlaskConical, color: "#2563eb", icb: "from-blue-500 to-blue-600", bg: "from-blue-50 to-white" },
  patients: { icon: Users, color: "#10b981", icb: "from-emerald-500 to-green-600", bg: "from-emerald-50 to-white" },
  appointments: { icon: CalendarClock, color: "#8b5cf6", icb: "from-violet-500 to-purple-600", bg: "from-violet-50 to-white" },
  revenue: { icon: Coins, color: "#0d9488", icb: "from-teal-500 to-cyan-600", bg: "from-teal-50 to-white" },
  expense: { icon: Wallet, color: "#f97316", icb: "from-orange-400 to-orange-500", bg: "from-orange-50 to-white" },
};

const ACT: Record<string, { icon: any; cls: string }> = {
  order: { icon: ReceiptText, cls: "bg-violet-50 text-violet-600" },
  payment: { icon: CreditCard, cls: "bg-emerald-50 text-emerald-600" },
  refund: { icon: Undo2, cls: "bg-rose-50 text-rose-600" },
  expense: { icon: Wallet, cls: "bg-amber-50 text-amber-600" },
  booking: { icon: CalendarClock, cls: "bg-blue-50 text-blue-600" },
  report: { icon: FileCheck2, cls: "bg-teal-50 text-teal-600" },
};
const STATUS: Record<string, string> = {
  PENDING: "bg-amber-50 text-amber-700", CONFIRMED: "bg-blue-50 text-blue-700", COMPLETED: "bg-emerald-50 text-emerald-700",
  CONVERTED: "bg-emerald-50 text-emerald-700", CANCELLED: "bg-rose-50 text-rose-700", REJECTED: "bg-rose-50 text-rose-700",
};
const ago = (iso: string) => {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "just now"; if (s < 3600) return `${Math.floor(s / 60)} min ago`; if (s < 86400) return `${Math.floor(s / 3600)} hr ago`;
  return `${Math.floor(s / 86400)} d ago`;
};

function Clock({ open }: { open?: boolean }) {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => { setNow(new Date()); const i = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(i); }, []);
  const o = { timeZone: "Asia/Dhaka" } as const;
  const time = now ? new Intl.DateTimeFormat("en-US", { ...o, hour: "2-digit", minute: "2-digit", hour12: true }).format(now) : "--:--";
  const date = now ? new Intl.DateTimeFormat("en-US", { ...o, weekday: "long", month: "short", day: "2-digit", year: "numeric" }).format(now) : "";
  return (
    <div className="relative flex h-full flex-col justify-between overflow-hidden rounded-3xl bg-gradient-to-br from-[#1f5fe6] via-[#1b4fc9] to-[#1383c9] p-5 text-white shadow-[0_20px_50px_-15px_rgba(37,99,235,.6)] ring-1 ring-white/20">
      <svg viewBox="0 0 200 60" className="pointer-events-none absolute -bottom-1 right-0 h-16 w-48 opacity-70" fill="none"><path d="M0 34h58l8-18 12 38 10-30 8 10h104" stroke="#5eead4" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
      <p className="relative flex items-center gap-2 text-[13px] font-bold text-blue-50"><CalendarClock size={17} />Today, {date}</p>
      <p className="relative mt-2 text-[44px] font-black leading-none tracking-tight">{time}</p>
      <span className={`relative mt-3 inline-flex w-fit items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-bold ${open === false ? "bg-rose-500/90" : "bg-emerald-500/90"}`}>
        <i className="h-2 w-2 animate-pulse rounded-full bg-white" />{open === false ? "Closed" : "Live"}
      </span>
    </div>
  );
}

export default function OwnerDashboard() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER", "DIAGNOSTIC_STAFF", "SUPER_ADMIN"]);
  const groups = useVisibleNav(user?.role);
  const hrefs = useMemo(() => new Set(groups.flatMap((g) => g.items.map((i) => i.href))), [groups]);
  const [preset, setPreset] = useState("7d");
  const [[from, to], setRange] = useState<[string, string]>(() => rangeFor("7d"));
  const [cFrom, setCFrom] = useState(""), [cTo, setCTo] = useState("");
  const [mode, setMode] = useState<Mode>("bar");
  const [data, setData] = useState<any>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async (f: string, t: string) => {
    setBusy(true); setErr("");
    try {
      const r = await fetch(`/api/diagnostic/dashboard?from=${f}&to=${t}`, { credentials: "include", cache: "no-store" });
      const d = await r.json();
      if (!r.ok || !d.success) throw new Error(d.message || "Failed to load");
      setData(d);
    } catch (e: any) { setErr(e.message || "Failed to load"); }
    setBusy(false);
  }, []);
  useEffect(() => { if (user && user.role !== "SUPER_ADMIN") load(from, to); }, [user, from, to, load]);

  const pick = (k: string) => {
    setPreset(k);
    if (k === "custom") { setCFrom(from); setCTo(to); return; }
    setRange(rangeFor(k));
  };
  const apply = () => { if (cFrom && cTo) setRange(cFrom <= cTo ? [cFrom, cTo] : [cTo, cFrom]); };

  if (loading || !user) return <p className="p-6 text-slate-500">Loading...</p>;
  if (user.role === "SUPER_ADMIN") return <p className="p-6 text-slate-500">Open a specific diagnostic center to see its dashboard.</p>;

  const owner = data?.role === "OWNER";
  const name = user.name || "Owner";
  const F = data?.finance;
  const bd = F?.breakdown ?? [];
  const bdTotal = bd.reduce((x: number, y: any) => x + y.value, 0);
  const kpis: any[] = data?.kpis ?? [];

  const actions = [
    { href: "/diagnostic/reception", icon: ClipboardPlus, label: "New Order", cls: "from-blue-500 to-blue-600" },
    { href: "/diagnostic/lab", icon: FlaskConical, label: "Lab Work", cls: "from-violet-500 to-purple-600" },
    { href: "/diagnostic/total-bill", icon: ReceiptText, label: "Total Bill", cls: "from-teal-500 to-emerald-600" },
    { href: "/diagnostic/total-test", icon: FlaskConical, label: "Total Test", cls: "from-sky-500 to-blue-700" },
    { href: "/diagnostic/accounts", icon: Banknote, label: "Accounts", cls: "from-amber-400 to-orange-500" },
    { href: "/diagnostic/tests", icon: TestTube, label: "Add Test", cls: "from-sky-500 to-blue-700" },
    { href: "/diagnostic/staff", icon: Users, label: "Manage Staff", cls: "from-rose-400 to-pink-600" },
  ].filter((x) => hrefs.has(x.href));
  const more = ["/diagnostic/referrers", "/diagnostic/packages", "/diagnostic/orders"].find((h) => hrefs.has(h) && !actions.some((x) => x.href === h));
  if (actions.length < 6 && more) actions.push({ href: more, icon: Stethoscope, label: more.endsWith("referrers") ? "Doctors & Agents" : more.endsWith("packages") ? "Packages" : "Orders", cls: "from-indigo-500 to-indigo-700" });

  const cal = <CalendarDays size={15} className="text-blue-600" />;
  return (
    <div className="mx-auto max-w-[1230px] space-y-5">
      {/* Hero + clock */}
      <div className="grid gap-5 min-[900px]:grid-cols-[1fr_300px]">
        <div className="relative min-h-[190px] overflow-hidden rounded-3xl bg-gradient-to-r from-[#0a2a78] via-[#0d3fa8] to-[#1383c9] p-5 text-white shadow-[0_20px_50px_-15px_rgba(10,42,120,.6)] min-[900px]:p-8">
          <Art src="/images/dash/diag-hero.webp" className="absolute inset-y-0 right-0 h-full w-[64%] object-cover object-right [mask-image:linear-gradient(to_right,transparent,black_32%)] min-[900px]:w-[72%]" fallback={<FlaskConical size={190} strokeWidth={0.8} className="absolute -bottom-8 right-8 text-white/10" />} />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0a2a78] via-[#0a2a78]/75 to-transparent min-[900px]:via-[#0a2a78]/55" />
          <div className="relative max-w-[62%] min-[900px]:max-w-[50%]">
            <span className="hidden items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-1.5 text-[13px] font-bold ring-1 ring-white/25 backdrop-blur min-[900px]:inline-flex">Welcome Back, {name}! <span>👋</span></span>
            <div className="min-[900px]:hidden"><p className="text-[14px] font-semibold text-blue-100">Welcome Back,</p><p className="text-[21px] font-black leading-tight">{name}! 👋</p></div>
            <h1 className="mt-1.5 text-[14px] font-semibold leading-tight tracking-tight min-[900px]:mt-4 min-[900px]:text-[34px] min-[900px]:font-black">{data?.center?.name || "Tshastho Diagnostic Center"}</h1>
            <p className="mt-2 hidden text-[15px] text-blue-50/95 min-[900px]:block">Smart Diagnostics. Better Health for a Healthier Bangladesh.</p>
            {owner && hrefs.has("/diagnostic/settings") && <Link href="/diagnostic/settings" className="mt-3 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-[12px] min-[900px]:mt-5 min-[900px]:px-5 min-[900px]:py-2.5 min-[900px]:text-[13px] font-black text-blue-800 shadow-lg transition hover:bg-blue-50">View Center Details <ArrowRight size={15} /></Link>}
          </div>
        </div>
        <div className="hidden min-[900px]:contents"><Clock open={data?.center?.isOpen} /></div>
      </div>

      {/* Filter */}
      <section className="rounded-3xl border border-white/90 bg-white/90 p-4 shadow-[0_10px_40px_-12px_rgba(15,23,42,.10)] min-[900px]:hidden">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-[16px] font-black text-slate-900">{cal}Select Date Range</h3>
          <span className="flex items-center gap-1.5 text-xs font-bold text-emerald-600"><i className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />Live Data</span>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {PRESETS.filter((x) => x.k !== "custom").map((x) => (
            <button key={x.k} onClick={() => pick(x.k)} className={`flex items-center justify-center gap-1 rounded-full px-1.5 py-2.5 text-[12px] font-bold transition ${preset === x.k ? "bg-gradient-to-r from-blue-600 to-blue-500 text-white shadow-md shadow-blue-500/30" : "border border-slate-200 bg-white text-slate-700"}`}>{x.label}</button>
          ))}
          <button onClick={() => pick("custom")} className={`col-span-2 flex items-center justify-center gap-1.5 rounded-full border px-3 py-2.5 text-[12px] font-bold ${preset === "custom" ? "border-cyan-300 bg-cyan-50 text-cyan-800" : "border-cyan-200 bg-white text-cyan-800"}`}><CalendarDays size={14} />Custom Date</button>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <label className="block rounded-2xl border border-slate-200 bg-white px-3 py-2"><span className="block text-[10px] font-bold text-slate-500">Start Date</span>
            <input type="date" value={preset === "custom" ? cFrom : from} max={(preset === "custom" ? cTo : to) || undefined} onChange={(e) => { if (preset !== "custom") { setPreset("custom"); setCTo(to); } setCFrom(e.target.value); }} className="w-full min-w-0 bg-transparent text-[13px] font-bold text-slate-800 outline-none [color-scheme:light]" /></label>
          <label className="block rounded-2xl border border-slate-200 bg-white px-3 py-2"><span className="block text-[10px] font-bold text-slate-500">End Date</span>
            <input type="date" value={preset === "custom" ? cTo : to} min={(preset === "custom" ? cFrom : from) || undefined} onChange={(e) => { if (preset !== "custom") { setPreset("custom"); setCFrom(from); } setCTo(e.target.value); }} className="w-full min-w-0 bg-transparent text-[13px] font-bold text-slate-800 outline-none [color-scheme:light]" /></label>
        </div>
        <button onClick={apply} disabled={preset !== "custom" || !cFrom || !cTo} className="mt-3 h-11 w-full rounded-full bg-gradient-to-r from-blue-600 to-cyan-500 text-[14px] font-black text-white shadow-md shadow-blue-500/30 disabled:opacity-50">Apply Filter</button>
      </section>
      <section className="hidden rounded-3xl border border-white/80 bg-white/80 p-3.5 shadow-[0_10px_40px_-12px_rgba(15,23,42,.10)] backdrop-blur min-[900px]:block">
        <div className="flex flex-wrap items-center gap-2">
          {PRESETS.filter((x) => x.k !== "custom").map((x) => (
            <button key={x.k} onClick={() => pick(x.k)} className={`flex items-center gap-2 rounded-full px-4 py-2 text-[13px] font-bold transition ${preset === x.k ? "bg-gradient-to-r from-blue-600 to-blue-500 text-white shadow-md shadow-blue-500/30" : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"}`}>
              <CalendarDays size={15} className={preset === x.k ? "text-white" : "text-blue-600"} />{x.label}
            </button>
          ))}
          <button onClick={() => pick("custom")} className={`flex items-center gap-2 rounded-full border px-4 py-2 text-[13px] font-bold transition ${preset === "custom" ? "border-cyan-300 bg-cyan-50 text-cyan-800" : "border-cyan-200 bg-white text-cyan-800 hover:bg-cyan-50"}`}><CalendarRange size={15} />Custom Date</button>
          <div className="ml-auto flex flex-wrap items-center gap-2.5">
            <div className="flex max-w-full items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-1.5 text-[13px] font-semibold text-slate-700">
              <input type="date" value={preset === "custom" ? cFrom : from} max={(preset === "custom" ? cTo : to) || undefined} onChange={(e) => { if (preset !== "custom") { setPreset("custom"); setCTo(to); } setCFrom(e.target.value); }} className="w-[112px] min-w-0 bg-transparent outline-none" />
              <ArrowRight size={14} className="text-slate-400" />
              <input type="date" value={preset === "custom" ? cTo : to} min={(preset === "custom" ? cFrom : from) || undefined} onChange={(e) => { if (preset !== "custom") { setPreset("custom"); setCFrom(from); } setCTo(e.target.value); }} className="w-[112px] min-w-0 bg-transparent outline-none" />
            </div>
            <button onClick={apply} disabled={preset !== "custom" || !cFrom || !cTo} className="h-10 rounded-full bg-gradient-to-r from-blue-600 to-blue-500 px-7 text-[13px] font-black text-white shadow-md shadow-blue-500/30 transition hover:brightness-110 disabled:opacity-60">Apply</button>
            <button onClick={() => load(from, to)} aria-label="Refresh" className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-50"><RefreshCw size={15} className={busy ? "animate-spin" : ""} /></button>
          </div>
        </div>
      </section>

      {err && <div className="flex items-center gap-3 rounded-2xl border border-rose-100 bg-rose-50 px-5 py-4 text-sm font-semibold text-rose-700"><AlertCircle size={18} />{err}<button onClick={() => load(from, to)} className="ml-auto rounded-full bg-rose-600 px-4 py-1.5 text-xs font-bold text-white">Retry</button></div>}

      {/* KPIs */}
      <div className={`grid grid-cols-2 gap-4 ${owner ? "min-[900px]:grid-cols-5" : "min-[900px]:grid-cols-3"}`}>
        {!data && [0, 1, 2, 3, 4].map((i) => <div key={i} className="h-[112px] animate-pulse rounded-3xl bg-white shadow-[0_10px_40px_-12px_rgba(15,23,42,.10)]" />)}
        {kpis.map((k, ix) => {
          const st = KPI_STYLE[k.key];
          return (
            <div key={k.key} className={`relative overflow-hidden rounded-3xl border border-white bg-gradient-to-br ${st.bg} p-3.5 min-[900px]:p-4 ${kpis.length % 2 === 1 && ix === kpis.length - 1 ? "col-span-2 min-[900px]:col-span-1" : ""} shadow-[0_10px_40px_-12px_rgba(15,23,42,.12)]`}>
              <div className="flex items-center gap-2.5 min-[900px]:gap-3">
                <span className={`flex h-11 w-11 min-[900px]:h-[52px] min-[900px]:w-[52px] shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-lg ${st.icb}`}><st.icon size={24} /></span>
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-bold text-slate-700">{k.label}</p>
                  <p className="break-words text-[17px] font-black leading-tight tracking-tight text-slate-900 min-[900px]:text-[24px]">{k.money ? money(k.value) : k.value.toLocaleString("en-IN")}</p>
                </div>
              </div>
              <div className="mt-1 flex items-end justify-between gap-2">
                <div className="pb-1"><Change v={k.change} invert={k.key === "expense"} /></div>
                <div className="w-[58%]"><Spark data={k.spark} color={st.color} id={k.key} /></div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Chart + donut + snapshot */}
      <div className={`grid gap-5 ${owner ? "min-[900px]:grid-cols-[1.5fr_1.1fr_.85fr]" : "min-[900px]:grid-cols-1"}`}>
        {owner && (
          <>
            <Card className="!p-5">
              <div className="mb-2 flex items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 text-[17px] font-black tracking-tight text-slate-900"><BarChart3 size={20} className="text-blue-600" />Revenue vs Expenses</h3>
                <div className="flex items-center gap-3 text-[11px] font-semibold text-slate-600">
                  <span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full" style={{ background: BLUE }} />Revenue</span>
                  <span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full" style={{ background: EXP }} />Expenses</span>
                </div>
              </div>
              <div className="mb-1 flex justify-end">
                <div className="flex rounded-full bg-slate-50 p-1">
                  {(["bar", "line", "area"] as const).map((m) => (
                    <button key={m} onClick={() => setMode(m)} className={`rounded-full px-4 py-1 text-xs font-bold capitalize transition ${mode === m ? "bg-blue-600 text-white shadow" : "text-slate-600"}`}>{m}</button>
                  ))}
                </div>
              </div>
              {data?.series?.revenue ? <MainChart labels={data.series.labels} a={data.series.revenue} b={data.series.expense} mode={mode} /> : <div className="h-[260px] animate-pulse rounded-2xl bg-slate-50" />}
            </Card>
            <Card className="!p-5">
              <Head title="Expense Breakdown" right={hrefs.has("/diagnostic/accounts") ? <Link href="/diagnostic/accounts" className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 hover:underline">View Details <ArrowRight size={13} /></Link> : null} />
              {data && bd.length === 0 ? <Empty text="No expenses recorded in this period" /> : (
                <div className="flex flex-wrap items-center justify-center gap-4">
                  <div className="relative shrink-0">
                    <Donut data={bd} total={bdTotal} />
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center"><p className="text-[15px] font-black text-slate-900">{money(bdTotal)}</p><p className="text-[10px] font-semibold text-slate-500">Total Expenses</p></div>
                  </div>
                  <ul className="min-w-[110px] flex-1 space-y-3">
                    {bd.map((x: any, i: number) => (
                      <li key={x.name} className="flex items-center gap-2 text-[13px]">
                        <i className="h-3 w-3 shrink-0 rounded-full" style={{ background: PALETTE[i % PALETTE.length] }} />
                        <span className="flex-1 truncate font-semibold text-slate-700">{x.name}</span>
                        <span className="font-black text-slate-900">{bdTotal ? Math.round((x.value / bdTotal) * 100) : 0}%</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </Card>
            {F && (
              <Card className="!p-5">
                <Head title="Financial Snapshot" right={<span className="whitespace-nowrap rounded-full bg-slate-50 px-3 py-1 text-[11px] font-bold text-slate-600">This period</span>} />
                <div className="space-y-2.5">
                  {[
                    { l: "Cash Collected", v: F.snapshot.cash, ic: Banknote, c: "bg-emerald-100 text-emerald-600" },
                    { l: "Digital Collected", v: F.snapshot.digital, ic: Landmark, c: "bg-blue-100 text-blue-600" },
                    { l: "Outstanding", v: F.snapshot.due, ic: Hourglass, c: "bg-orange-100 text-orange-500" },
                  ].map((r) => (
                    <div key={r.l} className="flex items-center gap-3 rounded-2xl bg-slate-50/70 px-3 py-3">
                      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${r.c}`}><r.ic size={18} /></span>
                      <span className="flex-1 text-[13px] font-semibold text-slate-700">{r.l}</span>
                      <span className="text-[14px] font-black text-slate-900">{money(r.v)}</span>
                    </div>
                  ))}
                  <div className="flex items-center gap-3 rounded-2xl bg-gradient-to-r from-emerald-100 to-teal-50 px-3 py-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-200 text-emerald-700"><Scale size={18} /></span>
                    <span className="flex-1 text-[13px] font-bold text-slate-800">Total Collected</span>
                    <span className="text-[15px] font-black text-slate-900">{money(F.snapshot.collected)}</span>
                  </div>
                </div>
              </Card>
            )}
          </>
        )}
      </div>

      {/* Monthly / Activities / Quick actions */}
      <div className={`grid gap-5 ${owner ? "min-[900px]:grid-cols-[1.35fr_1fr_1fr]" : "min-[900px]:grid-cols-[1fr_1fr]"}`}>
        {owner && F && (
          <Card className="!p-5">
            <Head title="Monthly Financial Summary" sub={`${F.month.label} · month to date`} />
            <div className="grid grid-cols-2 gap-3 min-[900px]:grid-cols-4">
              {[
                { l: "Total Revenue", v: money(F.month.revenue), c: F.month.revenueChange, bg: "from-emerald-100 to-emerald-50", ic: "text-emerald-600", I: CircleDollarSign },
                { l: "Total Expenses", v: money(F.month.expense), c: F.month.expenseChange, bg: "from-rose-100 to-rose-50", ic: "text-rose-500", I: Wallet, inv: true },
                { l: "Net Profit", v: money(F.month.net), c: F.month.netChange, bg: "from-sky-100 to-sky-50", ic: "text-sky-600", I: TrendingUp },
                { l: "Profit Margin", v: F.month.margin === null ? "—" : `${F.month.margin}%`, c: undefined, bg: "from-violet-100 to-violet-50", ic: "text-violet-600", I: Percent },
              ].map((r: any) => (
                <div key={r.l} className={`flex flex-col items-center rounded-2xl bg-gradient-to-b ${r.bg} px-2 py-4 text-center ring-1 ring-white`}>
                  <r.I size={22} className={r.ic} />
                  <p className="mt-1.5 text-[12px] font-semibold text-slate-700">{r.l}</p>
                  <p className={`mt-1 text-[17px] font-black leading-tight ${String(r.v).startsWith("৳-") ? "text-rose-600" : "text-slate-900"}`}>{r.v}</p>
                  <div className="mt-1.5 h-5">{r.c !== undefined && <Change v={r.c} invert={r.inv} />}</div>
                </div>
              ))}
            </div>
            <p className="mt-3 px-1 text-[11px] text-slate-400">Changes compare with the same days of last month. Billed in selected period: {money(F.snapshot.billed)}; dues to date: {money(F.snapshot.due)}.</p>
          </Card>
        )}
        <Card className="!p-5">
          <Head title="Recent Activities" right={hrefs.has("/diagnostic/orders") ? <Link href="/diagnostic/orders" className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 hover:underline">View All <ArrowRight size={13} /></Link> : null} />
          {data && data.activities.length === 0 ? <Empty text="Nothing has happened yet" /> : (
            <ul className="space-y-3">
              {(data?.activities ?? []).slice(0, 5).map((a: any, i: number) => {
                const st = ACT[a.type] ?? ACT.order;
                return (
                  <li key={i} className="flex items-center gap-3">
                    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${st.cls}`}><st.icon size={17} /></span>
                    <div className="min-w-0 flex-1"><p className="truncate text-[13px] font-bold text-slate-800">{a.title}</p><p className="truncate text-[11px] text-slate-500">{ago(a.at)} – {a.sub}</p></div>
                    {a.amount !== undefined && <p className={`shrink-0 text-[12px] font-black ${a.sign === -1 ? "text-rose-600" : a.sign === 1 ? "text-emerald-600" : "text-slate-800"}`}>{a.sign === -1 ? "-" : a.sign === 1 ? "+" : ""}{money(a.amount)}</p>}
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
        <Card className="!p-5">
          <Head title="Quick Actions" />
          <div className="grid grid-cols-2 gap-2.5 min-[900px]:grid-cols-3">
            {actions.map((x) => (
              <Link key={x.href} href={x.href} className="group flex flex-col items-center rounded-2xl border border-slate-100 bg-white px-1.5 py-3.5 text-center shadow-sm transition hover:-translate-y-0.5 hover:border-blue-100 hover:shadow-lg">
                <span className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-md ${x.cls}`}><x.icon size={19} /></span>
                <p className="mt-2 text-[12px] font-bold leading-tight text-slate-800">{x.label}</p>
              </Link>
            ))}
          </div>
        </Card>
      </div>

      {/* Appointments / Top services / banner */}
      <div className="grid gap-5 min-[900px]:grid-cols-[1.35fr_1fr_1.05fr]">
        <Card className="!p-5">
          <Head title="Recent Appointments" right={hrefs.has("/diagnostic/bookings") ? <Link href="/diagnostic/bookings" className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 hover:underline">View All <ArrowRight size={13} /></Link> : null} />
          {data && data.recentBookings.length === 0 ? <Empty text="No bookings yet" /> : (
            <>
            <ul className="space-y-3.5 min-[900px]:hidden">
              {(data?.recentBookings ?? []).slice(0, 5).map((b: any) => (
                <li key={b.id} className="flex items-center gap-3">
                  <div className="w-[62px] shrink-0 text-[12px] font-bold leading-tight text-slate-700">{b.slot || "—"}<span className="block text-[10.5px] font-normal text-slate-400">{fdate(b.date).replace(/ \d{4}$/, "")}</span></div>
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-100 text-sm font-black text-blue-700">{String(b.name || "?").trim().charAt(0).toUpperCase()}</span>
                  <div className="min-w-0 flex-1"><p className="truncate text-[13px] font-bold text-slate-800">{b.name}</p><p className="truncate text-[11px] text-slate-500">{b.tests.length ? b.tests[0] : "—"}{b.count > 1 ? ` +${b.count - 1}` : ""}</p></div>
                  <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${STATUS[b.status] ?? "bg-slate-100 text-slate-600"}`}>{String(b.status).charAt(0) + String(b.status).slice(1).toLowerCase()}</span>
                </li>
              ))}
              {!data && [0, 1, 2].map((i) => <li key={i} className="h-10 animate-pulse rounded-xl bg-slate-50" />)}
            </ul>
            <table className="hidden w-full text-left text-[12.5px] min-[900px]:table">
              <thead><tr className="text-[11px] font-black text-slate-500"><th className="pb-2.5">Date &amp; Time</th><th className="pb-2.5">Patient</th><th className="pb-2.5">Test</th><th className="pb-2.5 text-right">Status</th></tr></thead>
              <tbody>
                {(data?.recentBookings ?? []).slice(0, 5).map((b: any) => (
                  <tr key={b.id} className="border-t border-slate-50">
                    <td className="py-2.5 pr-2 font-semibold text-slate-700">{fdate(b.date).replace(/ \d{4}$/, "")}<span className="block text-[11px] font-normal text-slate-400">{b.slot || ""}</span></td>
                    <td className="py-2.5 pr-2 font-bold text-slate-800">{b.name}</td>
                    <td className="max-w-[120px] truncate py-2.5 pr-2 text-slate-600">{b.tests.length ? b.tests[0] : "—"}{b.count > 1 ? <span className="text-slate-400"> +{b.count - 1}</span> : null}</td>
                    <td className="py-2.5 text-right"><span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${STATUS[b.status] ?? "bg-slate-100 text-slate-600"}`}>{String(b.status).charAt(0) + String(b.status).slice(1).toLowerCase()}</span></td>
                  </tr>
                ))}
                {!data && [0, 1, 2].map((i) => <tr key={i}><td colSpan={4} className="py-1.5"><div className="h-9 animate-pulse rounded-xl bg-slate-50" /></td></tr>)}
              </tbody>
            </table>
            </>
          )}
        </Card>
        <Card className="!p-5">
          <Head title="Top Services" right={hrefs.has("/diagnostic/tests") ? <Link href="/diagnostic/tests" className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 hover:underline">View All <ArrowRight size={13} /></Link> : null} />
          {data && data.topServices.length === 0 ? <Empty text="No orders in this period" /> : (
            <ul className="space-y-4">
              {(data?.topServices ?? []).map((sv: any, i: number) => (
                <li key={sv.name} className="flex items-center gap-3 text-[13px]">
                  <span className="w-[88px] shrink-0 truncate font-semibold text-slate-700">{sv.name}</span>
                  <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-100"><span className="block h-full rounded-full" style={{ width: `${Math.max(5, sv.share)}%`, background: ["#2563eb", "#14b8a6", "#fb7a5c", "#f5c518", "#94a3b8"][i % 5] }} /></span>
                  <span className="w-9 shrink-0 text-right font-black text-slate-900">{sv.share}%</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <div className="relative min-h-[170px] overflow-hidden rounded-3xl bg-gradient-to-br from-[#1550d8] via-[#1a63e0] to-[#0ea5c9] p-6 text-white shadow-[0_20px_50px_-15px_rgba(21,80,216,.6)]">
          <Art src="/images/dash/diag-partner.webp" className="absolute inset-0 h-full w-full object-cover object-[78%_100%]" fallback={<ShieldCheck size={130} strokeWidth={1} className="absolute -bottom-3 right-5 text-white/20" />} />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#1550d8]/95 via-[#1550d8]/45 to-transparent" />
          <div className="relative flex h-full flex-col justify-start">
            <h3 className="text-[19px] font-black leading-snug tracking-tight">Trusted Diagnostics Partner for a Healthier Bangladesh</h3>
            <p className="mt-2 text-[12.5px] font-semibold text-blue-50">Quality. Accuracy. Care.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
