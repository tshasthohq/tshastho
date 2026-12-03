"use client";
import { useEffect, useState } from "react";
import { useRequireAuth } from "@/hooks/useRequireAuth";

const MODS = ["ANY", "USG", "ECHO", "CT", "MRI", "XRAY", "MAMMO", "OTHER"];
const inp = "w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-500";
const empty = { id: "", code: "", title: "", modality: "USG", category: "", body: "" };

export default function SnippetsPage() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER"]);
  const [rows, setRows] = useState<any[]>([]);
  const [f, setF] = useState<any>(empty);
  const [q, setQ] = useState("");
  const [mod, setMod] = useState("");
  const [msg, setMsg] = useState("");

  async function load() {
    const r = await fetch("/api/diagnostic/snippets?all=1");
    const j = await r.json().catch(() => ({}));
    setRows(j.rows || []);
  }
  useEffect(() => { load(); }, []);

  async function save() {
    setMsg("");
    const body = { code: f.code, title: f.title, modality: f.modality, category: f.category || null, body: f.body };
    const r = await fetch("/api/diagnostic/snippets" + (f.id ? `?id=${f.id}` : ""), {
      method: f.id ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return setMsg("❌ " + (j.message || "Error"));
    setMsg("✅ Save hoyeche"); setF(empty); load();
  }
  async function del(id: string) {
    if (!confirm("Ei snippet muche felbo?")) return;
    await fetch(`/api/diagnostic/snippets?id=${id}`, { method: "DELETE" }); load();
  }
  async function restore(id: string) {
    await fetch(`/api/diagnostic/snippets?id=${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ isActive: true }) }); load();
  }
  async function seed() {
    const r = await fetch("/api/diagnostic/snippets", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ seed: true }) });
    const j = await r.json().catch(() => ({}));
    setMsg(r.ok ? `✅ ${j.added} ta starter snippet add hoyeche` : "❌ " + (j.message || "Error")); load();
  }

  const list = rows.filter((s) => (!mod || s.modality === mod) && (!q || (s.code + " " + s.title + " " + s.body).toLowerCase().includes(q.toLowerCase())));

  return (
    <div className="mx-auto max-w-5xl space-y-4 p-4">
      <div className="rounded-3xl bg-gradient-to-r from-blue-600 to-teal-500 p-5 text-white shadow">
        <h1 className="text-xl font-bold">Report Snippets (F3 shortcuts)</h1>
        <p className="text-sm opacity-90">Lab report-e <b>;code</b> + Space, F3 ba chip tap korle puro paragraph boshe. [__] = fill-in field.</p>
      </div>

      <div className="space-y-2 rounded-2xl bg-white p-4 shadow">
        <div className="grid gap-2 sm:grid-cols-4">
          <input className={inp} placeholder="Code (liv)" value={f.code} onChange={(e) => setF({ ...f, code: e.target.value })} />
          <input className={inp + " sm:col-span-2"} placeholder="Title" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
          <select className={inp} value={f.modality} onChange={(e) => setF({ ...f, modality: e.target.value })}>{MODS.map((m) => <option key={m}>{m}</option>)}</select>
        </div>
        <input className={inp} placeholder="Category (ORGAN / ABN / IMP)" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })} />
        <textarea className={inp} rows={4} placeholder="Paragraph... [__] diye fill-in field, {{date}} {{age}}" value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} />
        <div className="flex gap-2">
          <button onClick={save} className="flex-1 rounded-2xl bg-gradient-to-r from-blue-600 to-teal-500 py-2.5 font-semibold text-white">{f.id ? "Update" : "Add snippet"}</button>
          {f.id && <button onClick={() => setF(empty)} className="rounded-2xl border px-4">Cancel</button>}
          <button onClick={seed} className="rounded-2xl border border-teal-500 px-4 text-sm text-teal-700">Starter library load</button>
        </div>
        {msg && <div className="text-sm">{msg}</div>}
      </div>

      <div className="space-y-2 rounded-2xl bg-white p-4 shadow">
        <div className="flex gap-2">
          <input className={inp} placeholder="Search..." value={q} onChange={(e) => setQ(e.target.value)} />
          <select className={inp + " max-w-[120px]"} value={mod} onChange={(e) => setMod(e.target.value)}><option value="">All</option>{MODS.map((m) => <option key={m}>{m}</option>)}</select>
        </div>
        <div className="text-xs text-slate-500">{list.length} ta snippet</div>
        {list.map((s) => (
          <div key={s.id} className={"rounded-xl border p-2 text-sm " + (s.isActive ? "border-slate-200" : "border-rose-200 bg-rose-50 opacity-70")}>
            <div className="flex items-center gap-2">
              <span className="rounded bg-teal-50 px-1.5 py-0.5 text-xs font-bold text-teal-700">{s.code}</span>
              <b className="flex-1">{s.title}</b>
              <span className="text-xs text-slate-400">{s.modality}</span>
              <button onClick={() => { setF({ ...s, category: s.category || "" }); window.scrollTo({ top: 0, behavior: "smooth" }); }} className="text-xs text-blue-600">Edit</button>
              {s.isActive ? <button onClick={() => del(s.id)} className="text-xs text-rose-600">Delete</button> : <button onClick={() => restore(s.id)} className="text-xs text-emerald-600">Restore</button>}
            </div>
            <div className="mt-1 text-xs text-slate-600">{s.body}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
