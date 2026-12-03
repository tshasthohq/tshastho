"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

const card =
  "rounded-3xl border border-white/70 bg-white/95 backdrop-blur-xl shadow-[0_8px_30px_rgba(30,64,175,0.08)]";
const input =
  "w-full rounded-2xl border border-blue-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500";
const dt = (v: string | null) => (v ? new Date(v).toLocaleDateString("en-GB") : "-");
const money = (n: number) => "৳" + n.toLocaleString("en-US");

const STATUS: Record<string, string> = {
  TRIAL: "bg-blue-100 text-blue-700",
  ACTIVE: "bg-emerald-100 text-emerald-700",
  PAST_DUE: "bg-amber-100 text-amber-700",
  SUSPENDED: "bg-red-100 text-red-700",
  CANCELLED: "bg-slate-200 text-slate-600",
};

function SubRow({ s, onChanged }: { s: any; onChanged: () => void }) {
  const [payOpen, setPayOpen] = useState(false);
  const [method, setMethod] = useState("BKASH");
  const [ref, setRef] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  async function call(url: string, verb: string, body?: any) {
    setBusy(true);
    setMsg("");
    try {
      const res = await fetch(url, {
        method: verb,
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: body ? JSON.stringify(body) : undefined,
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) setMsg(d.error || d.message || "Failed");
      else {
        setPayOpen(false);
        setRef("");
        onChanged();
      }
    } finally {
      setBusy(false);
    }
  }

  const inv = s.openInvoice;
  const btn = "rounded-2xl px-3 py-1.5 text-sm font-semibold disabled:opacity-50";

  return (
    <div className={`${card} p-4`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-semibold text-slate-900">{s.hospitalName}</p>
          <p className="text-xs text-slate-500">
            {s.planName} · {s.billingCycle} · {money(s.price)} · period ends {dt(s.currentPeriodEnd)}
          </p>
        </div>
        <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${STATUS[s.status] || ""}`}>{s.status.replace("_", " ")}</span>
      </div>

      {inv ? (
        <div className="mt-3 rounded-2xl border border-amber-200 bg-amber-50 px-3 py-2">
          <p className="text-sm text-slate-800">
            <span className="font-semibold">{inv.number}</span> · {money(inv.amount)} · due {dt(inv.dueDate)}
          </p>
          <div className="mt-2 flex gap-2">
            <button disabled={busy} onClick={() => setPayOpen((v) => !v)} className={`${btn} bg-emerald-600 text-white`}>
              Mark paid
            </button>
            <button
              disabled={busy}
              onClick={() => confirm("Void this invoice?") && call(`/api/admin/platform-invoices/${inv.id}`, "PATCH", { action: "VOID" })}
              className={`${btn} bg-slate-200 text-slate-700`}
            >
              Void
            </button>
          </div>
          {payOpen && (
            <div className="mt-2 grid grid-cols-2 gap-2">
              <select value={method} onChange={(e) => setMethod(e.target.value)} className={input}>
                {["BKASH", "NAGAD", "BANK", "CASH", "OTHER"].map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
              <input value={ref} onChange={(e) => setRef(e.target.value)} placeholder="Txn / reference" className={input} />
              <button
                disabled={busy}
                onClick={() => call(`/api/admin/platform-invoices/${inv.id}`, "PATCH", { action: "PAY", method, reference: ref || undefined })}
                className={`${btn} col-span-2 bg-blue-600 text-white`}
              >
                {busy ? "Saving…" : "Confirm payment"}
              </button>
            </div>
          )}
        </div>
      ) : (
        <button
          disabled={busy}
          onClick={() => call(`/api/admin/hospital-subscriptions/${s.id}/invoice`, "POST")}
          className={`${btn} mt-3 bg-blue-600 text-white`}
        >
          {busy ? "Creating…" : "Generate invoice"}
        </button>
      )}
      {msg && <p className="mt-2 rounded-2xl bg-red-50 px-3 py-2 text-sm text-red-700">{msg}</p>}
    </div>
  );
}

export default function AdminSubscriptionsPage() {
  const [subs, setSubs] = useState<any[]>([]);
  const [missing, setMissing] = useState(0);
  const [filter, setFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/hospital-subscriptions", { credentials: "include" });
      const d = await res.json();
      if (!res.ok) {
        setError(d.error || d.message || "Could not load");
        return;
      }
      setError("");
      setSubs(d.subscriptions || []);
      setMissing(d.missing || 0);
    } catch {
      setError("Network error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function run(url: string, body: any, okText: (d: any) => string) {
    setBusy(true);
    setNote("");
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(body),
      });
      const d = await res.json().catch(() => ({}));
      setNote(res.ok ? okText(d) : d.error || d.message || "Failed");
      await load();
    } finally {
      setBusy(false);
    }
  }

  const shown = filter === "ALL" ? subs : subs.filter((s) => s.status === filter);

  return (
    <main className="mx-auto max-w-3xl px-4 py-6 pb-20">
      <Link href="/admin" className="text-sm font-semibold text-blue-700">
        ← Admin
      </Link>
      <div className="mt-2 flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-slate-900">Hospital subscriptions</h1>
        <Link href="/admin/plans" className="text-sm font-semibold text-blue-700">
          Plans
        </Link>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {missing > 0 && (
          <button
            disabled={busy}
            onClick={() => run("/api/admin/hospital-subscriptions", { action: "sync" }, (d) => `Created ${d.created} trial(s)`)}
            className="rounded-2xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
          >
            Sync hospitals ({missing})
          </button>
        )}
        <button
          disabled={busy}
          onClick={() => run("/api/admin/hospital-subscriptions/sweep", {}, (d) => `Suspended ${d.suspended}, past due ${d.pastDue}`)}
          className="rounded-2xl bg-slate-800 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
        >
          Run overdue check
        </button>
        <select value={filter} onChange={(e) => setFilter(e.target.value)} className="rounded-2xl border border-blue-200 bg-white px-3 py-2 text-sm text-slate-900">
          {["ALL", "TRIAL", "ACTIVE", "PAST_DUE", "SUSPENDED", "CANCELLED"].map((x) => (
            <option key={x} value={x}>
              {x.replace("_", " ")}
            </option>
          ))}
        </select>
      </div>

      {note && <p className="mt-3 rounded-2xl bg-blue-50 px-4 py-2 text-sm text-blue-800">{note}</p>}
      {error && <p className="mt-3 rounded-2xl bg-red-50 px-4 py-2 text-sm text-red-700">{error}</p>}
      {loading && <p className="mt-6 text-sm text-slate-600">Loading…</p>}
      {!loading && shown.length === 0 && !error && <p className="mt-6 text-sm text-slate-600">No subscriptions.</p>}

      <div className="mt-4 space-y-3">
        {shown.map((s) => (
          <SubRow key={s.id} s={s} onChanged={load} />
        ))}
      </div>
    </main>
  );
}
