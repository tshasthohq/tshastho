"use client";

import { useCallback, useEffect, useState } from "react";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { ui } from "@/lib/diagnostic/ui";
import { CalendarOff, Loader2 } from "lucide-react";

const J = { credentials: "include" as const };
const COLOR: Record<string, string> = {
  PENDING: "bg-amber-100 text-amber-700", APPROVED: "bg-emerald-100 text-emerald-700",
  REJECTED: "bg-red-100 text-red-700", CANCELLED: "bg-slate-100 text-slate-500",
};
const today = () => new Date(Date.now() + 6 * 3600 * 1000).toISOString().slice(0, 10);

export default function MyLeavePage() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_STAFF"]);
  const [rows, setRows] = useState<any[]>([]);
  const [bal, setBal] = useState<any[]>([]);
  const [types, setTypes] = useState<any[]>([]);
  const [f, setF] = useState<any>({ leaveTypeId: "", fromDate: today(), toDate: today(), halfDay: false, reason: "" });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    const [a, b] = await Promise.all([fetch("/api/diagnostic/hr/leave", J), fetch("/api/diagnostic/hr/leave-types", J)]);
    if (a.ok) { const d = await a.json(); setRows(d.rows); setBal(d.balances || []); }
    if (b.ok) { const t = await b.json(); setTypes(t); setF((x: any) => ({ ...x, leaveTypeId: x.leaveTypeId || t[0]?.id || "" })); }
  }, []);
  useEffect(() => { if (user) load(); }, [user, load]);

  async function apply() {
    setBusy(true); setMsg("");
    const r = await fetch("/api/diagnostic/hr/leave", { ...J, method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(f) });
    const d = await r.json();
    setBusy(false);
    if (!r.ok) return setMsg(d.message || "Hoyni");
    setMsg("Apply hoyeche, owner approve korle jante parben ✓"); setF({ ...f, reason: "" }); load();
  }
  async function cancel(id: string) {
    if (!confirm("Leave cancel korben?")) return;
    const r = await fetch(`/api/diagnostic/hr/leave/${id}`, { ...J, method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "CANCEL" }) });
    if (r.ok) load(); else alert((await r.json()).message || "Hoyni");
  }

  if (loading || !user) return <div className="p-8 text-center text-slate-500">Loading...</div>;
  return (
    <div className="mx-auto max-w-md space-y-4 p-4">
      <div className="rounded-3xl bg-gradient-to-br from-blue-600 to-teal-500 p-5 text-white shadow-lg">
        <div className="flex items-center gap-2 text-sm font-semibold opacity-90"><CalendarOff size={16} /> Amar Leave</div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {bal.filter((b) => b.allowed > 0).map((b) => (
            <div key={b.leaveTypeId} className="rounded-2xl bg-white/15 p-2.5">
              <div className="truncate text-[11px] opacity-85">{b.name}</div>
              <div className="text-lg font-black">{Math.max(0, b.allowed - b.used - b.pending)}<span className="text-xs font-semibold opacity-80"> / {b.allowed} din baki</span></div>
            </div>
          ))}
        </div>
      </div>

      <div className={ui.card + " space-y-3"}>
        <div className="font-bold">Leave apply</div>
        <select value={f.leaveTypeId} onChange={(e) => setF({ ...f, leaveTypeId: e.target.value })} className={ui.field}>
          {types.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
        <div className="grid grid-cols-2 gap-2">
          <div><label className={ui.label}>Theke</label><input type="date" value={f.fromDate} onChange={(e) => setF({ ...f, fromDate: e.target.value, toDate: e.target.value > f.toDate ? e.target.value : f.toDate })} className={ui.field} /></div>
          <div><label className={ui.label}>Porjonto</label><input type="date" value={f.toDate} min={f.fromDate} onChange={(e) => setF({ ...f, toDate: e.target.value })} className={ui.field} /></div>
        </div>
        {f.fromDate === f.toDate && <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={f.halfDay} onChange={(e) => setF({ ...f, halfDay: e.target.checked })} /> Half day</label>}
        <textarea value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })} placeholder="Karon" rows={2} className={ui.area} />
        {msg && <div className="text-sm font-semibold text-blue-700">{msg}</div>}
        <button onClick={apply} disabled={busy} className={ui.btn + " flex w-full items-center justify-center gap-2"}>{busy && <Loader2 className="animate-spin" size={16} />} Apply</button>
      </div>

      <div className="space-y-2">
        {rows.map((l) => (
          <div key={l.id} className={ui.card + " !p-3"}>
            <div className="flex items-center justify-between">
              <div className="font-bold">{l.typeName}</div>
              <span className={ui.pill + " " + (COLOR[l.status] || "")}>{l.status}</span>
            </div>
            <div className="text-sm text-slate-600">{l.fromDate} → {l.toDate} ({Number(l.days)} din)</div>
            {l.decisionNote && <div className="text-xs text-slate-500">Owner: {l.decisionNote}</div>}
            {l.status === "PENDING" && <button onClick={() => cancel(l.id)} className="mt-1 text-xs font-semibold text-red-600">Cancel</button>}
          </div>
        ))}
        {rows.length === 0 && <div className={ui.card + " text-center text-slate-500"}>Ekhono kono leave nai</div>}
      </div>
    </div>
  );
}
