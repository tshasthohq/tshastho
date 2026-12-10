"use client";
import { useEffect, useState } from "react";
import { useRequireAuth } from "@/hooks/useRequireAuth";

const MODS = ["USG", "ECHO", "CT", "MRI", "XRAY", "MAMMO", "OTHER"];
const inp = "w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-500";
const blank = () => ({ id: "", modality: "USG", name: "", sections: [] as any[], testIds: [] as string[] });
const newSec = () => ({ key: "s" + Math.random().toString(36).slice(2, 7), title: "", normal: "", options: [] as any[], sex: "" });

export default function ReportTemplatesPage() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER"]);
  const [rows, setRows] = useState<any[]>([]);
  const [t, setT] = useState<any>(null);
  const [msg, setMsg] = useState("");
  const [tests, setTests] = useState<any[]>([]);
  const [q, setQ] = useState("");
  useEffect(() => { fetch("/api/diagnostic/tests", { credentials: "include" }).then((r) => r.json()).then((d) => setTests(d.tests || d.rows || d.data || [])).catch(() => {}); }, []);

  async function load() {
    const r = await fetch("/api/diagnostic/report-templates?all=1");
    const j = await r.json().catch(() => ({}));
    setRows(j.rows || []);
  }
  useEffect(() => { load(); }, []);

  const upSec = (i: number, p: any) => setT({ ...t, sections: t.sections.map((s: any, k: number) => (k === i ? { ...s, ...p } : s)) });
  const moveSec = (i: number, d: number) => {
    const a = [...t.sections], j = i + d;
    if (j < 0 || j >= a.length) return;
    [a[i], a[j]] = [a[j], a[i]];
    setT({ ...t, sections: a });
  };
  const delSec = (i: number) => setT({ ...t, sections: t.sections.filter((_: any, k: number) => k !== i) });
  const upOpt = (i: number, j: number, p: any) => upSec(i, { options: t.sections[i].options.map((o: any, k: number) => (k === j ? { ...o, ...p } : o)) });

  async function save() {
    setMsg("");
    const body = {
      modality: t.modality, name: t.name, testIds: t.testIds || [],
      sections: t.sections.map((s: any) => ({ key: s.key, title: s.title, normal: s.normal, options: s.options, ...(s.sex ? { sex: s.sex } : {}) })),
    };
    const r = await fetch("/api/diagnostic/report-templates" + (t.id ? `?id=${t.id}` : ""), { method: t.id ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return setMsg("❌ " + (j.message || "Error"));
    setMsg("✅ Saved"); setT(null); load();
  }
  async function seed() {
    const r = await fetch("/api/diagnostic/report-templates", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ seed: true }) });
    const j = await r.json().catch(() => ({}));
    setMsg(r.ok ? `✅ ${j.added} starter template(s) added` : "❌ " + (j.message || "Error")); load();
  }
  async function toggle(x: any) {
    if (x.isActive) await fetch(`/api/diagnostic/report-templates?id=${x.id}`, { method: "DELETE" });
    else await fetch(`/api/diagnostic/report-templates?id=${x.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ isActive: true }) });
    load();
  }

  return (
    <div className="mx-auto max-w-4xl space-y-4 p-4">
      <div className="rounded-3xl bg-gradient-to-r from-blue-600 to-teal-500 p-5 text-white shadow">
        <h1 className="text-xl font-bold">Report Templates</h1>
        <p className="text-sm opacity-90">Organ-wise structured template. In the Lab, use 📋 Template to build a report in one click using Normal / option chips.</p>
      </div>

      {!t && (
        <div className="space-y-2 rounded-2xl bg-white p-4 shadow">
          <div className="flex gap-2">
            <button onClick={() => setT(blank())} className="flex-1 rounded-2xl bg-gradient-to-r from-blue-600 to-teal-500 py-2.5 font-semibold text-white">+ Notun template</button>
            <button onClick={seed} className="rounded-2xl border border-teal-500 px-4 text-sm text-teal-700">Starter load</button>
          </div>
          {msg && <div className="text-sm">{msg}</div>}
          {rows.map((x) => (
            <div key={x.id} className={"flex items-center gap-2 rounded-xl border p-2 text-sm " + (x.isActive ? "border-slate-200" : "border-rose-200 bg-rose-50 opacity-70")}>
              <span className="rounded bg-teal-50 px-1.5 py-0.5 text-xs font-bold text-teal-700">{x.modality}</span>
              <b className="flex-1">{x.name}</b>
              <span className="text-xs text-slate-400">{(x.sections || []).length} sections</span>
              <button onClick={() => setT({ id: x.id, modality: x.modality, name: x.name, testIds: x.testIds || [], sections: (x.sections || []).map((s: any) => ({ ...s, sex: s.sex || "" })) })} className="text-xs text-blue-600">Edit</button>
              <button onClick={() => toggle(x)} className={"text-xs " + (x.isActive ? "text-rose-600" : "text-emerald-600")}>{x.isActive ? "Off" : "On"}</button>
            </div>
          ))}
        </div>
      )}

      {t && (
        <div className="space-y-3 rounded-2xl bg-white p-4 shadow">
          <div className="grid gap-2 sm:grid-cols-3">
            <select className={inp} value={t.modality} onChange={(e) => setT({ ...t, modality: e.target.value })}>{MODS.map((m) => <option key={m}>{m}</option>)}</select>
            <input className={inp + " sm:col-span-2"} placeholder="Template name" value={t.name} onChange={(e) => setT({ ...t, name: e.target.value })} />
          </div>
          <div className="rounded-xl border border-teal-200 bg-teal-50/40 p-2 space-y-2">
          <div className="text-xs font-semibold text-teal-700">For which tests (this template is shown first when these tests open in Lab)</div>
          <div className="flex flex-wrap gap-1">
            {(t.testIds || []).map((id: string) => { const x = tests.find((z: any) => z.id === id); return (
              <button key={id} onClick={() => setT({ ...t, testIds: t.testIds.filter((k: string) => k !== id) })} className="rounded-full bg-white border border-teal-300 px-2 py-0.5 text-xs">{x ? x.name : id.slice(0, 6)} ✕</button>
            ); })}
          </div>
          <input className={inp} placeholder="Search test..." value={q} onChange={(e) => setQ(e.target.value)} />
          {q.trim() && (
            <div className="max-h-40 overflow-auto rounded-xl border bg-white">
              {tests.filter((x: any) => !(t.testIds || []).includes(x.id) && (String(x.name) + " " + String(x.code || "")).toLowerCase().includes(q.toLowerCase())).slice(0, 8).map((x: any) => (
                <button key={x.id} onClick={() => { setT({ ...t, testIds: [...(t.testIds || []), x.id] }); setQ(""); }} className="block w-full px-3 py-1.5 text-left text-sm hover:bg-teal-50">{x.name} <span className="text-xs text-slate-400">{x.code}</span></button>
              ))}
            </div>
          )}
        </div>
        {t.sections.map((s: any, i: number) => (
            <div key={s.key} className="space-y-2 rounded-xl border border-slate-200 p-2">
              <div className="flex gap-1">
                <input className={inp} placeholder="Section (Liver)" value={s.title} onChange={(e) => upSec(i, { title: e.target.value })} />
                <select className={inp + " max-w-[90px]"} value={s.sex} onChange={(e) => upSec(i, { sex: e.target.value })}><option value="">Sob</option><option value="M">Male</option><option value="F">Female</option></select>
                <button onClick={() => moveSec(i, -1)} className="px-1">↑</button>
                <button onClick={() => moveSec(i, 1)} className="px-1">↓</button>
                <button onClick={() => delSec(i)} className="px-1 text-rose-600">✕</button>
              </div>
              <textarea className={inp} rows={2} placeholder="Normal text ([__] = fill-in)" value={s.normal} onChange={(e) => upSec(i, { normal: e.target.value })} />
              {s.options.map((o: any, j: number) => (
                <div key={j} className="flex gap-1">
                  <input className={inp + " max-w-[130px]"} placeholder="Label" value={o.label} onChange={(e) => upOpt(i, j, { label: e.target.value })} />
                  <input className={inp} placeholder="Option text" value={o.text} onChange={(e) => upOpt(i, j, { text: e.target.value })} />
                  <button onClick={() => upSec(i, { options: s.options.filter((_: any, k: number) => k !== j) })} className="px-1 text-rose-600">✕</button>
                </div>
              ))}
              <button onClick={() => upSec(i, { options: [...s.options, { label: "", text: "" }] })} className="text-xs text-teal-700">+ option</button>
            </div>
          ))}
          <button onClick={() => setT({ ...t, sections: [...t.sections, newSec()] })} className="w-full rounded-xl border border-dashed border-teal-500 py-2 text-sm text-teal-700">+ Section</button>
          {msg && <div className="text-sm">{msg}</div>}
          <div className="flex gap-2">
            <button onClick={save} className="flex-1 rounded-2xl bg-gradient-to-r from-blue-600 to-teal-500 py-2.5 font-semibold text-white">Save</button>
            <button onClick={() => { setT(null); setMsg(""); }} className="rounded-2xl border px-4">Cancel</button>
          </div>
        </div>
      )}
    </div>
  );
}
