"use client";

import { useEffect, useState } from "react";

const money = (v: number) => `৳${(Number(v) || 0).toFixed(2)}`;

export default function FeeCard() {
  const [fee, setFee] = useState("");
  const [saved, setSaved] = useState<number | null>(null);
  const [payout, setPayout] = useState(0);
  const [max, setMax] = useState(2000);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const load = async () => {
    try {
      const res = await fetch("/api/admin/delivery/fees");
      const d = await res.json();
      if (res.ok) {
        setFee(String(d.fee));
        setSaved(d.fee);
        setPayout(Number(d.riderPayout) || 0);
        setMax(Number(d.max) || 2000);
      }
    } catch {}
  };
  useEffect(() => { load(); }, []);

  const num = Number(fee);
  const valid = fee !== "" && Number.isFinite(num) && num >= 0 && num <= max;
  const keep = num - payout;

  const save = async () => {
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/admin/delivery/fees", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fee: num }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.message || "Could not save");
      setSaved(d.fee);
      setMsg({ ok: true, text: `Saved. New orders now pay ${money(d.fee)} delivery per pharmacy.` });
    } catch (e: any) {
      setMsg({ ok: false, text: e.message || "Could not save" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
      <div>
        <h2 className="text-base font-black text-slate-900">Customer delivery fee</h2>
        <p className="mt-1 text-sm text-slate-600">
          What a customer pays for delivery, per pharmacy in the order. It applies to every order, whether the pharmacy or Tshastho delivers it.
        </p>
      </div>
      <div>
        <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-600">Fee per pharmacy (৳)</label>
        <div className="flex gap-2">
          <input
            type="number"
            inputMode="decimal"
            min="0"
            max={max}
            value={fee}
            onChange={(e) => setFee(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-base text-slate-900 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
          />
          <button
            disabled={busy || !valid || saved === num}
            onClick={save}
            className="min-h-[44px] rounded-xl bg-indigo-600 px-6 text-sm font-bold text-white transition active:scale-95 disabled:opacity-50"
          >
            {busy ? "Saving…" : "Save"}
          </button>
        </div>
        {!valid && fee !== "" && <p className="mt-1 text-sm font-semibold text-red-700">Enter a number from 0 to {max}.</p>}
      </div>
      {valid && (
        <div className="rounded-2xl bg-slate-50 p-4 text-sm">
          <div className="flex justify-between py-1"><span className="text-slate-700">Customer pays</span><b>{money(num)}</b></div>
          <div className="flex justify-between py-1"><span className="text-slate-700">Rider gets (Tshastho delivery)</span><b>− {money(payout)}</b></div>
          <div className={`flex justify-between border-t border-slate-200 pt-2 ${keep < 0 ? "text-red-700" : "text-emerald-700"}`}>
            <span className="font-bold">Tshastho keeps</span><b>{money(keep)}</b>
          </div>
          {keep < 0 && (
            <p className="mt-2 font-semibold text-red-700">
              Warning: Tshastho loses {money(-keep)} on every Tshastho delivery at this fee.
            </p>
          )}
        </div>
      )}
      {msg && <p className={`text-sm font-semibold ${msg.ok ? "text-emerald-700" : "text-red-700"}`}>{msg.text}</p>}
      <p className="text-xs text-slate-500">Applies to new orders only. Orders already placed keep their fee. A change can take up to 15 seconds to reach every server.</p>
    </div>
  );
}
