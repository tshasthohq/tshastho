import { limitByIp } from "@/lib/blood-rate-limit";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/user";
import { clean } from "@/lib/blood";

export const dynamic = "force-dynamic";
const COUNTED = ["BOOKED", "ATTENDED"];

export async function GET(req: Request) {
  const lim = limitByIp(req, "blood-camps", 60, 60_000);
  if (!lim.ok) return NextResponse.json({ error: "Too many requests. Please slow down." }, { status: 429, headers: { "Retry-After": String(lim.retryAfter) } });
  try {
    const district = clean(new URL(req.url).searchParams.get("district"));
    const camps = await prisma.bloodCamp.findMany({
      where: { bloodBankId: { in: (await prisma.bloodBank.findMany({ where: { user: { status: "APPROVED" } }, select: { id: true } })).map((b) => b.id) }, status: "OPEN", startsAt: { gt: new Date() }, ...(district ? { district } : {}) },
      orderBy: { startsAt: "asc" },
      take: 30,
      select: {
        id: true, bloodBankId: true, title: true, venue: true, district: true, upazila: true,
        startsAt: true, endsAt: true, capacity: true, note: true,
        _count: { select: { signups: { where: { status: { in: COUNTED } } } } },
      },
    });
    const ids = camps.map((c) => c.id);
    const bankIds = Array.from(new Set(camps.map((c) => c.bloodBankId)));

    const user = await getCurrentUser();
    const donor = user ? await prisma.bloodDonor.findUnique({ where: { userId: user.id }, select: { id: true } }) : null;
    const [banks, mine] = await Promise.all([
      bankIds.length ? prisma.bloodBank.findMany({ where: { id: { in: bankIds } }, select: { id: true, name: true, phone: true } }) : [],
      donor && ids.length ? prisma.bloodCampSignup.findMany({ where: { donorId: donor.id, campId: { in: ids } }, select: { campId: true, status: true } }) : [],
    ]);
    const bankMap = new Map(banks.map((b: any) => [b.id, b]));
    const mineMap = new Map(mine.map((m: any) => [m.campId, m.status]));

    const out = camps.map((c) => {
      const booked = c._count.signups;
      const bank: any = bankMap.get(c.bloodBankId);
      return {
        id: c.id, title: c.title, venue: c.venue, district: c.district, upazila: c.upazila,
        startsAt: c.startsAt, endsAt: c.endsAt, note: c.note, capacity: c.capacity,
        spotsLeft: Math.max(0, c.capacity - booked),
        bank: bank ? { name: bank.name, phone: bank.phone } : null,
        mine: mineMap.get(c.id) ?? null,
      };
    });
    return NextResponse.json({ camps: out }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("[BLOOD_CAMPS_GET]", e);
    return NextResponse.json({ error: "Failed to load camps" }, { status: 500 });
  }
}
