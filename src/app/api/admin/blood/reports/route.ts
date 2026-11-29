import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth/guards";

export const dynamic = "force-dynamic";
const PAGE = 30;

export async function GET(req: Request) {
  const auth = await requireRole(["SUPER_ADMIN"]);
  if (auth.error) return auth.error;
  try {
    const sp = new URL(req.url).searchParams;
    const status = sp.get("status") || "open";
    const page = Math.max(1, Number(sp.get("page")) || 1);
    const where = status === "open" ? { status: "OPEN" } : {};

    const [rows, total] = await Promise.all([
      prisma.bloodReport.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * PAGE, take: PAGE }),
      prisma.bloodReport.count({ where }),
    ]);

    const reqIds = rows.filter((r) => r.targetType === "REQUEST").map((r) => r.targetId);
    const donorIds = rows.filter((r) => r.targetType === "DONOR").map((r) => r.targetId);
    const [reqs, donors, counts] = await Promise.all([
      reqIds.length
        ? prisma.bloodRequest.findMany({
            where: { id: { in: reqIds } },
            select: {
              id: true, bloodGroup: true, hospital: true, district: true, status: true,
              contactPhone: true, note: true, requester: { select: { name: true, phone: true } },
            },
          })
        : [],
      donorIds.length
        ? prisma.bloodDonor.findMany({
            where: { id: { in: donorIds } },
            select: { id: true, bloodGroup: true, district: true, verified: true, isAvailable: true, user: { select: { name: true, phone: true } } },
          })
        : [],
      rows.length
        ? prisma.bloodReport.groupBy({
            by: ["targetType", "targetId"],
            where: { status: "OPEN", OR: rows.map((r) => ({ targetType: r.targetType, targetId: r.targetId })) },
            _count: { _all: true },
          })
        : [],
    ]);

    const reqMap = new Map(reqs.map((r: any) => [r.id, r]));
    const donorMap = new Map(donors.map((d: any) => [d.id, d]));
    const countMap = new Map(counts.map((c: any) => [`${c.targetType}:${c.targetId}`, c._count._all]));

    const reports = rows.map((r) => ({
      ...r,
      target: (r.targetType === "REQUEST" ? reqMap.get(r.targetId) : donorMap.get(r.targetId)) ?? null,
      openCount: countMap.get(`${r.targetType}:${r.targetId}`) ?? 0,
    }));
    return NextResponse.json({ reports, total, pages: Math.ceil(total / PAGE) });
  } catch (e) {
    console.error("[ADMIN_BLOOD_REPORTS_GET]", e);
    return NextResponse.json({ error: "Failed to load reports" }, { status: 500 });
  }
}
