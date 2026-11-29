"use client";
import { useEffect, useState } from "react";
import { Loader2, Phone } from "lucide-react";
import BackHeader from "@/components/BackHeader";
import { groupLabel } from "@/lib/bd-locations";
import { useRequireAuth } from "@/hooks/useRequireAuth";

type Tab = "open" | "all";

const REASON: Record<string, string> = {
  FAKE: "Fake / not real",
  SPAM: "Spam",
  WRONG_INFO: "Wrong info",
  ABUSE: "Abuse",
  OTHER: "Other",
};

const STATUS_STYLE: Record<string, string> = {
  OPEN: "bg-amber-100 text-amber-700",
  RESOLVED: "bg-emerald-100 text-emerald-700",
  DISMISSED: "bg-slate-100 text-slate-500",
};

export default function AdminBloodReportsPage() {
  useRequireAuth(["SUPER_ADMIN"]);
  const [tab, setTab] = useState<Tab>("open");
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [err, setErr] = useState("");
  const [reload, setReload] = useState(0);

  useEffect(() => {
    const ac = new AbortController();
    setLoading(true);
    setErr("");
    fetch(`/api/admin/blood/reports?status=${tab}`, { signal: ac.signal })
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || "Failed");
        setItems(d.reports || []);
      })
      .catch((e) => { if (e.name !== "AbortError") setErr(e.message); })
      .finally(() => { if (!ac.signal.aborted) setLoading(false); });
    return () => ac.abort();
  }, [tab, reload]);

  async function act(id: string, action: string, confirmMsg?: string) {
    if (confirmMsg && !confirm(confirmMsg)) return;
    setBusyId(id);
    setErr("");
    try {
      const r = await fetch(`/api/admin/blood/reports/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      if (r.ok) setReload((n) => n + 1);
      else setErr((await r.json().catch(() => ({}))).error || "Failed");
    } finally {
      setBusyId("");
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      <BackHeader title="Blood Reports" />
      <div className="max-w-2xl mx-auto px-4 pt-4">
        <div className="flex gap-2 bg-slate-200/60 p-1 rounded-2xl mb-4">
          {(["open", "all"] as Tab[]).map((t) => (
            <button key={t} onClick={() => setTab(t)}
              className={`flex-1 py-2 rounded-xl text-sm font-bold capitalize ${tab === t ? "bg-white shadow text-slate-900" : "text-slate-500"}`}>{t}</button>
          ))}
        </div>

        {err && <p className="text-sm text-red-600 mb-3">{err}</p>}

        {loading ? (
          <div className="flex justify-center py-12 text-slate-400"><Loader2 className="animate-spin" /></div>
        ) : items.length === 0 ? (
          <p className="text-center text-slate-500 py-12">No reports here.</p>
        ) : (
          <div className="space-y-3">
            {items.map((r) => {
              const t = r.target;
              const isOpen = r.status === "OPEN";
              return (
                <div key={r.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[11px] font-bold px-2 py-1 rounded-full bg-red-50 text-red-600">{REASON[r.reason] || r.reason}</span>
                    <span className="text-[11px] font-bold px-2 py-1 rounded-full bg-slate-100 text-slate-600">{r.targetType === "REQUEST" ? "Request" : "Donor"}</span>
                    <span className={`text-[11px] font-bold px-2 py-1 rounded-full ${STATUS_STYLE[r.status] || "bg-slate-100"}`}>{r.status}</span>
                    {r.openCount > 1 && <span className="text-[11px] font-bold px-2 py-1 rounded-full bg-red-600 text-white">{r.openCount} open reports</span>}
                  </div>
                  {r.note && <p className="text-sm text-slate-700 mt-2">&ldquo;{r.note}&rdquo;</p>}
                  <p className="text-[11px] text-slate-400 mt-1">{new Date(r.createdAt).toLocaleString()}</p>

                  <div className="mt-3 rounded-xl bg-slate-50 p-3 text-sm">
                    {!t ? (
                      <p className="text-slate-400">Target no longer exists.</p>
                    ) : r.targetType === "REQUEST" ? (
                      <>
                        <p className="font-bold text-slate-900">{groupLabel(t.bloodGroup)} · {t.hospital}</p>
                        <p className="text-slate-500">{t.district} · {t.status}</p>
                        <p className="text-xs text-slate-500 mt-1">By {t.requester?.name || "Unknown"} {t.requester?.phone ? `(${t.requester.phone})` : ""}</p>
                        <a href={`tel:${t.contactPhone}`} className="text-emerald-700 font-semibold inline-flex items-center gap-1 mt-1"><Phone size={13} />{t.contactPhone}</a>
                        {t.note && <p className="text-slate-600 mt-1">{t.note}</p>}
                      </>
                    ) : (
                      <>
                        <p className="font-bold text-slate-900">{t.user?.name || "Donor"} · {groupLabel(t.bloodGroup)}</p>
                        <p className="text-slate-500">{t.district} · {t.isAvailable ? "Available" : "Paused"}{t.verified ? " · Verified" : ""}</p>
                        {t.user?.phone && <a href={`tel:${t.user.phone}`} className="text-emerald-700 font-semibold inline-flex items-center gap-1 mt-1"><Phone size={13} />{t.user.phone}</a>}
                      </>
                    )}
                  </div>

                  {isOpen && (
                    <div className="grid grid-cols-2 gap-2 mt-3">
                      <button disabled={busyId === r.id} onClick={() => act(r.id, "DISMISS")} className="py-2.5 rounded-xl text-sm font-bold bg-slate-100 text-slate-700 disabled:opacity-60">Dismiss</button>
                      <button disabled={busyId === r.id} onClick={() => act(r.id, "RESOLVE")} className="py-2.5 rounded-xl text-sm font-bold bg-emerald-600 text-white disabled:opacity-60">Resolved</button>
                      {r.targetType === "REQUEST" && t && (
                        <button disabled={busyId === r.id} onClick={() => act(r.id, "CANCEL_REQUEST", "Cancel this request and notify the requester?")} className="col-span-2 py-2.5 rounded-xl text-sm font-bold bg-red-600 text-white disabled:opacity-60">Cancel request</button>
                      )}
                      {r.targetType === "DONOR" && t && (
                        <button disabled={busyId === r.id} onClick={() => act(r.id, "PAUSE_DONOR", "Pause this donor from search?")} className="col-span-2 py-2.5 rounded-xl text-sm font-bold bg-red-600 text-white disabled:opacity-60">Pause donor</button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
