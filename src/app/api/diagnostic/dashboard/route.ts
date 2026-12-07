import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";
import { staffCan } from "@/lib/diagnostic/perms";
import { dhakaDate } from "@/lib/diagnostic/hr";

const n = (v: any) => Number(v || 0);
const r2 = (x: number) => Math.round(x * 100) / 100;
const DEAD = new Set(["CANCELLED", "CANCELED", "VOID", "VOIDED"]);
const ymd = (d: Date) => new Date(d.getTime() + 6 * 3600000).toISOString().slice(0, 10);
const startOf = (s: string) => new Date(s + "T00:00:00+06:00");
const endOf = (s: string) => new Date(s + "T23:59:59.999+06:00");
const addD = (s: string, k: number) => {
  const x = new Date(s + "T00:00:00Z");
  x.setUTCDate(x.getUTCDate() + k);
  return x.toISOString().slice(0, 10);
};

export async function GET() {
  const c: any = await diagCtx(false);
  if (c.error) return c.error;
  const did = c.diagnostic.id as string;
  const today = dhakaDate();
  const from7 = addD(today, -6);
  const bf: any = c.staff?.branchId ? { branchId: c.staff.branchId } : {};
  const isOwner = !c.staff;
  const money = isOwner || staffCan(String(c.staff.role), c.staff.permissions, "payments.take");

  const [ordersToday, dueRows, items, bkPending, bkToday] = await Promise.all([
    prisma.diagnosticOrder.findMany({
      where: { diagnosticId: did, ...bf, createdAt: { gte: startOf(today), lte: endOf(today) } },
      select: { status: true, total: true },
    }),
    money
      ? prisma.diagnosticOrder.findMany({ where: { diagnosticId: did, ...bf, due: { gt: 0 } }, select: { due: true, status: true }, take: 5000 })
      : Promise.resolve([] as { due: any; status: any }[]),
    prisma.diagnosticOrderItem.findMany({
      where: { order: { diagnosticId: did, ...bf, createdAt: { gte: startOf(addD(today, -14)) } }, verifiedAt: null },
      select: { status: true, order: { select: { status: true } } },
      take: 4000,
    }),
    prisma.diagnosticBooking.count({ where: { diagnosticId: did, status: "PENDING" } }),
    prisma.diagnosticBooking.count({ where: { diagnosticId: did, preferredDate: today, status: { in: ["PENDING", "CONFIRMED"] } } }),
  ]);

  const live = ordersToday.filter((o) => !DEAD.has(String(o.status)));
  const byStatus: Record<string, number> = {};
  let pending = 0;
  for (const it of items) {
    if (DEAD.has(String(it.order.status))) continue;
    pending++;
    byStatus[String(it.status)] = (byStatus[String(it.status)] || 0) + 1;
  }

  let moneyOut: any = null;
  if (money) {
    const payOrders = await prisma.diagnosticOrder.findMany({
      where: { diagnosticId: did, ...bf, payments: { some: { createdAt: { gte: startOf(from7), lte: endOf(today) } } } },
      select: { payments: { where: { createdAt: { gte: startOf(from7), lte: endOf(today) } }, select: { amount: true, isRefund: true, method: true, createdAt: true } } },
      take: 5000,
    });
    const day = new Map<string, number>();
    for (let i = 0; i < 7; i++) day.set(addD(from7, i), 0);
    const methods: Record<string, number> = {};
    let collection = 0, refunds = 0;
    for (const o of payOrders) for (const p of o.payments) {
      const k = ymd(p.createdAt), a = Math.abs(n(p.amount));
      if (p.isRefund) { day.set(k, (day.get(k) || 0) - a); if (k === today) refunds += a; }
      else {
        day.set(k, (day.get(k) || 0) + a);
        if (k === today) { collection += a; const m = String(p.method); methods[m] = (methods[m] || 0) + a; }
      }
    }
    let expense: number | null = null;
  let rentIn = 0;
    if (isOwner) {
      const ex = await prisma.diagnosticExpense.findMany({ where: { diagnosticId: did, date: { gte: startOf(today), lte: endOf(today) }, voidedAt: null }, select: { amount: true } });
      expense = r2(ex.reduce((s, e) => s + n(e.amount), 0));
    const rp = await prisma.diagnosticDoctorRentPayment.findMany({ where: { diagnosticId: did, paidAt: { gte: startOf(today), lte: endOf(today) }, voidedAt: null }, select: { amount: true } });
    rentIn = r2(rp.reduce((s, e) => s + n(e.amount), 0));
    }
    moneyOut = {
      collectionToday: r2(collection), refundsToday: r2(refunds), expenseToday: expense,
      netToday: expense == null ? null : r2(collection + rentIn - refunds - expense),
      rentToday: rentIn,
      billedToday: r2(live.reduce((s, o) => s + n(o.total), 0)),
      dueTotal: r2(dueRows.filter((o) => !DEAD.has(String(o.status))).reduce((s, o) => s + n(o.due), 0)),
      trend: Array.from(day.entries()).map(([d, v]) => ({ d, v: r2(v) })),
      methods,
    };
  }

  let inv: any = { out: 0, low: 0, expiring: 0 };
  try {
    const invBranch: any = c.staff ? { OR: [{ branchId: null }, { branchId: c.staff.branchId || "__none__" }] } : {};
    const its = await prisma.diagnosticInventoryItem.findMany({ where: { diagnosticId: did, isActive: true, ...invBranch }, select: { id: true, stock: true, minLevel: true }, take: 3000 });
    const exb = await prisma.diagnosticInventoryBatch.findMany({ where: { diagnosticId: did, qtyLeft: { gt: 0 }, expiryDate: { not: null, lte: addD(today, 30) }, itemId: { in: its.map((x) => x.id) } }, select: { itemId: true }, take: 3000 });
    inv = {
      out: its.filter((x) => n(x.stock) <= 0).length,
      low: its.filter((x) => n(x.stock) > 0 && n(x.minLevel) > 0 && n(x.stock) <= n(x.minLevel)).length,
      expiring: new Set(exb.map((x) => x.itemId)).size,
    };
  } catch {}

  return NextResponse.json({
    success: true, date: today, ordersToday: live.length, money: moneyOut, inventory: inv,
    lab: { pending, byStatus }, bookings: { pending: bkPending, today: bkToday },
  });
}
