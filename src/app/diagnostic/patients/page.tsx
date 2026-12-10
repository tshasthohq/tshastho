"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Users, UserPlus, Repeat, Search, ChevronLeft, ChevronRight, ArrowRight, UserRound, AlertCircle, Phone } from "lucide-react";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { money } from "@/components/diagnostic/dashboard/Charts";

const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const fdate = (iso: string | null) => {
  if (!iso) return "—";
  const d = new Date(new Date(iso).getTime() + 6 * 3600 * 1000);
  return `${d.getUTCDate()} ${MON[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
};
const gl = (g?: string | null) => { const c = (g || "").trim().charAt(0).toLowerCase(); return c === "m" ? "Male" : c === "f" ? "Female" : g ? "Other" : "—"; };
const GC: Record<string, string> = { Male: "bg-blue-50 text-blue-700", Female: "bg-pink-50 text-pink-700", Other: "bg-violet-50 text-violet-700", "—": "bg-slate-100 text-slate-500" };
const COLORS = ["from-blue-500 to-cyan-500", "from-emerald-500 to-teal-500", "from-violet-500 to-purple-500", "from-orange-400 to-rose-500", "from-sky-500 to-indigo-500"];

export default function PatientsPage() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER", "DIAGNOSTIC_STAFF"]);
  const [q, setQ] = useState(""), [sq, setSq] = useState("");
  const [gender, setGender] = useState("all");
  const [sort, setSort] = useState("new");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<any>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => { const t = setTimeout(() => { setSq(q); setPage(1); }, 350); return () => clearTimeout(t); }, [q]);
  const load = useCallback(async () => {
    setBusy(true); setErr("");
    try {
      const r = await fetch(`/api/diagnostic/patients/list?q=${encodeURIComponent(sq)}&gender=${gender}&sort=${sort}&page=${page}`, { credentials: "include", cache: "no-store" });
      const d = await r.json();
      if (!r.ok || !d.success) throw new Error(d.message || "Failed to load");
      setData(d);
    } catch (e: any) { setErr(e.message || "Failed to load"); }
    setBusy(false);
  }, [sq, gender, sort, page]);
  useEffect(() => { if (user) load(); }, [user, load]);

  if (loading || !user) return <p className="p-6 text-slate-500">Loading...</p>;
  const owner = data?.role === "OWNER" || user.role === "DIAGNOSTIC_OWNER";
  const S = data?.stats;
  const tiles = [
    { l: "Total Patients", v: S?.total, ic: Users, c: "from-blue-500 to-blue-600", bg: "from-blue-50 to-white" },
    { l: "New This Month", v: S?.newMonth, ic: UserPlus, c: "from-emerald-500 to-green-600", bg: "from-emerald-50 to-white" },
    { l: "Returning Patients", v: S?.returning, ic: Repeat, c: "from-violet-500 to-purple-600", bg: "from-violet-50 to-white" },
    { l: "Male / Female", v: S ? `${S.male} / ${S.female}` : undefined, ic: UserRound, c: "from-orange-400 to-orange-500", bg: "from-orange-50 to-white" },
  ];

  return (
    <div className="mx-auto max-w-[1230px] space-y-5">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#0a2a78] via-[#0d3fa8] to-[#1383c9] px-8 py-7 text-white shadow-[0_20px_50px_-15px_rgba(10,42,120,.6)]">
        <Users size={160} strokeWidth={0.8} className="pointer-events-none absolute -bottom-6 right-6 text-white/10" />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div><p className="text-[11px] font-black uppercase tracking-[.2em] text-cyan-200">Diagnostic Panel</p><h1 className="mt-1 text-[30px] font-black tracking-tight">Patients</h1><p className="mt-1 text-sm text-blue-100">Everyone registered at your center, with visits and billing history.</p></div>
          <Link href="/diagnostic/reception" className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-[13px] font-black text-blue-800 shadow-lg transition hover:bg-blue-50"><UserPlus size={16} />New Patient</Link>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 min-[900px]:grid-cols-4">
        {tiles.map((t) => (
          <div key={t.l} className={`flex items-center gap-3 rounded-3xl border border-white bg-gradient-to-br ${t.bg} p-4 shadow-[0_10px_40px_-12px_rgba(15,23,42,.12)]`}>
            <span className={`flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-lg ${t.c}`}><t.ic size={24} /></span>
            <div className="min-w-0"><p className="truncate text-[13px] font-bold text-slate-700">{t.l}</p><p className="text-[24px] font-black leading-tight text-slate-900">{t.v === undefined ? "–" : typeof t.v === "number" ? t.v.toLocaleString("en-IN") : t.v}</p></div>
          </div>
        ))}
      </div>

      <section className="rounded-3xl border border-slate-100 bg-white p-5 shadow-[0_10px_40px_-12px_rgba(15,23,42,.10)]">
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <div className="relative min-w-[240px] flex-1">
            <Search size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name, phone or patient no…" className="h-11 w-full rounded-full border border-slate-200 bg-slate-50 pl-11 pr-4 text-sm outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100" />
          </div>
          <div className="flex rounded-full bg-slate-50 p-1">
            {[["all", "All"], ["male", "Male"], ["female", "Female"], ["other", "Other"]].map(([k, l]) => (
              <button key={k} onClick={() => { setGender(k); setPage(1); }} className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${gender === k ? "bg-blue-600 text-white shadow" : "text-slate-600"}`}>{l}</button>
            ))}
          </div>
          <select value={sort} onChange={(e) => { setSort(e.target.value); setPage(1); }} className="h-11 rounded-full border border-slate-200 bg-white px-4 text-[13px] font-bold text-slate-700 outline-none focus:border-blue-400">
            <option value="new">Newest first</option><option value="last">Recent visit</option><option value="visits">Most visits</option>
            {owner && <option value="spend">Highest billing</option>}<option value="name">Name A–Z</option>
          </select>
        </div>

        {err && <div className="mb-3 flex items-center gap-3 rounded-2xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700"><AlertCircle size={17} />{err}<button onClick={load} className="ml-auto rounded-full bg-rose-600 px-4 py-1.5 text-xs font-bold text-white">Retry</button></div>}

        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-[13px]">
            <thead><tr className="text-[11px] font-black uppercase tracking-wider text-slate-400">
              <th className="pb-3 pl-2">Patient</th><th className="pb-3">Contact</th><th className="pb-3">Age / Gender</th><th className="pb-3 text-center">Visits</th><th className="pb-3">Last Visit</th>
              {owner && <th className="pb-3 text-right">Billed</th>}{owner && <th className="pb-3 text-right">Due</th>}<th className="pb-3 pr-2" />
            </tr></thead>
            <tbody>
              {!data && [0, 1, 2, 3, 4].map((i) => <tr key={i}><td colSpan={8} className="py-1.5"><div className="h-12 animate-pulse rounded-xl bg-slate-50" /></td></tr>)}
              {(data?.patients ?? []).map((p: any, i: number) => {
                const g = gl(p.gender);
                return (
                  <tr key={p.id} className="border-t border-slate-50 transition hover:bg-blue-50/40">
                    <td className="py-3 pl-2"><Link href={`/diagnostic/patients/${p.id}`} className="flex items-center gap-3">
                      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br text-sm font-black text-white ${COLORS[(p.name.charCodeAt(0) + i) % COLORS.length]}`}>{p.name.charAt(0).toUpperCase()}</span>
                      <span><span className="block font-bold text-slate-900">{p.name}</span><span className="block text-[11px] text-slate-400">{p.patientNo}</span></span></Link></td>
                    <td className="py-3 text-slate-600">{p.phone ? <span className="inline-flex items-center gap-1.5"><Phone size={12} className="text-slate-400" />{p.phone}</span> : "—"}</td>
                    <td className="py-3"><span className="mr-2 font-semibold text-slate-700">{p.age ? `${p.age}${p.ageUnit === "Y" ? "y" : p.ageUnit === "M" ? "m" : "d"}` : "—"}</span><span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${GC[g]}`}>{g}</span></td>
                    <td className="py-3 text-center"><span className={`inline-flex h-7 min-w-7 items-center justify-center rounded-full px-2 text-xs font-black ${p.visits >= 2 ? "bg-violet-50 text-violet-700" : "bg-slate-100 text-slate-600"}`}>{p.visits}</span></td>
                    <td className="py-3 text-slate-600">{fdate(p.last)}</td>
                    {owner && <td className="py-3 text-right font-black text-slate-900">{money(p.billed || 0)}</td>}
                    {owner && <td className={`py-3 text-right font-black ${p.due > 0 ? "text-rose-600" : "text-slate-300"}`}>{p.due > 0 ? money(p.due) : "—"}</td>}
                    <td className="py-3 pr-2 text-right"><Link href={`/diagnostic/patients/${p.id}`} className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700 transition hover:bg-blue-100">View <ArrowRight size={12} /></Link></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {data && data.patients.length === 0 && <div className="rounded-2xl bg-slate-50 py-12 text-center text-sm text-slate-400">{sq || gender !== "all" ? "No patients match your search" : "No patients registered yet"}</div>}
        </div>

        {data && data.matched > 0 && (
          <div className="mt-4 flex items-center justify-between border-t border-slate-50 pt-4 text-[13px] text-slate-500">
            <span>Showing {(data.page - 1) * 20 + 1}–{Math.min(data.page * 20, data.matched)} of {data.matched.toLocaleString("en-IN")}{data.capped ? "+" : ""}</span>
            <div className="flex items-center gap-2">
              <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 transition hover:bg-slate-50 disabled:opacity-40"><ChevronLeft size={16} /></button>
              <span className="px-2 font-bold text-slate-800">{data.page} / {data.pages}</span>
              <button disabled={page >= data.pages} onClick={() => setPage(page + 1)} className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 transition hover:bg-slate-50 disabled:opacity-40"><ChevronRight size={16} /></button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
