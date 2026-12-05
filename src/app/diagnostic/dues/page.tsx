"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRequireAuth } from "@/hooks/useRequireAuth";

const taka = (n: any) => `৳${Math.round(Number(n)).toLocaleString("en-US")}`;
const wa = (p: string) => { let x = (p || "").replace(/\D/g, ""); if (x.startsWith("0")) x = "88" + x; return x; };
const BK = [["all", "Sob"], ["0-7", "0–7 din"], ["8-30", "8–30 din"], ["30+", "30+ din"]];

export default function Dues() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER", "DIAGNOSTIC_STAFF"]);
  const [rows, setRows] = useState<any[]>([]);
  const [bk, setBk] = useState("all");
  const [q, setQ] = useState("");
  const [st, setSt] = useState<Record<string, string>>({});
  const [err, setErr] = useState("");

  useEffect(() => {
    if (!user) return;
    fetch("/api/diagnostic/orders?due=1", { credentials: "include" })
      .then((r) => r.json())
      .then((j) => (j.success ? setRows(j.orders || []) : setErr(j.message || "Error")))
      .catch(() => setErr("Load hoyni"));
  }, [user]);

  const list = useMemo(() => {
    const now = Date.now();
    return rows
      .map((o) => ({ ...o, days: Math.floor((now - new Date(o.createdAt).getTime()) / 86400000) }))
      .filter((o) => (bk === "all" ? true : bk === "0-7" ? o.days <= 7 : bk === "8-30" ? o.days > 7 && o.days <= 30 : o.days > 30))
      .filter((o) => !q || (o.patient?.name || "").toLowerCase().includes(q.toLowerCase()) || (o.patient?.phone || "").includes(q) || o.orderNo.includes(q))
      .sort((a, b) => b.days - a.days);
  }, [rows, bk, q]);
  const total = list.reduce((s, o) => s + Number(o.due), 0);

  const msg = (o: any) => `আসসালামু আলাইকুম ${o.patient?.name || ""}, আপনার ${o.orderNo} নম্বর অর্ডারে ${taka(o.due)} বকেয়া আছে। অনুগ্রহ করে পরিশোধ করুন। ধন্যবাদ।`;

  async function sms(o: any) {
    const r: any = await fetch("/api/diagnostic/sms", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ to: o.patient?.phone || "", text: msg(o) }) })
      .then((x) => x.json()).catch(() => ({ mode: "error" }));
    if (r.mode === "disabled") { window.location.href = `sms:${o.patient?.phone}?body=${encodeURIComponent(msg(o))}`; return; }
    setSt((s) => ({ ...s, [o.id]: r.success ? "✓ SMS gelo" : "❌ " + (r.message || "Hoyni") }));
  }

  if (loading || !user) return <p className="p-6 text-slate-500">Loading...</p>;
  return (
    <div className="mx-auto max-w-4xl space-y-4 p-4">
      <div className="rounded-3xl bg-gradient-to-r from-blue-600 to-teal-500 p-5 text-white shadow">
        <h1 className="text-xl font-bold">Baki (Due) & Reminder</h1>
        <p className="text-sm opacity-90">{list.length} ta order · mot baki {taka(total)}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {BK.map(([k, l]) => (
          <button key={k} onClick={() => setBk(k)} className={"rounded-full px-3 py-1 text-xs font-semibold " + (bk === k ? "bg-teal-600 text-white" : "bg-white shadow")}>{l}</button>
        ))}
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Naam / phone / order" className="min-w-[160px] flex-1 rounded-xl border px-3 py-1.5 text-sm" />
      </div>
      {err && <div className="text-sm text-red-600">{err}</div>}
      {list.length === 0 && !err && <div className="rounded-2xl bg-white p-6 text-center text-sm text-slate-500 shadow">Kono baki nai 🎉</div>}
      {list.map((o) => (
        <div key={o.id} className="space-y-1 rounded-2xl bg-white p-3 shadow">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              {o.patient?.id ? <Link href={`/diagnostic/patients/${o.patientId}`} className="font-semibold text-blue-700">{o.patient?.name}</Link> : <b>{o.patient?.name}</b>}
              <div className="text-xs text-slate-500">{o.patient?.phone || "phone nai"} · <Link href={`/diagnostic/orders/${o.id}`} className="text-teal-700">{o.orderNo}</Link></div>
            </div>
            <div className="text-right">
              <div className="text-lg font-black text-rose-600">{taka(o.due)}</div>
              <div className={"text-[11px] " + (o.days > 30 ? "font-bold text-rose-600" : "text-slate-500")}>{o.days} din age</div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            <button disabled={!o.patient?.phone} onClick={() => window.open(`https://wa.me/${wa(o.patient?.phone)}?text=${encodeURIComponent(msg(o))}`, "_blank")} className="rounded-full border border-emerald-500 px-3 py-0.5 text-xs text-emerald-700 disabled:opacity-40">WhatsApp</button>
            <button disabled={!o.patient?.phone} onClick={() => sms(o)} className="rounded-full border border-blue-500 px-3 py-0.5 text-xs text-blue-700 disabled:opacity-40">SMS</button>
            <Link href={`/diagnostic/orders/${o.id}`} className="rounded-full bg-gradient-to-r from-blue-600 to-teal-500 px-3 py-0.5 text-xs font-semibold text-white">Payment nao</Link>
            {st[o.id] && <span className="text-xs text-slate-600">{st[o.id]}</span>}
          </div>
        </div>
      ))}
    </div>
  );
}
