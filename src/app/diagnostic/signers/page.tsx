"use client";

import { useCallback, useEffect, useState } from "react";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { ui } from "@/lib/diagnostic/ui";
import HistoryPanel from "@/components/diagnostic/HistoryPanel";
import { SIGNER_ROLES, roleMeta, isTechRole } from "@/lib/diagnostic/signer-roles";
import { Plus, X, Pencil, History, BadgeCheck, Upload, ShieldCheck, Microscope, Bug, FlaskConical, Droplets, Bone, Waves, HeartPulse, Stethoscope, Wrench, PenLine, CheckCircle2, Loader2 } from "lucide-react";

type S = {
  id: string; role: string; name: string; degree: string | null; designation: string | null;
  regNo: string | null; signatureUrl: string | null; isDefault: boolean; isActive: boolean; deptIds?: string[] | null;
};
type Dept = { id: string; name: string };

const ICONS: Record<string, any> = {
  PATHOLOGIST: Microscope, MICROBIOLOGIST: Bug, BIOCHEMIST: FlaskConical, HAEMATOLOGIST: Droplets,
  RADIOLOGIST: Bone, SONOLOGIST: Waves, CARDIOLOGIST: HeartPulse, MEDICAL_OFFICER: Stethoscope, TECHNOLOGIST: Wrench,
};
const TABS: [string, string][] = [["ALL", "All"], ["LAB", "Lab doctors"], ["IMAGING", "Imaging doctors"], ["TECH", "Technologists"], ["OTHER", "Other"]];
const TAB_ROLE: Record<string, string> = { ALL: "PATHOLOGIST", LAB: "PATHOLOGIST", IMAGING: "RADIOLOGIST", TECH: "TECHNOLOGIST", OTHER: "MEDICAL_OFFICER" };

const EMPTY: Record<string, any> = {
  role: "PATHOLOGIST", name: "", degree: "", designation: "", regNo: "", signatureUrl: "",
  isDefault: false, isActive: true, deptIds: [], reason: "",
};

export default function Signers() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER", "SUPER_ADMIN"]);
  const [rows, setRows] = useState<S[]>([]);
  const [listLoading, setListLoading] = useState(true);
  const [depts, setDepts] = useState<Dept[]>([]);
  const [deptNames, setDeptNames] = useState<Record<string, string>>({});
  const [deptsLoading, setDeptsLoading] = useState(true);
  const [tab, setTab] = useState("ALL");
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState<Record<string, any>>(EMPTY);
  const [msg, setMsg] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [hist, setHist] = useState<S | null>(null);

  const load = useCallback(async () => {
    setListLoading(true);
    try {
      const r = await fetch(`/api/diagnostic/signers?all=1&t=${Date.now()}`, { credentials: "include", cache: "no-store" });
      const d = await r.json().catch(() => ({}));
      if (d.success) { setRows(d.signers); if (d.deptNames) setDeptNames(d.deptNames); }
    } catch { setMsg("Signatories load hoyni — page refresh koro"); }
    finally { setListLoading(false); }
  }, []);
  useEffect(() => { if (user) load(); }, [user, load]);
  useEffect(() => {
    if (!user) return;
    setDeptsLoading(true);
    fetch(`/api/diagnostic/departments?t=${Date.now()}`, { credentials: "include", cache: "no-store" })
      .then((r) => r.json())
      .then((d) => { const list = (d.departments || d.rows || d.items || []).filter((x: any) => x && x.id && x.name); setDepts(list);
        setDeptNames((prev) => { const n = { ...prev }; for (const x of list) n[x.id] = x.name; return n; }); })
      .catch(() => {})
      .finally(() => setDeptsLoading(false));
  }, [user]);

  const set = (k: string, v: any) => setForm((f) => ({ ...f, [k]: v }));
  const toggleDept = (id: string) => setForm((f) => {
    const cur: string[] = f.deptIds || [];
    return { ...f, deptIds: cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id] };
  });
  const openNew = () => { setEditId(null); setForm({ ...EMPTY, role: TAB_ROLE[tab] || "PATHOLOGIST", deptIds: [] }); setMsg(""); setOpen(true); };
  const openEdit = (s: S) => {
    setEditId(s.id);
    setForm({
      role: s.role, name: s.name, degree: s.degree || "", designation: s.designation || "", regNo: s.regNo || "",
      signatureUrl: s.signatureUrl || "", isDefault: s.isDefault, isActive: s.isActive, deptIds: s.deptIds || [], reason: "",
    });
    setMsg(""); setOpen(true);
  };

  const upload = async (file: File) => {
    setUploading(true); setMsg("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      const r = await fetch("/api/upload", { method: "POST", body: fd });
      const d = await r.json().catch(() => ({}));
      if (r.ok && d.url) set("signatureUrl", d.url); else setMsg(d.error || "Upload hoyni — abar try koro");
    } catch { setMsg("Upload hoyni — abar try koro"); }
    finally { setUploading(false); }
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true); setMsg("");
    try {
      const body = { ...form, designation: String(form.designation || "").trim() || roleMeta(form.role).label };
      const ctl = new AbortController();
      const t = setTimeout(() => ctl.abort(), 30000);
      const res = await fetch(editId ? `/api/diagnostic/signers/${editId}` : "/api/diagnostic/signers", {
        method: editId ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, credentials: "include",
        body: JSON.stringify(body), signal: ctl.signal,
      }).finally(() => clearTimeout(t));
      const d = await res.json().catch(() => ({}));
      if (res.ok) { setOpen(false); load(); } else setMsg(d.message || "Save hoyni — abar try koro");
    } catch { setMsg("Server response aseni — abar try koro"); }
    finally { setSaving(false); }
  };

  if (loading || !user) return <div className="flex items-center justify-center gap-2 p-10 font-bold text-slate-700" role="status"><Loader2 className="animate-spin" />Load hocche — ektu opekkha korun…</div>;

  const count = (k: string) => (k === "ALL" ? rows.length : rows.filter((r) => roleMeta(r.role).group === k).length);
  const list = rows.filter((r) => tab === "ALL" || roleMeta(r.role).group === tab);
  const DEPT_LABEL: Record<string, string> = { LAB: "Lab", ULTRASOUND: "Ultrasound", XRAY_ECG: "X-Ray / ECG", REPORTING: "Reporting", RECEPTION: "Reception" };
  const deptName = (id: string) => deptNames[id] || depts.find((d) => d.id === id)?.name || DEPT_LABEL[id] || (deptsLoading ? "Department load hocche…" : "Department (naam pawa jayni)");
  const covered = (d: Dept) => rows.some((r) => r.isActive && !isTechRole(r.role) && (!(r.deptIds || []).length || (r.deptIds || []).includes(d.id)));
  const fm = roleMeta(form.role);
  const withSig = rows.filter((r) => r.signatureUrl).length;
  const activeN = rows.filter((r) => r.isActive).length;
  const coveredN = depts.filter(covered).length;

  const tiles = [
    { l: "Total signers", v: rows.length, ic: BadgeCheck, c: "from-blue-500 to-blue-600", bg: "from-blue-50 to-white" },
    { l: "Active", v: activeN, ic: CheckCircle2, c: "from-emerald-400 to-teal-500", bg: "from-emerald-50 to-white" },
    { l: "With signature", v: withSig, ic: PenLine, c: "from-violet-500 to-fuchsia-500", bg: "from-violet-50 to-white" },
  ];
  const CARD = "rounded-3xl border border-slate-100 bg-white p-5 shadow-[0_10px_40px_-12px_rgba(15,23,42,.10)]";

  return (
    <div className="space-y-5">
      <div className="relative flex flex-wrap items-center justify-between gap-4 overflow-hidden rounded-3xl bg-gradient-to-r from-[#0a2a78] via-[#0d3fa8] to-[#1383c9] px-6 py-7 text-white shadow-[0_20px_50px_-15px_rgba(10,42,120,.6)] min-[900px]:px-8">
        <PenLine size={160} strokeWidth={0.8} className="pointer-events-none absolute -bottom-6 right-6 text-white/10" />
        <div className="relative min-w-0">
          <p className="text-[11px] font-black uppercase tracking-[.2em] text-cyan-200">Diagnostic Panel</p>
          <h1 className="mt-1 text-[28px] font-black tracking-tight">Report Signatories</h1>
          <p className="mt-1 max-w-lg text-sm text-blue-100">Name, degree, reg. no. and signature/seal of the reporting doctors (Pathologist, Microbiologist, Radiologist, Sonologist, Cardiologist and more) and Technologists. Printed on the report.</p>
        </div>
        <button onClick={openNew} className="relative inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-[13px] font-black text-blue-800 shadow-lg transition hover:bg-blue-50">
          <Plus size={16} /> Add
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

      {depts.length > 0 && (
        <div className={CARD + " !p-4"}>
          <div className="mb-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-black text-slate-900"><ShieldCheck size={16} className="text-teal-600" /> Department coverage</div>
            <span className="text-xs font-bold text-slate-500">{coveredN} / {depts.length} covered</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {depts.map((d) => covered(d)
              ? <span key={d.id} className="rounded-full bg-emerald-600 px-3 py-1 text-xs font-black text-white">✓ {d.name}</span>
              : <span key={d.id} className="rounded-full bg-amber-500 px-3 py-1 text-xs font-black text-white">⚠ {d.name}: reporting doctor nai</span>)}
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {TABS.map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)}
            className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-bold transition ${tab === k ? "bg-gradient-to-r from-blue-600 to-cyan-600 text-white shadow-md shadow-blue-500/25" : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"}`}>
            {l}
            <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-black ${tab === k ? "bg-white/25 text-white" : "bg-slate-100 text-slate-500"}`}>{count(k)}</span>
          </button>
        ))}
      </div>

      {listLoading && rows.length === 0 ? <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center" role="status"><p className="diag-loading-note justify-center"><Loader2 className="animate-spin" /> Signatories load hocche — ektu opekkha korun…</p></div> : list.length === 0 && <div className="rounded-3xl border border-dashed border-slate-200 bg-white p-10 text-center text-sm text-slate-500">No entries. Click Add.</div>}

      <div className="grid gap-4 min-[900px]:grid-cols-2">
        {list.map((s) => {
          const m = roleMeta(s.role);
          const Icon = ICONS[s.role] || BadgeCheck;
          const ids = s.deptIds || [];
          return (
            <div key={s.id} className={CARD + (s.isActive ? "" : " opacity-70")}>
              <div className="flex items-start gap-3">
                <div className={"flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-lg " + m.grad}><Icon size={22} /></div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[15px] font-black text-slate-900">{s.name}</p>
                  <p className="text-xs text-slate-600">{s.degree || "-"}</p>
                  <p className="text-xs text-slate-500">{s.designation || m.label}{s.regNo ? ` · Reg: ${s.regNo}` : ""}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <span className={ui.pill + " " + m.pill}>{m.label.toUpperCase()}</span>
                    {s.isDefault && <span className={ui.pill + " bg-blue-50 text-blue-700"}>DEFAULT</span>}
                    <span className={ui.pill + (s.isActive ? " bg-emerald-50 text-emerald-700" : " bg-slate-100 text-slate-500")}>{s.isActive ? "ACTIVE" : "INACTIVE"}</span>
                    <span className={ui.pill + (s.signatureUrl ? " bg-emerald-50 text-emerald-700" : " bg-amber-50 text-amber-700")}>{s.signatureUrl ? "SIGNATURE ✓" : "NO SIGNATURE"}</span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {ids.length === 0
                      ? <span className="rounded-full border-2 border-slate-300 bg-white px-3 py-1 text-xs font-black text-slate-800">Sob department</span>
                      : ids.map((id) => <span key={id} className="rounded-full bg-gradient-to-r from-[#0456a8] to-[#20b884] px-3 py-1 text-xs font-black text-white">{deptName(id)}</span>)}
                  </div>
                </div>
                {s.signatureUrl && <img src={s.signatureUrl} alt="sig" className="h-12 max-w-[84px] rounded-lg border border-slate-100 bg-white object-contain p-1" />}
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs font-bold">
                <button onClick={() => setHist(s)} className="flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-slate-700 hover:bg-slate-200"><History size={13} /> History</button>
                <button onClick={() => openEdit(s)} className="flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1.5 text-blue-700 hover:bg-blue-100"><Pencil size={13} /> Edit</button>
              </div>
            </div>
          );
        })}
      </div>

      {open && (
        <div className="fixed inset-0 z-[9999] flex items-end justify-center bg-slate-900/50 backdrop-blur-sm sm:items-center" onClick={() => setOpen(false)}>
          <form onSubmit={save} onClick={(e) => e.stopPropagation()}
            className="max-h-[92vh] w-full max-w-lg space-y-3 overflow-y-auto rounded-t-3xl bg-white p-5 text-slate-900 shadow-2xl sm:rounded-3xl [color-scheme:light]">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-black">{editId ? "Edit" : "Add"} {fm.label}</h2>
              <button type="button" onClick={() => setOpen(false)} className="rounded-full p-2 text-slate-500 hover:bg-slate-100"><X size={20} /></button>
            </div>
            {msg && <p className="rounded-xl bg-red-50 p-2 text-sm font-semibold text-red-600">{msg}</p>}
            <div><label className={ui.label}>Role</label>
              <select className={ui.field} value={form.role} onChange={(e) => set("role", e.target.value)}>
                <optgroup label="Reporting doctors (verify the report)">
                  {SIGNER_ROLES.filter((r) => r.group !== "TECH").map((r) => <option key={r.key} value={r.key}>{r.label}</option>)}
                </optgroup>
                <optgroup label="Prepares the report">
                  {SIGNER_ROLES.filter((r) => r.group === "TECH").map((r) => <option key={r.key} value={r.key}>{r.label}</option>)}
                </optgroup>
              </select></div>
            <div><label className={ui.label}>Name *</label><input required className={ui.field} value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="Dr. Md. Rahim" /></div>
            <div><label className={ui.label}>Degree</label><input className={ui.field} value={form.degree} onChange={(e) => set("degree", e.target.value)} placeholder="MBBS, MD (Radiology)" /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className={ui.label}>Designation</label><input className={ui.field} value={form.designation} onChange={(e) => set("designation", e.target.value)} placeholder={"Consultant " + fm.label} /></div>
              <div><label className={ui.label}>BMDC / Reg. No</label><input className={ui.field} value={form.regNo} onChange={(e) => set("regNo", e.target.value)} /></div>
            </div>

            <div>
              <label className={ui.label}>Department — kon department-er report sign korbe (khali = sob department)</label>
              {depts.length === 0 ? (
                <p className="rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-sm font-bold text-slate-800">
                  {deptsLoading ? "Department list load hocche — ektu opekkha korun…" : "Department list ekhono aseni / centre-e department banano nai — ekhon save korle sob department-er report-ei sign korbe."}
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {depts.map((d) => {
                    const on = (form.deptIds || []).includes(d.id);
                    return (
                      <button type="button" key={d.id} onClick={() => toggleDept(d.id)} aria-pressed={on}
                        className={`min-h-[44px] rounded-full px-4 py-2 text-sm font-black ${on ? "bg-gradient-to-r from-[#0456a8] to-[#20b884] text-white shadow-md" : "border-2 border-slate-400 bg-white text-slate-900"}`}>
                        {on ? "✓ " : ""}{d.name}
                      </button>
                    );
                  })}
                </div>
              )}
              <p className="mt-1.5 text-[13px] font-bold text-slate-700">
                {(form.deptIds || []).length === 0
                  ? "Ekhon: sob department"
                  : "Ekhon sudhu: " + (form.deptIds || []).map((id: string) => deptName(id)).join(", ")}
              </p>
            </div>

            <div>
              <label className={ui.label}>Signature / Seal (JPG, PNG, WebP)</label>
              <div className="flex items-center gap-3 rounded-2xl border border-dashed border-slate-300 bg-slate-50/60 p-3">
                {form.signatureUrl ? <img src={form.signatureUrl} alt="sig" className="h-14 max-w-[120px] object-contain" /> : <span className="text-xs text-slate-400">No image</span>}
                <label className="ml-auto flex cursor-pointer items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white">
                  <Upload size={14} /> {uploading ? "Uploading..." : "Upload"}
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
                </label>
              </div>
              <p className="mt-1 text-[11px] text-slate-500">Use black or blue ink on a white background. PNG is best.</p>
            </div>
            <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={form.isDefault} onChange={(e) => set("isDefault", e.target.checked)} /> Default (auto-selected for its role and department)</label>
            {editId && (
              <>
                <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={form.isActive} onChange={(e) => set("isActive", e.target.checked)} /> Active</label>
                <div><label className={ui.label}>Reason for edit</label><input className={ui.field} value={form.reason} onChange={(e) => set("reason", e.target.value)} /></div>
              </>
            )}
            <button disabled={saving || uploading} className={ui.btn + " w-full"}>{saving ? "Saving..." : "Save"}</button>
          </form>
        </div>
      )}

      {hist && (
        <div className="fixed inset-0 z-[9999] flex items-end justify-center bg-slate-900/50 backdrop-blur-sm sm:items-center" onClick={() => setHist(null)}>
          <div onClick={(e) => e.stopPropagation()} className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-5 sm:rounded-3xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-black">History: {hist.name}</h2>
              <button onClick={() => setHist(null)} className="rounded-full p-2 text-slate-500 hover:bg-slate-100"><X size={20} /></button>
            </div>
            <HistoryPanel entity="SIGNER" entityId={hist.id} />
          </div>
        </div>
      )}
    </div>
  );
}
