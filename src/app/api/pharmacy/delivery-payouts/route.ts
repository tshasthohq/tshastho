import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth/guards";
import { getPharmacyId } from "@/lib/pharmacy-scope";
import { getDhakaDateRanges } from "@/lib/date-utils";
import { ACTIVE_STATUSES } from "@/lib/delivery";

export const dynamic = "force-dynamic";
const db: any = prisma;
const n = (v: any) => Number(v || 0);

export async function GET() {
  const auth = await requireRole(["PHARMACY_OWNER"]);
  if (auth.error) return auth.error;
  const me: any = auth.user;

  const pid = await getPharmacyId(me.id, me.parentPharmacyId);
  if (!pid) return NextResponse.json({ message: "Pharmacy not found" }, { status: 404 });

  const monthStart: Date = (getDhakaDateRanges("month", null, null) as any).monthStart;
  const base = { pharmacyId: pid, mode: "TSHASTHO", status: "DELIVERED" };
  const sum = { pharmacyPayable: true };

  const [ready, waiting, paid, paidMonth, active, rows] = await Promise.all([
    db.deliveryJob.aggregate({ where: { ...base, codSettledAt: { not: null }, pharmacyPaidAt: null, pharmacyPayable: { gt: 0 } }, _sum: sum, _count: { _all: true } }),
    db.deliveryJob.aggregate({ where: { ...base, codSettledAt: null, pharmacyPayable: { gt: 0 } }, _sum: sum, _count: { _all: true } }),
    db.deliveryJob.aggregate({ where: { ...base, pharmacyPaidAt: { not: null } }, _sum: sum, _count: { _all: true } }),
    db.deliveryJob.aggregate({ where: { ...base, pharmacyPaidAt: { gte: monthStart } }, _sum: sum }),
    db.deliveryJob.count({ where: { pharmacyId: pid, mode: "TSHASTHO", status: { in: ACTIVE_STATUSES } } }),
    db.deliveryJob.findMany({
      where: base,
      orderBy: { deliveredAt: "desc" },
      take: 50,
      select: {
        id: true, jobNumber: true, orderId: true, deliveredAt: true,
        codCollected: true, customerFee: true, pharmacyPayable: true,
        codSettledAt: true, pharmacyPaidAt: true, pharmacyPayRef: true,
      },
    }),
  ]);

  const orders = await prisma.order.findMany({
    where: { id: { in: rows.map((r: any) => r.orderId) } },
    select: { id: true, orderNumber: true, platformFee: true },
  });
  const oMap = new Map<string, any>(orders.map((o: any) => [o.id, o] as [string, any]));

  const jobs = rows.map((r: any) => {
    const payable = n(r.pharmacyPayable);
    const stage = payable <= 0 ? "NONE" : r.pharmacyPaidAt ? "PAID" : r.codSettledAt ? "READY" : "WITH_RIDER";
    return {
      id: r.id,
      jobNumber: r.jobNumber,
      orderNumber: oMap.get(r.orderId)?.orderNumber || "",
      deliveredAt: r.deliveredAt,
      stage,
      cash: n(r.codCollected),
      deliveryFee: n(r.customerFee),
      platformFee: n(oMap.get(r.orderId)?.platformFee),
      payable,
      paidAt: r.pharmacyPaidAt,
      reference: r.pharmacyPayRef,
    };
  });

  return NextResponse.json({
    success: true,
    totals: {
      ready: n(ready._sum.pharmacyPayable), readyJobs: ready._count._all,
      withRiders: n(waiting._sum.pharmacyPayable), withRiderJobs: waiting._count._all,
      paidTotal: n(paid._sum.pharmacyPayable), paidJobs: paid._count._all,
      paidThisMonth: n(paidMonth._sum.pharmacyPayable),
      inProgress: active,
    },
    jobs,
  });
}
