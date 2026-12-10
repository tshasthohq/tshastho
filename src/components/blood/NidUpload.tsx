"use client";
import { useState } from "react";

export default function NidUpload({ uploaded, onDone }: { uploaded: boolean; onDone?: () => void }) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  async function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    setBusy(true); setMsg("");
    const fd = new FormData(); fd.append("file", f);
    try {
      const r = await fetch("/api/blood/me/nid", { method: "POST", body: fd });
      const d = await r.json().catch(() => ({}));
      if (r.ok) { setMsg("Uploaded. Our team will review it."); onDone?.(); }
      else setMsg(d.error || "Upload failed");
    } catch { setMsg("Network error"); }
    setBusy(false);
    e.target.value = "";
  }
  return (
    <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
      <p className="text-sm font-semibold text-amber-900">Speed up verification</p>
      <p className="mt-1 text-xs text-amber-800">Upload a clear photo of your NID or any government ID. It is stored privately and only our admin team can see it.</p>
      <label className="mt-3 block">
        <span className="inline-block cursor-pointer rounded-xl bg-amber-600 px-4 py-2 text-sm font-semibold text-white">{busy ? "Uploading..." : uploaded ? "Replace photo" : "Upload ID photo"}</span>
        <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" disabled={busy} onChange={pick} />
      </label>
      {uploaded && !msg && <p className="mt-2 text-xs text-emerald-700">ID photo received.</p>}
      {msg && <p className="mt-2 text-xs text-slate-700">{msg}</p>}
    </div>
  );
}
