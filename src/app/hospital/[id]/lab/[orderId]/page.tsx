"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import ReferPanel from "./ReferPanel";

const card =
  "rounded-3xl border border-white/70 bg-white/95 backdrop-blur-xl shadow-[0_8px_30px_rgba(30,64,175,0.08)]";
const input =
  "w-full rounded-2xl border border-blue-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500";
const STATUS: Record<string, string> = {
  ORDERED: "bg-amber-100 text-amber-700",
  SAMPLE_COLLECTED: "bg-blue-100 text-blue-700",
  COMPLETED: "bg-emerald-100 text-emerald-700",
  CANCELLED: "bg-slate-200 text-slate-600",
};
const LABEL: Record<string, string> = {
  ORDERED: "Waiting for sample",
  SAMPLE_COLLECTED: "Sample collected",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};
const dt = (v: string | null) => (v ? new Date(v).toLocaleString("en-GB") : "-");
type Val = { v: string; ab: boolean; r: string };

export default function LabOrderDetailPage() {
  const { id, orderId } = useParams<{ id: string; orderId: string }>();
  const [o, setO] = useState<any>(null);
  const [canResult, setCanResult] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [vals, setVals] = useState<Record<string, Val>>({});

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/hospitals/${id}/lab-orders/${orderId}`, { credentials: "include" });
      const d = await res.json();
      if (!res.ok) setError(d.error || d.message || "Could not load");
      else {
        setError("");
        setO(d.order);
        setCanResult(!!d.canResult);
      }
    } catch {
      setError("Network error");
    }
  }, [id, orderId]);

  useEffect(() => {
    load();
  }, [load]);

  async function act(url: string, method: string, body: any) {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, credentials: "include", body: JSON.stringify(body) });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) setError(d.error || d.message || "Failed");
      else {
        setVals({});
        await load();
      }
    } finally {
      setBusy(false);
    }
  }
  const doPatch = (body: any) => act(`/api/hospitals/${id}/lab-orders/${orderId}`, "PATCH", body);

  function saveResults() {
    const results = Object.entries(vals)
      .filter(([, x]) => x.v.trim())
      .map(([itemId, x]) => ({ itemId, resultValue: x.v.trim(), isAbnormal: x.ab, remarks: x.r.trim() || undefined }));
    doPatch({ action: "RESULT", results });
  }
  const setV = (itemId: string, p: Partial<Val>) =>
    setVals((s) => ({ ...s, [itemId]: { v: s[itemId]?.v ?? "", ab: s[itemId]?.ab ?? false, r: s[itemId]?.r ?? "", ...p } }));

  if (!o) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-6 pb-20">
        <Link href={`/hospital/${id}/lab`} className="text-sm font-semibold text-blue-700">← Lab orders</Link>
        <p className={`mt-4 text-sm ${error ? "text-red-700" : "text-slate-600"}`}>{error || "Loading…"}</p>
      </main>
    );
  }

  const open = o.status === "ORDERED" || o.status === "SAMPLE_COLLECTED";
  const btn = "rounded-2xl px-4 py-2 text-sm font-semibold disabled:opacity-50";

  return (
    <main className="mx-auto max-w-3xl px-4 py-6 pb-20">
      <Link href={`/hospital/${id}/lab`} className="text-sm font-semibold text-blue-700 print:hidden">← Lab orders</Link>

      <div className={`${card} mt-2 p-5`}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xl font-bold text-slate-900">{o.patientName}</p>
            <p className="text-sm text-slate-600">{o.orderNo} · {o.patientPhone || "No phone"}</p>
            {o.doctorName && <p className="text-sm text-slate-600">Doctor: {o.doctorName}</p>}
            <p className="mt-1 text-xs text-slate-500">Ordered {dt(o.createdAt)}{o.completedAt ? ` · Completed ${dt(o.completedAt)}` : ""}</p>
            {o.notes && <p className="mt-1 text-sm text-slate-700">{o.notes}</p>}
          </div>
          <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${STATUS[o.status] || ""}`}>{LABEL[o.status] || o.status}</span>
        </div>
      </div>

      {error && <p className="mt-3 rounded-2xl bg-red-50 px-4 py-2 text-sm text-red-700">{error}</p>}

      <div className="mt-3 flex flex-wrap gap-2 print:hidden">
        {canResult && o.status === "ORDERED" && (
          <button disabled={busy} onClick={() => doPatch({ action: "COLLECT" })} className={`${btn} bg-blue-600 text-white`}>Collect sample</button>
        )}
        {o.status === "COMPLETED" && (
          <Link href={`/hospital/${id}/lab/${orderId}/print`} className={`${btn} bg-slate-800 text-white`}>Print report</Link>
        )}
        {o.status !== "CANCELLED" &&
          (o.invoiceId && o.invoiceId !== "PENDING" ? (
            <Link href={`/hospital/${id}/billing/${o.invoiceId}`} className={`${btn} bg-emerald-600 text-white`}>View bill</Link>
          ) : (
            <button disabled={busy} onClick={() => act(`/api/hospitals/${id}/lab-orders/${orderId}/bill`, "POST", {})} className={`${btn} bg-emerald-600 text-white`}>Add to bill</button>
          ))}
        {open && (
          <button disabled={busy} onClick={() => confirm("Cancel this lab order?") && doPatch({ action: "CANCEL" })} className={`${btn} bg-slate-200 text-slate-700`}>Cancel order</button>
        )}
      </div>

      <div className="mt-4 space-y-3">
        {o.items.map((i: any) => (
          <div key={i.id} className={`${card} p-4`}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-semibold text-slate-900">{i.testName}</p>
                <p className="text-xs text-slate-500">{i.referenceRange ? `Range ${i.referenceRange}${i.unit ? " " + i.unit : ""}` : "No reference range"}</p>
              </div>
              <p className="shrink-0 text-sm font-semibold text-slate-900">৳{i.price.toLocaleString("en-US")}</p>
            </div>
            {i.resultValue !== null ? (
              <p className={`mt-2 rounded-2xl px-3 py-2 text-sm font-semibold ${i.isAbnormal ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-700"}`}>
                Result: {i.resultValue}{i.unit ? " " + i.unit : ""} {i.isAbnormal && "(abnormal)"}
                {i.remarks && <span className="block text-xs font-normal">{i.remarks}</span>}
              </p>
            ) : (
              canResult && o.status === "SAMPLE_COLLECTED" && (
                <div className="mt-2 grid grid-cols-2 gap-2 print:hidden">
                  <input placeholder="Result value" value={vals[i.id]?.v ?? ""} onChange={(e) => setV(i.id, { v: e.target.value })} className={input} />
                  <input placeholder="Remarks (optional)" value={vals[i.id]?.r ?? ""} onChange={(e) => setV(i.id, { r: e.target.value })} className={input} />
                  <label className="col-span-2 flex items-center gap-2 text-sm text-slate-700">
                    <input type="checkbox" checked={vals[i.id]?.ab ?? false} onChange={(e) => setV(i.id, { ab: e.target.checked })} /> Abnormal
                  </label>
                </div>
              )
            )}
          </div>
        ))}
      </div>

      {canResult && o.status === "SAMPLE_COLLECTED" && (
        <button disabled={busy || Object.values(vals).every((x) => !x.v.trim())} onClick={saveResults} className={`${btn} mt-4 w-full bg-blue-600 text-white print:hidden`}>
          {busy ? "Saving…" : "Save results"}
        </button>
      )}
    <ReferPanel hospitalId={id} orderId={orderId} canRefer={String(o.status) !== "CANCELLED"} canReceive={canResult} />
    </main>
  );
}
