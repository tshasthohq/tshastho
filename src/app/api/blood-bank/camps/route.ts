import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { bankCtx } from "@/lib/blood-camp-auth";

export const dynamic = "force-dynamic";
const HOUR = 3600000;
const DAY = 24 * HOUR;
const MAX_OPEN = 10;

export async function GET() {
  const a = await bankCtx();
  if ("res" in a) return a.res;
  try {
    const camps = await prisma.bloodCamp.findMany({
      where: { bloodBankId: a.bankId },
      orderBy: { startsAt: "desc" },
      take: 30,
      include: { signups: { select: { status: true } } },
    });
    const out = camps.map((c) => {
      const { signups, ...rest } = c;
      return {
        ...rest,
        booked: signups.filter((s) => s.status === "BOOKED").length,
        attended: signups.filter((s) => s.status === "ATTENDED").length,
      };
    });
    return NextResponse.json({ camps: out }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("[BANK_CAMPS_GET]", e);
    return NextResponse.json({ error: "Failed to load camps" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const a = await bankCtx();
  if ("res" in a) return a.res;
  let b: any;
  try { b = await req.json(); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }

  const title = String(b?.title ?? "").trim();
  const venue = String(b?.venue ?? "").trim();
  const upazila = String(b?.upazila ?? "").trim() || null;
  const note = String(b?.note ?? "").trim() || null;
  const startsAt = new Date(b?.startsAt);
  const endsAt = new Date(b?.endsAt);
  const capacity = Number(b?.capacity ?? 50);
  const now = Date.now();

  if (title.length < 3 || title.length > 80) return NextResponse.json({ error: "Title must be 3-80 characters" }, { status: 400 });
  if (venue.length < 3 || venue.length > 120) return NextResponse.json({ error: "Venue must be 3-120 characters" }, { status: 400 });
  if ((upazila && upazila.length > 60) || (note && note.length > 300)) return NextResponse.json({ error: "Upazila or note too long" }, { status: 400 });
  if (isNaN(startsAt.getTime()) || isNaN(endsAt.getTime())) return NextResponse.json({ error: "Invalid date" }, { status: 400 });
  if (startsAt.getTime() <= now) return NextResponse.json({ error: "Camp must start in the future" }, { status: 400 });
  if (startsAt.getTime() > now + 180 * DAY) return NextResponse.json({ error: "Camp can be at most 180 days ahead" }, { status: 400 });
  if (endsAt <= startsAt) return NextResponse.json({ error: "End must be after start" }, { status: 400 });
  if (endsAt.getTime() - startsAt.getTime() > 12 * HOUR) return NextResponse.json({ error: "Camp can be at most 12 hours long" }, { status: 400 });
  if (!Number.isInteger(capacity) || capacity < 1 || capacity > 1000) return NextResponse.json({ error: "Capacity must be 1-1000" }, { status: 400 });

  try {
    const bank = await prisma.bloodBank.findUnique({ where: { id: a.bankId }, select: { district: true } });
    if (!bank?.district) return NextResponse.json({ error: "Bank district missing" }, { status: 400 });

    const open = await prisma.bloodCamp.count({ where: { bloodBankId: a.bankId, status: "OPEN", startsAt: { gt: new Date() } } });
    if (open >= MAX_OPEN) return NextResponse.json({ error: `Up to ${MAX_OPEN} upcoming camps at a time` }, { status: 429 });

    const camp = await prisma.bloodCamp.create({
      data: { bloodBankId: a.bankId, title, venue, district: bank.district, upazila, startsAt, endsAt, capacity, note },
    });
    return NextResponse.json({ success: true, camp }, { status: 201 });
  } catch (e) {
    console.error("[BANK_CAMPS_POST]", e);
    return NextResponse.json({ error: "Failed to create camp" }, { status: 500 });
  }
}
