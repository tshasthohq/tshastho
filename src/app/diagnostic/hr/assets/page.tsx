"use client";
import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { ui } from "@/lib/diagnostic/ui";
import { ArrowLeft, Loader2, Laptop, Plus } from "lucide-react";

const J = { credentials: "include" as const, headers: { "Content-Type": "application/json" } };
const CATS = ["COMPUTER", "PHONE", "ID_CARD", "UNIFORM", "KEY", "TOOL", "OTHER"];
const TABS = ["ALL", "AVAILABLE", "ASSIGNED", "LOST", "RETIRED"];
const STYLE: Record<string, string> = {
  AVAILABLE: "bg-emerald-50 text-emerald-700", ASSIGNED: "bg-sky-50 text-sky-700",
  LOST: "bg-rose-50 text-rose-700", RETIRED: "bg-slate-100 text-slate-500",
};

export default function AssetsPage() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER", "DIAGNOSTIC_STAFF"]);
  const [tab, setTab] = useState("ALL");
  const [q, setQ] = useState("");
  const [rows, setRows] = useState<any[]>([]);
  const [staff, setStaff] = useState<any[]>([]);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [add, setAdd] = useState<any>(null);
  const [pick, setPick] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    const p = new URLSearchParams({ status: tab });
    if (q.trim()) p.set("q", q.trim());
    const r = await fetch("/api/diagnostic/hr/assets?" + p.toString(), { credentials: "include" });
    const d = await r.json().catch(() => ({}));
    if (r.ok) setRows(d.assets || []); else setMsg(d.message || "Load hoyni");
  }, [tab, q]);
  useEffect(() => { if (user) load(); }, [user, load]);
  useEffect(() => {
    if (!user) return;
    fetch("/api/diagnostic/staff", { credentials: "include" }).then((r) => r.json()).then((sd) => {
      const arr = Array.isArray(sd) ? sd : sd?.staff || sd?.data || [];
      setStaff(arr.filter((s: any) => s.isActive !== false));
    }).catch(() => {});
  }, [user]);

  async function act(id: string, body: any, okMsg = "") {
    setBusy(true); setMsg("");
    const r = await fetch("/api/diagnostic/hr/assets/" + id, { ...J, method: "PATCH", body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) return setMsg(j.message || "Hoyni");
    setMsg(okMsg); load();
  }
  async function create() {
    setBusy(true); setMsg("");
    const r = await fetch("/api/diagnostic/hr/assets", { ...J, method: "POST", body: JSON.stringify(add) });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) return setMsg(j.message || "Save hoyni");
    setAdd(null); load();
  }

  if (loading || !user) return <div className="p-10 flex justify-center"><Loader2 className="animate-spin" /></div>;

  return (
    <div className="max-w-3xl mx-auto p-4 space-y-4">
      <Link href="/diagnostic/hr" className="inline-flex items-center gap-1 text-sm text-slate-500"><ArrowLeft size={14} /> HR</Link>
      <div className="rounded-3xl bg-gradient-to-r from-blue-600 to-teal-500 p-5 text-white flex items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-lg font-semibold"><Laptop size={20} /> Assets</div>
          <div className="text-sm opacity-90">Computer, phone, ID card, uniform: ke ki niyeche</div>
        </div>
        <button className="rounded-2xl bg-white/20 px-4 py-2 text-sm font-semibold" onClick={() => setAdd({ code: "", name: "", category: "COMPUTER", serial: "", note: "" })}>
          <Plus size={14} className="inline mr-1" />New
        </button>
      </div>

      {add && (
        <div className={ui.card + " space-y-2"}>
          <div className="grid grid-cols-2 gap-2">
            <input className={ui.field} placeholder="Code (e.g. PC-01)" value={add.code} onChange={(e) => setAdd({ ...add, code: e.target.value })} />
            <select className={ui.field} value={add.category} onChange={(e) => setAdd({ ...add, category: e.target.value })}>
              {CATS.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <input className={ui.field} placeholder="Name (e.g. Dell Laptop)" value={add.name} onChange={(e) => setAdd({ ...add, name: e.target.value })} />
          <input className={ui.field} placeholder="Serial (optional)" value={add.serial} onChange={(e) => setAdd({ ...add, serial: e.target.value })} />
          <input className={ui.field} placeholder="Note (optional)" value={add.note} onChange={(e) => setAdd({ ...add, note: e.target.value })} />
          <div className="flex gap-2">
            <button disabled={busy || !add.code.trim() || add.name.trim().length < 2} className={ui.btn} onClick={create}>Save</button>
            <button className={ui.btnGhost} onClick={() => setAdd(null)}>Cancel</button>
          </div>
        </div>
      )}

      <div className="flex gap-2 overflow-x-auto pb-1">
        {TABS.map((t) => <button key={t} onClick={() => setTab(t)} className={(tab === t ? ui.btn : ui.btnGhost) + " whitespace-nowrap"}>{t[0] + t.slice(1).toLowerCase()}</button>)}
      </div>
      <input className={ui.field} placeholder="Name / code / serial khujun" value={q} onChange={(e) => setQ(e.target.value)} />
      {msg && <div className={ui.card + " text-sm text-rose-600"}>{msg}</div>}

      <div className="space-y-2">
        {rows.length === 0 && <div className={ui.card + " text-sm text-slate-500"}>Kono asset nai</div>}
        {rows.map((a) => (
          <div key={a.id} className={ui.card + " space-y-2"}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="font-semibold">{a.name} <span className="text-xs text-slate-400">{a.code}</span></div>
                <div className="text-xs text-slate-500">{a.category}{a.serial ? " · SN " + a.serial : ""}{a.note ? " · " + a.note : ""}</div>
                {a.holder && <div className="text-sm text-sky-700">{a.holder.name} er kache ({a.holder.since} theke)</div>}
              </div>
              <span className={"shrink-0 text-[11px] px-2 py-0.5 rounded-full " + (STYLE[a.status] || "bg-slate-100")}>{a.status}</span>
            </div>
            {a.status === "AVAILABLE" && (
              <div className="flex gap-2">
                <select className={ui.field} value={pick[a.id] || ""} onChange={(e) => setPick({ ...pick, [a.id]: e.target.value })}>
                  <option value="">Staff-ke din...</option>
                  {staff.map((s) => <option key={s.id} value={s.id}>{s.name || s.user?.name || s.id}</option>)}
                </select>
                <button disabled={busy || !pick[a.id]} className={ui.btn} onClick={() => act(a.id, { action: "ASSIGN", staffId: pick[a.id] }, "Assign hoyeche")}>Assign</button>
                <button disabled={busy} className={ui.btnGhost} onClick={() => confirm("Retire korben?") && act(a.id, { action: "RETIRE" })}>Retire</button>
              </div>
            )}
            {a.status === "ASSIGNED" && (
              <div className="flex gap-2">
                <button disabled={busy} className={ui.btn} onClick={() => act(a.id, { action: "RETURN", condition: window.prompt("Obostha (optional):") || undefined }, "Ferot nowa hoyeche")}>Ferot nin</button>
                <button disabled={busy} className={ui.btnGhost} onClick={() => confirm("Haraye geche?") && act(a.id, { action: "LOST" })}>Lost</button>
              </div>
            )}
            {(a.status === "LOST" || a.status === "RETIRED") && (
              <button disabled={busy} className={ui.btnGhost} onClick={() => act(a.id, { action: "RESTORE" }, "Restore hoyeche")}>Restore</button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
