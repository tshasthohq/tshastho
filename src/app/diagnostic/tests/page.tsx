"use client";
/* eslint-disable @next/next/no-html-link-for-pages */

import { useCallback, useEffect, useState } from "react";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { Plus, Search, X, Pencil, TestTube, CheckCircle2, CircleSlash, Tag, Download, Upload, Library, Clock, Droplets, Home as HomeIcon, Utensils } from "lucide-react";

type Dept = { id: string; name: string };
type Test = {
  id: string; code: string; name: string; shortName: string | null;
  departmentId: string | null; department: Dept | null; sampleType: string | null;
  price: string; costPrice: string; reportingHours: number; fastingRequired: boolean;
  instructions: string | null; commissionType: string; commissionValue: string;
  homeCollection: boolean; isActive: boolean;
};

const EMPTY: Record<string, any> = {
  code: "", name: "", shortName: "", departmentId: "", sampleType: "",
  price: "", costPrice: "0", reportingHours: "24", fastingRequired: false,
  instructions: "", commissionType: "PERCENT", commissionValue: "0",
  homeCollection: true, isActive: true,
};

const field = "w-full h-11 rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 text-sm font-medium text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/20 [color-scheme:light]";
const label = "mb-1.5 block text-xs font-bold text-slate-700";
const money = (v: any) => `৳${Math.round(Number(v) || 0).toLocaleString("en-IN")}`;

export default function TestCatalog() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER", "DIAGNOSTIC_STAFF", "SUPER_ADMIN"]);
  const isOwner = user?.role === "DIAGNOSTIC_OWNER";

  const [tests, setTests] = useState<Test[]>([]);
  const [depts, setDepts] = useState<Dept[]>([]);
  const [search, setSearch] = useState("");
  const [deptId, setDeptId] = useState("");
  const [busy, setBusy] = useState(true);
  const [msg, setMsg] = useState("");
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState<Record<string, any>>(EMPTY);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const q = new URLSearchParams();
    if (search) q.set("search", search);
    if (deptId) q.set("departmentId", deptId);
    const r = await fetch(`/api/diagnostic/tests?${q}`, { credentials: "include" });
    const d = await r.json();
    if (d.success) setTests(d.tests);
    setBusy(false);
  }, [search, deptId]);

  useEffect(() => {
    if (!user) return;
    fetch("/api/diagnostic/departments", { credentials: "include" })
      .then((r) => r.json()).then((d) => d.success && setDepts(d.departments));
  }, [user]);

  useEffect(() => {
    if (!user) return;
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [user, load]);

  const openNew = () => { setEditId(null); setForm(EMPTY); setMsg(""); setOpen(true); };
  const openEdit = (t: Test) => {
    setEditId(t.id);
    setForm({
      code: t.code, name: t.name, shortName: t.shortName || "", departmentId: t.departmentId || "",
      sampleType: t.sampleType || "", price: String(Number(t.price)), costPrice: String(Number(t.costPrice)),
      reportingHours: String(t.reportingHours), fastingRequired: t.fastingRequired,
      instructions: t.instructions || "", commissionType: t.commissionType,
      commissionValue: String(Number(t.commissionValue)), homeCollection: t.homeCollection, isActive: t.isActive,
    });
    setMsg(""); setOpen(true);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true); setMsg("");
    const body = {
      ...form,
      shortName: form.shortName || null,
      departmentId: form.departmentId || null,
      sampleType: form.sampleType || null,
      instructions: form.instructions || null,
      price: Number(form.price || 0),
      costPrice: Number(form.costPrice || 0),
      reportingHours: Number(form.reportingHours || 0),
      commissionValue: Number(form.commissionValue || 0),
    };
    const res = await fetch(editId ? `/api/diagnostic/tests/${editId}` : "/api/diagnostic/tests", {
      method: editId ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(body),
    });
    const d = await res.json();
    setSaving(false);
    if (res.ok) { setOpen(false); load(); } else setMsg(d.message || "Failed");
  };

  const toggle = async (t: Test) => {
    if (!t.isActive && Number(t.price) <= 0) { openEdit(t); setMsg("Set a price first, then activate"); return; }
    await fetch(`/api/diagnostic/tests/${t.id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      credentials: "include", body: JSON.stringify({ isActive: !t.isActive }),
    });
    load();
  };

  const importXlsx = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setMsg("Importing...");
    const fd = new FormData();
    fd.append("file", file);
    const r = await fetch("/api/diagnostic/tests/import", { method: "POST", body: fd, credentials: "include" });
    const d = await r.json().catch(() => ({ message: "No response from server. Refresh the page and try again" }));
    if (d.success) {
      setMsg(`Updated: ${d.updated}, New: ${d.created}` + (d.errorCount ? ` | ${d.errorCount} ta error: ${d.errors.join("; ")}` : ""));
    } else setMsg(d.message || "Import failed");
    load();
  };

  const seed = async () => {
    const r = await fetch("/api/diagnostic/tests/seed", { method: "POST", credentials: "include" });
    const d = await r.json();
    setMsg(d.success ? `${d.added} new test(s) added (total ${d.total ?? ""}). Add prices to activate them.` : d.message);
    load();
  };

  if (loading || !user) return <p className="p-6 text-slate-500">Loading...</p>;

  const set = (k: string, v: any) => setForm((f) => ({ ...f, [k]: v }));
  const active = tests.filter((t) => t.isActive).length;
  const needPrice = tests.filter((t) => Number(t.price) <= 0).length;
  const tiles = [
    { l: "Tests", v: tests.length, ic: TestTube, c: "from-blue-500 to-blue-600", bg: "from-blue-50 to-white" },
    { l: "Active", v: active, ic: CheckCircle2, c: "from-emerald-400 to-teal-500", bg: "from-emerald-50 to-white" },
    { l: "Inactive", v: tests.length - active, ic: CircleSlash, c: "from-slate-400 to-slate-500", bg: "from-slate-50 to-white" },
    { l: "Need price", v: needPrice, ic: Tag, c: "from-orange-400 to-rose-500", bg: "from-orange-50 to-white" },
  ];
  const tool = "inline-flex items-center justify-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-[13px] font-bold text-slate-700 shadow-sm transition hover:bg-slate-50";

  return (
    <div className="space-y-5">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#0a2a78] via-[#0d3fa8] to-[#1383c9] px-6 py-7 text-white shadow-[0_20px_50px_-15px_rgba(10,42,120,.6)] min-[900px]:px-8">
        <TestTube size={160} strokeWidth={0.8} className="pointer-events-none absolute -bottom-6 right-6 text-white/10" />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-black uppercase tracking-[.2em] text-cyan-200">Diagnostic Panel</p>
            <h1 className="mt-1 text-[30px] font-black tracking-tight">Test Catalog</h1>
            <p className="mt-1 text-sm text-blue-100">Prices, departments, commission and sample details</p>
          </div>
          {isOwner && (
            <button onClick={openNew} className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-[13px] font-black text-blue-800 shadow-lg transition hover:bg-blue-50"><Plus size={16} /> Add Test</button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 min-[900px]:grid-cols-4">
        {tiles.map((t) => (
          <div key={t.l} className={`flex items-center gap-3 rounded-3xl border border-white bg-gradient-to-br ${t.bg} p-4 shadow-[0_10px_40px_-12px_rgba(15,23,42,.12)]`}>
            <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-lg min-[900px]:h-[52px] min-[900px]:w-[52px] ${t.c}`}><t.ic size={22} /></span>
            <div><p className="text-[13px] font-bold text-slate-700">{t.l}</p><p className="text-[24px] font-black leading-tight text-slate-900">{t.v}</p></div>
          </div>
        ))}
      </div>

      {isOwner && (
        <div className="flex flex-wrap gap-2">
          <button onClick={seed} className={tool}><Library size={15} className="text-blue-600" /> Load full catalog (all tests)</button>
          <a href="/api/diagnostic/tests/export?format=csv" className={tool}><Download size={15} className="text-blue-600" /> Export CSV</a>
          <a href="/api/diagnostic/tests/export" className={tool}><Download size={15} className="text-emerald-600" /> Export Excel</a>
          <label className={tool + " cursor-pointer"}>
            <Upload size={15} className="text-violet-600" /> Import Excel
            <input type="file" accept=".xlsx,.xls,.csv,text/csv" onChange={importXlsx} className="hidden" />
          </label>
        </div>
      )}

      {msg && !open && <p className="rounded-2xl border border-amber-200 bg-amber-50 p-3 text-sm font-semibold text-amber-800">{msg}</p>}

      <section className="space-y-3 rounded-3xl border border-slate-100 bg-white p-5 shadow-[0_10px_40px_-12px_rgba(15,23,42,.10)]">
        <div className="relative">
          <Search size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Test name ba code..."
            className="h-11 w-full rounded-full border border-slate-200 bg-slate-50 pl-11 pr-4 text-sm font-medium text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100 [color-scheme:light]" />
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {[{ id: "", name: "All" }, ...depts].map((d) => (
            <button key={d.id} onClick={() => setDeptId(d.id)}
              className={`whitespace-nowrap rounded-full px-4 py-1.5 text-xs font-bold transition ${deptId === d.id ? "bg-slate-900 text-white" : "bg-slate-50 text-slate-600 hover:bg-slate-100"}`}>
              {d.name}
            </button>
          ))}
        </div>
      </section>

      {!busy && tests.length === 0 && (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <p className="text-sm text-slate-600">No tests yet.</p>
          {isOwner && !search && !deptId && (
            <button onClick={seed} className="mt-3 rounded-full bg-slate-900 px-5 py-2 text-sm font-bold text-white">Load common tests</button>
          )}
        </div>
      )}

      <div className="grid gap-4 min-[900px]:grid-cols-2 min-[1200px]:grid-cols-3">
        {tests.map((t) => (
          <div key={t.id} className={`flex flex-col rounded-3xl border bg-white p-4 shadow-[0_10px_40px_-12px_rgba(15,23,42,.10)] ${t.isActive ? "border-slate-100" : "border-slate-100 opacity-80"}`}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-[15px] font-black text-slate-900">{t.name}</p>
                <p className="mt-0.5 text-xs font-semibold text-slate-500">{t.code} • {t.department?.name || "No dept"}</p>
              </div>
              <div className="shrink-0 text-right">
                {Number(t.price) > 0
                  ? <p className="text-lg font-black text-slate-900">{money(t.price)}</p>
                  : <p className="rounded-full bg-rose-50 px-2.5 py-1 text-xs font-bold text-rose-600">Set price</p>}
                <p className="mt-0.5 text-[10px] font-semibold text-slate-400">Comm: {t.commissionType === "PERCENT" ? `${Number(t.commissionValue)}%` : money(t.commissionValue)}</p>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] font-semibold">
              <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-1 text-sky-700"><Droplets size={12} />{t.sampleType || "N/A"}</span>
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-slate-600"><Clock size={12} />{t.reportingHours}h</span>
              {t.fastingRequired && <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-amber-700"><Utensils size={12} />Fasting</span>}
              {t.homeCollection && <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-emerald-700"><HomeIcon size={12} />Home</span>}
            </div>
            {isOwner && (
              <div className="mt-auto flex items-center justify-between border-t border-slate-50 pt-3">
                <button onClick={() => toggle(t)} className={`rounded-full px-3 py-1 text-[11px] font-black ${t.isActive ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>
                  {t.isActive ? "ACTIVE" : "INACTIVE"}
                </button>
                <button onClick={() => openEdit(t)} className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700 transition hover:bg-blue-100"><Pencil size={12} /> Edit</button>
              </div>
            )}
          </div>
        ))}
      </div>

      {open && (
        <div className="fixed inset-0 z-[9999] flex items-end justify-center bg-slate-900/50 backdrop-blur-sm sm:items-center" onClick={() => setOpen(false)}>
          <form onSubmit={save} onClick={(e) => e.stopPropagation()}
            className="max-h-[92vh] w-full max-w-xl space-y-3 overflow-y-auto rounded-t-3xl bg-white p-5 text-slate-900 shadow-2xl sm:rounded-3xl [color-scheme:light]">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-black">{editId ? "Edit Test" : "Add Test"}</h2>
              <button type="button" onClick={() => setOpen(false)} className="rounded-full p-2 text-slate-500 hover:bg-slate-100"><X size={20} /></button>
            </div>
            {msg && <p className="rounded-xl bg-red-50 p-2 text-sm font-semibold text-red-600">{msg}</p>}

            <div className="grid grid-cols-3 gap-3">
              <div><label className={label}>Code *</label>
                <input required value={form.code} onChange={(e) => set("code", e.target.value)} className={field} /></div>
              <div className="col-span-2"><label className={label}>Test name *</label>
                <input required value={form.name} onChange={(e) => set("name", e.target.value)} className={field} /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className={label}>Department</label>
                <select value={form.departmentId} onChange={(e) => set("departmentId", e.target.value)} className={field}>
                  <option value="">-- Select --</option>
                  {depts.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select></div>
              <div><label className={label}>Sample type</label>
                <input value={form.sampleType} onChange={(e) => set("sampleType", e.target.value)} placeholder="Blood, Urine..." className={field} /></div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div><label className={label}>Price (৳) *</label>
                <input required type="number" min="0" value={form.price} onChange={(e) => set("price", e.target.value)} className={field} /></div>
              <div><label className={label}>Cost (৳)</label>
                <input type="number" min="0" value={form.costPrice} onChange={(e) => set("costPrice", e.target.value)} className={field} /></div>
              <div><label className={label}>Report (hrs)</label>
                <input type="number" min="0" value={form.reportingHours} onChange={(e) => set("reportingHours", e.target.value)} className={field} /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className={label}>Commission type</label>
                <select value={form.commissionType} onChange={(e) => set("commissionType", e.target.value)} className={field}>
                  <option value="PERCENT">Percent (%)</option>
                  <option value="FIXED">Fixed (৳)</option>
                </select></div>
              <div><label className={label}>Commission value</label>
                <input type="number" min="0" value={form.commissionValue} onChange={(e) => set("commissionValue", e.target.value)} className={field} /></div>
            </div>
            <div><label className={label}>Patient instructions</label>
              <input value={form.instructions} onChange={(e) => set("instructions", e.target.value)} placeholder="e.g. 8-10 ghonta khali pete" className={field} /></div>
            <div className="flex flex-wrap gap-4 text-sm font-semibold text-slate-700">
              <label className="flex items-center gap-2"><input type="checkbox" checked={form.fastingRequired} onChange={(e) => set("fastingRequired", e.target.checked)} /> Fasting</label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={form.homeCollection} onChange={(e) => set("homeCollection", e.target.checked)} /> Home collection</label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={form.isActive} onChange={(e) => set("isActive", e.target.checked)} /> Active</label>
            </div>
            <button disabled={saving} className="w-full rounded-xl bg-gradient-to-r from-blue-600 to-cyan-600 py-3 text-sm font-bold text-white shadow-lg shadow-blue-500/25 disabled:opacity-60">
              {saving ? "Saving..." : "Save"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
