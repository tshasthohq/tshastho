"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";

const card =
  "rounded-3xl border border-white/70 bg-white/95 backdrop-blur-xl shadow-[0_8px_30px_rgba(30,64,175,0.08)]";
const input =
  "w-full rounded-2xl border border-blue-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500";
const money = (n: number) => "৳" + n.toLocaleString("en-US", { maximumFractionDigits: 2 });

export default function InvoicePage() {
  const params = useParams();
  const id = params.id as string;
  const invId = params.invId as string;
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState("");
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("CASH");
  const [ref, setRef] = useState("");
  const [reason, setReason] = useState("");
  const [showVoid, setShowVoid] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/hospitals/${id}/invoices/${invId}`, { credentials: "include" });
      const d = await res.json();
      if (!res.ok) {
        setError(d.message || d.error || "Could not load invoice");
        return;
      }
      setData(d);
      const due = d.invoice.total - d.invoice.paidAmount;
      setAmount(due > 0 ? String(due) : "");
    } catch {
      setError("Network error");
    }
  }, [id, invId]);

  useEffect(() => {
    load();
  }, [load]);

  async function post(path: string, body: any) {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/hospitals/${id}/invoices/${invId}/${path}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(body),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) setError(d.message || d.error || "Action failed");
      else {
        setShowVoid(false);
        setReason("");
        setRef("");
        await load();
      }
    } finally {
      setBusy(false);
    }
  }

  if (!data) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-6 pb-20">
        {error ? <p className="rounded-2xl bg-red-50 px-4 py-2 text-sm text-red-700">{error}</p> : <p className="text-sm text-slate-600">Loading…</p>}
      </main>
    );
  }

  const inv = data.invoice;
  const due = inv.total - inv.paidAmount;

  return (
    <main className="mx-auto max-w-2xl px-4 py-6 pb-20">
      <Link href={`/hospital/${id}/billing`} className="text-sm font-semibold text-blue-700 print:hidden">
        ← Billing
      </Link>

      <div className={`${card} mt-3 p-5`}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-lg font-bold text-slate-900">{inv.hospitalName}</h1>
            <p className="text-sm text-slate-600">
              {inv.branchName}
              {inv.branchCity ? `, ${inv.branchCity}` : ""}
            </p>
          </div>
          <div className="text-right text-sm">
            <p className="font-bold text-slate-900">{inv.invoiceNo}</p>
            <p className="text-slate-500">{new Date(inv.createdAt).toLocaleString("en-GB")}</p>
            <p className={`mt-1 font-semibold ${inv.status === "VOID" ? "text-red-600" : inv.status === "PAID" ? "text-emerald-600" : "text-amber-600"}`}>{inv.status}</p>
          </div>
        </div>

        <div className="mt-4 text-sm text-slate-800">
          <p className="font-semibold">{inv.patientName}</p>
          {inv.patientPhone && <p className="text-slate-500">{inv.patientPhone}</p>}
        </div>

        <table className="mt-4 w-full text-sm">
          <thead>
            <tr className="border-b border-blue-100 text-left text-xs text-slate-500">
              <th className="py-1 font-medium">Item</th>
              <th className="py-1 text-right font-medium">Qty</th>
              <th className="py-1 text-right font-medium">Price</th>
              <th className="py-1 text-right font-medium">Amount</th>
            </tr>
          </thead>
          <tbody>
            {inv.items.map((i: any) => (
              <tr key={i.id} className="border-b border-blue-50 text-slate-800">
                <td className="py-1.5">{i.description}</td>
                <td className="py-1.5 text-right">{i.qty}</td>
                <td className="py-1.5 text-right">{money(i.unitPrice)}</td>
                <td className="py-1.5 text-right">{money(i.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-3 space-y-1 text-sm text-slate-800">
          <div className="flex justify-between"><span>Subtotal</span><span>{money(inv.subtotal)}</span></div>
          {inv.discount > 0 && <div className="flex justify-between"><span>Discount</span><span>− {money(inv.discount)}</span></div>}
          <div className="flex justify-between text-base font-bold"><span>Total</span><span>{money(inv.total)}</span></div>
          <div className="flex justify-between"><span>Paid</span><span>{money(inv.paidAmount)}</span></div>
          {inv.status !== "VOID" && <div className="flex justify-between font-semibold text-amber-700"><span>Due</span><span>{money(due)}</span></div>}
        </div>

        {inv.payments.length > 0 && (
          <div className="mt-4 border-t border-blue-100 pt-3 text-xs text-slate-600">
            <p className="font-semibold text-slate-800">Payments</p>
            {inv.payments.map((p: any) => (
              <p key={p.id}>
                {new Date(p.createdAt).toLocaleString("en-GB")} · {p.method} · {money(p.amount)}
                {p.reference ? ` · ${p.reference}` : ""}
              </p>
            ))}
          </div>
        )}
        {inv.notes && <p className="mt-3 text-xs text-slate-600">Note: {inv.notes}</p>}
        {inv.status === "VOID" && <p className="mt-3 text-sm font-semibold text-red-600">Void reason: {inv.voidReason}</p>}
      </div>

      {error && <p className="mt-3 rounded-2xl bg-red-50 px-4 py-2 text-sm text-red-700 print:hidden">{error}</p>}

      {inv.status !== "VOID" && due > 0 && (
        <div className={`${card} mt-3 grid gap-2 p-4 print:hidden sm:grid-cols-3`}>
          <p className="font-semibold text-slate-900 sm:col-span-3">Receive payment</p>
          <input value={amount} inputMode="decimal" onChange={(e) => setAmount(e.target.value)} placeholder="Amount" className={input} />
          <select value={method} onChange={(e) => setMethod(e.target.value)} className={input}>
            {["CASH", "BKASH", "NAGAD", "CARD", "BANK", "OTHER"].map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
          <input value={ref} onChange={(e) => setRef(e.target.value)} placeholder="Trx / reference" className={input} />
          <button
            disabled={busy}
            onClick={() => post("payments", { amount: Number(amount), method, reference: ref || undefined })}
            className="rounded-2xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50 sm:col-span-3"
          >
            {busy ? "Saving…" : "Add payment"}
          </button>
        </div>
      )}

      <div className="mt-3 flex flex-wrap gap-2 print:hidden">
        <button onClick={() => window.print()} className="rounded-2xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white">
          Print
        </button>
        {data.canVoid && inv.status !== "VOID" && (
          <button onClick={() => setShowVoid((v) => !v)} className="rounded-2xl border border-red-200 px-4 py-2 text-sm font-semibold text-red-600">
            Void invoice
          </button>
        )}
      </div>

      {showVoid && (
        <div className={`${card} mt-3 space-y-2 p-4 print:hidden`}>
          <p className="text-sm font-semibold text-slate-900">Why are you voiding this invoice?</p>
          <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason (min 5 characters)" className={input} />
          <button disabled={busy} onClick={() => post("void", { reason })} className="rounded-2xl bg-red-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
            Confirm void
          </button>
        </div>
      )}
    </main>
  );
}
