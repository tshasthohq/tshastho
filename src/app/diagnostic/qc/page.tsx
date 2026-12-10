"use client";
import { useEffect, useState } from "react";
import { useRequireAuth } from "@/hooks/useRequireAuth";

const COL: Record<string, string> = { OK: "#0d9488", WARN: "#f59e0b", FAIL: "#e11d48" };
const inp = "w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-500";

function Chart({ c }: { c: any }) {
  const pts = c.results as any[];
  const W = 320, H = 130, M = 65, K = 16; // mean line y, px per SD
  const x = (i: number) => (pts.length <= 1 ? W / 2 : 12 + (i * (W - 24)) / (pts.length - 1));
  const y = (z: number) => Math.max(4, Math.min(H - 4, M - z * K));
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full">
      {[3, 2, 1, 0, -1, -2, -3].map((s) => (
        <g key={s}>
          <line x1="0" x2={W} y1={y(s)} y2={y(s)} stroke={s === 0 ? "#0d9488" : Math.abs(s) === 3 ? "#e11d48" : Math.abs(s) === 2 ? "#f59e0b" : "#cbd5e1"} strokeDasharray={s === 0 ? "" : "3 3"} strokeWidth="0.7" />
          <text x="2" y={y(s) - 2} fontSize="7" fill="#64748b">{s === 0 ? "mean" : (s > 0 ? "+" : "") + s + "SD"}</text>
        </g>
      ))}
      {pts.length > 1 && <polyline fill="none" stroke="#94a3b8" strokeWidth="1" points={pts.map((p, i) => `${x(i)},${y(p.z)}`).join(" ")} />}
      {pts.map((p, i) => <circle key={p.id} cx={x(i)} cy={y(p.z)} r="3.5" fill={COL[p.flag]}><title>{`${p.value} (z ${p.z.toFixed(2)}) ${p.flag}${p.rule ? " " + p.rule : ""}`}</title></circle>)}
    </svg>
  );
}

export default function QcPage() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER", "DIAGNOSTIC_STAFF"]);
  const [rows, setRows] = useState<any[]>([]);
  const [owner, setOwner] = useState(false);
  const [val, setVal] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<Record<string, string>>({});
  const [nc, setNc] = useState<any>(null);
  const [top, setTop] = useState("");

  async function load() {
    const j = await fetch("/api/diagnostic/qc", { credentials: "include" }).then((r) => r.json()).catch(() => ({}));
    if (j.success) { setRows(j.rows); setOwner(!!j.isOwner); }
  }
  useEffect(() => { if (user) load(); }, [user]);

  async function add(c: any) {
    const r = await fetch("/api/diagnostic/qc", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "result", controlId: c.id, value: Number(val[c.id]) }) });
    const j = await r.json().catch(() => ({}));
    setMsg({ ...msg, [c.id]: r.ok ? (j.flag === "OK" ? "✓ OK" : j.flag === "WARN" ? `⚠ Warning (${j.rule})` : `🛑 FAIL (${j.rule}) - patient result release korben na`) : "❌ " + (j.message || "Error") });
    if (r.ok) { setVal({ ...val, [c.id]: "" }); load(); }
  }
  async function saveControl() {
    const r = await fetch("/api/diagnostic/qc", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "control", ...nc, mean: Number(nc.mean), sd: Number(nc.sd) }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return setTop("❌ " + (j.message || "Error"));
    setNc(null); setTop("✅ Control added"); load();
  }
  async function voidLast(c: any) {
    const last = c.results[c.results.length - 1];
    if (!last) return;
    const reason = window.prompt("Reason for voiding:");
    if (!reason) return;
    await fetch(`/api/diagnostic/qc?result=${last.id}&reason=${encodeURIComponent(reason)}`, { method: "DELETE", credentials: "include" });
    load();
  }

  if (loading || !user) return <p className="p-6 text-slate-500">Loading...</p>;
  const today = new Date().toDateString();
  return (
    <div className="mx-auto max-w-3xl space-y-4 p-4">
      <div className="rounded-3xl bg-gradient-to-r from-blue-600 to-teal-500 p-5 text-white shadow">
        <h1 className="text-xl font-bold">Lab QC · Levey-Jennings</h1>
        <p className="text-sm opacity-90">Enter the control value; Westgard rules are checked automatically (1-2s, 1-3s, 2-2s, 4-1s, 10x).</p>
      </div>
      {top && <div className="text-sm">{top}</div>}
      {owner && !nc && <button onClick={() => setNc({ analyte: "", level: "Normal", lotNo: "", unit: "", mean: "", sd: "" })} className="w-full rounded-2xl border border-dashed border-teal-500 py-2 text-sm text-teal-700">+ Notun QC control (analyte)</button>}
      {nc && (
        <div className="grid grid-cols-2 gap-2 rounded-2xl bg-white p-4 shadow">
          <input className={inp} placeholder="Analyte (Glucose)" value={nc.analyte} onChange={(e) => setNc({ ...nc, analyte: e.target.value })} />
          <input className={inp} placeholder="Level (Normal/High)" value={nc.level} onChange={(e) => setNc({ ...nc, level: e.target.value })} />
          <input className={inp} placeholder="Lot no" value={nc.lotNo} onChange={(e) => setNc({ ...nc, lotNo: e.target.value })} />
          <input className={inp} placeholder="Unit" value={nc.unit} onChange={(e) => setNc({ ...nc, unit: e.target.value })} />
          <input className={inp} inputMode="decimal" placeholder="Target mean" value={nc.mean} onChange={(e) => setNc({ ...nc, mean: e.target.value })} />
          <input className={inp} inputMode="decimal" placeholder="SD" value={nc.sd} onChange={(e) => setNc({ ...nc, sd: e.target.value })} />
          <button onClick={saveControl} className="rounded-2xl bg-gradient-to-r from-blue-600 to-teal-500 py-2 font-semibold text-white">Save</button>
          <button onClick={() => setNc(null)} className="rounded-2xl border py-2">Cancel</button>
        </div>
      )}
      {rows.length === 0 && <div className="rounded-2xl bg-white p-6 text-center text-sm text-slate-500 shadow">No QC controls. The owner should add a new control.</div>}
      {rows.map((c) => {
        const last = c.results[c.results.length - 1];
        const doneToday = last && new Date(last.runAt).toDateString() === today;
        return (
          <div key={c.id} className="space-y-2 rounded-2xl bg-white p-4 shadow">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="font-bold text-slate-800">{c.analyte} <span className="text-xs font-normal text-slate-500">· {c.level}{c.lotNo ? ` · Lot ${c.lotNo}` : ""}</span></div>
                <div className="text-xs text-slate-500">Mean {c.mean} · SD {c.sd} {c.unit || ""}</div>
              </div>
              <span className={"rounded-full px-2.5 py-0.5 text-[11px] font-semibold " + (!doneToday ? "bg-slate-100 text-slate-500" : last.flag === "OK" ? "bg-teal-50 text-teal-700" : last.flag === "WARN" ? "bg-amber-50 text-amber-700" : "bg-rose-50 text-rose-700")}>{!doneToday ? "Aj baki" : last.flag}</span>
            </div>
            <Chart c={c} />
            <div className="flex gap-2">
              <input className={inp} inputMode="decimal" placeholder="Aajker control value" value={val[c.id] || ""} onChange={(e) => setVal({ ...val, [c.id]: e.target.value })} />
              <button disabled={!Number.isFinite(Number(val[c.id])) || !val[c.id]} onClick={() => add(c)} className="rounded-2xl bg-gradient-to-r from-blue-600 to-teal-500 px-5 font-semibold text-white disabled:opacity-40">Add</button>
              {owner && last && <button onClick={() => voidLast(c)} className="rounded-2xl border px-3 text-xs text-rose-600">Void last</button>}
            </div>
            {msg[c.id] && <div className="text-sm">{msg[c.id]}</div>}
          </div>
        );
      })}
    </div>
  );
}
