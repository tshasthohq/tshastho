"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { ui } from "@/lib/diagnostic/ui";
import { ArrowLeft } from "lucide-react";

const ST: Record<string, [string, string]> = {
  PENDING_TARGET: ["Sathir uttor baki", "bg-amber-100 text-amber-700"],
  PENDING_MANAGER: ["Approval lagbe", "bg-blue-100 text-blue-700"],
  APPROVED: ["Approved", "bg-emerald-100 text-emerald-700"],
  REJECTED: ["Reject", "bg-red-100 text-red-700"],
  CANCELLED: ["Cancel", "bg-slate-100 text-slate-500"],
};

export default function SwapApprovals() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER", "DIAGNOSTIC_STAFF"]);
  const [rows, setRows] = useState<any[]>([]);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    const r = await fetch("/api/diagnostic/hr/swaps", { credentials: "include" });
    const j = await r.json();
    if (r.ok) setRows(j.rows); else setMsg(j.message || "Hoyni");
  }, []);
  useEffect(() => { if (user) load(); }, [user, load]);

  async function act(id: string, action: string) {
    const note = action === "REJECT" ? window.prompt("Reject-er karon (optional)") || undefined : undefined;
    setBusy(true); setMsg("");
    try {
      const r = await fetch("/api/diagnostic/hr/swaps", { method: "PATCH", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, action, note }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.message || "Hoyni");
      setMsg(action === "APPROVE" ? "Approved, roster update hoyeche" : "Reject hoyeche"); await load();
    } catch (e: any) { setMsg(e.message); } finally { setBusy(false); }
  }
  if (loading || !user) return <div className="p-8 text-center text-slate-500">Loading...</div>;
  const pending = rows.filter((r) => r.status === "PENDING_MANAGER");
  const rest = rows.filter((r) => r.status !== "PENDING_MANAGER");
  const Card = ({ r }: { r: any }) => {
    const [label, cls] = ST[r.status] || [r.status, "bg-slate-100"];
    return (
      <div className={ui.card + " space-y-2"}>
        <div className="flex items-center justify-between"><div className="font-bold">{r.type === "SWAP" ? "Swap" : "Cover"} · {r.date}</div><span className={ui.pill + " " + cls}>{label}</span></div>
        <div className="text-sm text-slate-600">{r.requesterName} → {r.targetName}{r.reason ? ` · ${r.reason}` : ""}</div>
        {r.status === "PENDING_MANAGER" && (
          <div className="grid grid-cols-2 gap-2">
            <button disabled={busy} onClick={() => act(r.id, "APPROVE")} className={ui.btn}>Approve</button>
            <button disabled={busy} onClick={() => act(r.id, "REJECT")} className={ui.btnGhost}>Reject</button>
          </div>
        )}
      </div>
    );
  };
  return (
    <div className="mx-auto max-w-2xl space-y-3 p-4">
      <Link href="/diagnostic/hr" className="flex items-center gap-1 text-sm font-semibold text-blue-600"><ArrowLeft size={14} /> Staff HR</Link>
      <div className="text-xl font-black">Shift swap approval</div>
      {msg && <div className="rounded-xl bg-blue-50 p-3 text-sm font-semibold text-blue-700">{msg}</div>}
      {pending.map((r) => <Card key={r.id} r={r} />)}
      {pending.length === 0 && <div className={ui.card + " text-center text-slate-400"}>Kono approval pending nai</div>}
      {rest.length > 0 && <div className="pt-2 text-sm font-bold text-slate-500">Ager request</div>}
      {rest.map((r) => <Card key={r.id} r={r} />)}
    </div>
  );
}
