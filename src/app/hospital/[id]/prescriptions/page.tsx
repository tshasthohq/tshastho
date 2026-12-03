"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import DispensePanel from "./DispensePanel";

const card =
  "rounded-3xl border border-white/70 bg-white/95 backdrop-blur-xl shadow-[0_8px_30px_rgba(30,64,175,0.08)]";
const input =
  "rounded-2xl border border-blue-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500";

export default function HospitalPrescriptionsPage() {
  const { id } = useParams<{ id: string }>();
  const [rows, setRows] = useState<any[]>([]);
  const [branches, setBranches] = useState<any[]>([]);
  const [canDispense, setCanDispense] = useState(false);
  const [branchId, setBranchId] = useState("");
  const [q, setQ] = useState("");
  const [applied, setApplied] = useState("");
  const [openId, setOpenId] = useState("");
  const [printId, setPrintId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    (async () => {
      setLoading(true);
      try {
        const p = new URLSearchParams();
        if (branchId) p.set("branchId", branchId);
        if (applied) p.set("q", applied);
        const res = await fetch(`/api/hospitals/${id}/prescriptions?${p.toString()}`, { credentials: "include" });
        const d = await res.json();
        if (!alive) return;
        if (!res.ok) setError(d.error || d.message || "Could not load");
        else {
          setError("");
          setRows(d.prescriptions || []);
          setBranches(d.branches || []);
          setCanDispense(!!d.canDispense);
        }
      } catch {
        if (alive) setError("Network error");
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [id, branchId, applied]);

  function printOne(rid: string) {
    setPrintId(rid);
    setTimeout(() => {
      window.print();
      setPrintId("");
    }, 100);
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-6 pb-20">
      <Link href="/hospital" className="text-sm font-semibold text-blue-700 print:hidden">
        ← Dashboard
      </Link>
      <h1 className="mt-2 text-2xl font-bold text-slate-900 print:hidden">Prescriptions</h1>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          setApplied(q.trim());
        }}
        className="mt-4 flex gap-2 print:hidden"
      >
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Patient name or RX-no" className={`${input} min-w-0 flex-1`} />
        {branches.length > 1 && (
          <select value={branchId} onChange={(e) => setBranchId(e.target.value)} className={input}>
            <option value="">All branches</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        )}
      </form>

      {error && <p className="mt-3 rounded-2xl bg-red-50 px-4 py-2 text-sm text-red-700">{error}</p>}
      {loading && <p className="mt-6 text-sm text-slate-600">Loading…</p>}
      {!loading && rows.length === 0 && !error && (
        <p className="mt-6 text-sm text-slate-600">No prescriptions yet. Doctors write them from the Patient queue.</p>
      )}

      <div className="mt-4 space-y-3">
        {rows.map((r) => (
          <div key={r.id} className={`${card} p-4 ${printId && printId !== r.id ? "print:hidden" : ""}`}>
            <button onClick={() => setOpenId(openId === r.id ? "" : r.id)} className="flex w-full items-start justify-between gap-3 text-left print:cursor-default">
              <div className="min-w-0">
                <p className="font-semibold text-slate-900">
                  {r.patientName} <span className="text-xs font-normal text-slate-500">{r.prescriptionNo}</span>
                </p>
                <p className="text-xs text-slate-500">
                  Dr. {r.doctorName || "—"} · {r.branchName}
                  {r.tokenNo ? ` · Token ${r.tokenNo}` : ""} · {new Date(r.createdAt).toLocaleDateString("en-GB")}
                </p>
                {r.diagnosis && <p className="mt-1 text-sm text-slate-700">Dx: {r.diagnosis}</p>}
              </div>
              <span className="shrink-0 text-xs font-semibold text-blue-700 print:hidden">{r.items.length} medicine(s)</span>
            </button>

            {(openId === r.id || printId === r.id) && (
              <div className="mt-3 border-t border-blue-100 pt-3">
                {r.chiefComplaint && <p className="text-sm text-slate-700">Complaint: {r.chiefComplaint}</p>}
                <div className="mt-2 space-y-2">
                  {r.items.map((i: any, n: number) => (
                    <div key={i.id} className="rounded-2xl border border-blue-100 px-3 py-2 text-sm">
                      <p className="font-semibold text-slate-900">
                        {n + 1}. {i.medicineName} {i.strength || ""}
                      </p>
                      <p className="text-xs text-slate-600">
                        {[i.dosage, i.frequency, i.duration, i.beforeAfterMeal].filter(Boolean).join(" · ")}
                        {i.quantity ? ` · Qty ${i.quantity}` : ""}
                      </p>
                      {i.instructions && <p className="text-xs text-slate-500">{i.instructions}</p>}
                    </div>
                  ))}
                </div>
                {r.advice && <p className="mt-2 text-sm text-slate-700">Advice: {r.advice}</p>}
                {r.followUpDate && <p className="text-sm text-slate-700">Follow-up: {String(r.followUpDate)}</p>}
                <DispensePanel hospitalId={id} rx={r} canDispense={canDispense} onDone={() => setApplied((a) => (a.endsWith(" ") ? a.trimEnd() : a + " "))} />
                <button onClick={() => printOne(r.id)} className="mt-3 rounded-2xl bg-slate-800 px-4 py-2 text-sm font-semibold text-white print:hidden">
                  Print
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </main>
  );
}
