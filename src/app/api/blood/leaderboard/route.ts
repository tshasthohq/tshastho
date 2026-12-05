import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const MIN_TEAM = 3;
const BAD = /https?:|www\.|@|\.com|\.net|\.bd/i;

export async function GET() {
  try {
    const [rows, byDistrict] = await Promise.all([
      prisma.bloodDonor.findMany({
        where: { team: { not: null }, suspended: false },
        select: { team: true },
        take: 20000,
      }),
      prisma.bloodDonor.groupBy({
        by: ["district"],
        where: { suspended: false },
        _count: { _all: true },
        orderBy: { _count: { district: "desc" } },
        take: 10,
      }),
    ]);

    const map = new Map<string, { name: string; count: number }>();
    for (const r of rows) {
      const name = (r.team || "").trim();
      if (!name || BAD.test(name)) continue;
      const key = name.toLowerCase();
      const cur = map.get(key);
      if (cur) cur.count++;
      else map.set(key, { name, count: 1 });
    }
    const teams = [...map.values()]
      .filter((t) => t.count >= MIN_TEAM)
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    return NextResponse.json(
      { teams, districts: byDistrict.map((d) => ({ name: d.district, count: d._count._all })), minTeam: MIN_TEAM },
      { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" } }
    );
  } catch (e) {
    console.error("[BLOOD_LEADERBOARD]", e);
    return NextResponse.json({ error: "Failed to load" }, { status: 500 });
  }
}
