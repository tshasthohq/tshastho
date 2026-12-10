import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";
import { rangeOf, n, r2, dead } from "@/lib/diagnostic/accounts";
import { computePaid } from "@/lib/diagnostic/commissionPaid";

export async function GET(req: Request) {
  const c: any = await diagCtx(true);
  if (c.error) return c.error;
  const did = c.diagnostic.id as string;
  const sp = new URL(req.url).searchParams;
  const R = rangeOf(sp.get("from"), sp.get("to"));
  const referrerId = sp.get("referrerId") || "";
  const status = sp.get("status") || "all";

  const inRange = await prisma.diagnosticCommission.findMany({ relationLoadStrategy: "join",
    where: { diagnosticId: did, ...(referrerId ? { referrerId } : {}), order: { createdAt: { gte: R.gte, lte: R.lte } } },
    include: {
      order: { select: { orderNo: true, status: true, payStatus: true, subtotal: true, discount: true, total: true, paid: true, due: true, createdAt: true, patient: { select: { name: true } } } },
      referrer: { select: { name: true, type: true } },
    },
  });
  const rids = [...new Set(inRange.map((x) => x.referrerId))];
  const allComsP: Promise<any[]> = rids.length ? (Promise.resolve(prisma.diagnosticCommission.findMany({
        where: { diagnosticId: did, referrerId: { in: rids } },
        select: { id: true, referrerId: true, amount: true, createdAt: true, order: { select: { status: true, createdAt: true } } },
      })) as Promise<any[]>) : Promise.resolve([] as any[]);
  const paysP: Promise<any[]> = rids.length ? (Promise.resolve(prisma.diagnosticCommissionPayout.findMany({
        where: { diagnosticId: did, referrerId: { in: rids }, voidedAt: null },
        select: { referrerId: true, amount: true },
      })) as Promise<any[]>) : Promise.resolve([] as any[]);

  // same FIFO as the referrer statement: oldest order is paid first
  const paysFullP: Promise<any[]> = rids.length ? (Promise.resolve(prisma.diagnosticCommissionPayout.findMany({ where: { diagnosticId: did, referrerId: { in: rids }, voidedAt: null }, select: { id: true, referrerId: true, amount: true } })) as Promise<any[]>) : Promise.resolve([] as any[]);
  const allocsAllP: Promise<any[]> = rids.length ? (Promise.resolve(prisma.diagnosticCommissionAlloc.findMany({ where: { diagnosticId: did, referrerId: { in: rids } } })) as Promise<any[]>) : Promise.resolve([] as any[]);
  const [allComs, pays, paysFull, allocsAll] = await Promise.all([allComsP, paysP, paysFullP, allocsAllP]);
  const paidMap = new Map<string, number>();
  for (const rid of rids) {
    const liveC = allComs
      .filter((x: any) => x.referrerId === rid && !dead(x.order?.status))
      .map((x: any) => ({ id: x.id as string, amount: n(x.amount), t: +new Date(x.order?.createdAt ?? x.createdAt) }));
    const m = computePaid(
      liveC,
      paysFull.filter((p: any) => p.referrerId === rid).map((p: any) => ({ id: p.id, amount: n(p.amount) })),
      allocsAll.filter((a: any) => a.referrerId === rid).map((a: any) => ({ payoutId: a.payoutId, commissionId: a.commissionId, amount: n(a.amount) })),
    );
    for (const [k, v] of m) paidMap.set(k, v);
  }

  const byOrder = new Map<string, any>();
  for (const x of inRange) {
    const o = x.order;
    if (dead(o.status)) continue;
    const row = byOrder.get(x.orderId) || {
      orderId: x.orderId, orderNo: o.orderNo, date: o.createdAt, patient: o.patient?.name || "",
      subtotal: n(o.subtotal), discount: n(o.discount), total: n(o.total), orderPaid: n(o.paid), orderDue: n(o.due),
      payStatus: String(o.payStatus), parties: [] as any[],
    };
    const amount = n(x.amount), paid = paidMap.get(x.id) ?? 0;
    row.parties.push({ id: x.id, role: x.role, name: x.referrer.name, type: x.referrer.type, base: n(x.base), amount, paid, due: r2(amount - paid) });
    byOrder.set(x.orderId, row);
  }
  let rows = [...byOrder.values()]
    .map((r) => {
      const commission = r2(r.parties.reduce((s: number, p: any) => s + p.amount, 0));
      const commissionPaid = r2(r.parties.reduce((s: number, p: any) => s + p.paid, 0));
      return { ...r, commission, commissionPaid, commissionDue: r2(commission - commissionPaid), retained: r2(r.total - commission), held: r.orderDue > 0 };
    })
    .sort((a, b) => +new Date(b.date) - +new Date(a.date));
  if (status === "due") rows = rows.filter((r) => r.commissionDue > 0);
  else if (status === "paid") rows = rows.filter((r) => r.commission > 0 && r.commissionDue <= 0);

  const sum = (f: (r: any) => number) => r2(rows.reduce((s, r) => s + f(r), 0));
  const totals = {
    orders: rows.length, bill: sum((r) => r.total), discount: sum((r) => r.discount), commission: sum((r) => r.commission),
    paid: sum((r) => r.commissionPaid), due: sum((r) => r.commissionDue), retained: sum((r) => r.retained),
    heldDue: sum((r) => (r.held ? r.commissionDue : 0)),
  };
  const referrers = await prisma.diagnosticReferrer.findMany({ where: { diagnosticId: did }, select: { id: true, name: true, type: true }, orderBy: { name: "asc" } });
  return NextResponse.json({ success: true, range: { from: R.from, to: R.to }, rows: rows.slice(0, 500), count: rows.length, totals, referrers });
}
