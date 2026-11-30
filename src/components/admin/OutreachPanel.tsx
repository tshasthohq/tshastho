"use client";
import { useState } from "react";

export default function OutreachPanel() {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [info, setInfo] = useState<any>(null);
  const [msg, setMsg] = useState("");

  const call = async (dryRun: boolean) => {
    setBusy(true); setMsg("");
    try {
      const res = await fetch("/api/admin/outreach/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dryRun, limit: 30 }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) { setMsg(data.error || "Request failed"); return; }
      if (dryRun) setInfo(data);
      else { setMsg(`Sent ${data.sent}, failed ${data.failed}, remaining ${data.remaining}`); call(true); }
    } catch { setMsg("Network error"); } finally { setBusy(false); }
  };

  return (
    <>
      <button type="button" onClick={() => { setOpen(true); setInfo(null); setMsg(""); call(true); }} className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 transition">
        Invitations
      </button>
      {open && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-3" onClick={() => !busy && setOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} className="bg-white w-full max-w-md rounded-2xl p-5 space-y-3">
            <h3 className="text-lg font-bold text-slate-900">Email invitations</h3>
            <p className="text-sm text-slate-600">Invites unclaimed directory doctors who have an email on file. Each doctor is emailed at most once per 30 days, and unsubscribed addresses are skipped.</p>
            {info ? (
              <div className="rounded-xl bg-slate-50 p-3 text-sm space-y-1">
                <p>Eligible doctors: <strong>{info.eligible}</strong></p>
                <p>Next batch (max 30): <strong>{info.wouldSend}</strong></p>
                {!info.baseUrlSet && <p className="text-red-600">NEXT_PUBLIC_APP_URL is not set, so sending is disabled.</p>}
              </div>
            ) : <p className="text-sm text-slate-500">Checking...</p>}
            {msg && <p className="text-sm text-slate-700">{msg}</p>}
            <div className="flex gap-2 pt-1">
              <button type="button" disabled={busy} onClick={() => setOpen(false)} className="flex-1 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold">Close</button>
              <button type="button" disabled={busy || !info || info.wouldSend === 0 || !info.baseUrlSet}
                onClick={() => { if (confirm(`Send ${info.wouldSend} invitation email(s) now?`)) call(false); }}
                className="flex-1 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold disabled:opacity-50">
                {busy ? "Working..." : `Send ${info?.wouldSend ?? 0}`}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
