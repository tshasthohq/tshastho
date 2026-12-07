"use client";
import { useCallback, useEffect, useState } from "react";
import { useRequireAuth } from "@/hooks/useRequireAuth";

export default function AnalyzerInboxPage() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER"]);
  const [status, setStatus] = useState("RECEIVED");
  const [rows, setRows] = useState<any[]>([]);
  const load = useCallback(async () => {
    const j = await fetch(`/api/diagnostic/analyzers/inbox?status=${status}`).then((r) => r.json()).catch(() => ({}));
    if (j.success) setRows(j.rows);
  }, [status]);
  useEffect(() => { if (user) load(); }, [user, load]);
  if (loading || !user) return null;
  const act = async (id: string, action: string) => {
    await fetch(`/api/diagnostic/analyzers/inbox?id=${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action }) });
    load();
  };
  return (
    <div className="mx-auto max-w-4xl space-y-4 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-gradient-to-r from-blue-600 to-teal-500 p-5 text-white shadow">
        <h1 className="text-xl font-bold">Analyzer Result Inbox</h1>
        <div className="flex gap-1">
          {["RECEIVED", "IGNORED", "ERROR", "ALL"].map((s) => <button key={s} onClick={() => setStatus(s)} className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${status === s ? "bg-white text-blue-700" : "bg-white/20"}`}>{s}</button>)}
        </div>
      </div>
      {rows.length === 0 && <div className="rounded-2xl border border-dashed p-8 text-center text-sm text-slate-500">Inbox faka</div>}
      {rows.map((m) => (
        <div key={m.id} className="rounded-2xl border bg-white p-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="font-semibold">Sample: {m.sampleId || "—"} {m.order ? <span className="text-teal-700">→ #{m.order.orderNo} {m.order.patient}</span> : <span className="text-rose-600">(order paoa jayni)</span>}</div>
              <div className="text-xs text-slate-500">{m.analyzer} · {new Date(m.receivedAt).toLocaleString("en-GB")} · {m.status}{m.error ? ` · ${m.error}` : ""}</div>
            </div>
            <div className="flex gap-2 text-xs">
              {m.status === "RECEIVED" && <button onClick={() => act(m.id, "IGNORE")} className="rounded-lg bg-slate-100 px-3 py-1.5">Ignore</button>}
              {m.status === "IGNORED" && <button onClick={() => act(m.id, "RESTORE")} className="rounded-lg bg-slate-100 px-3 py-1.5">Restore</button>}
            </div>
          </div>
          <div className="mt-2 grid gap-1 md:grid-cols-2">
            {m.results.map((r: any, i: number) => (
              <div key={i} className="flex justify-between rounded-lg bg-slate-50 px-2 py-1 text-xs">
                <span>{r.code}{r.rowName ? <span className="text-teal-700"> → {r.rowName}</span> : <span className="text-amber-600"> (unmapped)</span>}</span>
                <b>{r.value} {r.unit || ""} {r.flag || ""}</b>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
