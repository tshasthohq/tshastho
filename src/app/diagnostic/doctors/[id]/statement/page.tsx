"use client";
import { use, useEffect, useState } from "react";
import { useRequireAuth } from "@/hooks/useRequireAuth";

const bd = (n: number) => "৳" + Math.round(n).toLocaleString("en-US");

export default function DoctorStatementPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER"]);
  const [month, setMonth] = useState(new Date(Date.now() + 6 * 3600 * 1000).toISOString().slice(0, 7));
  const [d, setD] = useState<any>(null);
  useEffect(() => {
    if (!user) return;
    fetch(`/api/diagnostic/doctors/${id}/statement?month=${month}`).then((r) => r.json()).then((j) => j.success && setD(j)).catch(() => {});
  }, [user, id, month]);
  if (loading || !user) return null;
  const t = d?.totals;
  return (
    <div className="mx-auto max-w-3xl space-y-4 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-gradient-to-r from-blue-600 to-teal-500 p-5 text-white shadow print:hidden">
        <h1 className="text-xl font-bold">Doctor Statement</h1>
        <div className="flex gap-2">
          <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="rounded-xl px-3 py-2 text-sm text-slate-800" />
          <button onClick={() => window.print()} className="rounded-xl bg-white px-3 py-2 text-sm font-semibold text-blue-700">Print</button>
        </div>
      </div>
      {d && (
        <div className="space-y-4 rounded-2xl border bg-white p-5">
          <div>
            <div className="text-lg font-bold">{d.doctor.name}</div>
            <div className="text-sm text-slate-500">{[d.doctor.degrees, d.doctor.specialty].filter(Boolean).join(" · ")} {d.doctor.room ? `· Room ${d.doctor.room}` : ""}</div>
            <div className="text-sm text-slate-500">Month: {d.month}</div>
          </div>
          <div className="grid grid-cols-2 gap-2 text-center md:grid-cols-4">
            {[["Sessions", t.sessions], ["Patients", t.patients], ["Fee collected (doctor-er)", bd(t.collected)], ["Fee pending", bd(t.pending)]].map(([l, v]: any) => (
              <div key={l} className="rounded-xl bg-slate-50 p-2"><div className="text-[11px] text-slate-500">{l}</div><div className="font-bold text-blue-700">{v}</div></div>
            ))}
          </div>
          <div className="text-xs text-slate-500">No-show: {t.noShow} · Cancelled: {t.cancelled} · (Visit fee doctor-er nijer, center-er income noy)</div>
          <table className="w-full text-sm">
            <thead><tr className="border-b text-left text-xs text-slate-500"><th className="py-1">Date</th><th>Patients</th><th>Collected</th><th>Pending</th></tr></thead>
            <tbody>{d.days.map((x: any) => <tr key={x.date} className="border-b"><td className="py-1">{x.date}</td><td>{x.patients}</td><td>{bd(x.collected)}</td><td>{bd(x.pending)}</td></tr>)}</tbody>
          </table>
          <div>
            <div className="mb-1 font-semibold">Chamber rent ({d.doctor.rentType === "FREE" ? "Free" : d.doctor.rentType === "MONTHLY" ? "Monthly" : "Per session"})</div>
            {d.rent.rows.map((r: any) => <div key={r.periodKey + r.kind} className="flex justify-between border-b py-1 text-sm"><span>{r.kind === "MONTHLY" ? "Monthly" : r.periodKey}</span><span>{bd(r.paid)} / {bd(r.amount)} · {r.status}</span></div>)}
            <div className="mt-2 flex justify-between font-semibold"><span>Rent due</span><span>{bd(Math.max(0, d.rent.total - d.rent.paid))}</span></div>
          </div>
        </div>
      )}
    </div>
  );
}
