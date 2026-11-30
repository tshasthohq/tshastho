"use client";
import { useState } from "react";

const empty = { bmdcRegNo: "", fullName: "", degrees: "", specialty: "", chamberAddress: "", district: "", phone: "", email: "" };

export default function AddDoctorButton({ onDone }: { onDone?: () => void }) {
  const [open, setOpen] = useState(false);
  const [f, setF] = useState(empty);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const set = (k: keyof typeof empty) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setErr("");
    try {
      const res = await fetch("/api/admin/doctors/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(f),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) { setErr(data.error || "Failed to add doctor"); return; }
      setOpen(false); setF(empty);
      onDone?.();
    } catch { setErr("Network error"); }
    finally { setBusy(false); }
  };

  const inp = "w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500";

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 transition">
        + Add Doctor
      </button>
      {open && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-3" onClick={() => !busy && setOpen(false)}>
          <form onSubmit={submit} onClick={(e) => e.stopPropagation()} className="bg-white w-full max-w-md rounded-2xl p-5 space-y-3 max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-bold text-slate-900">Add doctor to directory</h3>
            <input className={inp} placeholder="BMDC number *" value={f.bmdcRegNo} onChange={set("bmdcRegNo")} required />
            <input className={inp} placeholder="Full name *" value={f.fullName} onChange={set("fullName")} required />
            <input className={inp} placeholder="Specialty *" value={f.specialty} onChange={set("specialty")} required />
            <input className={inp} placeholder="Degrees (MBBS, FCPS)" value={f.degrees} onChange={set("degrees")} />
            <input className={inp} placeholder="Chamber address" value={f.chamberAddress} onChange={set("chamberAddress")} />
            <input className={inp} placeholder="District" value={f.district} onChange={set("district")} />
            <input className={inp} placeholder="Phone" value={f.phone} onChange={set("phone")} />
            <input className={inp} type="email" placeholder="Email (optional, for invitations)" value={f.email} onChange={set("email")} />
            {err && <p className="text-sm text-red-600">{err}</p>}
            <div className="flex gap-2 pt-1">
              <button type="button" disabled={busy} onClick={() => setOpen(false)} className="flex-1 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold">Cancel</button>
              <button type="submit" disabled={busy} className="flex-1 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold disabled:opacity-60">{busy ? "Saving..." : "Save"}</button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
