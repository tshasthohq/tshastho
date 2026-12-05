"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { groupLabel } from "@/lib/bd-locations";

const Tile = ({ label, value, hint }: { label: string; value: any; hint?: string }) => (
  <div className="rounded-2xl border border-slate-200 bg-white p-3">
    <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">{label}</p>
    <p className="text-2xl font-extrabold text-slate-900 mt-0.5">{value ?? "-"}</p>
    {hint && <p className="text-[11px] text-slate-500 mt-0.5">{hint}</p>}
  </div>
);

export default function BloodAnalyticsPage() {
  useRequireAuth(["SUPER_ADMIN"]);
  const [d, setD] = useState<any>(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    fetch("/api/admin/blood/analytics", { cache: "no-store" })
      .then(async (r) => { const j = await r.json().catch(() => ({})); if (!r.ok) setErr(j.error || "Failed"); else setD(j); })
      .catch(() => setErr("Network error"));
  }, []);

  const max = d ? Math.max(1, ...d.requests.perDay.map((x: any) => x.count)) : 1;

  return (
    <main className="max-w-3xl mx-auto px-4 py-6 space-y-5">
      <Link href="/admin" className="inline-flex items-center gap-1.5 text-sm font-semibold text-red-600"><ArrowLeft className="w-4 h-4" /> Admin</Link>
      <h1 className="text-2xl font-extrabold">Blood analytics</h1>
      {err && <p className="text-sm text-red-600">{err}</p>}
      {!d && !err && <p className="text-sm text-slate-500">Loading…</p>}
      {d && (
        <>
          <section className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <Tile label="Requests (30d)" value={d.requests.total30} />
            <Tile label="Fill rate" value={d.requests.fillRate == null ? "-" : `${d.requests.fillRate}%`} hint="marked received" />
            <Tile label="Donors" value={d.donors.total} hint={`${d.donors.available} available`} />
            <Tile label="Donated (90d)" value={d.donors.donated90} />
            <Tile label="Banks" value={d.banks.approved} hint={`${d.banks.activeOffers} active offers`} />
            <Tile label="Upcoming camps" value={d.camps.upcoming} hint={`${d.camps.attended} attended in total`} />
            <Tile label="Open reports" value={d.moderation.openReports} />
            <Tile label="Regular plans" value={d.plans.active} />
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-4">
            <h2 className="font-bold mb-3">Requests per day (30 days)</h2>
            <div className="flex items-end gap-[2px] h-24">
              {d.requests.perDay.map((x: any) => (
                <div key={x.date} title={`${x.date}: ${x.count}`} className="flex-1 bg-red-500/80 rounded-t" style={{ height: `${Math.max(2, (x.count / max) * 100)}%` }} />
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-4">
            <h2 className="font-bold mb-1">Where we are short</h2>
            <p className="text-xs text-slate-500 mb-3">Open requests vs available donors, by blood group.</p>
            {d.supplyGap.length === 0 ? <p className="text-sm text-slate-500">No open requests.</p> : (
              <div className="space-y-1.5">
                {d.supplyGap.map((g: any) => (
                  <div key={g.group} className="flex items-center justify-between text-sm">
                    <span className="font-bold">{groupLabel(g.group)}</span>
                    <span className={g.open > g.donors ? "text-red-600 font-bold" : "text-slate-600"}>{g.open} open · {g.donors} donors</span>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-4 text-sm space-y-1">
            <h2 className="font-bold mb-1">Breakdown (30 days)</h2>
            <p>By status: {Object.entries(d.requests.byStatus).map(([k, v]) => `${k} ${v}`).join(" · ") || "-"}</p>
            <p>By type: {Object.entries(d.requests.byComponent).map(([k, v]) => `${k} ${v}`).join(" · ") || "-"}</p>
            <p>Donor responses (all time): {Object.entries(d.responses).map(([k, v]) => `${k} ${v}`).join(" · ") || "-"}</p>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-4 text-sm space-y-1">
            <h2 className="font-bold mb-1">Donor signup sources</h2>
            <p className="text-xs text-slate-500">Where donors came from. Direct means no tracking link. Invited by another donor: {d.referred ?? 0}</p>
            {Object.entries(d.sources || {}).sort((a: any, b: any) => b[1] - a[1]).map(([k, v]: any) => (
              <div key={k} className="flex items-center justify-between"><span className="font-bold">{k}</span><span>{v}</span></div>
            ))}
          </section>
        </>
      )}
    </main>
  );
}
