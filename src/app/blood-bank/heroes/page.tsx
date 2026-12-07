"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import BackHeader from "@/components/BackHeader";

const gl = (g: string) => (g || "").replace("_POS", "+").replace("_NEG", "-");

export default function HeroesPage() {
  const [list, setList] = useState<any[] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    fetch("/api/blood/heroes")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("load"))))
      .then((d) => setList(Array.isArray(d.heroes) ? d.heroes : []))
      .catch(() => setFailed(true));
  }, []);
  return (
    <div className="min-h-screen bg-slate-50 p-4 pb-24">
      <BackHeader title="Hall of Heroes" className="-mx-4 -mt-4 mb-4" />
      <div className="max-w-md mx-auto">
        <p className="text-sm text-slate-600">Donors who chose to be recognised. Only first name, blood group and district are shown.</p>
        {failed && <p className="text-sm text-red-600 mt-4">Could not load. Please try again.</p>}
        {!list && !failed && <Loader2 className="animate-spin text-red-600 mx-auto mt-8" />}
        {list && list.length === 0 && <p className="text-sm text-slate-500 mt-6 text-center">No heroes yet. Be the first!</p>}
        <div className="mt-4 space-y-3">
          {(list || []).map((h, i) => (
            <div key={h.id} className="bg-white rounded-2xl border border-slate-100 p-4 flex items-center gap-4">
              <div className="w-10 h-10 rounded-full bg-amber-50 text-amber-700 font-extrabold flex items-center justify-center">{i + 1}</div>
              <div className="flex-1 min-w-0">
                <p className="font-bold text-slate-900 truncate">{h.name} <span className="text-red-600">{gl(h.bloodGroup)}</span></p>
                <p className="text-xs text-slate-500">{h.district}</p>
              </div>
              <div className="text-right"><p className="text-xl font-extrabold text-slate-900">{h.count}</p><p className="text-[10px] text-slate-400 uppercase">verified</p></div>
            </div>
          ))}
        </div>
        <Link href="/blood-bank/donate" className="block bg-red-600 text-white font-bold py-3 rounded-xl mt-6 text-center">Become a donor</Link>
      </div>
    </div>
  );
}
