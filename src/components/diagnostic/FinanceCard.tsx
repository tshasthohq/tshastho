"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { TrendingUp, TrendingDown } from "lucide-react";

const money = (v: number) => (v < 0 ? "-" : "") + "৳" + Math.round(Math.abs(v)).toLocaleString("en-US");

export default function FinanceCard() {
  const [d, setD] = useState<any>(null);
  useEffect(() => {
    const t = new Date(Date.now() + 6 * 3600000).toISOString().slice(0, 10);
    fetch(`/api/diagnostic/finance?from=${t.slice(0, 8)}01&to=${t}`, { credentials: "include" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => { if (j && j.success) setD(j); })
      .catch(() => {});
  }, []);
  if (!d) return null;
  const k = d.cur, p = d.prev;
  const pct = p.net ? ((k.net - p.net) / Math.abs(p.net)) * 100 : null;
  return (
    <Link href="/diagnostic/finance" className="block rounded-3xl bg-gradient-to-br from-teal-600 to-blue-700 p-4 text-white shadow-sm">
      <div className="flex items-center justify-between text-xs opacity-90"><span>Ei mash-er net profit</span><span>Finance Center →</span></div>
      <div className="mt-1 text-2xl font-black">{money(k.net)}</div>
      <div className="mt-1 flex flex-wrap gap-x-4 text-[11px] opacity-90">
        <span>Income {money(k.collection - k.refunds)}</span>
        <span>Expense {money(k.expense + k.commission)}</span>
        <span>Due {money(k.due)}</span>
      </div>
      {pct !== null && (
        <div className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold">
          {pct >= 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
          {Math.abs(pct).toFixed(1)}% ager same-length period theke
        </div>
      )}
    </Link>
  );
}
