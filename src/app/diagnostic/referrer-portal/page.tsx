"use client";
import { useEffect, useState } from "react";
import { useRequireAuth } from "@/hooks/useRequireAuth";

const wa = (p: string) => { let x = (p || "").replace(/\D/g, ""); if (x.startsWith("0")) x = "88" + x; return x; };

export default function ReferrerPortalAdmin() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER"]);
  const [rows, setRows] = useState<any[]>([]);
  const [q, setQ] = useState("");
  const [msg, setMsg] = useState("");

  async function load() {
    const j = await fetch("/api/diagnostic/referrer-portal", { credentials: "include" }).then((r) => r.json()).catch(() => ({}));
    setRows(j.rows || []);
  }
  useEffect(() => { if (user) load(); }, [user]);

  async function act(id: string, action: "generate" | "revoke") {
    if (action === "revoke" && !window.confirm("Link bondho korben? Purono link r kaj korbe na.")) return;
    const r = await fetch("/api/diagnostic/referrer-portal", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ referrerId: id, action }) });
    setMsg(r.ok ? "✅ Hoyeche" : "❌ Hoyni"); load();
  }
  const link = (t: string) => `${window.location.origin}/ref/${t}`;
  const text = (r: any) => `Assalamu alaikum ${r.name}, apnar referral o commission dekhar link: ${link(r.portalToken)}`;
  const list = rows.filter((r) => !q || r.name.toLowerCase().includes(q.toLowerCase()) || (r.phone || "").includes(q));

  if (loading || !user) return <p className="p-6 text-slate-500">Loading...</p>;
  return (
    <div className="mx-auto max-w-3xl space-y-3 p-4">
      <div className="rounded-3xl bg-gradient-to-r from-blue-600 to-teal-500 p-5 text-white shadow">
        <h1 className="text-xl font-bold">Referrer Portal Link</h1>
        <p className="text-sm opacity-90">Doctor/agent-ke ekta private link dao: tader refer, report ready ki na, commission dekhte parbe. Patient-er result dekhabe na.</p>
      </div>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Naam / phone" className="w-full rounded-xl border px-3 py-2 text-sm" />
      {msg && <div className="text-sm">{msg}</div>}
      {list.map((r) => (
        <div key={r.id} className="space-y-1 rounded-2xl bg-white p-3 shadow">
          <div className="flex items-center justify-between"><div><b>{r.name}</b> <span className="text-xs text-slate-500">{r.type}{r.phone ? ` · ${r.phone}` : ""}</span></div>
            <span className={"rounded-full px-2 py-0.5 text-[10px] font-semibold " + (r.portalToken ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500")}>{r.portalToken ? "Link active" : "Link nai"}</span></div>
          <div className="flex flex-wrap gap-2 pt-1 text-xs">
            {!r.portalToken && <button className="rounded-full bg-teal-600 px-3 py-1 font-semibold text-white" onClick={() => act(r.id, "generate")}>Link toiri</button>}
            {r.portalToken && (
              <>
                <button className="rounded-full border px-3 py-1" onClick={() => { navigator.clipboard?.writeText(link(r.portalToken)).catch(() => {}); setMsg("✅ Link copy hoyeche"); }}>Copy</button>
                {r.phone && <button className="rounded-full border border-emerald-500 px-3 py-1 text-emerald-700" onClick={() => window.open(`https://wa.me/${wa(r.phone)}?text=${encodeURIComponent(text(r))}`, "_blank")}>WhatsApp</button>}
                <button className="rounded-full border px-3 py-1" onClick={() => act(r.id, "generate")}>Notun link (purono bondho)</button>
                <button className="rounded-full border border-rose-400 px-3 py-1 text-rose-600" onClick={() => act(r.id, "revoke")}>Bondho</button>
              </>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
