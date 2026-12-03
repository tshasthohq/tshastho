"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Loader2, MapPin, Phone, Clock, Home, Search, FlaskConical } from "lucide-react";

export default function DiagnosticsPage() {
  const [list, setList] = useState<any[] | null>(null);
  const [q, setQ] = useState("");
  useEffect(() => {
    fetch("/api/diagnostics").then((r) => r.json()).then((d) => setList(d.centers || [])).catch(() => setList([]));
  }, []);
  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!list) return [];
    if (!s) return list;
    return list.filter((c) => [c.centerName, c.area, c.city, c.address].filter(Boolean).join(" ").toLowerCase().includes(s));
  }, [list, q]);

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="bg-gradient-to-r from-blue-600 to-teal-500 px-4 py-10 text-white">
        <div className="mx-auto max-w-3xl">
          <h1 className="text-2xl font-black">Diagnostic Centers</h1>
          <p className="mt-1 text-sm opacity-90">Test ba package bachai kore ghore boshe booking korun</p>
          <div className="mt-4 flex items-center gap-2 rounded-2xl bg-white px-3 py-2 text-slate-800">
            <Search size={16} className="text-slate-400" />
            <input className="w-full bg-transparent text-sm outline-none" placeholder="Center, area ba city khujun..." value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
        </div>
      </div>
      <div className="mx-auto max-w-3xl space-y-3 p-4">
        {list === null && <div className="flex justify-center p-10"><Loader2 className="animate-spin" /></div>}
        {list && shown.length === 0 && <div className="rounded-3xl bg-white p-6 text-center text-sm text-slate-500">Kono center paowa jayni</div>}
        {shown.map((c) => (
          <Link key={c.id} href={"/diagnostics/" + c.id} className="block rounded-3xl bg-white p-4 shadow-sm ring-1 ring-slate-100 transition hover:shadow-md">
            <div className="flex items-start gap-3">
              {c.logo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={c.logo} alt="" className="h-14 w-14 rounded-2xl object-contain" />
              ) : (
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-teal-500 text-xl font-black text-white">{(c.centerName || "D")[0].toUpperCase()}</div>
              )}
              <div className="min-w-0 flex-1">
                <div className="font-bold text-slate-900">{c.centerName}</div>
                {c.tagline && <div className="text-xs italic text-teal-700">{c.tagline}</div>}
                <div className="mt-1 flex items-center gap-1 text-xs text-slate-500"><MapPin size={12} /> {[c.address, c.area, c.city].filter(Boolean).join(", ")}</div>
                <div className="mt-2 flex flex-wrap gap-2 text-[11px]">
                  <span className={"rounded-full px-2 py-0.5 " + (c.isOpen ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700")}>{c.isOpen ? "Open" : "Closed"}</span>
                  {c.openTime && c.closeTime && <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-slate-600"><Clock size={10} /> {c.openTime} - {c.closeTime}</span>}
                  {c.homeCollection && <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2 py-0.5 text-teal-700"><Home size={10} /> Home collection</span>}
                  <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 text-blue-700"><FlaskConical size={10} /> {c._count?.tests || 0} tests</span>
                </div>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
