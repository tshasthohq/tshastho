"use client";
import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { ui } from "@/lib/diagnostic/ui";
import { ArrowLeft, Loader2, Wallet } from "lucide-react";

const J = { credentials: "include" as const, headers: { "Content-Type": "application/json" } };
const TABS = ["PENDING", "VERIFIED", "REJECTED", "ALL"];
const money = (n: number) => "৳" + Math.round(n).toLocaleString("en-US");

export default function OnlinePaymentsPage() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER", "DIAGNOSTIC_STAFF"]);
  const [tab, setTab] = useState("PENDING");
  const [rows, setRows] = useState<any[]>([]);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState("");

  const load = useCallback(async () => {
    const r = await fetch("/api/diagnostic/online-payments?status=" + tab, { credentials: "include" });
    const d = await r.json().catch(() => ({}));
    if (r.ok) setRows(d.rows || []); else setMsg(d.message || "Load hoyni");
  }, [tab]);
  useEffect(() => { if (user) load(); }, [user, load]);

  async function act(id: string, action: "VERIFY" | "REJECT") {
    let reason: string | undefined;
    if (action === "REJECT") {
      const t = window.prompt("Enter the rejection reason");
      if (!t || t.trim().length < 3) return;
      reason = t.trim();
    } else if (!window.confirm("Have you received the money in your account? Verifying will add the payment to the order.")) return;
    setBusy(id); setMsg("");
    const r = await fetch("/api/diagnostic/online-payments/" + id, { ...J, method: "POST", body: JSON.stringify({ action, reason }) });
    const d = await r.json().catch(() => ({}));
    setBusy("");
    setMsg(r.ok ? (action === "VERIFY" ? "Verified; payment added ✓" : "Rejected") : d.message || "Failed");
    load();
  }

  if (loading || !user) return <div className="p-10 flex justify-center"><Loader2 className="animate-spin" /></div>;
  return (
    <div className="max-w-2xl mx-auto p-4 space-y-4">
      <Link href="/diagnostic" className="inline-flex items-center gap-1 text-sm text-slate-500"><ArrowLeft size={14} /> Dashboard</Link>
      <div className="rounded-3xl bg-gradient-to-r from-blue-600 to-teal-500 p-5 text-white">
        <div className="flex items-center gap-2 text-lg font-semibold"><Wallet size={20} /> Online payments</div>
        <div className="text-sm opacity-90">Verify bKash / Nagad payments submitted from the patient portal</div>
      </div>
      {msg && <div className={ui.card + " text-sm"}>{msg}</div>}
      <div className="flex gap-2 overflow-x-auto">
        {TABS.map((t) => <button key={t} onClick={() => setTab(t)} className={tab === t ? ui.btn : ui.btnGhost}>{t[0] + t.slice(1).toLowerCase()}</button>)}
      </div>
      {rows.length === 0 && <div className={ui.card + " text-sm text-slate-500"}>No payments</div>}
      {rows.map((r) => (
        <div key={r.id} className={ui.card + " space-y-2"}>
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="font-semibold text-sm">{r.patientName} <span className="text-xs text-slate-400">{r.patientPhone}</span></div>
              <div className="text-xs text-slate-500">Memo {r.orderNo} · due {money(r.due)} / total {money(r.total)}</div>
            </div>
            <div className="text-right">
              <div className="text-lg font-black">{money(r.amount)}</div>
              <div className="text-xs font-semibold text-teal-700">{r.provider}</div>
            </div>
          </div>
          <div className="rounded-xl bg-slate-50 px-3 py-2 text-xs">TrxID: <b>{r.trxId}</b>{r.senderNo ? " · Sender: " + r.senderNo : ""} · {new Date(r.createdAt).toLocaleString("en-GB")}</div>
          {r.status === "PENDING" ? (
            <div className="flex gap-2">
              <button disabled={busy === r.id} className={ui.btn} onClick={() => act(r.id, "VERIFY")}>Verify</button>
              <button disabled={busy === r.id} className={ui.btnGhost} onClick={() => act(r.id, "REJECT")}>Reject</button>
            </div>
          ) : (
            <div className={"text-xs font-semibold " + (r.status === "VERIFIED" ? "text-emerald-700" : "text-rose-700")}>{r.status}{r.rejectReason ? " · " + r.rejectReason : ""}</div>
          )}
        </div>
      ))}
    </div>
  );
}
