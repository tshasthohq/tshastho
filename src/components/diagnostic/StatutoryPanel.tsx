"use client";
import { useEffect, useState, useCallback } from "react";

const money = (n: number) => "৳" + Math.round(n || 0).toLocaleString("en-BD");
const J = { credentials: "include" as const, headers: { "Content-Type": "application/json" } };

export default function StatutoryPanel({ runId, locked }: { runId?: string; locked: boolean }) {
  const [d, setD] = useState<any>(null);
  const [method, setMethod] = useState("BANK");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    if (!runId) return;
    fetch(`/api/diagnostic/hr/payroll/${runId}/statutory`, { credentials: "include" })
      .then((r) => r.json()).then((j) => { if (j.success) setD(j); }).catch(() => {});
  }, [runId]);
  useEffect(() => { load(); }, [load]);

  async function dep(kind: "PF" | "TAX") {
    if (!confirm((kind === "PF" ? "PF" : "Tax") + " jama Accounts-e expense hishebe record korben?")) return;
    setBusy(true); setMsg("");
    const r = await fetch(`/api/diagnostic/hr/payroll/${runId}/statutory`, { ...J, method: "POST", body: JSON.stringify({ kind, method }) });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) return setMsg(j.message || "Hoyni");
    setMsg("Accounts-e expense record hoyeche: " + money(j.amount));
    load();
  }

  if (!d || (d.pf <= 0 && d.pfEmployer <= 0 && d.tax <= 0)) return null;
  const pfTotal = d.pf + d.pfEmployer;
  return (
    <div className="mb-3 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm space-y-2">
      <div className="text-sm font-bold text-slate-800">PF / Tax (ei run)</div>
      <div className="flex items-center justify-between text-sm">
        <div>PF: staff {money(d.pf)} + malik {money(d.pfEmployer)} = <b>{money(pfTotal)}</b></div>
        {d.pfDone ? <span className="text-xs text-emerald-700">Jama hoyeche</span>
          : locked && pfTotal > 0 && <button disabled={busy} onClick={() => dep("PF")} className="rounded-xl bg-gradient-to-r from-blue-600 to-teal-500 px-3 py-1.5 text-xs font-semibold text-white">PF jama dilam</button>}
      </div>
      <div className="flex items-center justify-between text-sm">
        <div>Income tax: <b>{money(d.tax)}</b></div>
        {d.taxDone ? <span className="text-xs text-emerald-700">Jama hoyeche</span>
          : locked && d.tax > 0 && <button disabled={busy} onClick={() => dep("TAX")} className="rounded-xl bg-gradient-to-r from-blue-600 to-teal-500 px-3 py-1.5 text-xs font-semibold text-white">Tax jama dilam</button>}
      </div>
      {locked && !(d.pfDone && d.taxDone) && (
        <select className="rounded-xl border border-slate-200 px-2 py-1 text-xs" value={method} onChange={(e) => setMethod(e.target.value)}>
          <option>BANK</option><option>CASH</option><option>BKASH</option>
        </select>
      )}
      {!locked && <div className="text-xs text-amber-700">Run lock korle jama dewar button ashbe.</div>}
      {msg && <div className="text-xs text-slate-600">{msg}</div>}
    </div>
  );
}
