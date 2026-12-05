"use client";
import { useState } from "react";

const M = ["CASH", "BKASH", "NAGAD", "CARD", "BANK", "OTHER"];
const inp = "w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-500";

export default function RefundButton({ orderId, paid, onDone }: { orderId: string; paid: number; onDone?: () => void }) {
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("CASH");
  const [reason, setReason] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  if (paid <= 0) return null;
  async function go() {
    setBusy(true); setMsg("");
    const r = await fetch(`/api/diagnostic/orders/${orderId}/refund`, {
      method: "POST", headers: { "Content-Type": "application/json" }, credentials: "include",
      body: JSON.stringify({ amount: Number(amount), method, reason }),
    });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) return setMsg("❌ " + (j.message || "Error"));
    setOpen(false); setAmount(""); setReason(""); onDone?.();
  }
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="rounded-full border border-rose-400 px-3 py-1 text-xs font-semibold text-rose-600">↩ Refund</button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-3 sm:items-center" onClick={() => setOpen(false)}>
          <div className="w-full max-w-sm space-y-2 rounded-3xl bg-white p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="text-lg font-bold text-slate-800">Refund</div>
            <div className="text-xs text-slate-500">Max refund: ৳{paid.toLocaleString("en-US")}</div>
            <input className={inp} inputMode="decimal" placeholder="Amount" value={amount} onChange={(e) => setAmount(e.target.value)} />
            <select className={inp} value={method} onChange={(e) => setMethod(e.target.value)}>{M.map((m) => <option key={m}>{m}</option>)}</select>
            <input className={inp} placeholder="Karon (must)" value={reason} onChange={(e) => setReason(e.target.value)} />
            {msg && <div className="text-sm">{msg}</div>}
            <div className="flex gap-2">
              <button disabled={busy || !Number(amount) || reason.trim().length < 3} onClick={go} className="flex-1 rounded-2xl bg-gradient-to-r from-rose-600 to-orange-500 py-2.5 font-semibold text-white disabled:opacity-40">Refund dao</button>
              <button onClick={() => setOpen(false)} className="rounded-2xl border px-4">Cancel</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
