"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";

const taka = (n: any) => `৳${Math.round(Number(n)).toLocaleString("en-US")}`;
const dt = (s: any) => (s ? new Date(s).toLocaleDateString("en-GB", { timeZone: "Asia/Dhaka", day: "2-digit", month: "short", year: "numeric" }) : "");
const RP: Record<string, string> = { READY: "bg-emerald-50 text-emerald-700", PARTIAL: "bg-amber-50 text-amber-700", PENDING: "bg-slate-100 text-slate-500" };

export default function RefPortal() {
  const { token } = useParams<{ token: string }>();
  const [d, setD] = useState<any>(null);
  const [err, setErr] = useState("");
  const [days, setDays] = useState(90);

  useEffect(() => {
    fetch(`/api/public/ref/${token}?days=${days}`).then((r) => r.json())
      .then((j) => (j.success ? setD(j) : setErr(j.message || "Error")))
      .catch(() => setErr("Load hoyni"));
  }, [token, days]);

  if (err) return <p className="p-6 text-center text-red-600">{err}</p>;
  if (!d) return <p className="p-6 text-center text-slate-500">Loading...</p>;
  const t = d.totals;
  return (
    <div className="mx-auto max-w-2xl space-y-4 p-4">
      <meta name="robots" content="noindex" />
      <div className="rounded-3xl bg-gradient-to-r from-blue-600 to-teal-500 p-5 text-white shadow">
        <div className="text-xs opacity-80">{d.center}</div>
        <h1 className="text-xl font-bold">{d.referrer.name}</h1>
        <p className="text-sm opacity-90">{d.referrer.type}{d.referrer.specialty ? ` · ${d.referrer.specialty}` : ""} · Referral portal</p>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {[["Mot commission", t.earned, "text-slate-900"], ["Paid", t.paid, "text-emerald-600"], ["Baki", t.balance, t.balance > 0 ? "text-rose-600" : "text-emerald-600"]].map(([l, v, c]: any) => (
          <div key={l} className="rounded-2xl bg-white p-3 text-center shadow"><p className={`text-lg font-black ${c}`}>{taka(v)}</p><p className="text-[11px] text-slate-500">{l}</p></div>
        ))}
      </div>
      <div className="flex gap-2">
        {[30, 90, 365].map((x) => <button key={x} onClick={() => setDays(x)} className={"rounded-full px-3 py-1 text-xs font-semibold " + (days === x ? "bg-teal-600 text-white" : "bg-white shadow")}>{x} din</button>)}
      </div>
      <div className="space-y-2">
        {d.rows.length === 0 && <div className="rounded-2xl bg-white p-6 text-center text-sm text-slate-500 shadow">Ei somoy-e kono refer nai</div>}
        {d.rows.map((r: any) => (
          <div key={r.id} className="rounded-2xl bg-white p-3 shadow">
            <div className="flex justify-between gap-2 text-sm"><b>{r.patient}</b><span className="font-semibold text-teal-700">{taka(r.amount)}</span></div>
            <div className="truncate text-xs text-slate-500">{r.tests}</div>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px]">
              <span className="text-slate-400">{dt(r.date)} · {r.orderNo}</span>
              <span className={"rounded-full px-2 py-0.5 font-semibold " + RP[r.report]}>Report {r.report}</span>
              <span className={r.paid >= r.amount ? "text-emerald-600" : "text-slate-500"}>{r.paid >= r.amount ? "Commission paid" : r.paid > 0 ? `Paid ${taka(r.paid)}` : r.hold ? "Collection baki" : "Commission baki"}</span>
            </div>
          </div>
        ))}
      </div>
      {d.payouts.length > 0 && (
        <div className="rounded-2xl bg-white p-3 text-xs shadow">
          <div className="mb-1 font-bold text-slate-700">Shesh payment-gulo</div>
          {d.payouts.map((p: any, i: number) => <div key={i} className="flex justify-between py-0.5"><span>{dt(p.paidAt)}</span><b>{taka(p.amount)}</b></div>)}
        </div>
      )}
      <p className="text-center text-[11px] text-slate-400">Ei link shudhu apnar jonno. Onno-ke dibenna.</p>
    </div>
  );
}
