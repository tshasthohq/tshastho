"use client";
import { useState } from "react";

const M = ["CASH", "BKASH", "NAGAD", "CARD", "BANK", "OTHER"];
const inp = "w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-500";

export default function CancelOrderButton({ orderId, orderNo, paid, onDone }: { orderId: string; orderNo: string; paid: number; onDone?: () => void }) {
  const [open, setOpen] = useState(false);
  const [method, setMethod] = useState("CASH");
  const [reason, setReason] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function go() {
    setBusy(true); setMsg("");
    const r = await fetch(`/api/diagnostic/orders/${orderId}/cancel`, {
      method: "POST", headers: { "Content-Type": "application/json" }, credentials: "include",
      body: JSON.stringify({ method, reason }),
    });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) return setMsg("❌ " + (j.message || "Error"));
    setOpen(false); onDone?.();
  }
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="rounded-full border border-slate-400 px-3 py-1 text-xs font-semibold text-slate-600">✕ Order cancel</button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-3 sm:items-center" onClick={() => setOpen(false)}>
          <div className="w-full max-w-sm space-y-2 rounded-3xl bg-white p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="text-lg font-bold text-slate-800">Cancel {orderNo}?</div>
            <div className="rounded-xl bg-amber-50 p-2 text-xs text-amber-800">
              The order will be cancelled and the commission removed.{paid > 0 ? ` Paid ৳${paid.toLocaleString("en-US")} will be refunded to the patient.` : ""}
            </div>
            {paid > 0 && <select className={inp} value={method} onChange={(e) => setMethod(e.target.value)}>{M.map((m) => <option key={m}>{m}</option>)}</select>}
            <input className={inp} placeholder="Karon (must)" value={reason} onChange={(e) => setReason(e.target.value)} />
            {msg && <div className="text-sm">{msg}</div>}
            <div className="flex gap-2">
              <button disabled={busy || reason.trim().length < 3} onClick={go} className="flex-1 rounded-2xl bg-gradient-to-r from-rose-600 to-orange-500 py-2.5 font-semibold text-white disabled:opacity-40">Cancel kore dao</button>
              <button onClick={() => setOpen(false)} className="rounded-2xl border px-4">Thak</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
