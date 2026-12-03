"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";

const card =
  "rounded-3xl border border-white/70 bg-white/95 backdrop-blur-xl shadow-[0_8px_30px_rgba(30,64,175,0.08)]";
const input =
  "w-full rounded-2xl border border-blue-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500";
const EMPTY = { name: "", category: "", sampleType: "", unit: "", referenceRange: "", price: "" };

export default function LabTestsPage() {
  const { id } = useParams<{ id: string }>();
  const [tests, setTests] = useState<any[]>([]);
  const [canManage, setCanManage] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [f, setF] = useState(EMPTY);
  const [editId, setEditId] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const set = (k: string, v: string) => setF((s) => ({ ...s, [k]: v }));

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/hospitals/${id}/lab-tests?all=1`, { credentials: "include" });
      const d = await res.json();
      if (!res.ok) setError(d.error || d.message || "Could not load");
      else {
        setError("");
        setTests(d.tests || []);
        setCanManage(!!d.canManage);
      }
    } catch {
      setError("Network error");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  async function call(url: string, method: string, body: any) {
    setBusy(true);
    setMsg("");
    try {
      const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, credentials: "include", body: JSON.stringify(body) });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) setMsg(d.error || d.message || "Failed");
      else {
        setF(EMPTY);
        setEditId("");
        await load();
      }
    } finally {
      setBusy(false);
    }
  }

  function save() {
    const body = {
      name: f.name,
      category: f.category,
      sampleType: f.sampleType,
      unit: f.unit,
      referenceRange: f.referenceRange,
      price: Number(f.price) || 0,
    };
    if (editId) call(`/api/hospitals/${id}/lab-tests/${editId}`, "PATCH", body);
    else call(`/api/hospitals/${id}/lab-tests`, "POST", body);
  }

  function startEdit(t: any) {
    setEditId(t.id);
    setF({
      name: t.name,
      category: t.category || "",
      sampleType: t.sampleType || "",
      unit: t.unit || "",
      referenceRange: t.referenceRange || "",
      price: String(t.price),
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const field = (k: keyof typeof EMPTY, label: string) => (
    <div>
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <input value={f[k]} onChange={(e) => set(k, e.target.value)} className={input} />
    </div>
  );

  return (
    <main className="mx-auto max-w-3xl px-4 py-6 pb-20">
      <Link href={`/hospital/${id}/lab`} className="text-sm font-semibold text-blue-700">
        ← Lab orders
      </Link>
      <h1 className="mt-2 text-2xl font-bold text-slate-900">Lab test list</h1>
      {error && <p className="mt-3 rounded-2xl bg-red-50 px-4 py-2 text-sm text-red-700">{error}</p>}

      {canManage && (
        <div className={`${card} mt-4 grid grid-cols-2 gap-2 p-4`}>
          <p className="col-span-2 font-semibold text-slate-900">{editId ? "Edit test" : "Add test"}</p>
          <div className="col-span-2">{field("name", "Test name")}</div>
          {field("category", "Category (e.g. Blood)")}
          {field("sampleType", "Sample (e.g. Serum)")}
          {field("unit", "Unit")}
          {field("referenceRange", "Reference range")}
          <div className="col-span-2">{field("price", "Price (৳)")}</div>
          {msg && <p className="col-span-2 rounded-2xl bg-red-50 px-3 py-2 text-sm text-red-700">{msg}</p>}
          <button disabled={busy || f.name.trim().length < 2} onClick={save} className="rounded-2xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
            {busy ? "Saving…" : editId ? "Save changes" : "Add test"}
          </button>
          {editId && (
            <button onClick={() => { setEditId(""); setF(EMPTY); }} className="rounded-2xl bg-slate-200 px-4 py-2 text-sm font-semibold text-slate-700">
              Cancel edit
            </button>
          )}
        </div>
      )}

      {loading && <p className="mt-6 text-sm text-slate-600">Loading…</p>}
      {!loading && tests.length === 0 && !error && <p className="mt-6 text-sm text-slate-600">No tests yet.</p>}

      <div className="mt-4 space-y-2">
        {tests.map((t) => (
          <div key={t.id} className={`${card} flex items-center justify-between gap-3 p-3`}>
            <div className="min-w-0">
              <p className={`font-semibold ${t.isActive ? "text-slate-900" : "text-slate-400"}`}>
                {t.name} {!t.isActive && <span className="text-xs font-normal">(inactive)</span>}
              </p>
              <p className="text-xs text-slate-500">
                {[t.category, t.sampleType, t.referenceRange && `Range ${t.referenceRange}${t.unit ? " " + t.unit : ""}`].filter(Boolean).join(" · ")}
              </p>
            </div>
            <div className="shrink-0 text-right">
              <p className="font-semibold text-slate-900">৳{t.price.toLocaleString("en-US")}</p>
              {canManage && (
                <div className="mt-1 flex gap-3 text-xs font-semibold">
                  <button onClick={() => startEdit(t)} className="text-blue-700">Edit</button>
                  <button onClick={() => call(`/api/hospitals/${id}/lab-tests/${t.id}`, "PATCH", { isActive: !t.isActive })} className="text-slate-500">
                    {t.isActive ? "Disable" : "Enable"}
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}
