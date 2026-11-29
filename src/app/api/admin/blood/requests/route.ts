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
    const where =
      status === "open" ? { status: { in: ["OPEN", "MATCHED"] as ("OPEN" | "MATCHED")[] } } : {};

    const [requests, total] = await Promise.all([
      prisma.bloodRequest.findMany({
        where,
        select: {
          id: true, bloodGroup: true, units: true, hospital: true, district: true,
          urgency: true, status: true, contactPhone: true, note: true, createdAt: true, requesterId: true,
          requester: { select: { name: true, phone: true } },
          _count: { select: { responses: true } },
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * PAGE,
        take: PAGE,
      }),
      prisma.bloodRequest.count({ where }),
    ]);
    const since = new Date(Date.now() - 7 * 24 * 3600 * 1000);
    const grouped = await prisma.bloodRequest.groupBy({
      by: ["requesterId"],
      where: { requesterId: { in: Array.from(new Set(requests.map((r) => r.requesterId))) }, createdAt: { gt: since } },
      _count: { _all: true },
    });
    const recent = new Map(grouped.map((g) => [g.requesterId, g._count._all]));
    const last10 = (v?: string | null) => (v || "").replace(/\D/g, "").slice(-10);
    const out = requests.map((r) => ({
      ...r,
      requesterRecent: recent.get(r.requesterId) ?? 0,
      phoneMismatch: !!r.requester?.phone && last10(r.requester.phone) !== last10(r.contactPhone),
    }));
    return NextResponse.json({ requests: out, total, pages: Math.ceil(total / PAGE) });
  } catch (e) {
    console.error("[ADMIN_BLOOD_REQ_GET]", e);
    return NextResponse.json({ error: "Failed to load requests" }, { status: 500 });
  }
}
