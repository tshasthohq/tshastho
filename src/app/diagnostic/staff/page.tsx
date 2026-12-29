"use client";

import { useCallback, useEffect, useState } from "react";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { ui } from "@/lib/diagnostic/ui";
import { Users, Plus, X, Pencil, ShieldCheck, UserCheck, UserX, Loader2, Mail, Phone } from "lucide-react";

type S = { id: string; name: string | null; email: string; phone: string | null; role: string; isActive: boolean; perms: string[]; createdAt: string; departments?: string[]; customRoleName?: string | null; hasPin?: boolean };
type Meta = { roles: Record<string, string>; perms: { key: string; label: string; group: string }[]; defaults: Record<string, string[]>;
  departments?: { key: string; label: string; hint: string }[];
  presets?: Record<string, { label: string; role: string; departments: string[]; perms: string[] }>;
  customRoles?: { id: string; name: string; perms: string[]; departments: string[] }[] };
const EMPTY = { name: "", email: "", phone: "", password: "", role: "RECEPTIONIST" };

export default function StaffPage() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER"]);
  const [staff, setStaff] = useState<S[]>([]);
  const [listLoading, setListLoading] = useState(true);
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
  const [preset, setPreset] = useState("");
  const [depts, setDepts] = useState<Set<string>>(new Set());
  const [pin, setPin] = useState("");
  const [customName, setCustomName] = useState("");
  const [customRoleId, setCustomRoleId] = useState("");
  const [editDepts, setEditDepts] = useState<Set<string>>(new Set());
  const [editPin, setEditPin] = useState("");
  const [editRemovePin, setEditRemovePin] = useState(false);
  const [editCustomId, setEditCustomId] = useState("");
  const [editCustomName, setEditCustomName] = useState("");
  const [editReason, setEditReason] = useState("");
  const [toggleFor, setToggleFor] = useState<S | null>(null);
  const [toggleReason, setToggleReason] = useState("");

  // v15: kokhono Saving-e atke thakbe na — timeout + safe JSON + finally
  async function api(url: string, init?: RequestInit) {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), 30000);
    try {
      const r = await fetch(url, { credentials: "include", signal: ctl.signal, ...init });
      const d = await r.json().catch(() => ({}));
      return { r, d };
    } finally { clearTimeout(t); }
  }
  const load = useCallback(async () => {
    setListLoading(true);
    try {
      const { d } = await api(`/api/diagnostic/staff?t=${Date.now()}`);
      if (d.success) { setStaff(d.staff); setMeta({ roles: d.roles, perms: d.perms, defaults: d.defaults, departments: d.departments, presets: d.presets, customRoles: [...(d.customRoles||[])].sort((a:any,b:any)=>String(a.name).localeCompare(String(b.name))) }); return true; }
    } catch { setMsg("Staff list load hoyni — page refresh koro"); }
    finally { setListLoading(false); }
    return false;
  }, []);
  useEffect(() => { if (user) load(); }, [user, load]);

  const phoneOk = (v: string) => !v.trim() || /^(?:\+?880|0)1[3-9]\d{8}$/.test(v.replace(/[\s\-()]/g, ""));
  async function add() {
    if (form.name.trim().length < 2) return setMsg("Naam din (min 2 okkhor)");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) return setMsg("Sothik email din");
    if (!phoneOk(form.phone)) return setMsg("Sothik mobile number din (01 diye 11 digit)");
    if (form.password.length < 8) return setMsg("Password min 8 okkhor din");
    if (pin && !/^\d{4}$/.test(pin)) return setMsg("PIN 4 digit din (ba khali rakho)");
    if (busy) return;
    setBusy(true); setMsg("");
    try {
      const cr = meta?.customRoles?.find((x) => x.id === customRoleId);
      const body = { ...form, email: form.email.trim().toLowerCase(), departments: Array.from(depts),
        ...(pin ? { pin } : {}),
        ...(cr ? { customRoleName: cr.name, customPerms: cr.perms } : customName.trim()
          ? { customRoleName: customName.trim(), customPerms: meta?.presets?.[preset]?.perms ?? meta?.defaults[form.role] ?? [] } : {}) };
      const { r, d } = await api("/api/diagnostic/staff", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
      });
      if (!r.ok) return setMsg(d.message || "Staff create hoyni — abar try koro");
      if (d.staff) setStaff((prev) => [d.staff, ...prev.filter((x) => x.id !== d.staff.id)]);
      setForm(EMPTY); setDepts(new Set()); setPin(""); setPreset(""); setCustomName(""); setCustomRoleId(""); setAdding(false); setMsg("Staff added ✓ list-e dekhun");
      await load();
    } catch {
      setMsg("Server response aseni (timeout/network) — staff list check kore abar try koro, double create hobe na");
      await load();
    } finally { setBusy(false); }
  }

  function openEdit(s: S) {
    setEditing(s); setEditRole(s.role); setEditActive(s.isActive); setEff(new Set(s.perms)); setNewPw(""); setMsg("");
    setEditDepts(new Set(s.departments ?? [])); setEditPin(""); setEditRemovePin(false);
    setEditCustomName(s.customRoleName ?? "");
    setEditCustomId(meta?.customRoles?.find((x) => x.name === s.customRoleName)?.id ?? ""); setEditReason("");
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

  async function toggleActive(s: S) {
    // v17: browser prompt na — page-er bhitorei karon box
    if (toggleFor?.id !== s.id) { setToggleFor(s); setToggleReason(""); setMsg(""); return; }
    if (toggleReason.trim().length < 3) return setMsg("Karon likhun (min 3 okkhor) — box-e");
    setBusy(true); setMsg("");
    try {
      const { r, d } = await api(`/api/diagnostic/staff/${s.id}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: toggleReason.trim(), isActive: !s.isActive }),
      });
      if (!r.ok) return setMsg(d.message || "Hoyni — abar try koro");
      setStaff((prev) => prev.map((x) => x.id === s.id ? { ...x, isActive: !s.isActive } : x));
      setToggleFor(null); setToggleReason("");
      setMsg(s.isActive ? "Staff deactivated ✓ (login bondho)" : "Staff activated ✓"); await load();
    } catch { setMsg("Server response aseni — abar try koro"); }
    finally { setBusy(false); }
  }

  async function save() {
    if (!editing || !meta) return;
    if (newPw && newPw.length < 8) return setMsg("New password min 8 okkhor din");
    if (editPin && !/^\d{4}$/.test(editPin)) return setMsg("PIN 4 digit din (ba khali rakho)");
    const def = meta.defaults[editRole] ?? [];
    const allow = Array.from(eff).filter((p) => !def.includes(p));
    const deny = def.filter((p) => !eff.has(p));
    const reason = editReason.trim();
    if (reason.length < 3) return setMsg("Change-er karon likhun (min 3 okkhor) — box-e");
    const ecr = meta.customRoles?.find((x) => x.id === editCustomId);
    const body: Record<string, unknown> = { reason, role: editRole, isActive: editActive, allow, deny,
      departments: Array.from(editDepts),
      customRoleName: ecr ? ecr.name : editCustomName.trim() || null,
      customPerms: ecr ? ecr.perms : editCustomName.trim() ? Array.from(eff) : null };
    if (newPw) body.newPassword = newPw;
    if (editPin) body.pin = editPin;
    if (editRemovePin && !editPin) body.removePin = true;
    setBusy(true); setMsg("");
    try {
      const { r, d } = await api(`/api/diagnostic/staff/${editing.id}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
      });
      if (!r.ok) return setMsg(d.message || "Save hoyni — abar try koro");
      setEditing(null); setEditReason(""); setMsg("Saved ✓"); await load();
    } catch { setMsg("Server response aseni — abar try koro"); }
    finally { setBusy(false); }
  }

  if (loading || !user) return <div className="flex items-center justify-center gap-2 p-10 font-bold text-slate-700" role="status"><Loader2 className="animate-spin" />Load hocche — ektu opekkha korun…</div>;
  const groups = meta ? Array.from(new Set(meta.perms.map((p) => p.group))) : [];
  const activeN = staff.filter((s) => s.isActive).length;
  const tiles = [
    { l: "Total staff", v: staff.length, ic: Users, c: "from-blue-500 to-blue-600", bg: "from-blue-50 to-white" },
    { l: "Active", v: activeN, ic: UserCheck, c: "from-emerald-400 to-teal-500", bg: "from-emerald-50 to-white" },
    { l: "Inactive", v: staff.length - activeN, ic: UserX, c: "from-slate-400 to-slate-500", bg: "from-slate-50 to-white" },
  ];
  const initials = (n: string | null, e: string) => ((n || e).trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join("") || "?").toUpperCase();

  return (
    <div className="space-y-5">
      <div className="relative flex flex-wrap items-center justify-between gap-4 overflow-hidden rounded-3xl bg-gradient-to-r from-[#0a2a78] via-[#0d3fa8] to-[#1383c9] px-6 py-7 text-white shadow-[0_20px_50px_-15px_rgba(10,42,120,.6)] min-[900px]:px-8">
        <Users size={160} strokeWidth={0.8} className="pointer-events-none absolute -bottom-6 right-6 text-white/10" />
        <div className="relative">
          <p className="text-[11px] font-black uppercase tracking-[.2em] text-cyan-200">Diagnostic Panel</p>
          <h1 className="mt-1 text-[28px] font-black tracking-tight">Staff &amp; Roles</h1>
          <p className="mt-1 text-sm text-blue-100">Set which role can do what here</p>
        </div>
        <button className="relative inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-[13px] font-black text-blue-800 shadow-lg transition hover:bg-blue-50" onClick={() => setAdding(!adding)}>
          <Plus size={16} /> Staff add
        </button>
      </div>

      <div className="grid grid-cols-3 gap-3 min-[900px]:gap-4">
        {tiles.map((t) => (
          <div key={t.l} className={`flex flex-col items-start gap-2 rounded-3xl border border-white bg-gradient-to-br ${t.bg} p-3.5 shadow-[0_10px_40px_-12px_rgba(15,23,42,.12)] min-[900px]:flex-row min-[900px]:items-center min-[900px]:gap-3 min-[900px]:p-4`}>
            <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-lg min-[900px]:h-[50px] min-[900px]:w-[50px] min-[900px]:rounded-2xl ${t.c}`}><t.ic size={21} /></span>
            <div className="min-w-0"><p className="text-[11px] font-bold leading-tight text-slate-600 min-[900px]:text-[12px]">{t.l}</p><p className="text-[22px] font-black leading-tight text-slate-900 min-[900px]:text-[26px]">{t.v}</p></div>
          </div>
        ))}
      </div>

      {msg && <div className="rounded-2xl bg-blue-50 p-3 text-sm font-semibold text-blue-800">{msg}</div>}
      {toggleFor && (
        <div className="space-y-2 rounded-3xl border-2 border-amber-300 bg-amber-50 p-4">
          <div className="text-[15px] font-black text-slate-900">{toggleFor.name || toggleFor.email} — {toggleFor.isActive ? "Deactivate" : "Activate"} korar karon likhun</div>
          <input autoFocus className={ui.field} placeholder="Jemon: kaj chere diyeche / abar jog diyeche" value={toggleReason} onChange={(e) => setToggleReason(e.target.value)} />
          <div className="flex gap-2">
            <button className={ui.btn} disabled={busy} onClick={() => toggleActive(toggleFor)}>{busy ? "Saving…" : toggleFor.isActive ? "Ha, Deactivate koro" : "Ha, Activate koro"}</button>
            <button className={ui.btnGhost} onClick={() => { setToggleFor(null); setToggleReason(""); }}>Cancel</button>
          </div>
        </div>
      )}

      {adding && meta && (
        <div className="space-y-3 rounded-3xl border border-slate-100 bg-white p-5 shadow-[0_10px_40px_-12px_rgba(15,23,42,.10)]">
          <div className="text-[17px] font-black text-slate-900">Notun staff (login soho)</div>
          <div className="grid gap-3 min-[900px]:grid-cols-2">
            <div><label className={ui.label}>Naam</label><input className={ui.field} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div><label className={ui.label}>Role</label>
              <select className={ui.field} value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                {Object.entries(meta.roles).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
              </select></div>
            <div><label className={ui.label}>Email (login)</label><input className={ui.field} inputMode="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
            <div><label className={ui.label}>Phone</label><input className={ui.field} inputMode="tel" autoComplete="tel" placeholder="01712345678" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
            <div className="min-[900px]:col-span-2"><label className={ui.label}>Password (min 8 okkhor)</label><input className={ui.field} type="password" autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></div>
          </div>
          <div className="grid gap-3 min-[900px]:grid-cols-2">
            <div><label className={ui.label}>Department Account (ek click-e ready)</label>
              <select className={ui.field} value={preset} onChange={(e) => { setPreset(e.target.value); const p = meta.presets?.[e.target.value]; if (p) { setForm({ ...form, role: p.role }); setDepts(new Set(p.departments)); } }}>
                <option value="">Normal staff (nijer moto sajao)</option>
                {Object.entries(meta.presets ?? {}).map(([k, p]) => <option key={k} value={k}>{p.label}</option>)}
              </select></div>
            <div><label className={ui.label}>Custom Role (owner banano)</label>
              <select className={ui.field} value={customRoleId} onChange={(e) => { setCustomRoleId(e.target.value); const cr = meta.customRoles?.find((x) => x.id === e.target.value); if (cr?.departments?.length) setDepts(new Set(cr.departments)); }}>
                <option value="">Custom role na</option>
                {(meta.customRoles ?? []).map((cr) => <option key={cr.id} value={cr.id}>{cr.name}</option>)}
              </select></div>
            <div className="min-[900px]:col-span-2">
              <label className={ui.label}>Department (tick dile sudhu oi department-er kaj dekhbe)</label>
              <div className="flex flex-wrap gap-2">
                {(meta.departments ?? []).map((d) => (
                  <button type="button" key={d.key} title={d.hint}
                    onClick={() => { const n = new Set(depts); if (n.has(d.key)) n.delete(d.key); else n.add(d.key); setDepts(n); }}
                    className={`rounded-full px-4 py-2 text-sm font-black ${depts.has(d.key) ? "bg-gradient-to-r from-[#0456a8] to-[#20b884] text-white" : "bg-slate-100 text-slate-800"}`}>
                    {depts.has(d.key) ? "✓ " : ""}{d.label}
                  </button>
                ))}
              </div>
              <p className="mt-1 text-[13px] font-semibold text-slate-600">Kono tick na dile sob department dekhbe. Reporting account-e Echo + Ultrasound + X-Ray sob ek computer theke hobe.</p>
            </div>
            <div><label className={ui.label}>Staff PIN (4 digit, optional)</label>
              <input className={ui.field} inputMode="numeric" maxLength={4} type="password" autoComplete="off" placeholder="••••" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))} /></div>
            <div><label className={ui.label}>Custom role naam (notun, optional)</label>
              <input className={ui.field} placeholder="Jemon Night Lab Incharge" value={customName} onChange={(e) => setCustomName(e.target.value)} /></div>
          </div>
          <div className="flex gap-2">
            <button className={ui.btn} disabled={busy} onClick={add}>{busy ? "Saving… ektu opekkha" : "Create"}</button>
            <button className={ui.btnGhost} onClick={() => setAdding(false)}>Cancel</button>
          </div>
        </div>
      )}

      {listLoading && staff.length === 0 ? <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center" role="status"><p className="diag-loading-note justify-center"><Loader2 className="animate-spin" /> Staff list load hocche — ektu opekkha korun…</p></div> : staff.length === 0 && <div className="rounded-3xl border border-dashed border-slate-200 bg-white p-10 text-center text-sm text-slate-500">No staff yet</div>}
      <div className="grid gap-3 min-[900px]:grid-cols-2">
        {staff.map((s) => (
          <div key={s.id} className={`flex items-center gap-3 rounded-3xl border border-slate-100 bg-white p-4 shadow-[0_10px_40px_-12px_rgba(15,23,42,.10)] ${s.isActive ? "" : "opacity-60"}`}>
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-cyan-500 text-sm font-black text-white shadow-lg shadow-blue-500/25">{initials(s.name, s.email)}</div>
            <div className="min-w-0 flex-1">
              <div className="truncate font-black text-slate-900">{s.name || "—"} {!s.isActive && <span className="ml-1 rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700">INACTIVE</span>}</div>
              <div className="flex items-center gap-1 truncate text-xs text-slate-500"><Mail size={11} className="shrink-0" /><span className="truncate">{s.email}</span></div>
              {s.phone && <div className="flex items-center gap-1 text-xs text-slate-500"><Phone size={11} />{s.phone}</div>}
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px]">
                <span className="inline-flex items-center rounded-full bg-blue-50 px-2 py-0.5 font-semibold text-blue-700"><ShieldCheck size={11} className="mr-0.5" />{meta?.roles[s.role] ?? s.role}</span>
                <span className="font-semibold text-slate-600">{s.perms.length} permission</span>
                {(s.departments ?? []).map((d) => <span key={d} className="rounded-full bg-emerald-50 px-2 py-0.5 font-bold text-emerald-700">{meta?.departments?.find((x) => x.key === d)?.label ?? d}</span>)}
                {s.customRoleName && <span className="rounded-full bg-violet-50 px-2 py-0.5 font-bold text-violet-700">{s.customRoleName}</span>}
                {s.hasPin && <span className="rounded-full bg-amber-50 px-2 py-0.5 font-bold text-amber-700">PIN ache</span>}
              </div>
            </div>
            <div className="flex shrink-0 flex-col gap-1.5">
              <button onClick={() => openEdit(s)} className="flex items-center gap-1 rounded-full bg-blue-50 px-3 py-1.5 text-sm font-bold text-blue-700 hover:bg-blue-100"><Pencil size={14} /> Edit</button>
              <button disabled={busy} onClick={() => toggleActive(s)} className={`rounded-full px-3 py-1.5 text-xs font-bold ${s.isActive ? "bg-rose-50 text-rose-700 hover:bg-rose-100" : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"}`}>{s.isActive ? "Deactivate" : "Activate"}</button>
            </div>
          </div>
        ))}
      </div>

      {editing && meta && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-0 backdrop-blur-sm sm:items-center sm:p-3" onClick={() => setEditing(null)}>
          <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-white p-5 text-slate-900 shadow-2xl sm:rounded-3xl" onClick={(e) => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between">
              <div className="text-lg font-black">{editing.name}</div>
              <button onClick={() => setEditing(null)} className="rounded-full p-2 text-slate-500 hover:bg-slate-100"><X size={18} /></button>
            </div>
            <div className="space-y-3">
              <div><label className={ui.label}>Role</label>
                <select className={ui.field} value={editRole} onChange={(e) => changeRole(e.target.value)}>
                  {Object.entries(meta.roles).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                </select>
                <div className="mt-1 text-[11px] text-slate-400">Changing the role resets permissions to the role default; you can then tick extra ones individually</div></div>
              {groups.map((g) => (
                <div key={g} className="rounded-2xl bg-slate-50/70 p-3">
                  <div className="mb-1 text-xs font-black uppercase tracking-wide text-slate-500">{g}</div>
                  {meta.perms.filter((p) => p.group === g).map((p) => (
                    <label key={p.key} className="flex items-center justify-between border-b border-slate-100 py-1.5 text-sm last:border-0">
                      <span>{p.label}{!(meta.defaults[editRole] ?? []).includes(p.key) && eff.has(p.key) && <span className="ml-1 text-[10px] font-bold text-amber-600">EXTRA</span>}{(meta.defaults[editRole] ?? []).includes(p.key) && !eff.has(p.key) && <span className="ml-1 text-[10px] font-bold text-rose-600">REMOVED</span>}</span>
                      <input type="checkbox" className="h-4 w-4" checked={eff.has(p.key)} onChange={() => toggle(p.key)} />
                    </label>
                  ))}
                </div>
              ))}
              <div><label className={ui.label}>Department (tick na dile sob department)</label>
                <div className="flex flex-wrap gap-2">
                  {(meta.departments ?? []).map((d) => (
                    <button type="button" key={d.key} title={d.hint}
                      onClick={() => { const n = new Set(editDepts); if (n.has(d.key)) n.delete(d.key); else n.add(d.key); setEditDepts(n); }}
                      className={`rounded-full px-3.5 py-2 text-[13px] font-black ${editDepts.has(d.key) ? "bg-gradient-to-r from-[#0456a8] to-[#20b884] text-white" : "bg-slate-100 text-slate-800"}`}>
                      {editDepts.has(d.key) ? "✓ " : ""}{d.label}
                    </button>
                  ))}
                </div></div>
              <div><label className={ui.label}>Custom Role (owner banano)</label>
                <select className={ui.field} value={editCustomId} onChange={(e) => { setEditCustomId(e.target.value); const cr = meta.customRoles?.find((x) => x.id === e.target.value); if (cr) { setEditCustomName(cr.name); setEff(new Set(cr.perms)); if (cr.departments?.length) setEditDepts(new Set(cr.departments)); } }}>
                  <option value="">Custom role na</option>
                  {(meta.customRoles ?? []).map((cr) => <option key={cr.id} value={cr.id}>{cr.name}</option>)}
                </select>
                <input className={`${ui.field} mt-2`} placeholder="Ba notun custom role naam (Jemon Night Lab Incharge)" value={editCustomName} onChange={(e) => { setEditCustomName(e.target.value); setEditCustomId(""); }} /></div>
              <div><label className={ui.label}>Staff PIN {editing.hasPin ? "(ache — bodlate chaile notun 4 digit din)" : "(4 digit, optional)"}</label>
                <input className={ui.field} inputMode="numeric" maxLength={4} type="password" autoComplete="off" placeholder="••••" value={editPin} onChange={(e) => setEditPin(e.target.value.replace(/\D/g, ""))} />
                {editing.hasPin && <label className="mt-1.5 flex items-center gap-2 text-[13px] font-semibold text-slate-700">
                  <input type="checkbox" className="h-4 w-4" checked={editRemovePin} onChange={(e) => setEditRemovePin(e.target.checked)} /> PIN muche dao</label>}</div>
              <div><label className={ui.label}>New password (leave empty to keep unchanged)</label>
                <input className={ui.field} type="password" autoComplete="new-password" placeholder="Min 8 okkhor" value={newPw} onChange={(e) => setNewPw(e.target.value)} /></div>
              <label className="flex items-center justify-between rounded-xl bg-slate-50 p-3 text-sm">
                <span className="font-medium">Account active</span>
                <input type="checkbox" className="h-4 w-4" checked={editActive} onChange={(e) => setEditActive(e.target.checked)} />
              </label>
              <div><label className={ui.label}>Change-er karon * (audit history-te jabe)</label>
                <input autoFocus={false} className={ui.field} placeholder="Jemon: role bodlano holo / PIN set kora holo" value={editReason} onChange={(e) => setEditReason(e.target.value)} /></div>
              {msg && <div className="rounded-xl bg-rose-50 p-2.5 text-sm font-bold text-rose-700">{msg}</div>}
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
