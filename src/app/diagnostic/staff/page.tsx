"use client";

import { useCallback, useEffect, useState } from "react";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { ui } from "@/lib/diagnostic/ui";
import { Users, Plus, X, Pencil, ShieldCheck } from "lucide-react";

type S = { id: string; name: string | null; email: string; phone: string | null; role: string; isActive: boolean; perms: string[]; createdAt: string };
type Meta = { roles: Record<string, string>; perms: { key: string; label: string; group: string }[]; defaults: Record<string, string[]> };
const EMPTY = { name: "", email: "", phone: "", password: "", role: "RECEPTIONIST" };

export default function StaffPage() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER"]);
  const [staff, setStaff] = useState<S[]>([]);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState<Record<string, string>>(EMPTY);
  const [editing, setEditing] = useState<S | null>(null);
  const [editRole, setEditRole] = useState("");
  const [editActive, setEditActive] = useState(true);
  const [eff, setEff] = useState<Set<string>>(new Set());
  const [newPw, setNewPw] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const r = await fetch("/api/diagnostic/staff", { credentials: "include" });
    const d = await r.json();
    if (d.success) { setStaff(d.staff); setMeta({ roles: d.roles, perms: d.perms, defaults: d.defaults }); }
  }, []);
  useEffect(() => { if (user) load(); }, [user, load]);

  async function add() {
    setBusy(true); setMsg("");
    const r = await fetch("/api/diagnostic/staff", {
      method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form),
    });
    const d = await r.json();
    setBusy(false);
    if (!r.ok) return setMsg(d.message || "Hoyni");
    setForm(EMPTY); setAdding(false); setMsg("Staff add hoyeche ✓"); load();
  }

  function openEdit(s: S) {
    setEditing(s); setEditRole(s.role); setEditActive(s.isActive); setEff(new Set(s.perms)); setNewPw(""); setMsg("");
  }
  function changeRole(r: string) {
    setEditRole(r);
    setEff(new Set(meta?.defaults[r] ?? []));
  }
  function toggle(p: string) {
    const n = new Set(eff);
    if (n.has(p)) n.delete(p); else n.add(p);
    setEff(n);
  }

  async function save() {
    if (!editing || !meta) return;
    const def = meta.defaults[editRole] ?? [];
    const allow = Array.from(eff).filter((p) => !def.includes(p));
    const deny = def.filter((p) => !eff.has(p));
    const reason = window.prompt("Change-er karon likhun:");
    if (!reason || reason.trim().length < 3) return;
    const body: Record<string, unknown> = { reason, role: editRole, isActive: editActive, allow, deny };
    if (newPw) body.newPassword = newPw;
    setBusy(true);
    const r = await fetch(`/api/diagnostic/staff/${editing.id}`, {
      method: "PATCH", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
    });
    const d = await r.json();
    setBusy(false);
    if (!r.ok) return setMsg(d.message || "Hoyni");
    setEditing(null); setMsg("Saved ✓"); load();
  }

  if (loading || !user) return <div className="p-6 text-slate-500">Loading…</div>;
  const groups = meta ? Array.from(new Set(meta.perms.map((p) => p.group))) : [];

  return (
    <div className="mx-auto max-w-3xl space-y-4 p-4">
      <div className="rounded-3xl bg-gradient-to-r from-blue-600 to-teal-500 p-5 text-white shadow-lg">
        <div className="flex items-center gap-2 text-lg font-bold"><Users size={20} /> Staff &amp; Roles</div>
        <div className="text-sm text-white/80">Kon role kon kaj korte parbe, ekhane thik korun</div>
      </div>

      <div className="flex items-center justify-between">
        <div className="text-sm text-slate-500">{staff.length} jon staff</div>
        <button className={ui.btn} onClick={() => setAdding(!adding)}><Plus size={14} className="mr-1 inline" />Staff add</button>
      </div>
      {msg && <div className="text-sm text-slate-600">{msg}</div>}

      {adding && meta && (
        <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="font-semibold text-slate-800">Notun staff (login soho)</div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className={ui.label}>Naam</label><input className={ui.field} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div><label className={ui.label}>Role</label>
              <select className={ui.field} value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                {Object.entries(meta.roles).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
              </select></div>
            <div><label className={ui.label}>Email (login)</label><input className={ui.field} inputMode="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
            <div><label className={ui.label}>Phone</label><input className={ui.field} inputMode="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
            <div className="col-span-2"><label className={ui.label}>Password (min 8 okkhor)</label><input className={ui.field} type="text" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></div>
          </div>
          <div className="flex gap-2">
            <button className={ui.btn} disabled={busy} onClick={add}>{busy ? "Saving…" : "Create"}</button>
            <button className={ui.btnGhost} onClick={() => setAdding(false)}>Cancel</button>
          </div>
        </div>
      )}

      <div className="space-y-2">
        {staff.length === 0 && <div className="rounded-2xl bg-white p-6 text-center text-sm text-slate-500">Ekhono kono staff nai</div>}
        {staff.map((s) => (
          <div key={s.id} className={`flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm ${s.isActive ? "" : "opacity-60"}`}>
            <div>
              <div className="font-semibold text-slate-800">{s.name || "—"} {!s.isActive && <span className="ml-1 rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700">INACTIVE</span>}</div>
              <div className="text-xs text-slate-500">{s.email}{s.phone ? ` · ${s.phone}` : ""}</div>
              <div className="mt-1 flex flex-wrap items-center gap-1 text-[11px]">
                <span className="rounded-full bg-blue-50 px-2 py-0.5 font-semibold text-blue-700"><ShieldCheck size={11} className="mr-0.5 inline" />{meta?.roles[s.role] ?? s.role}</span>
                <span className="text-slate-400">{s.perms.length} permission</span>
              </div>
            </div>
            <button onClick={() => openEdit(s)} className="flex items-center gap-1 text-sm font-semibold text-blue-600"><Pencil size={14} /> Edit</button>
          </div>
        ))}
      </div>

      {editing && meta && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-3 sm:items-center" onClick={() => setEditing(null)}>
          <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-3xl bg-white p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between">
              <div className="text-lg font-bold text-slate-800">{editing.name}</div>
              <button onClick={() => setEditing(null)}><X size={18} /></button>
            </div>
            <div className="space-y-3">
              <div><label className={ui.label}>Role</label>
                <select className={ui.field} value={editRole} onChange={(e) => changeRole(e.target.value)}>
                  {Object.entries(meta.roles).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                </select>
                <div className="mt-1 text-[11px] text-slate-400">Role change korle permission role-er default-e fire jabe, tarpor tick diye alada kora jay</div></div>
              {groups.map((g) => (
                <div key={g}>
                  <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-400">{g}</div>
                  {meta.perms.filter((p) => p.group === g).map((p) => (
                    <label key={p.key} className="flex items-center justify-between border-b border-slate-100 py-1.5 text-sm">
                      <span>{p.label}{!(meta.defaults[editRole] ?? []).includes(p.key) && eff.has(p.key) && <span className="ml-1 text-[10px] font-bold text-amber-600">EXTRA</span>}{(meta.defaults[editRole] ?? []).includes(p.key) && !eff.has(p.key) && <span className="ml-1 text-[10px] font-bold text-rose-600">REMOVED</span>}</span>
                      <input type="checkbox" className="h-4 w-4" checked={eff.has(p.key)} onChange={() => toggle(p.key)} />
                    </label>
                  ))}
                </div>
              ))}
              <div><label className={ui.label}>Notun password (khali = change hobe na)</label>
                <input className={ui.field} type="text" value={newPw} onChange={(e) => setNewPw(e.target.value)} /></div>
              <label className="flex items-center justify-between rounded-xl bg-slate-50 p-3 text-sm">
                <span className="font-medium">Account active</span>
                <input type="checkbox" className="h-4 w-4" checked={editActive} onChange={(e) => setEditActive(e.target.checked)} />
              </label>
              {msg && <div className="text-sm text-rose-600">{msg}</div>}
              <div className="flex gap-2">
                <button className={ui.btn} disabled={busy} onClick={save}>{busy ? "Saving…" : "Save"}</button>
                <button className={ui.btnGhost} onClick={() => setEditing(null)}>Cancel</button>
              </div>
              <div className="text-[11px] text-slate-400">Shob change audit history-te jaye (karon soho). Owner-only jinis (Accounts, Commission, Tests, Signers, Branding, Staff) kono staff dekhbe na.</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
