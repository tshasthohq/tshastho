"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { doctorLabel } from "@/lib/diagnostic/doctor-label";
import { ShieldCheck, CheckCircle2, XCircle, Link2, RotateCcw, Loader2 } from "lucide-react";

// Super admin: diagnostic theke asha new doctor verification.
// Approve na kora porjonto doctor public page-e jabe na.
const TABS = [
  ["PENDING_VERIFICATION", "Pending Verification"],
  ["NOT_SENT", "Purano Referrer (pathano hoyni)"],
  ["APPROVED", "Approved"],
  ["EXISTING", "Directory-te Chilo"],
  ["REJECTED", "Rejected"],
] as const;

export default function AdminDoctorDirectoryPage() {
  useRequireAuth(["SUPER_ADMIN"]);
  const [tab, setTab] = useState<string>("PENDING_VERIFICATION");
  const [rows, setRows] = useState<any[]>([]);
  const [summary, setSummary] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState("");
  const [edit, setEdit] = useState<Record<string, any>>({});
  const [busy, setBusy] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await fetch(`/api/admin/doctor-directory?status=${tab}`, { credentials: "include" });
      const d = await r.json();
      if (d.success) { setRows(d.submissions || []); setSummary(d.summary || {}); }
      else setMsg(d.message || "Load failed");
    } catch { setMsg("Network error"); }
    setLoading(false);
  }, [tab]);
  useEffect(() => { load(); }, [load]);

  const val = (r: any, k: string) => edit[r.id]?.[k] ?? r[k] ?? "";
  const setVal = (r: any, k: string, v: string) =>
    setEdit((e) => ({ ...e, [r.id]: { ...e[r.id], [k]: v } }));

  const act = async (r: any, action: string, extra: any = {}) => {
    let reason: string | undefined;
    if (action === "REJECT") {
      const x = window.prompt("Reject reason (diagnostic dekhte pabe):");
      if (x === null) return;
      reason = x;
    }
    setBusy(r.id + action); setMsg("");
    const body = action === "APPROVE" ? {
      id: r.id, action,
      name: val(r, "name"), designation: val(r, "designation") || null,
      degree: val(r, "degree") || null, specialty: val(r, "specialty") || undefined,
      licenseNumber: val(r, "licenseNumber") || undefined,
      district: val(r, "district") || null, chamber: val(r, "chamber") || null,
      phone: val(r, "phone") || null,
    } : { id: r.id, action, reason, ...extra };
    const res = await fetch("/api/admin/doctor-directory", {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      credentials: "include", body: JSON.stringify(body),
    });
    const d = await res.json().catch(() => ({}));
    setBusy("");
    setMsg(d.message || (d.success ? "Done" : "Failed"));
    if (d.success) load();
  };

  const FIELD = "w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-teal-500 [color-scheme:light]";
  const LABEL = "mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-600";

  return (
    <div className="mx-auto max-w-5xl space-y-4 p-4 text-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-black">
            <ShieldCheck className="text-teal-600" /> Doctor Directory Verification
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Diagnostic centre theke add kora new doctor ekhane ashe. Approve na korle public doctor page-e jabe na.
          </p>
        </div>
        <Link href="/admin/doctors" className="rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-bold">
          Doctor Directory &amp; Claims
        </Link>
      </div>

      <div className="flex gap-2 overflow-x-auto">
        {TABS.map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)}
            className={`whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-semibold ${tab === k ? "bg-slate-900 text-white" : "border border-slate-200 bg-white text-slate-700"}`}>
            {l} ({summary[k] ?? 0})
          </button>
        ))}
      </div>
      {msg && <div className="rounded-xl bg-blue-50 p-3 text-sm font-semibold text-blue-800">{msg}</div>}
      {loading && <p className="flex items-center gap-2 text-sm text-slate-600"><Loader2 className="animate-spin" size={16} /> Loading...</p>}
      {!loading && rows.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-600">
          Ei tab-e kono doctor nai.
        </div>
      )}

      {rows.map((r) => (
        <div key={r.id} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="font-black">{doctorLabel(r)}</p>
              <p className="text-xs font-semibold text-slate-600">
                {r.diagnostic?.centerName || "Diagnostic"}{r.diagnostic?.city ? ` · ${r.diagnostic.city}` : ""}
                {r.directorySubmittedAt ? ` · ${new Date(r.directorySubmittedAt).toLocaleString()}` : ""}
              </p>
              {r.directoryNote && <p className="mt-1 text-xs font-semibold text-red-600">Note: {r.directoryNote}</p>}
            </div>
            <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-black text-amber-800">{r.directoryStatus}</span>
          </div>

          {(tab === "PENDING_VERIFICATION" || tab === "NOT_SENT") && (
            <>
              <div className="grid grid-cols-2 gap-3 min-[800px]:grid-cols-3">
                {[["name", "Doctor Name *"], ["designation", "Designation (Prof./Assoc. Prof./Asst. Prof.)"],
                  ["degree", "Degree (MBBS, FCPS)"], ["specialty", "Specialty *"],
                  ["licenseNumber", "BMDC / License No *"], ["district", "District"],
                  ["chamber", "Chamber / Hospital"], ["phone", "Phone"]].map(([k, l]) => (
                  <div key={k}>
                    <label className={LABEL}>{l}</label>
                    <input className={FIELD} value={val(r, k)} onChange={(e) => setVal(r, k, e.target.value)} />
                  </div>
                ))}
              </div>
              {r.possibleDuplicates?.length > 0 && (
                <div className="rounded-xl bg-amber-50 p-3 text-sm">
                  <p className="font-black text-amber-900">Directory-te ek name-er doctor ache — duplicate kina dekho:</p>
                  {r.possibleDuplicates.map((d: any) => (
                    <div key={d.id} className="mt-2 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-slate-800">
                        {doctorLabel({ name: d.name, designation: d.designation, degree: d.degree, type: "DOCTOR" })}
                        {" · "}{d.specialty} · BMDC {d.licenseNumber}{d.district ? ` · ${d.district}` : ""}
                      </span>
                      <button disabled={!!busy} onClick={() => act(r, "LINK_EXISTING", { existingDoctorId: d.id })}
                        className="inline-flex items-center gap-1 rounded-full bg-amber-600 px-3 py-1.5 text-xs font-black text-white disabled:opacity-50">
                        <Link2 size={13} /> Eki Doctor — Link Koro
                      </button>
                    </div>
                  ))}
                </div>
              )}
              <div className="flex flex-wrap gap-2">
                <button disabled={!!busy} onClick={() => act(r, "APPROVE")}
                  className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-5 py-2.5 text-sm font-black text-white disabled:opacity-50">
                  <CheckCircle2 size={16} /> Verify &amp; Approve — Public-e Pathao
                </button>
                <button disabled={!!busy} onClick={() => act(r, "REJECT")}
                  className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-5 py-2.5 text-sm font-black text-red-700 disabled:opacity-50">
                  <XCircle size={16} /> Reject
                </button>
              </div>
            </>
          )}
          {tab === "REJECTED" && (
            <button disabled={!!busy} onClick={() => act(r, "REOPEN")}
              className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-4 py-2 text-sm font-black text-white disabled:opacity-50">
              <RotateCcw size={15} /> Abar Verification-e Pathao
            </button>
          )}
          {(tab === "APPROVED" || tab === "EXISTING") && r.platformDoctorId && (
            <Link href={`/doctors/${r.platformDoctorId}`} className="text-sm font-black text-teal-700 underline">
              Public doctor profile dekho
            </Link>
          )}
        </div>
      ))}
    </div>
  );
}
