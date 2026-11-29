"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Download, Trash2 } from "lucide-react";

export default function DonorPrivacyPage() {
  const [text, setText] = useState("");
  const [msg, setMsg] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  async function del() {
    setBusy(true); setMsg("");
    try {
      const r = await fetch("/api/blood/donor-data", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ confirm: text }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) setMsg(j.error || "Failed");
      else setDone(true);
    } finally { setBusy(false); }
  }

  return (
    <main className="max-w-md mx-auto px-4 py-6 space-y-4">
      <Link href="/blood-bank/me" className="inline-flex items-center gap-1.5 text-sm font-semibold text-red-600">
        <ArrowLeft className="w-4 h-4" /> My blood profile
      </Link>
      <h1 className="text-2xl font-extrabold">Your data and privacy</h1>

      <div className="rounded-2xl border border-gray-200 bg-white p-4 space-y-2">
        <h2 className="font-bold">Download my data</h2>
        <p className="text-sm text-gray-500">Get a copy of your donor profile, the requests you responded to and your camp bookings.</p>
        <a href="/api/blood/donor-data" className="inline-flex items-center gap-2 rounded-xl border border-gray-200 px-4 py-2 text-sm font-bold">
          <Download className="w-4 h-4" /> Download (JSON)
        </a>
      </div>

      <div className="rounded-2xl border border-red-200 bg-white p-4 space-y-3">
        <h2 className="font-bold text-red-700">Delete my donor profile</h2>
        {done ? (
          <p className="text-sm text-green-700 font-semibold">Your donor profile and camp bookings were deleted. You can register again any time.</p>
        ) : (
          <>
            <p className="text-sm text-gray-500">
              This removes your donor profile, donation history, badges and camp bookings. Your account and any blood requests you posted stay. This cannot be undone.
            </p>
            <input value={text} onChange={(e) => setText(e.target.value)} placeholder='Type DELETE to confirm' className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm" />
            {msg && <p className="text-sm text-red-600">{msg}</p>}
            <button disabled={busy || text !== "DELETE"} onClick={del} className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 text-white py-2.5 text-sm font-bold disabled:opacity-40">
              <Trash2 className="w-4 h-4" /> Delete my donor profile
            </button>
          </>
        )}
      </div>
      <p className="text-xs text-gray-500 text-center">
        <Link href="/privacy" className="underline">Privacy Policy</Link> · <Link href="/terms" className="underline">Terms</Link> · <Link href="/blood-bank/disclaimer" className="underline">Medical notice</Link>
      </p>
    </main>
  );
}
