"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useRequireAuth } from "@/hooks/useRequireAuth";

const gl = (g: string) => (g || "").replace("_POS", "+").replace("_NEG", "-");
const fmt = (d: string) => new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

export default function BloodGiftsPage() {
  useRequireAuth(["SUPER_ADMIN"]);
  const [d, setD] = useState<any>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState("");

  function load() {
    fetch("/api/admin/blood/gifts", { cache: "no-store" })
      .then(async (r) => { const j = await r.json().catch(() => ({})); if (!r.ok) setErr(j.error || "Failed"); else setD(j); })
      .catch(() => setErr("Network error"));
  }
  useEffect(load, []);

  async function markSent(id: string) {
    setBusy(id);
    try {
      const r = await fetch("/api/admin/blood/gifts", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ donorId: id }),
      });
      if (!r.ok) { const j = await r.json().catch(() => ({})); setErr(j.error || "Failed"); }
      load();
    } finally { setBusy(""); }
  }

  const rows: any[] = d?.rows || [];
  const pending = rows.filter((x) => !x.giftSentAt);
  const sent = rows.filter((x) => x.giftSentAt);

  return (
    <main className="max-w-3xl mx-auto px-4 py-6 space-y-5">
      <Link href="/admin" className="inline-flex items-center gap-1.5 text-sm font-semibold text-red-600"><ArrowLeft className="w-4 h-4" /> Admin</Link>
      <h1 className="text-xl font-extrabold text-slate-900">Donor gifts</h1>
      {err && <p className="text-sm text-red-600 font-semibold">{err}</p>}
      {!d && !err && <p className="text-sm text-slate-500">Loading...</p>}
      {d && (
        <>
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-3"><p className="text-[11px] font-bold uppercase text-slate-400">To send</p><p className="text-2xl font-extrabold">{pending.length}</p></div>
            <div className="rounded-2xl border border-slate-200 bg-white p-3"><p className="text-[11px] font-bold uppercase text-slate-400">Sent</p><p className="text-2xl font-extrabold">{sent.length}</p></div>
            <div className="rounded-2xl border border-slate-200 bg-white p-3"><p className="text-[11px] font-bold uppercase text-slate-400">Not claimed yet</p><p className="text-2xl font-extrabold">{d.waiting}</p></div>
          </div>
          <h2 className="font-bold text-slate-800">To send</h2>
          {pending.length === 0 && <p className="text-sm text-slate-500">Nothing pending.</p>}
          {pending.map((x) => (
            <div key={x.id} className="rounded-2xl border border-amber-200 bg-white p-4">
              <p className="font-bold text-slate-900">{x.user?.name || "Donor"} <span className="text-red-600">{gl(x.bloodGroup)}</span> <span className="text-xs text-slate-500">• {x.verifiedDonations} verified</span></p>
              <p className="text-sm text-slate-700 mt-1">{x.giftPhone}</p>
              <p className="text-sm text-slate-700 break-words">{x.giftAddress}</p>
              <p className="text-[11px] text-slate-400 mt-1">Claimed {fmt(x.giftClaimedAt)}</p>
              <button onClick={() => markSent(x.id)} disabled={busy === x.id} className="mt-3 px-4 py-2 rounded-xl bg-green-600 text-white text-sm font-bold disabled:opacity-60">{busy === x.id ? "Saving..." : "Mark as sent"}</button>
            </div>
          ))}
          {sent.length > 0 && <h2 className="font-bold text-slate-800">Sent</h2>}
          {sent.map((x) => (
            <div key={x.id} className="rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-600">
              {x.user?.name || "Donor"} {gl(x.bloodGroup)} • sent {fmt(x.giftSentAt)}
            </div>
          ))}
        </>
      )}
    </main>
  );
}
