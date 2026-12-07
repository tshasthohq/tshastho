import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth/guards";

export const dynamic = "force-dynamic";
const db: any = prisma;
const n = (v: any) => Number(v || 0);

export async function GET() {
  const auth = await requireRole(["SUPER_ADMIN"]);
  if (auth.error) return auth.error;

  const base = { mode: "TSHASTHO", status: "DELIVERED" };
  const [riderRows, readyRows, waitingRows] = await Promise.all([
    db.deliveryJob.groupBy({
      by: ["riderId"],
      where: { ...base, codSettledAt: null, riderId: { not: null } },
      _sum: { codCollected: true }, _count: { _all: true }, _min: { deliveredAt: true },
    }),
    db.deliveryJob.groupBy({
      by: ["pharmacyId"],
      where: { ...base, codSettledAt: { not: null }, pharmacyPaidAt: null, pharmacyPayable: { gt: 0 } },
      _sum: { pharmacyPayable: true }, _count: { _all: true },
    }),
    db.deliveryJob.groupBy({
      by: ["pharmacyId"],
      where: { ...base, codSettledAt: null, pharmacyPayable: { gt: 0 } },
      _sum: { pharmacyPayable: true }, _count: { _all: true },
    }),
  ]);

  const riderIds = riderRows.map((r: any) => r.riderId);
  const pharmIds = Array.from(new Set([...readyRows, ...waitingRows].map((r: any) => r.pharmacyId))) as string[];
  const [riders, pharmacies] = await Promise.all([
    db.deliveryRider.findMany({ where: { id: { in: riderIds } }, select: { id: true, name: true, phone: true } }),
    prisma.pharmacy.findMany({ where: { id: { in: pharmIds } }, select: { id: true, shopName: true, phone: true } }),
  ]);
  const rMap = new Map<string, any>(riders.map((r: any) => [r.id, r] as [string, any]));
  const pMap = new Map<string, any>(pharmacies.map((p: any) => [p.id, p] as [string, any]));

  const riderList = riderRows
    .map((r: any) => ({
      riderId: r.riderId,
      name: rMap.get(r.riderId)?.name || "Unknown rider",
      phone: rMap.get(r.riderId)?.phone || "",
      count: r._count._all,
      amount: n(r._sum.codCollected),
      oldest: r._min.deliveredAt,
    }))
    .sort((a: any, b: any) => b.amount - a.amount);

  const byPharm = new Map<string, any>();
  const touch = (id: string) => {
    if (!byPharm.has(id)) {
      byPharm.set(id, {
        pharmacyId: id,
        shopName: pMap.get(id)?.shopName || "Unknown pharmacy",
        phone: pMap.get(id)?.phone || "",
        ready: 0, readyJobs: 0, waiting: 0, waitingJobs: 0,
      });
    }
    return byPharm.get(id);
  };
  for (const r of readyRows) { const x = touch(r.pharmacyId); x.ready = n(r._sum.pharmacyPayable); x.readyJobs = r._count._all; }
  for (const r of waitingRows) { const x = touch(r.pharmacyId); x.waiting = n(r._sum.pharmacyPayable); x.waitingJobs = r._count._all; }
  const pharmList = Array.from(byPharm.values()).sort((a, b) => b.ready - a.ready);

  return NextResponse.json({
    success: true,
    riders: riderList,
    pharmacies: pharmList,
    totals: {
      riderCash: riderList.reduce((a: number, r: any) => a + r.amount, 0),
      ready: pharmList.reduce((a, p) => a + p.ready, 0),
      waiting: pharmList.reduce((a, p) => a + p.waiting, 0),
    },
  });
}

export async function POST(req: Request) {
  const auth = await requireRole(["SUPER_ADMIN"]);
  if (auth.error) return auth.error;

  const b = await req.json().catch(() => ({}));
  const actorId = (auth.user as any).id as string;

  try {
    if (b.action === "receive_rider_cash") {
      if (!b.riderId) return NextResponse.json({ message: "riderId is required" }, { status: 400 });
      const riderId = String(b.riderId);
      const out = await prisma.$transaction(async (tx: any) => {
        const jobs = await tx.deliveryJob.findMany({
          where: { riderId, mode: "TSHASTHO", status: "DELIVERED", codSettledAt: null },
          select: { id: true, codCollected: true },
        });
        if (!jobs.length) throw new Error("This rider holds no cash");
        const total = Math.round(jobs.reduce((a: number, j: any) => a + n(j.codCollected), 0) * 100) / 100;
        const hasValue = b.received !== undefined && b.received !== null && b.received !== "";
        const received = hasValue ? Math.round(Number(b.received) * 100) / 100 : total;
        if (!Number.isFinite(received) || received < 0) throw new Error("Enter the amount you actually received");
        if (received > total + 0.009) throw new Error(`The rider holds only ৳${total.toFixed(2)}`);
        const shortfall = Math.round((total - received) * 100) / 100;

        const ids = jobs.map((j: any) => j.id);
        const upd = await tx.deliveryJob.updateMany({ where: { id: { in: ids }, codSettledAt: null }, data: { codSettledAt: new Date() } });
        if (upd.count !== ids.length) throw new Error("Cash was already received. Refresh and try again");
        const note = shortfall > 0
          ? `Cash received ৳${received.toFixed(2)} of ৳${total.toFixed(2)} (short ৳${shortfall.toFixed(2)})`
          : "Cash received from rider by Tshastho";
        await tx.deliveryEvent.createMany({ data: ids.map((id: string) => ({ jobId: id, status: "DELIVERED", note, actorId })) });
        if (shortfall > 0) {
          await tx.riderLedger.create({
            data: { riderId, type: "SHORTFALL", amount: shortfall, note: `Short on ${ids.length} delivery(s): received ${received.toFixed(2)} of ${total.toFixed(2)}`, actorId },
          });
        }
        return { count: ids.length, total, received, shortfall };
      }, { timeout: 20000, maxWait: 10000 });
      return NextResponse.json({ success: true, ...out });
    }

    if (b.action === "pay_pharmacy") {
      if (!b.pharmacyId) return NextResponse.json({ message: "pharmacyId is required" }, { status: 400 });
      const ref = String(b.reference || "").trim().slice(0, 100);
      const out = await prisma.$transaction(async (tx: any) => {
        const jobs = await tx.deliveryJob.findMany({
          where: {
            pharmacyId: String(b.pharmacyId), mode: "TSHASTHO", status: "DELIVERED",
            codSettledAt: { not: null }, pharmacyPaidAt: null, pharmacyPayable: { gt: 0 },
          },
          select: { id: true, pharmacyPayable: true },
        });
        if (!jobs.length) throw new Error("Nothing is ready to pay this pharmacy yet");
        const ids = jobs.map((j: any) => j.id);
        const upd = await tx.deliveryJob.updateMany({
          where: { id: { in: ids }, pharmacyPaidAt: null },
          data: { pharmacyPaidAt: new Date(), pharmacyPayRef: ref || null },
        });
        if (upd.count !== ids.length) throw new Error("Already paid. Refresh and try again");
        await tx.deliveryEvent.createMany({
          data: ids.map((id: string) => ({ jobId: id, status: "DELIVERED", note: `Pharmacy paid${ref ? " · ref " + ref : ""}`, actorId })),
        });
        return { count: ids.length, total: jobs.reduce((a: number, j: any) => a + n(j.pharmacyPayable), 0) };
      }, { timeout: 20000, maxWait: 10000 });
      return NextResponse.json({ success: true, ...out });
    }

    return NextResponse.json({ message: "Invalid action" }, { status: 400 });
  } catch (e: any) {
    return NextResponse.json({ message: e?.message || "Failed" }, { status: 400 });
  }
}
