import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";
import { n, r2, dead, ymd } from "@/lib/diagnostic/accounts";

export const dynamic = "force-dynamic";
const DAY = 86400000;
const at0 = (s: string) => new Date(`${s}T00:00:00+06:00`);
const at1 = (s: string) => new Date(`${s}T23:59:59.999+06:00`);
const addDays = (s: string, k: number) => ymd(new Date(at0(s).getTime() + k * DAY));
const diff = (a: string, b: string) => Math.round((at0(b).getTime() - at0(a).getTime()) / DAY);
const okDay = (s?: string | null) => !!s && /^\d{4}-\d{2}-\d{2}$/.test(s);

export async function GET(req: Request) {
  const c: any = await diagCtx(true);
  if (c.error) return c.error;
  const did: string = c.diagnostic.id;
  const sp = new URL(req.url).searchParams;
  const today = ymd(new Date());
  let to = okDay(sp.get("to")) ? (sp.get("to") as string) : today;
  let from = okDay(sp.get("from")) ? (sp.get("from") as string) : `${today.slice(0, 8)}01`;
  if (from > to) [from, to] = [to, from];
  if (diff(from, to) > 365) from = addDays(to, -365);
  const gte = at0(from), lte = at1(to);

  const [orders, pays, items, newPatients] = await Promise.all([
    prisma.diagnosticOrder.findMany({
      where: { diagnosticId: did, createdAt: { gte, lte } },
      select: { status: true, payStatus: true, total: true, discount: true, due: true, createdAt: true, referrerId: true, referrer: { select: { name: true, type: true } } },
    }),
    prisma.diagnosticOrderPayment.findMany({ where: { createdAt: { gte, lte }, order: { diagnosticId: did } }, select: { amount: true, method: true, isRefund: true, createdAt: true } }),
    prisma.diagnosticOrderItem.findMany({ where: { order: { diagnosticId: did, createdAt: { gte, lte } } }, select: { testName: true, price: true, discount: true, status: true, order: { select: { status: true } } } }),
    prisma.diagnosticPatient.count({ where: { diagnosticId: did, createdAt: { gte, lte } } }),
  ]);

  const live = (orders as any[]).filter((o) => !dead(o.status));
  const days = new Map<string, { date: string; orders: number; billed: number; discount: number; collected: number; due: number }>();
  const row = (d: string) => { let r = days.get(d); if (!r) { r = { date: d, orders: 0, billed: 0, discount: 0, collected: 0, due: 0 }; days.set(d, r); } return r; };
  let billed = 0, discount = 0, due = 0;
  const refMap = new Map<string, { name: string; type: string; orders: number; billed: number }>();
  for (const o of live) {
    const r = row(ymd(o.createdAt));
    r.orders += 1; r.billed += n(o.total); r.discount += n(o.discount); r.due += n(o.due);
    billed += n(o.total); discount += n(o.discount); due += n(o.due);
    if (o.referrerId) {
      const x = refMap.get(o.referrerId) ?? { name: o.referrer?.name ?? "—", type: String(o.referrer?.type ?? ""), orders: 0, billed: 0 };
      x.orders += 1; x.billed += n(o.total); refMap.set(o.referrerId, x);
    }
  }
  const method: Record<string, number> = {};
  let collected = 0, refunds = 0;
  for (const p of pays as any[]) {
    const a = Math.abs(n(p.amount)), s = p.isRefund ? -a : a;
    row(ymd(p.createdAt)).collected += s;
    method[p.method] = (method[p.method] ?? 0) + s;
    if (p.isRefund) refunds += a; else collected += a;
  }
  const tMap = new Map<string, { count: number; revenue: number }>();
  let tests = 0;
  for (const i of items as any[]) {
    if (dead(i.order?.status)) continue;
    const t = tMap.get(i.testName) ?? { count: 0, revenue: 0 };
    t.count += 1; t.revenue += n(i.price) - n(i.discount); tMap.set(i.testName, t); tests += 1;
  }
  const count = (key: string) => {
    const m: Record<string, number> = {};
    for (const o of orders as any[]) m[o[key]] = (m[o[key]] ?? 0) + 1;
    return m;
  };

  return NextResponse.json({
    success: true,
    range: { from, to, days: diff(from, to) + 1 },
    totals: {
      orders: live.length, tests, billed: r2(billed), discount: r2(discount), collected: r2(collected - refunds), refunds: r2(refunds),
      due: r2(due), newPatients, avgOrder: live.length ? r2(billed / live.length) : 0,
    },
    daily: [...days.values()].sort((a, b) => (a.date < b.date ? 1 : -1)).map((r) => ({ ...r, billed: r2(r.billed), discount: r2(r.discount), collected: r2(r.collected), due: r2(r.due) })),
    methods: Object.entries(method).map(([m, v]) => ({ method: m, amount: r2(v) })).filter((x) => x.amount !== 0).sort((a, b) => b.amount - a.amount),
    tests: [...tMap.entries()].map(([name, v]) => ({ name, count: v.count, revenue: r2(v.revenue) })).sort((a, b) => b.count - a.count || b.revenue - a.revenue).slice(0, 10),
    referrers: [...refMap.values()].map((x) => ({ ...x, billed: r2(x.billed) })).sort((a, b) => b.orders - a.orders || b.billed - a.billed).slice(0, 10),
    status: count("status"), payStatus: count("payStatus"),
  });
}
