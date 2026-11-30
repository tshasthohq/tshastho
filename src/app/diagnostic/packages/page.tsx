"use client";
import { useEffect, useMemo, useState, useCallback } from "react";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { ui } from "@/lib/diagnostic/ui";
import { Loader2, Package, Plus, Trash2, Pencil, X } from "lucide-react";

const J = { credentials: "include" as const, headers: { "Content-Type": "application/json" } };
const money = (n: number) => "৳" + Math.round(n).toLocaleString("en-US");
const empty = { id: "", name: "", description: "", price: "", isActive: true, testIds: [] as string[] };

export default function PackagesPage() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER"]);
  const [pkgs, setPkgs] = useState<any[]>([]);
  const [tests, setTests] = useState<any[]>([]);
  const [f, setF] = useState<any>(null);
  const [q, setQ] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const [a, b] = await Promise.all([
      fetch("/api/diagnostic/packages", { credentials: "include" }).then((r) => r.json()),
      fetch("/api/diagnostic/tests", { credentials: "include" }).then((r) => r.json()),
    ]);
    if (a.success) setPkgs(a.packages);
    if (b.success) setTests(b.tests.filter((t: any) => t.isActive));
  }, []);
  useEffect(() => { if (user) load(); }, [user, load]);

  const byId = useMemo(() => Object.fromEntries(tests.map((t) => [t.id, t])), [tests]);
  const listSum = (f?.testIds || []).reduce((a: number, id: string) => a + Number(byId[id]?.price || 0), 0);
  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return tests.slice(0, 15);
    return tests.filter((t) => t.name.toLowerCase().includes(s) || t.code.toLowerCase().includes(s)).slice(0, 20);
  }, [q, tests]);

  async function save() {
    setBusy(true); setMsg("");
    const body = { name: f.name, description: f.description, price: Number(f.price || 0), isActive: f.isActive, testIds: f.testIds };
    const r = await fetch(f.id ? "/api/diagnostic/packages/" + f.id : "/api/diagnostic/packages", { ...J, method: f.id ? "PATCH" : "POST", body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) return setMsg(j.message || "Save hoyni");
    setF(null); setQ(""); load();
  }
  async function toggle(p: any) {
    await fetch("/api/diagnostic/packages/" + p.id, { ...J, method: "PATCH", body: JSON.stringify({ isActive: !p.isActive }) });
    load();
  }
  async function del(p: any) {
    if (!confirm(p.name + " package delete korben?")) return;
    await fetch("/api/diagnostic/packages/" + p.id, { ...J, method: "DELETE" });
    load();
  }
  const edit = (p: any) => setF({ id: p.id, name: p.name, description: p.description || "", price: String(Number(p.price)), isActive: p.isActive, testIds: p.items.map((i: any) => i.testId) });

  if (loading || !user) return <div className="p-10 flex justify-center"><Loader2 className="animate-spin" /></div>;

  return (
    <div className="max-w-3xl mx-auto p-4 space-y-4">
      <div className="rounded-3xl bg-gradient-to-r from-blue-600 to-teal-500 p-5 text-white flex items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-lg font-semibold"><Package size={20} /> Packages</div>
          <div className="text-sm opacity-90">Kichu test mile ekta package, ekta nirdishto dam</div>
        </div>
        <button className="rounded-2xl bg-white/20 px-4 py-2 text-sm font-semibold" onClick={() => { setF({ ...empty }); setMsg(""); }}>
          <Plus size={14} className="inline mr-1" />New
        </button>
      </div>

      {f && (
        <div className={ui.card + " space-y-3"}>
          <div className="flex items-center justify-between">
            <div className="font-semibold">{f.id ? "Edit package" : "New package"}</div>
            <button onClick={() => setF(null)}><X size={16} /></button>
          </div>
          <input className={ui.field} placeholder="Package name (e.g. Full Body Checkup)" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
          <input className={ui.field} placeholder="Description (optional)" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
          <input className={ui.field} type="number" min="0" placeholder="Package price" value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} />
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.isActive} onChange={(e) => setF({ ...f, isActive: e.target.checked })} /> Active</label>

          <div className="flex flex-wrap gap-1">
            {f.testIds.map((id: string) => (
              <button key={id} className={ui.pill} onClick={() => setF({ ...f, testIds: f.testIds.filter((x: string) => x !== id) })}>
                {byId[id]?.name || id} <X size={10} className="inline" />
              </button>
            ))}
          </div>
          <input className={ui.field} placeholder="Test khujun (name/code)..." value={q} onChange={(e) => setQ(e.target.value)} />
          <div className="max-h-56 overflow-auto rounded-2xl border border-slate-200 divide-y divide-slate-100">
            {filtered.map((t) => (
              <button key={t.id} disabled={f.testIds.includes(t.id)} className="w-full flex justify-between px-3 py-2 text-left text-sm disabled:opacity-40"
                onClick={() => setF({ ...f, testIds: [...f.testIds, t.id] })}>
                <span>{t.name} <span className="text-xs text-slate-400">{t.code}</span></span><span>{money(Number(t.price))}</span>
              </button>
            ))}
          </div>
          <div className="text-sm text-slate-600">
            {f.testIds.length} ta test · List price {money(listSum)}
            {Number(f.price) > 0 && listSum > 0 && <> · Customer save <b className="text-emerald-600">{money(Math.max(0, listSum - Number(f.price)))}</b></>}
          </div>
          {msg && <div className="text-sm text-rose-600">{msg}</div>}
          <button disabled={busy || f.name.trim().length < 2 || !f.testIds.length || f.price === ""} className={ui.btn} onClick={save}>
            {busy ? "Saving..." : "Save package"}
          </button>
        </div>
      )}

      <div className="space-y-2">
        {pkgs.length === 0 && <div className={ui.card + " text-sm text-slate-500"}>Ekhono kono package nai</div>}
        {pkgs.map((p) => {
          const sum = p.items.reduce((a: number, i: any) => a + Number(i.test?.price || 0), 0);
          return (
            <div key={p.id} className={ui.card + (p.isActive ? "" : " opacity-60")}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-semibold">{p.name}</div>
                  {p.description && <div className="text-xs text-slate-500">{p.description}</div>}
                  <div className="mt-1 text-xs text-slate-500">{p.items.map((i: any) => i.test?.name).join(", ")}</div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-lg font-black text-blue-700">{money(Number(p.price))}</div>
                  <div className="text-[11px] text-slate-400 line-through">{money(sum)}</div>
                </div>
              </div>
              <div className="mt-2 flex gap-2">
                <button className={ui.btnGhost} onClick={() => edit(p)}><Pencil size={13} className="inline mr-1" />Edit</button>
                <button className={ui.btnGhost} onClick={() => toggle(p)}>{p.isActive ? "Deactivate" : "Activate"}</button>
                <button className={ui.btnGhost} onClick={() => del(p)}><Trash2 size={13} className="inline mr-1" />Delete</button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
