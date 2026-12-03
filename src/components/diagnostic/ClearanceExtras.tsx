"use client";
import { useEffect, useState } from "react";

const money = (n: number) => "৳" + Math.round(n || 0).toLocaleString("en-BD");
const get = (u: string) => fetch(u, { credentials: "include" }).then((r) => r.json()).catch(() => ({}));

export default function ClearanceExtras({ staffId }: { staffId: string }) {
  const [g, setG] = useState<any>(null);
  const [assets, setAssets] = useState<any[] | null>(null);

  useEffect(() => {
    if (!staffId) return;
    get("/api/diagnostic/hr/gratuity").then((j) => setG((j.rows || []).find((r: any) => r.staffId === staffId) ? { ...j, row: j.rows.find((r: any) => r.staffId === staffId) } : { ...j, row: null }));
    get("/api/diagnostic/hr/assets?staffId=" + staffId).then((j) => setAssets((j.assignments || []).filter((a: any) => !a.returnedAt)));
  }, [staffId]);

  const row = g?.row;
  let gText = "-";
  let gNote = "";
  if (g) {
    if (!g.enabled) { gText = "Bondho"; gNote = "Policy-te gratuity off"; }
    else if (!row?.joinDate) { gText = "-"; gNote = "Profile-e join date nai"; }
    else if (row.eligible) { gText = money(row.amount); gNote = row.fullYears + " full bochor"; }
    else { gText = "Eligible na"; gNote = "Service " + Number(row.years).toFixed(1) + " bochor"; }
  }

  return (
    <div className="grid grid-cols-2 gap-2 text-sm">
      <div className="rounded-xl bg-emerald-50 p-3">
        <div className="text-xs text-slate-500">Gratuity (hisab)</div>
        <div className="font-black">{gText}</div>
        {gNote && <div className="text-[11px] text-slate-500">{gNote}</div>}
      </div>
      <div className={"rounded-xl p-3 " + (assets && assets.length ? "bg-rose-50" : "bg-slate-50")}>
        <div className="text-xs text-slate-500">Ferot baki asset</div>
        {assets === null ? <div className="text-slate-400">...</div>
          : assets.length === 0 ? <div className="font-black text-emerald-700">Shob ferot</div>
          : assets.map((a) => <div key={a.id} className="text-xs font-semibold text-rose-700">{a.asset?.name} <span className="text-slate-400">{a.asset?.code}</span></div>)}
      </div>
    </div>
  );
}
