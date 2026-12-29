"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Receipt, FlaskConical, CircleDollarSign, Coins, Hourglass, Tag, HandCoins,
  CheckCircle2, Clock3, ArrowRightLeft, Loader2,
} from "lucide-react";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import RangeBar, { rangeFor } from "@/components/diagnostic/dashboard/RangeBar";
import { PageHead, CARD } from "@/components/diagnostic/dashboard/PageKit";

const money = (v: any) => `৳${Math.round(Number(v) || 0).toLocaleString("en-IN")}`;
const num = (v: any) => (Number(v) || 0).toLocaleString("en-IN");
const when = (iso: string) => new Date(iso).toLocaleString("en-GB", {
  timeZone: "Asia/Dhaka", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit",
});
const STATUS_LABEL: Record<string, string> = {
  PENDING: "Sample baki", SAMPLE_COLLECTED: "Result baki", RESULT_ENTERED: "Verify baki",
  VERIFIED: "Verified / Done", APPROVED: "Approved / Done",
};

function Tile({ l, v, sub, ic: Ic, c, bg, href }: any) {
  const inner = (
    <>
      <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-lg min-[900px]:h-[52px] min-[900px]:w-[52px] ${c}`}><Ic size={23} /></span>
      <span className="min-w-0 flex-1">
        <span className="block text-[12px] font-bold leading-tight text-slate-600">{l}</span>
        <span className="block break-words text-[19px] font-black leading-tight text-slate-900 min-[900px]:text-[23px]">{v}</span>
        {sub && <span className="block text-[11px] leading-snug text-slate-500">{sub}</span>}
      </span>
    </>
  );
  const cls = `flex items-center gap-3 rounded-3xl border border-white bg-gradient-to-br ${bg} p-3.5 shadow-[0_10px_40px_-12px_rgba(15,23,42,.12)] min-[900px]:p-4`;
  return href ? <Link href={href} className={`${cls} transition hover:-translate-y-0.5`}>{inner}</Link> : <div className={cls}>{inner}</div>;
}

export default function TotalsPage({ kind }: { kind: "bill" | "test" }) {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER", "DIAGNOSTIC_STAFF", "SUPER_ADMIN"]);
  const sp = useSearchParams();
  const init: [string, string] = sp.get("from") && sp.get("to") ? [sp.get("from")!, sp.get("to")!] : rangeFor("today");
  const [[from, to], setRange] = useState<[string, string]>(init);
  const [preset, setPreset] = useState(sp.get("from") ? "custom" : "today");
  const [d, setD] = useState<any>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setBusy(true); setErr("");
    try {
      const r = await fetch(`/api/diagnostic/totals?from=${from}&to=${to}`, { credentials: "include", cache: "no-store" });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.success) throw new Error(j.message || "Load hoyni");
      setD(j);
    } catch (e: any) { setErr(e.message || "Load hoyni"); }
    setBusy(false);
  }, [from, to]);
  useEffect(() => { if (user) load(); }, [user, load]);

  const isBill = kind === "bill";
  const B = d?.bill, T = d?.test;
  const other = isBill
    ? { href: `/diagnostic/total-test?from=${from}&to=${to}`, label: "Total Test dekho" }
    : { href: `/diagnostic/total-bill?from=${from}&to=${to}`, label: "Total Bill dekho" };

  if (loading || !user) return <div className="flex justify-center p-10"><Loader2 className="animate-spin text-slate-400" /></div>;

  return (
    <div className="space-y-4 min-[900px]:space-y-5">
      <PageHead
        title={isBill ? "Total Bill" : "Total Test"}
        sub={d ? `${d.range.from} → ${d.range.to} · ${d.range.days} din · Asia/Dhaka · cancelled order bad` : "Hisab load hocche…"}
        icon={isBill ? Receipt : FlaskConical}
      >
        <Link href={other.href} className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-white px-4 py-2 text-[13px] font-black text-blue-800 shadow-lg transition hover:bg-blue-50">
          <ArrowRightLeft size={15} />{other.label}
        </Link>
      </PageHead>

      <RangeBar initial={preset} from={from} to={to} busy={busy} onRefresh={load}
        onChange={(f, t, p) => { setPreset(p || "custom"); setRange([f, t]); }} />

      {err && (
        <div className="rounded-3xl border border-rose-100 bg-rose-50 px-5 py-6 text-center">
          <p className="text-sm font-black text-rose-700">{err}</p>
          <button onClick={load} className="mt-3 min-h-[44px] rounded-full bg-slate-900 px-5 py-2 text-xs font-black text-white">Retry</button>
        </div>
      )}
      {!d && !err && <div className="grid grid-cols-2 gap-3 min-[900px]:grid-cols-4">{[0, 1, 2, 3].map((i) => <div key={i} className="h-[104px] animate-pulse rounded-3xl bg-white" />)}</div>}

      {d && isBill && (
        <>
          <div className="grid grid-cols-2 gap-3 min-[900px]:grid-cols-4 min-[900px]:gap-4">
            <Tile l="Total Billed" v={money(B.billed)} sub={`${num(B.orders)} order · avg ${money(B.avgBill)}`} ic={CircleDollarSign} c="from-blue-500 to-blue-600" bg="from-blue-50 to-white" />
            <Tile l="Paid (bill-e)" v={money(B.paidOnBills)} sub="billed − due" ic={Coins} c="from-emerald-500 to-green-600" bg="from-emerald-50 to-white" />
            <Tile l="Due / Baki" v={money(B.due)} sub="payment theke hisab" ic={Hourglass} c="from-orange-400 to-orange-500" bg="from-orange-50 to-white" href="/diagnostic/dues" />
            <Tile l="Discount" v={money(B.discount)} sub={`subtotal ${money(B.subtotal)}`} ic={Tag} c="from-violet-500 to-purple-600" bg="from-violet-50 to-white" />
            <Tile l="Collected (ei period-e)" v={money(B.collected)} sub={`refund ${money(B.refunds)} bad diye`} ic={HandCoins} c="from-teal-500 to-cyan-600" bg="from-teal-50 to-white" href="/diagnostic/finance" />
            <Tile l="Commission earned" v={money(B.commissionEarned)} sub="doctor/agent" ic={Receipt} c="from-amber-400 to-orange-500" bg="from-amber-50 to-white" href="/diagnostic/commission" />
            <Tile l="Net (collected − commission)" v={money(B.netAfterCommission)} sub="expense bad na" ic={CircleDollarSign} c="from-emerald-500 to-teal-600" bg="from-emerald-50 to-white" />
            <Tile l="Total Test" v={num(T.total)} sub={`${num(T.completed)} done · ${num(T.pending)} pending`} ic={FlaskConical} c="from-sky-500 to-blue-700" bg="from-sky-50 to-white" href={other.href} />
          </div>
          <p className="rounded-2xl bg-blue-50 px-4 py-3 text-[12px] font-semibold leading-relaxed text-blue-900">
            Hisab mile kina: Billed {money(B.billed)} = Paid {money(B.paidOnBills)} + Due {money(B.due)}.
            Collected alada scope — ei date range-e joto payment neya hoyeche (ager bill-er baki payment shoho).
            {B.cancelledOrders > 0 && <> Cancelled {num(B.cancelledOrders)} order hisab-e nai.</>}
          </p>

          {!!B.methods?.length && (
            <section className={CARD}>
              <h3 className="mb-3 text-[16px] font-black text-slate-900">Payment method</h3>
              <div className="grid grid-cols-2 gap-2.5 min-[900px]:grid-cols-4">
                {B.methods.map((m: any) => (
                  <div key={m.method} className="rounded-2xl bg-slate-50 px-4 py-3">
                    <p className="text-[12px] font-bold text-slate-500">{m.label}</p>
                    <p className="break-words text-[18px] font-black text-slate-900">{money(m.amount)}</p>
                    {m.refund > 0 && <p className="text-[11px] font-semibold text-rose-600">refund {money(m.refund)}</p>}
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className={CARD}>
            <h3 className="mb-1 text-[16px] font-black text-slate-900">Order-wise bill</h3>
            <p className="mb-3 text-[12px] text-slate-500">{num(B.orders)} order{B.orderRowsCapped ? " · latest 200 dekhano hocche, total upore sob order-er" : ""}</p>
            {B.orderRows.length === 0 && <p className="py-8 text-center text-sm text-slate-400">Ei date-e kono bill nai</p>}
            <div className="space-y-2.5">
              {B.orderRows.map((o: any) => (
                <Link key={o.id} href={`/diagnostic/orders/${o.id}`} className="flex items-center gap-3 rounded-2xl border border-slate-100 p-3.5 transition hover:bg-blue-50/50">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14px] font-black text-slate-900">{o.patient}</span>
                    <span className="block text-[12px] text-slate-500">{o.orderNo} · {num(o.tests)} test · {when(o.createdAt)}{o.referrer ? ` · Ref: ${o.referrer}` : ""}</span>
                  </span>
                  <span className="shrink-0 text-right">
                    <span className="block break-words text-[15px] font-black text-slate-900">{money(o.total)}</span>
                    <span className={`block text-[11px] font-black ${o.due > 0 ? "text-rose-600" : "text-emerald-600"}`}>{o.due > 0 ? `DUE ${money(o.due)}` : "PAID"}</span>
                  </span>
                </Link>
              ))}
            </div>
          </section>
        </>
      )}

      {d && !isBill && (
        <>
          <div className="grid grid-cols-2 gap-3 min-[900px]:grid-cols-4 min-[900px]:gap-4">
            <Tile l="Total Test" v={num(T.total)} sub={`${num(B.orders)} order theke`} ic={FlaskConical} c="from-blue-500 to-blue-600" bg="from-blue-50 to-white" />
            <Tile l="Done / Verified" v={num(T.completed)} sub={T.total ? `${Math.round((T.completed / T.total) * 100)}% complete` : ""} ic={CheckCircle2} c="from-emerald-500 to-green-600" bg="from-emerald-50 to-white" href="/diagnostic/lab?tab=VERIFIED" />
            <Tile l="Pending" v={num(T.pending)} sub="sample/result/verify baki" ic={Clock3} c="from-orange-400 to-orange-500" bg="from-orange-50 to-white" href="/diagnostic/lab" />
            <Tile l="Test Revenue" v={money(T.revenue)} sub="discount bad diye share" ic={CircleDollarSign} c="from-teal-500 to-cyan-600" bg="from-teal-50 to-white" href={other.href} />
          </div>

          <section className={CARD}>
            <h3 className="mb-3 text-[16px] font-black text-slate-900">Step onujayi</h3>
            <div className="grid grid-cols-2 gap-2.5 min-[900px]:grid-cols-4">
              {Object.entries(T.byStatus).map(([k, v]: any) => (
                <Link key={k} href={`/diagnostic/lab?tab=${k === "APPROVED" ? "VERIFIED" : k}`} className="rounded-2xl bg-slate-50 px-4 py-3 transition hover:bg-blue-50">
                  <p className="text-[12px] font-bold text-slate-500">{STATUS_LABEL[k] || k}</p>
                  <p className="text-[20px] font-black text-slate-900">{num(v)}</p>
                </Link>
              ))}
              {T.total === 0 && <p className="col-span-full py-6 text-center text-sm text-slate-400">Ei date-e kono test nai</p>}
            </div>
          </section>

          {!!T.byDept?.length && (
            <section className={CARD}>
              <h3 className="mb-3 text-[16px] font-black text-slate-900">Department onujayi</h3>
              <div className="space-y-2.5">
                {T.byDept.map((x: any) => (
                  <div key={x.name} className="flex items-center gap-3 rounded-2xl border border-slate-100 p-3.5">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[14px] font-black text-slate-900">{x.name}</span>
                      <span className="block text-[12px] text-slate-500">{num(x.completed)} done · {num(x.count - x.completed)} pending</span>
                    </span>
                    <span className="shrink-0 text-right">
                      <span className="block text-[16px] font-black text-slate-900">{num(x.count)} test</span>
                      <span className="block text-[12px] font-bold text-teal-700">{money(x.revenue)}</span>
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}

          {!!T.byTest?.length && (
            <section className={CARD}>
              <h3 className="mb-1 text-[16px] font-black text-slate-900">Test onujayi</h3>
              <p className="mb-3 text-[12px] text-slate-500">Sob test, count onujayi sajano</p>
              <div className="space-y-2.5">
                {T.byTest.map((x: any) => (
                  <div key={x.name} className="flex items-center gap-3 rounded-2xl border border-slate-100 p-3.5">
                    <span className="min-w-0 flex-1">
                      <span className="block break-words text-[14px] font-black text-slate-900">{x.name} <span className="text-[11px] font-bold text-slate-400">{x.code}</span></span>
                      <span className="block text-[12px] text-slate-500">{x.dept} · {num(x.completed)} done</span>
                    </span>
                    <span className="shrink-0 text-right">
                      <span className="block text-[16px] font-black text-slate-900">{num(x.count)}</span>
                      <span className="block text-[12px] font-bold text-teal-700">{money(x.revenue)}</span>
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
