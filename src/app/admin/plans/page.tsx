"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

const card =
  "rounded-3xl border border-white/70 bg-white/95 backdrop-blur-xl shadow-[0_8px_30px_rgba(30,64,175,0.08)]";
const input =
  "w-full rounded-2xl border border-blue-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500";
const lbl = "text-xs font-medium text-slate-500";

function PlanForm({ plan, onDone }: { plan?: any; onDone: () => void }) {
  const [f, setF] = useState({
    code: plan?.code ?? "",
    name: plan?.name ?? "",
    description: plan?.description ?? "",
    priceMonthly: String(plan?.priceMonthly ?? ""),
    priceYearly: String(plan?.priceYearly ?? ""),
    maxBranches: String(plan?.maxBranches ?? 1),
    maxDoctors: String(plan?.maxDoctors ?? 10),
    maxStaff: String(plan?.maxStaff ?? 10),
    sortOrder: String(plan?.sortOrder ?? 0),
    isActive: plan?.isActive ?? true,
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (k: string, v: any) => setF((s) => ({ ...s, [k]: v }));

  async function save() {
    setBusy(true);
    setError("");
    const body: any = {
      name: f.name,
      description: f.description || undefined,
      priceMonthly: Number(f.priceMonthly) || 0,
      priceYearly: Number(f.priceYearly) || 0,
      maxBranches: Number(f.maxBranches),
      maxDoctors: Number(f.maxDoctors),
      maxStaff: Number(f.maxStaff),
      sortOrder: Number(f.sortOrder) || 0,
    };
    if (plan) body.isActive = f.isActive;
    else body.code = f.code.toUpperCase();
    try {
      const res = await fetch(plan ? `/api/admin/hospital-plans/${plan.id}` : "/api/admin/hospital-plans", {
        method: plan ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(body),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) setError(d.message || d.error || "Could not save");
      else onDone();
    } finally {
      setBusy(false);
    }
  }

  const field = (k: string, label: string, ph?: string) => (
    <div>
      <p className={lbl}>{label}</p>
      <input value={(f as any)[k]} onChange={(e) => set(k, e.target.value)} placeholder={ph} className={input} />
    </div>
  );

  return (
    <div className="grid grid-cols-2 gap-2">
      {!plan && <div className="col-span-2">{field("code", "Code (e.g. PRO)", "PRO")}</div>}
      <div className="col-span-2">{field("name", "Plan name")}</div>
      <div className="col-span-2">{field("description", "Short description")}</div>
      {field("priceMonthly", "Monthly price (৳)")}
      {field("priceYearly", "Yearly price (৳)")}
      {field("maxBranches", "Max branches (-1 = unlimited)")}
      {field("maxDoctors", "Max doctors (-1 = unlimited)")}
      {field("maxStaff", "Max staff (-1 = unlimited)")}
      {field("sortOrder", "Order")}
      {plan && (
        <label className="col-span-2 flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" checked={f.isActive} onChange={(e) => set("isActive", e.target.checked)} /> Active (hospitals can choose it)
        </label>
      )}
      {error && <p className="col-span-2 rounded-2xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      <button disabled={busy} onClick={save} className="col-span-2 rounded-2xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
        {busy ? "Saving…" : plan ? "Save plan" : "Create plan"}
      </button>
    </div>
  );
}

const lim = (n: number) => (n < 0 ? "Unlimited" : String(n));

export default function AdminPlansPage() {
  const [plans, setPlans] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showNew, setShowNew] = useState(false);
  const [openId, setOpenId] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/hospital-plans", { credentials: "include" });
      const d = await res.json();
      if (!res.ok) {
        setError(d.message || d.error || "Could not load plans");
        return;
      }
      setError("");
      setPlans(d.plans || []);
    } catch {
      setError("Network error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function seed() {
    setBusy(true);
    try {
      await fetch("/api/admin/hospital-plans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ seedDefaults: true }),
      });
      await load();
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-6 pb-20">
      <Link href="/admin" className="text-sm font-semibold text-blue-700">
        ← Admin
      </Link>
      <div className="mt-2 flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-slate-900">Hospital plans</h1>
        <button onClick={() => setShowNew((v) => !v)} className="rounded-2xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white">
          + New plan
        </button>
      </div>

      {showNew && (
        <div className={`${card} mt-4 p-4`}>
          <PlanForm onDone={() => { setShowNew(false); load(); }} />
        </div>
      )}

      {error && <p className="mt-3 rounded-2xl bg-red-50 px-4 py-2 text-sm text-red-700">{error}</p>}
      {loading && <p className="mt-6 text-sm text-slate-600">Loading…</p>}

      {!loading && plans.length === 0 && !error && (
        <div className={`${card} mt-4 p-6 text-center`}>
          <p className="text-sm text-slate-600">No plans yet.</p>
          <button disabled={busy} onClick={seed} className="mt-3 rounded-2xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
            Create default plans
          </button>
        </div>
      )}

      <div className="mt-4 space-y-3">
        {plans.map((p) => (
          <div key={p.id} className={`${card} p-4`}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-semibold text-slate-900">
                  {p.name} <span className="text-xs font-normal text-slate-500">{p.code}</span>
                  {!p.isActive && <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-500">inactive</span>}
                </p>
                <p className="text-xs text-slate-500">{p.description}</p>
                <p className="mt-1 text-sm text-slate-800">
                  ৳{p.priceMonthly.toLocaleString("en-US")}/month · ৳{p.priceYearly.toLocaleString("en-US")}/year
                </p>
                <p className="text-xs text-slate-500">
                  Branches {lim(p.maxBranches)} · Doctors {lim(p.maxDoctors)} · Staff {lim(p.maxStaff)} · {p.subscribers} hospitals
                </p>
              </div>
              <button onClick={() => setOpenId(openId === p.id ? "" : p.id)} className="shrink-0 text-sm font-semibold text-blue-700">
                {openId === p.id ? "Close" : "Edit"}
              </button>
            </div>
            {openId === p.id && (
              <div className="mt-3 border-t border-blue-100 pt-3">
                <PlanForm plan={p} onDone={() => { setOpenId(""); load(); }} />
              </div>
            )}
          </div>
        ))}
      </div>
    </main>
  );
}
