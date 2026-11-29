"use client";
import { useState } from "react";
import { X } from "lucide-react";

const REASONS: [string, string][] = [
  ["FAKE", "Fake or not a real patient"],
  ["SPAM", "Spam or advertising"],
  ["WRONG_INFO", "Wrong or misleading information"],
  ["ABUSE", "Abusive or harassing"],
  ["OTHER", "Something else"],
];

export default function ReportSheet({
  target,
  onClose,
}: {
  target: { type: "REQUEST" | "DONOR"; id: string } | null;
  onClose: () => void;
}) {
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  if (!target) return null;

  function close() {
    setReason("");
    setNote("");
    setMsg(null);
    onClose();
  }

  async function send() {
    if (!reason || !target) return;
    setBusy(true);
    try {
      const r = await fetch("/api/blood/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetType: target.type, targetId: target.id, reason, note }),
      });
      if (r.status === 401) {
        window.location.href = "/login";
        return;
      }
      const d = await r.json().catch(() => ({}));
      setMsg({ ok: r.ok, t: r.ok ? "Thank you. Our team will review this report." : d.error || "Failed to send report" });
    } catch {
      setMsg({ ok: false, t: "Network error" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40" onClick={close}>
      <div className="w-full max-w-md bg-white rounded-t-3xl sm:rounded-3xl p-5 pb-8" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-extrabold text-slate-900">Report {target.type === "REQUEST" ? "this request" : "this donor"}</h3>
          <button onClick={close} aria-label="Close" className="p-1 text-slate-400"><X size={20} /></button>
        </div>
        {msg?.ok ? (
          <div>
            <p className="text-sm text-emerald-700 bg-emerald-50 rounded-xl p-3">{msg.t}</p>
            <button onClick={close} className="mt-3 w-full py-3 rounded-xl bg-slate-100 font-bold text-sm text-slate-700">Close</button>
          </div>
        ) : (
          <>
            <div className="space-y-2">
              {REASONS.map(([k, label]) => (
                <label key={k} className={`flex items-center gap-3 p-3 rounded-xl border text-sm cursor-pointer ${reason === k ? "border-red-400 bg-red-50" : "border-slate-200"}`}>
                  <input type="radio" name="reason" checked={reason === k} onChange={() => setReason(k)} />
                  {label}
                </label>
              ))}
            </div>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value.slice(0, 300))}
              placeholder="Add details (optional)"
              rows={2}
              className="mt-3 w-full rounded-xl border border-slate-200 p-3 text-sm"
            />
            {msg && !msg.ok && <p className="mt-2 text-xs text-red-600">{msg.t}</p>}
            <button
              disabled={!reason || busy}
              onClick={send}
              className="mt-3 w-full py-3 rounded-xl bg-red-600 text-white font-bold text-sm disabled:opacity-50"
            >
              {busy ? "Sending..." : "Send report"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
