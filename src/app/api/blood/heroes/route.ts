import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";
const BAD = /https?:|www\.|@|\.com|\.net|\.bd/i;

export async function GET() {
  try {
    const rows = await prisma.bloodDonor.findMany({
      where: { showOnWall: true, verified: true, suspended: false, verifiedDonations: { gte: 1 } },
      select: { id: true, bloodGroup: true, district: true, verifiedDonations: true, user: { select: { name: true } } },
      orderBy: [{ verifiedDonations: "desc" }, { createdAt: "asc" }],
      take: 30,
    });
    const heroes = rows.map((r) => {
      const raw = (r.user?.name || "").trim();
      const first = raw.split(/\s+/)[0] || "";
      const name = !first || BAD.test(raw) ? "Donor" : first.slice(0, 20);
      return { id: r.id, name, bloodGroup: r.bloodGroup, district: r.district, count: r.verifiedDonations };
    });
    return NextResponse.json({ heroes }, { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" } });
  } catch (e) {
    console.error("[BLOOD_HEROES]", e);
    return NextResponse.json({ error: "Failed to load" }, { status: 500 });
  }
}
