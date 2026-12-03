"use client";
import { useEffect, useState, useCallback } from "react";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { ui } from "@/lib/diagnostic/ui";
import { fileSrc } from "@/lib/diagnostic/fileUrl";
import { Loader2, BadgeCheck, Check } from "lucide-react";

const J = { credentials: "include" as const, headers: { "Content-Type": "application/json" } };
const today = () => new Date(Date.now() + 6 * 3600000).toISOString().slice(0, 10);
const get = (u: string) => fetch(u, { credentials: "include" }).then((r) => r.json()).catch(() => ({}));

export default function MyHrPage() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_STAFF", "DIAGNOSTIC_OWNER"]);
  const [assets, setAssets] = useState<any[]>([]);
  const [items, setItems] = useState<any[]>([]);
  const [trs, setTrs] = useState<any[]>([]);
  const [aps, setAps] = useState<any[]>([]);
  const [cm, setCm] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    const [a, o, t, p] = await Promise.all([
      get("/api/diagnostic/hr/assets?mine=1"), get("/api/diagnostic/hr/onboarding?mine=1"),
      get("/api/diagnostic/hr/training?mine=1"), get("/api/diagnostic/hr/appraisal?mine=1"),
    ]);
    setAssets((a.assignments || []).filter((x: any) => !x.returnedAt));
    setItems(o.items || []); setTrs(t.trainings || []); setAps(p.appraisals || []);
  }, []);
  useEffect(() => { if (user) load(); }, [user, load]);

  async function tick(x: any) {
    await fetch("/api/diagnostic/hr/onboarding/" + x.id, { ...J, method: "PATCH", body: JSON.stringify({ done: !x.done }) });
    load();
  }
  async function ack(id: string) {
    setMsg("");
    const r = await fetch("/api/diagnostic/hr/appraisal", { ...J, method: "POST", body: JSON.stringify({ action: "ACK", id, comment: cm[id] || undefined }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return setMsg(j.message || "Hoyni");
    load();
  }

  if (loading || !user) return <div className="p-10 flex justify-center"><Loader2 className="animate-spin" /></div>;
  const open = items.filter((x) => !x.done).length;

  return (
    <div className="max-w-3xl mx-auto p-4 space-y-4">
      <div className="rounded-3xl bg-gradient-to-r from-blue-600 to-teal-500 p-5 text-white">
        <div className="flex items-center gap-2 text-lg font-semibold"><BadgeCheck size={20} /> My HR</div>
        <div className="text-sm opacity-90">Amar asset, checklist, training ar appraisal</div>
      </div>
      {msg && <div className={ui.card + " text-sm text-rose-600"}>{msg}</div>}

      {aps.filter((x) => x.status === "SUBMITTED").length > 0 && <div className="rounded-2xl bg-amber-50 text-amber-800 text-sm p-3">Apnar appraisal acknowledge-er opekkhay</div>}

      <div className={ui.card + " space-y-2"}>
        <div className="font-semibold text-sm">Amar checklist {items.length > 0 && <span className="text-xs text-slate-400">({open} baki)</span>}</div>
        {items.length === 0 && <div className="text-sm text-slate-500">Kono item nai</div>}
        {items.map((x) => (
          <div key={x.id} className="flex items-center gap-3">
            <button onClick={() => tick(x)} className={"h-6 w-6 rounded-full border flex items-center justify-center shrink-0 " + (x.done ? "bg-emerald-500 border-emerald-500 text-white" : "border-slate-300")}>{x.done && <Check size={14} />}</button>
            <div className="min-w-0">
              <div className={"text-sm " + (x.done ? "line-through text-slate-400" : "")}>{x.title}</div>
              <div className="text-xs text-slate-400">{x.dueDate ? "due " + x.dueDate : ""}{!x.done && x.dueDate && x.dueDate < today() ? " · OVERDUE" : ""}</div>
            </div>
          </div>
        ))}
      </div>

      <div className={ui.card + " space-y-2"}>
        <div className="font-semibold text-sm">Amar kache ja ache</div>
        {assets.length === 0 && <div className="text-sm text-slate-500">Kono asset nai</div>}
        {assets.map((x) => (
          <div key={x.id} className="text-sm">{x.asset?.name} <span className="text-xs text-slate-400">{x.asset?.code} · {x.assignedAt} theke</span></div>
        ))}
      </div>

      <div className={ui.card + " space-y-2"}>
        <div className="font-semibold text-sm">Training &amp; certificate</div>
        {trs.length === 0 && <div className="text-sm text-slate-500">Kono record nai</div>}
        {trs.map((t) => (
          <div key={t.id} className="text-sm">
            {t.title} <span className="text-xs text-slate-400">{t.date}{t.expiresOn ? " · expiry " + t.expiresOn : ""}</span>
            {t.certificateUrl && <a className="ml-2 text-xs text-blue-700 underline" href={fileSrc(t.certificateUrl)} target="_blank" rel="noreferrer">Certificate</a>}
          </div>
        ))}
      </div>

      <div className="space-y-2">
        <div className="font-semibold text-sm px-1">Appraisal</div>
        {aps.length === 0 && <div className={ui.card + " text-sm text-slate-500"}>Ekhono kono appraisal nai</div>}
        {aps.map((x) => (
          <div key={x.id} className={ui.card + " space-y-2"}>
            <div className="flex justify-between"><div className="font-semibold text-sm">{x.cycle?.name}</div><div className="text-sm">Score <b>{x.score != null ? Number(x.score).toFixed(2) : "-"}</b>/5</div></div>
            {x.strengths && <div className="text-sm"><b>Strengths:</b> {x.strengths}</div>}
            {x.improvements && <div className="text-sm"><b>Improve:</b> {x.improvements}</div>}
            {x.goals && <div className="text-sm"><b>Goals:</b> {x.goals}</div>}
            {x.status === "SUBMITTED" ? (
              <>
                <input className={ui.field} placeholder="Apnar comment (optional)" value={cm[x.id] || ""} onChange={(e) => setCm({ ...cm, [x.id]: e.target.value })} />
                <button className={ui.btn} onClick={() => ack(x.id)}>Acknowledge</button>
              </>
            ) : <div className="text-xs text-emerald-700">Acknowledged{x.staffComment ? ": " + x.staffComment : ""}</div>}
          </div>
        ))}
      </div>
    </div>
  );
}
