"use client";

import { useState } from "react";
import Link from "next/link";

const input =
  "w-full rounded-2xl border border-blue-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500";

type Row = { on: boolean; qty: string; price: string };

export default function DispensePanel({
  hospitalId,
  rx,
  canDispense,
  onDone,
}: {
  hospitalId: string;
  rx: any;
  canDispense: boolean;
  onDone: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState<Record<string, Row>>({});
  const [bill, setBill] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (rx.dispense) {
    return (
      <div className="mt-3 rounded-2xl bg-emerald-50 px-3 py-2 text-sm text-emerald-800 print:hidden">
        Dispensed ✓ · ৳{Number(rx.dispense.total).toLocaleString("en-US")}
        {rx.dispense.invoiceId && (
          <Link href={`/hospital/${hospitalId}/billing/${rx.dispense.invoiceId}`} className="ml-2 font-semibold underline">
            View bill
          </Link>
        )}
      </div>
    );
  }
  if (!canDispense) return null;

  const get = (i: any): Row => rows[i.id] ?? { on: true, qty: String(i.quantity || 1), price: "" };
  const upd = (i: any, p: Partial<Row>) => setRows((s) => ({ ...s, [i.id]: { ...get(i), ...p } }));
  const chosen = rx.items.filter((i: any) => get(i).on);
  const total = chosen.reduce((s: number, i: any) => s + (Number(get(i).qty) || 0) * (Number(get(i).price) || 0), 0);

  async function submit() {
    setBusy(true);
    setError("");
    try {
      const items = chosen.map((i: any) => ({
        prescriptionItemId: i.id,
        medicineName: [i.medicineName, i.strength].filter(Boolean).join(" "),
        qty: Number(get(i).qty) || 1,
        unitPrice: Number(get(i).price) || 0,
      }));
      const res = await fetch(`/api/hospitals/${hospitalId}/prescriptions/${rx.id}/dispense`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ items, createBill: bill }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) setError(d.error || d.message || "Could not dispense");
      else onDone();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-3 print:hidden">
      <button onClick={() => setOpen((v) => !v)} className="rounded-2xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white">
        {open ? "Close" : "Dispense medicines"}
      </button>
      {open && (
        <div className="mt-2 space-y-2 rounded-2xl border border-emerald-200 p-3">
          {rx.items.map((i: any) => {
            const r = get(i);
            return (
              <div key={i.id} className="rounded-2xl border border-blue-100 p-2">
                <label className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <input type="checkbox" checked={r.on} onChange={(e) => upd(i, { on: e.target.checked })} />
                  {i.medicineName} {i.strength || ""}
                </label>
                {r.on && (
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <input value={r.qty} onChange={(e) => upd(i, { qty: e.target.value })} placeholder="Qty" inputMode="numeric" className={input} />
                    <input value={r.price} onChange={(e) => upd(i, { price: e.target.value })} placeholder="Unit price ৳" inputMode="decimal" className={input} />
                  </div>
                )}
              </div>
            );
          })}
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" checked={bill} onChange={(e) => setBill(e.target.checked)} /> Create bill
          </label>
          <p className="text-sm font-semibold text-slate-900">Total ৳{total.toLocaleString("en-US")}</p>
          {error && <p className="rounded-2xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
          <button disabled={busy || chosen.length === 0} onClick={submit} className="w-full rounded-2xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
            {busy ? "Saving…" : "Confirm dispense"}
          </button>
        </div>
      )}
    </div>
  );
}
