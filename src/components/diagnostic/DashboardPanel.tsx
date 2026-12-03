"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import FinanceCard from "@/components/diagnostic/FinanceCard";

const money = (n: number) => "৳" + Math.round(n || 0).toLocaleString("en-BD");

export default function DashboardPanel() {
  const [d, setD] = useState<any>(null);

  useEffect(() => {
    fetch("/api/diagnostic/dashboard", { credentials: "include" })
      .then((r) => r.json())
      .then((j) => { if (j.success) setD(j); })
      .catch(() => {});
  }, []);

  if (!d) return null;
  const m = d.money;
  const max = m ? Math.max(1, ...m.trend.map((x: any) => Math.max(0, x.v))) : 1;
  const tiles = [
    { label: "Ajker order", value: d.ordersToday, href: "/diagnostic/orders" },
    { label: "Report baki", value: d.lab.pending, href: "/diagnostic/lab" },
    { label: "Pending booking", value: d.bookings.pending, href: "/diagnostic/bookings" },
    { label: "Ajker booking", value: d.bookings.today, href: "/diagnostic/bookings" },
  ];

  return (
    <div className="space-y-3">
      {m && (
        <div className="rounded-3xl bg-gradient-to-r from-blue-600 to-teal-500 p-5 text-white">
          <div className="text-xs opacity-90">Ajker collection ({d.date})</div>
          <div className="text-3xl font-black">{money(m.collectionToday)}</div>
          <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
            <div className="rounded-2xl bg-white/15 p-2"><div className="opacity-80">Billed</div><div className="font-bold">{money(m.billedToday)}</div></div>
            <div className="rounded-2xl bg-white/15 p-2"><div className="opacity-80">Total due</div><div className="font-bold">{money(m.dueTotal)}</div></div>
            <div className="rounded-2xl bg-white/15 p-2">
              <div className="opacity-80">{m.expenseToday == null ? "Refund" : "Net"}</div>
              <div className="font-bold">{money(m.expenseToday == null ? m.refundsToday : m.netToday)}</div>
            </div>
          </div>
          {m.expenseToday != null && <div className="mt-2 text-[11px] opacity-90">Khoroch {money(m.expenseToday)} · Refund {money(m.refundsToday)}</div>}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {tiles.map((t) => (
          <Link key={t.label} href={t.href} className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
            <div className="text-2xl font-bold text-slate-900">{t.value}</div>
            <div className="text-xs text-slate-500">{t.label}</div>
          </Link>
        ))}
      </div>

      {m && (
        <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
          <div className="mb-3 flex items-center justify-between">
            <div className="text-sm font-semibold text-slate-800">Last 7 din collection</div>
            <Link href="/diagnostic/accounts" className="text-xs text-blue-700 underline">Accounts</Link>
          </div>
          <div className="flex h-28 items-end gap-2">
            {m.trend.map((x: any) => (
              <div key={x.d} className="flex flex-1 flex-col items-center gap-1">
                <div className="w-full rounded-t-lg bg-gradient-to-t from-blue-600 to-teal-400" style={{ height: Math.max(3, (Math.max(0, x.v) / max) * 100) + "%" }} title={money(x.v)} />
                <div className="text-[10px] text-slate-400">{x.d.slice(8)}</div>
              </div>
            ))}
          </div>
          {Object.keys(m.methods).length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {Object.entries(m.methods).map(([k, v]: any) => <span key={k} className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600">{k}: {money(v)}</span>)}
            </div>
          )}
        </div>
      )}

      <FinanceCard />
      <Link href="/diagnostic/inventory" className={"block rounded-2xl border p-4 text-sm shadow-sm " + (d.inventory && (d.inventory.out > 0 || d.inventory.low > 0 || d.inventory.expiring > 0) ? "border-amber-200 bg-amber-50 text-amber-800" : "border-slate-100 bg-white text-slate-600")}>
        {d.inventory && (d.inventory.out > 0 || d.inventory.low > 0 || d.inventory.expiring > 0)
          ? <>Inventory: <b>{d.inventory.out}</b> ta shesh, <b>{d.inventory.low}</b> ta kom, <b>{d.inventory.expiring}</b> ta 30 din-er moddhe expire hobe</>
          : <>Inventory: shob thik ache. Dekhun</>}
      </Link>

      {Object.keys(d.lab.byStatus).length > 0 && (
        <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
          <div className="mb-2 text-sm font-semibold text-slate-800">Lab pipeline (porer 14 din)</div>
          <div className="flex flex-wrap gap-2">
            {Object.entries(d.lab.byStatus).map(([k, v]: any) => <span key={k} className="rounded-full bg-sky-50 px-3 py-1 text-xs text-sky-700">{k}: <b>{v}</b></span>)}
          </div>
        </div>
      )}
    </div>
  );
}
