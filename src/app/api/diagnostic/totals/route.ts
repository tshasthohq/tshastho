import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";
import { n, r2, dead, ymd } from "@/lib/diagnostic/accounts";
import { paidByOrder, dueOf, methodTotals } from "@/lib/diagnostic/hisab";

export const dynamic = "force-dynamic";
const DAY = 86400000;
const at0 = (s: string) => new Date(`${s}T00:00:00+06:00`);
const at1 = (s: string) => new Date(`${s}T23:59:59.999+06:00`);
const okDay = (s?: string | null) => !!s && /^\d{4}-\d{2}-\d{2}$/.test(s) && ymd(at0(s)) === s;

/** Total Bill + Total Test ek API theke — hisab Reports/Finance er ek-i niyom
 *  (lib/diagnostic/hisab): cancelled/void bad, due payment theke derive,
 *  billed = paid(due hisabe) + due. Collected = period-e neya payment
 *  (refund bad) — tai billed ar collected alada scope, page-e label ache. */
export async function GET(req: Request) {
  const c: any = await diagCtx(false, ["orders.view", "lab.enter", "lab.verify", "sample.collect"]);
  if (c.error) return c.error;
  const did: string = c.diagnostic.id;
  const sp = new URL(req.url).searchParams;
  const today = ymd(new Date());
  let to = okDay(sp.get("to")) ? (sp.get("to") as string) : today;
  let from = okDay(sp.get("from")) ? (sp.get("from") as string) : today;
  if (from > to) [from, to] = [to, from];
  if (Math.round((at0(to).getTime() - at0(from).getTime()) / DAY) > 731) {
    from = ymd(new Date(at0(to).getTime() - 731 * DAY));
  }
  const gte = at0(from), lte = at1(to);
  const orderWhere = { diagnosticId: did, createdAt: { gte, lte } };

  const [orders, pays, orderPays, items, coms, allOrders, allPays] = await Promise.all([
    prisma.diagnosticOrder.findMany({
      where: orderWhere, orderBy: { createdAt: "desc" },
      select: {
        id: true, orderNo: true, status: true, payStatus: true, subtotal: true, discount: true,
        total: true, createdAt: true, branchId: true,
        patient: { select: { name: true, phone: true } },
        referrer: { select: { name: true } },
        _count: { select: { items: true } },
      },
    }),
    prisma.diagnosticOrderPayment.findMany({
      where: { createdAt: { gte, lte }, order: { diagnosticId: did } },
      select: { amount: true, method: true, isRefund: true, createdAt: true, orderId: true },
    }),
    prisma.diagnosticOrderPayment.findMany({
      where: { order: orderWhere },
      select: { amount: true, isRefund: true, orderId: true },
    }),
    prisma.diagnosticOrderItem.findMany({
      where: { order: orderWhere },
      select: {
        orderId: true, testCode: true, testName: true, price: true, discount: true, status: true,
        order: { select: { status: true, total: true } },
        test: { select: { department: { select: { name: true } } } },
      },
    }),
    prisma.diagnosticCommission.findMany({
      where: { diagnosticId: did, order: { createdAt: { gte, lte } } },
      select: { amount: true, order: { select: { status: true } } },
    }),
    // Dashboard/Baki due: period na, sob outstanding due (purano baki shoho)
    prisma.diagnosticOrder.findMany({ where: { diagnosticId: did }, select: { id: true, status: true, total: true } }),
    prisma.diagnosticOrderPayment.findMany({ where: { order: { diagnosticId: did } }, select: { amount: true, isRefund: true, orderId: true } }),
  ]);
  const allPaidMap = paidByOrder(allPays as any[]);
  const outstandingDue = r2((allOrders as any[]).filter((o) => !dead(o.status)).reduce((sum, o) => sum + dueOf(o, allPaidMap), 0));

  const paidMap = paidByOrder(orderPays as any[]);
  const live = (orders as any[]).filter((o) => !dead(o.status));
  const billed = r2(live.reduce((s, o) => s + n(o.total), 0));
  const subtotal = r2(live.reduce((s, o) => s + n(o.subtotal), 0));
  const discount = r2(live.reduce((s, o) => s + n(o.discount), 0));
  const due = r2(live.reduce((s, o) => s + dueOf(o, paidMap), 0));
  const paidOnBills = r2(billed - due);
  let collectedIn = 0, refunds = 0;
  for (const p of pays as any[]) {
    const a = Math.abs(n(p.amount));
    if (p.isRefund) refunds += a; else collectedIn += a;
  }
  const commissionEarned = r2((coms as any[]).filter((x) => !dead(x.order?.status)).reduce((s, x) => s + n(x.amount), 0));

  // Test revenue: order discount pro-rata (Reports API er ek-i niyom)
  const grossByOrder = new Map<string, number>();
  for (const i of items as any[]) {
    if (dead(i.order?.status) || dead(i.status)) continue;
    grossByOrder.set(i.orderId, (grossByOrder.get(i.orderId) ?? 0) + Math.max(0, n(i.price) - n(i.discount)));
  }
  const byTest = new Map<string, any>();
  const byDept = new Map<string, any>();
  const byStatus: Record<string, number> = {};
  let tests = 0, testRevenue = 0, completed = 0;
  for (const i of items as any[]) {
    if (dead(i.order?.status) || dead(i.status)) continue;
    const gross = grossByOrder.get(i.orderId) ?? 0;
    const share = gross > 0 ? (Math.max(0, n(i.price) - n(i.discount)) / gross) * Math.max(0, n(i.order?.total)) : 0;
    tests += 1; testRevenue += share;
    byStatus[i.status] = (byStatus[i.status] ?? 0) + 1;
    if (i.status === "VERIFIED" || i.status === "APPROVED") completed += 1;
    const dept = i.test?.department?.name || "General";
    const t = byTest.get(i.testName) ?? { name: i.testName, code: i.testCode, dept, count: 0, revenue: 0, completed: 0 };
    t.count += 1; t.revenue += share;
    if (i.status === "VERIFIED" || i.status === "APPROVED") t.completed += 1;
    byTest.set(i.testName, t);
    const d = byDept.get(dept) ?? { name: dept, count: 0, revenue: 0, completed: 0 };
    d.count += 1; d.revenue += share;
    if (i.status === "VERIFIED" || i.status === "APPROVED") d.completed += 1;
    byDept.set(dept, d);
  }

  const days = new Map<string, any>();
  for (const o of live) {
    const k = ymd(o.createdAt);
    const r = days.get(k) ?? { date: k, orders: 0, billed: 0, due: 0, tests: 0 };
    r.orders += 1; r.billed += n(o.total); r.due += dueOf(o, paidMap); r.tests += o._count?.items ?? 0;
    days.set(k, r);
  }

  return NextResponse.json({
    success: true,
    range: { from, to, days: Math.round((at0(to).getTime() - at0(from).getTime()) / DAY) + 1 },
    bill: {
      orders: live.length, cancelledOrders: orders.length - live.length,
      subtotal, discount, billed, paidOnBills, due,
      collected: r2(collectedIn - refunds), collectedIn: r2(collectedIn), refunds: r2(refunds),
      commissionEarned, netAfterCommission: r2(collectedIn - refunds - commissionEarned),
      outstandingDue, // sob baki (Baki/Due page-er total-er sathe milbe)
      reconcile: { billed, paidOnBills, due, billedEqualsPaidPlusDue: Math.abs(billed - paidOnBills - due) < 0.01, collectedNet: r2(collectedIn - refunds), refunds: r2(refunds) },
      avgBill: live.length ? r2(billed / live.length) : 0,
      methods: methodTotals(pays as any[]),
      daily: [...days.values()].sort((a, b) => (a.date < b.date ? 1 : -1))
        .map((r) => ({ ...r, billed: r2(r.billed), due: r2(r.due) })),
      orderRows: live.slice(0, 200).map((o) => ({
        id: o.id, orderNo: o.orderNo, patient: o.patient?.name ?? "—", phone: o.patient?.phone ?? "",
        referrer: o.referrer?.name ?? "", tests: o._count?.items ?? 0, createdAt: o.createdAt,
        subtotal: r2(n(o.subtotal)), discount: r2(n(o.discount)), total: r2(n(o.total)),
        paid: r2(Math.min(n(o.total), Math.max(0, paidMap.get(o.id) ?? 0))), due: dueOf(o, paidMap),
        payStatus: o.payStatus,
      })),
      orderRowsCapped: live.length > 200,
    },
    test: {
      total: tests, completed, pending: tests - completed, revenue: r2(testRevenue),
      byStatus,
      byTest: [...byTest.values()].map((t) => ({ ...t, revenue: r2(t.revenue) }))
        .sort((a, b) => b.count - a.count || b.revenue - a.revenue),
      byDept: [...byDept.values()].map((d) => ({ ...d, revenue: r2(d.revenue) }))
        .sort((a, b) => b.count - a.count || b.revenue - a.revenue),
    },
  });
}
