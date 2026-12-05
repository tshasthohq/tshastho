"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useRequireAuth } from "@/hooks/useRequireAuth";

const taka = (n: any) => `৳${Math.round(Number(n)).toLocaleString("en-US")}`;
const COL: Record<string, string> = { ORDER: "bg-blue-500", PAYMENT: "bg-emerald-500", REFUND: "bg-rose-500", REPORT: "bg-teal-500", CANCEL: "bg-slate-400" };
const when = (s: string) => new Date(s).toLocaleString("en-GB", { timeZone: "Asia/Dhaka", day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

export default function PatientTimeline() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER", "DIAGNOSTIC_STAFF"]);
  const { id } = useParams<{ id: string }>();
  const [d, setD] = useState<any>(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (!user) return;
    fetch(`/api/diagnostic/patients/${id}/timeline`, { credentials: "include" })
      .then((r) => r.json())
      .then((j) => (j.success ? setD(j) : setErr(j.message || "Error")))
      .catch(() => setErr("Load hoyni"));
  }, [user, id]);

  if (loading || !user) return <p className="p-6 text-slate-500">Loading...</p>;
  if (err) return <p className="p-6 text-red-600">{err}</p>;
  if (!d) return <p className="p-6 text-slate-500">Loading...</p>;
  const p = d.patient, s = d.summary;
  const stats = [["Order", s.orders, "text-slate-900"], ["Billed", taka(s.billed), "text-slate-900"], ["Paid", taka(s.paid), "text-emerald-600"], ["Due", taka(s.due), s.due > 0 ? "text-rose-600" : "text-emerald-600"]];
  return (
    <div className="mx-auto max-w-3xl space-y-4 p-4">
      <div className="rounded-3xl bg-gradient-to-r from-blue-600 to-teal-500 p-5 text-white shadow">
        <h1 className="text-xl font-bold">{p.name}</h1>
        <p className="text-sm opacity-90">{p.patientNo} · {p.age != null ? `${p.age}${p.ageUnit}` : ""} {p.gender || ""} · {p.phone || "phone nai"}</p>
        {p.address && <p className="text-xs opacity-80">{p.address}</p>}
      </div>
      <div className="grid grid-cols-4 gap-2">
        {stats.map(([l, v, c]: any) => (
          <div key={l} className="rounded-2xl bg-white p-2 text-center shadow"><p className={`text-base font-black ${c}`}>{v}</p><p className="text-[11px] text-slate-500">{l}</p></div>
        ))}
      </div>
      <div className="space-y-2 rounded-2xl bg-white p-4 shadow">
        {d.events.length === 0 && <div className="text-sm text-slate-500">Kono history nai</div>}
        {d.events.map((e: any, i: number) => (
          <div key={i} className="flex gap-3">
            <div className="flex flex-col items-center"><span className={`mt-1 h-2.5 w-2.5 rounded-full ${COL[e.type] || "bg-slate-400"}`} /><span className="w-px flex-1 bg-slate-200" /></div>
            <div className="min-w-0 flex-1 pb-2">
              <div className="flex justify-between gap-2 text-sm">
                <Link href={`/diagnostic/orders/${e.orderId}`} className="font-semibold text-slate-800">{e.title}</Link>
                {e.amount != null && <span className={e.type === "REFUND" ? "text-rose-600" : "text-slate-700"}>{e.type === "REFUND" ? "−" : ""}{taka(e.amount)}</span>}
              </div>
              <div className="truncate text-xs text-slate-500">{e.sub}</div>
              <div className="text-[11px] text-slate-400">{when(e.at)}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
