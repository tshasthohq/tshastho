"use client";
import Link from "next/link";
import { ArrowRight, Clock, MapPin, Phone } from "lucide-react";
import { GROUPS } from "@/lib/bd-locations";
import { ago, hoursText, joinAddr } from "@/lib/blood-bank-ui";

const TILE: Record<string, string> = {
  AVAILABLE: "bg-emerald-50 text-emerald-700",
  LOW: "bg-amber-50 text-amber-700",
  OUT: "bg-slate-50 text-slate-400",
};

type Props = { bank: any; group: string; tr: (k: string, fb: string) => string; single?: boolean };

export default function BankCard({ bank: b, group, tr, single }: Props) {
  const href = `/blood-bank/banks/${b.id}`;
  const have = GROUPS.filter((g) => b.stock?.[g.v] && b.stock[g.v] !== "OUT");
  const picked = GROUPS.find((g) => g.v === group);
  const st: string = picked ? b.stock?.[picked.v] || "OUT" : "";
  const word: Record<string, string> = { AVAILABLE: tr("bb.inStock", "In stock"), LOW: tr("bb.low", "Low"), OUT: tr("bb.none", "None") };
  // stock kokhono update na hole "None" na bole "not updated" bola
  const status = !b.stockUpdatedAt
    ? { t: tr("bb.noStock", "Stock not updated"), c: "bg-slate-100 text-slate-500" }
    : picked
      ? { t: `${picked.l}: ${word[st]}`, c: st === "AVAILABLE" ? "bg-emerald-100 text-emerald-700" : st === "LOW" ? "bg-amber-100 text-amber-700" : "bg-red-50 text-red-600" }
      : have.length
        ? { t: `${have.length}/8 ${tr("bb.groupsIn", "groups in stock")}`, c: "bg-emerald-100 text-emerald-700" }
        : { t: tr("bb.outAll", "Out of stock"), c: "bg-red-50 text-red-600" };
  const stale = b.stockUpdatedAt && Date.now() - new Date(b.stockUpdatedAt).getTime() > 86400000;

  return (
    <article className={`snap-start shrink-0 ${single ? "w-full" : "w-64"} md:w-auto min-w-0 flex flex-col bg-white border border-slate-100 rounded-2xl shadow-sm p-2.5 hover:border-blue-200 hover:shadow-md transition`}>
      <Link href={href} className="block">
        <div className="relative h-28 rounded-xl bg-gradient-to-b from-sky-50 to-blue-100/70 flex items-end justify-center pb-1">
          <img src="/images/blood/bank.webp" alt="" className="w-24 h-24 object-contain mix-blend-multiply" />
          <span className={`absolute top-1.5 left-1.5 inline-flex items-center gap-1 max-w-[calc(100%-12px)] text-[10px] font-bold px-2 py-0.5 rounded-full bg-white shadow-sm ${b.isOpen ? "text-emerald-700" : "text-slate-500"}`}>
            <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${b.isOpen ? "bg-emerald-500" : "bg-slate-400"}`} />
            <span className="truncate">{b.isOpen ? hoursText(b) : tr("bb.closed", "Closed now")}</span>
          </span>
        </div>
        <h3 className="mt-2 font-extrabold text-sm leading-snug text-blue-950 text-center line-clamp-2">{b.name}</h3>
      </Link>
      <p className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-500 min-w-0"><MapPin size={13} className="text-blue-600 shrink-0" /><span className="truncate">{joinAddr(b.area, b.district)}</span></p>
      {b.phone && <a href={`tel:${b.phone}`} className="mt-1 flex items-center gap-1.5 text-xs text-slate-500"><Phone size={13} className="text-blue-600 shrink-0" />{b.phone}</a>}
      <div className="grid grid-cols-4 gap-1 mt-2">
        {GROUPS.map((g) => (
          <div key={g.v} className={`rounded-lg py-1 text-center leading-tight ${TILE[b.stock?.[g.v] || "OUT"]} ${group === g.v ? "ring-2 ring-red-500" : ""}`}>
            <p className="text-[11px] font-extrabold">{g.l}</p>
            <p className="text-[9px] font-bold">{b.units?.[g.v] ? b.units[g.v] : "–"}</p>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-1 mt-2 mb-2.5">
        <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${status.c}`}>{status.t}</span>
        {b.stockUpdatedAt && <span title={tr("bb.updated", "Updated")} className={`inline-flex items-center gap-1 text-[10px] font-semibold ${stale ? "text-amber-600" : "text-slate-400"}`}><Clock size={11} />{ago(b.stockUpdatedAt)}</span>}
      </div>
      <div className={`grid gap-1.5 mt-auto ${b.phone ? "grid-cols-2" : "grid-cols-1"}`}>
        <Link href={href} className="flex items-center justify-center gap-1 whitespace-nowrap border border-blue-200 text-blue-700 font-bold text-xs py-2 rounded-full hover:bg-blue-50">{tr("bb.details", "Details")}<ArrowRight size={12} /></Link>
        {b.phone && <a href={`tel:${b.phone}`} className="flex items-center justify-center gap-1 whitespace-nowrap bg-blue-600 text-white font-bold text-xs py-2 rounded-full hover:bg-blue-700">{tr("bb.call", "Call")}<Phone size={12} /></a>}
      </div>
    </article>
  );
}
