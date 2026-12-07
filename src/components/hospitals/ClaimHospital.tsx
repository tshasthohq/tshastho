"use client";

import { useEffect, useState } from "react";

type Mine = { status: string; reviewNote: string | null } | null;

export default function ClaimHospital({ hospitalId, hospitalName }: { hospitalId: string; hospitalName: string }) {
  const [open, setOpen] = useState(false);
  const [mine, setMine] = useState<Mine>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [needLogin, setNeedLogin] = useState(false);
  const [done, setDone] = useState(false);
  const [f, setF] = useState({ name: "", phone: "", email: "", designation: "", message: "", proofUrl: "" });

  useEffect(() => {
    fetch(`/api/hospitals/${hospitalId}/claim`)
      .then((r) => r.json())
      .then((j) => setMine(j.claim ?? null))
      .catch(() => {});
  }, [hospitalId]);

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setF((p) => ({ ...p, [k]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      const res = await fetch(`/api/hospitals/${hospitalId}/claim`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(f),
      });
      const j = await res.json().catch(() => ({}));
      if (res.status === 401) setNeedLogin(true);
      else if (!res.ok) setErr(j.error?.message || j.error || "Could not submit");
      else {
        setDone(true);
        setMine({ status: "PENDING", reviewNote: null });
      }
    } catch {
      setErr("Network error");
    } finally {
      setBusy(false);
    }
  }

  const inp = "w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900";

  if (mine?.status === "PENDING") {
    return <div className="mb-3 rounded-2xl bg-amber-50 p-3 text-[13px] text-amber-800">Your ownership claim is under review.</div>;
  }

  return (
    <div className="mb-3">
      <button
        onClick={() => setOpen(true)}
        className="w-full rounded-2xl border border-blue-200 bg-white px-3 py-2.5 text-[13px] font-semibold text-blue-700"
      >
        Is this your hospital? Claim this hospital
      </button>
      {mine?.status === "REJECTED" && (
        <p className="mt-1 text-xs text-red-600">Previous claim was rejected{mine.reviewNote ? `: ${mine.reviewNote}` : ""}.</p>
      )}

      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center" onClick={() => setOpen(false)}>
          <form onSubmit={submit} onClick={(e) => e.stopPropagation()} className="max-h-[90vh] w-full max-w-md space-y-2 overflow-y-auto rounded-t-3xl bg-white p-4 sm:rounded-3xl">
            <h3 className="text-base font-bold text-slate-900">Claim {hospitalName}</h3>
            {done ? (
              <p className="rounded-xl bg-green-50 p-3 text-sm text-green-700">
                Claim submitted. Our team will review it and notify you.
              </p>
            ) : (
              <>
                <p className="text-xs text-slate-500">Only the hospital owner or an authorised representative should claim. We may contact you to verify.</p>
                <input className={inp} placeholder="Your full name" value={f.name} onChange={set("name")} required />
                <input className={inp} placeholder="Phone" value={f.phone} onChange={set("phone")} required />
                <input className={inp} placeholder="Email (optional)" type="email" value={f.email} onChange={set("email")} />
                <input className={inp} placeholder="Your role (e.g. Director, Manager)" value={f.designation} onChange={set("designation")} required />
                <input className={inp} placeholder="Proof link (license / letter, optional)" value={f.proofUrl} onChange={set("proofUrl")} />
                <textarea className={inp} rows={3} placeholder="Message (optional)" value={f.message} onChange={set("message")} />
                {err && <p className="text-sm text-red-600">{err}</p>}
                {needLogin && (
                  <p className="text-sm text-slate-700">
                    Please <a href="/login" className="font-semibold text-blue-600 underline">sign in</a> with a patient account, then try again.
                  </p>
                )}
                <button disabled={busy} className="w-full rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
                  {busy ? "Submitting..." : "Submit claim"}
                </button>
              </>
            )}
            <button type="button" onClick={() => setOpen(false)} className="w-full py-1 text-sm text-slate-500">Close</button>
          </form>
        </div>
      )}
    </div>
  );
}
