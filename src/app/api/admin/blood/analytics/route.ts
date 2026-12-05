import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth/guards";

export const dynamic = "force-dynamic";
const DAY = 86400000;
const dhakaDay = (d: Date) => new Date(d.getTime() + 6 * 3600000).toISOString().slice(0, 10);

export async function GET() {
  const a: any = await requireRole(["SUPER_ADMIN"]);
  if (a?.error) return a.error instanceof Response ? a.error : NextResponse.json({ error: "Forbidden" }, { status: 403 });
  try {
    const now = Date.now();
    const since = new Date(now - 30 * DAY);
    const [reqStatus, reqComponent, recent, openByGroup, donorsTotal, donorsByGroup, donated90, respStatus, banks, offers, campsUpcoming, attended, openReports, plans] =
      await Promise.all([
        prisma.bloodRequest.groupBy({ by: ["status"], where: { createdAt: { gte: since } }, _count: { _all: true } }),
        prisma.bloodRequest.groupBy({ by: ["component"], where: { createdAt: { gte: since } }, _count: { _all: true } }),
        prisma.bloodRequest.findMany({ where: { createdAt: { gte: since } }, select: { createdAt: true }, take: 5000 }),
        prisma.bloodRequest.groupBy({ by: ["bloodGroup"], where: { status: { in: ["OPEN", "MATCHED"] } }, _count: { _all: true } }),
        prisma.bloodDonor.count(),
        prisma.bloodDonor.groupBy({ by: ["bloodGroup"], where: { isAvailable: true }, _count: { _all: true } }),
        prisma.bloodDonor.count({ where: { lastDonationDate: { gte: new Date(now - 90 * DAY) } } }),
        prisma.bloodRequestResponse.groupBy({ by: ["status"], _count: { _all: true } }),
        prisma.bloodBank.count({ where: { user: { status: "APPROVED" } } }),
        prisma.bloodBankOffer.count({ where: { status: "ACTIVE" } }),
        prisma.bloodCamp.count({ where: { status: "OPEN", startsAt: { gt: new Date(now) } } }),
        prisma.bloodCampSignup.count({ where: { status: "ATTENDED" } }),
        prisma.bloodReport.count({ where: { status: "OPEN" } }),
        prisma.bloodRegularPlan.count({ where: { active: true } }),
      ]);

    const [srcRows, refTotal] = await Promise.all([
      prisma.bloodDonor.groupBy({ by: ["signupSource"], _count: { _all: true } }),
      prisma.bloodDonor.count({ where: { referredById: { not: null } } }),
      ]);
    
    const byStatus: Record<string, number> = {};
    for (const r of reqStatus) byStatus[r.status] = r._count._all;
    const total30 = Object.values(byStatus).reduce((s, n) => s + n, 0);
    const fulfilled = byStatus["FULFILLED"] || 0;

    const perDayMap: Record<string, number> = {};
    for (let i = 29; i >= 0; i--) perDayMap[dhakaDay(new Date(now - i * DAY))] = 0;
    for (const r of recent) { const k = dhakaDay(r.createdAt); if (k in perDayMap) perDayMap[k]++; }

    const availMap: Record<string, number> = {};
    for (const d of donorsByGroup) availMap[d.bloodGroup as string] = d._count._all;
    const supplyGap = openByGroup
      .map((g) => ({ group: g.bloodGroup as string, open: g._count._all, donors: availMap[g.bloodGroup as string] || 0 }))
      .sort((x, y) => (y.open - y.donors) - (x.open - x.donors));

    return NextResponse.json({
      requests: {
        total30, byStatus, fillRate: total30 ? Math.round((fulfilled / total30) * 100) : null,
        byComponent: Object.fromEntries(reqComponent.map((c) => [c.component, c._count._all])),
        perDay: Object.entries(perDayMap).map(([date, count]) => ({ date, count })),
      },
      donors: { total: donorsTotal, available: Object.values(availMap).reduce((s, n) => s + n, 0), donated90 },
      supplyGap,
      sources: Object.fromEntries(srcRows.map((x) => [x.signupSource || "direct", x._count._all])),
      referred: refTotal,
      responses: Object.fromEntries(respStatus.map((r) => [r.status, r._count._all])),
      banks: { approved: banks, activeOffers: offers },
      camps: { upcoming: campsUpcoming, attended },
      moderation: { openReports },
      plans: { active: plans },
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("[BLOOD_ANALYTICS]", e);
    return NextResponse.json({ error: "Failed to load analytics" }, { status: 500 });
  }
}
