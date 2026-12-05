"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useRequireAuth } from "@/hooks/useRequireAuth";

const taka = (n: any) => `৳${Number(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const dt = (s: any) => (s ? new Date(s).toLocaleDateString("en-GB", { timeZone: "Asia/Dhaka", day: "2-digit", month: "short", year: "numeric" }) : "-");
const inp = "rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-500";
const M = ["BANK", "CASH", "BKASH", "NAGAD", "CARD", "OTHER"];

export default function CorpInvoice() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER"]);
  const { id } = useParams<{ id: string }>();
  const [d, setD] = useState<any>(null);
  const [err, setErr] = useState("");
  const [amt, setAmt] = useState("");
  const [method, setMethod] = useState("BANK");
  const [ref, setRef] = useState("");
  const [msg, setMsg] = useState("");

  async function load() {
    const j = await fetch(`/api/diagnostic/corporate/invoices?id=${id}`, { credentials: "include" }).then((r) => r.json()).catch(() => ({}));
    if (j.success) { setD(j); setAmt(String(Math.max(0, Math.round((j.invoice.total - j.invoice.paid) * 100) / 100))); } else setErr(j.message || "Load hoyni");
  }
  useEffect(() => { if (user) load(); }, [user, id]);

  async function pay() {
    setMsg("");
    const r = await fetch(`/api/diagnostic/corporate/invoices/${id}/pay`, { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ amount: Number(amt), method, reference: ref || undefined }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return setMsg("❌ " + (j.message || "Error"));
    setMsg("✅ Payment nilam"); setRef(""); load();
  }
  async function voidIt() {
    const reason = window.prompt("Void-er karon:");
    if (!reason) return;
    const r = await fetch(`/api/diagnostic/corporate/invoices?id=${id}`, { method: "PATCH", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ reason }) });
    const j = await r.json().catch(() => ({}));
    setMsg(r.ok ? "✅ Void hoyeche" : "❌ " + (j.message || "Error")); load();
  }

  if (loading || !user) return <p className="p-6 text-slate-500">Loading...</p>;
  if (err) return <p className="p-6 text-red-600">{err}</p>;
  if (!d) return <p className="p-6 text-slate-500">Loading...</p>;
  const v = d.invoice, c = d.center || {}, bal = Math.round((v.total - v.paid) * 100) / 100;
  const title = v.vatPercent > 0 || v.sellerBin ? "TAX INVOICE" : "INVOICE";

  return (
    <div>
      <style>{`@media print { @page { size: A4; margin: 12mm } body { background: #fff !important } }`}</style>
      <div className="mb-4 space-y-2 rounded-2xl bg-white p-4 shadow print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link href="/diagnostic/corporate" className="text-xs font-bold text-blue-600">← Corporate</Link>
          <div className="flex gap-2">
            {v.status !== "VOID" && Number(v.paid) === 0 && <button onClick={voidIt} className="rounded-full border border-rose-400 px-3 py-1 text-xs text-rose-600">Void</button>}
            <button onClick={() => window.print()} className="rounded-full bg-slate-900 px-4 py-1 text-xs font-bold text-white">Print</button>
          </div>
        </div>
        {v.status !== "VOID" && bal > 0 && (
          <div className="flex flex-wrap gap-2">
            <input className={inp + " w-32"} inputMode="decimal" value={amt} onChange={(e) => setAmt(e.target.value)} />
            <select className={inp} value={method} onChange={(e) => setMethod(e.target.value)}>{M.map((m) => <option key={m}>{m}</option>)}</select>
            <input className={inp + " min-w-[140px] flex-1"} placeholder="Cheque / Txn ref" value={ref} onChange={(e) => setRef(e.target.value)} />
            <button onClick={pay} disabled={!Number(amt)} className="rounded-2xl bg-gradient-to-r from-blue-600 to-teal-500 px-5 font-semibold text-white disabled:opacity-40">Payment nao</button>
          </div>
        )}
        {msg && <div className="text-sm">{msg}</div>}
      </div>

      <div className="mx-auto max-w-3xl bg-white p-6 text-sm text-slate-900 shadow print:shadow-none">
        <div className="flex justify-between border-b pb-3">
          <div><div className="text-lg font-black">{c.name || "Diagnostic Center"}</div><div className="text-xs">{c.address}</div><div className="text-xs">{c.phone}</div>{v.sellerBin && <div className="text-xs font-semibold">BIN: {v.sellerBin}</div>}</div>
          <div className="text-right"><div className="text-xl font-black tracking-wide">{title}</div><div className="text-xs">No: <b>{v.invoiceNo}</b></div><div className="text-xs">Date: {dt(v.createdAt)}</div><div className="text-xs">Due: {dt(v.dueDate)}</div></div>
        </div>
        {v.status === "VOID" && <div className="my-2 rounded bg-rose-50 p-2 text-center font-bold text-rose-700">VOID — {v.voidReason}</div>}
        <div className="my-3 grid grid-cols-2 gap-4">
          <div><div className="text-[11px] font-bold uppercase text-slate-500">Bill to</div><div className="font-bold">{v.corporate.name}</div><div className="text-xs">{v.corporate.address}</div>{v.corporate.binNo && <div className="text-xs">BIN: {v.corporate.binNo}</div>}{v.corporate.contactName && <div className="text-xs">Attn: {v.corporate.contactName}</div>}</div>
          <div className="text-right text-xs"><div className="text-[11px] font-bold uppercase text-slate-500">Period</div>{dt(v.periodFrom)} – {dt(v.periodTo)}</div>
        </div>
        <table className="w-full text-xs">
          <thead><tr className="border-y bg-slate-50 text-left"><th className="p-1.5">#</th><th>Date</th><th>Order</th><th>Patient</th><th>Tests</th><th className="text-right">Amount</th></tr></thead>
          <tbody>
            {d.orders.map((o: any, i: number) => (
              <tr key={o.id} className="border-b align-top"><td className="p-1.5">{i + 1}</td><td>{dt(o.createdAt)}</td><td>{o.orderNo}</td><td>{o.patient}</td><td className="max-w-[200px]">{o.tests}</td><td className="text-right">{taka(o.total)}</td></tr>
            ))}
          </tbody>
        </table>
        <div className="ml-auto mt-3 w-64 space-y-1 text-xs">
          <div className="flex justify-between"><span>Subtotal</span><b>{taka(v.subtotal)}</b></div>
          {v.vatPercent > 0 && <div className="flex justify-between"><span>VAT ({v.vatPercent}%)</span><b>{taka(v.vatAmount)}</b></div>}
          <div className="flex justify-between border-t pt-1 text-sm"><span>Total</span><b>{taka(v.total)}</b></div>
          <div className="flex justify-between"><span>Paid</span><b>{taka(v.paid)}</b></div>
          <div className="flex justify-between text-sm font-black"><span>Balance</span><span>{taka(bal)}</span></div>
        </div>
        {d.invoice.payments.length > 0 && (
          <div className="mt-3 text-[11px] text-slate-600">Payments: {d.invoice.payments.map((p: any) => `${dt(p.createdAt)} ${p.method} ${taka(p.amount)}${p.reference ? " (" + p.reference + ")" : ""}`).join(" · ")}</div>
        )}
        {v.note && <div className="mt-3 text-xs">Note: {v.note}</div>}
        <div className="mt-10 flex justify-between text-[11px] text-slate-500"><span>Computer generated invoice</span><span>Authorised signature</span></div>
      </div>
    </div>
  );
}
