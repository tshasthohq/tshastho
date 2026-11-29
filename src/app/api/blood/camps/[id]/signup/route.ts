import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/user";
import { nextEligibleDate } from "@/lib/blood-milestones";

export const dynamic = "force-dynamic";
const MAX_ACTIVE = 3;

type Ctx = { params: Promise<{ id: string }> };

export async function POST(_req: Request, { params }: Ctx) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  try {
    const donor = await prisma.bloodDonor.findUnique({
      where: { userId: user.id },
      select: { id: true, gender: true, lastDonationDate: true, isAvailable: true },
    });
    if (!donor) return NextResponse.json({ error: "Register as a donor first" }, { status: 403 });

    const camp = await prisma.bloodCamp.findUnique({ where: { id }, select: { status: true, startsAt: true, capacity: true } });
    if (!camp) return NextResponse.json({ error: "Camp not found" }, { status: 404 });
    const now = new Date();
    if (camp.status !== "OPEN" || camp.startsAt <= now)
      return NextResponse.json({ error: "This camp is no longer open" }, { status: 410 });
    if (!donor.isAvailable)
      return NextResponse.json({ error: "Resume donating in your profile before joining a camp" }, { status: 409 });

    const nd = nextEligibleDate(donor.lastDonationDate, donor.gender);
    if (nd && nd > camp.startsAt)
      return NextResponse.json({ error: `You can donate again on ${nd.toDateString()}, which is after this camp` }, { status: 409 });

    const existing = await prisma.bloodCampSignup.findUnique({ where: { campId_donorId: { campId: id, donorId: donor.id } } });
    if (existing && existing.status !== "CANCELLED")
      return NextResponse.json({ error: "You already joined this camp" }, { status: 409 });

    const active = await prisma.bloodCampSignup.count({
      where: { donorId: donor.id, status: "BOOKED", camp: { status: "OPEN", startsAt: { gt: now } } },
    });
    if (active >= MAX_ACTIVE)
      return NextResponse.json({ error: `You can join up to ${MAX_ACTIVE} upcoming camps at a time` }, { status: 429 });

    const booked = await prisma.bloodCampSignup.count({ where: { campId: id, status: { in: ["BOOKED", "ATTENDED"] } } });
    if (booked >= camp.capacity) return NextResponse.json({ error: "This camp is full" }, { status: 409 });

    if (existing) {
      await prisma.bloodCampSignup.update({ where: { id: existing.id }, data: { status: "BOOKED" } });
    } else {
      await prisma.bloodCampSignup.create({ data: { campId: id, donorId: donor.id } });
    }
    return NextResponse.json({ success: true }, { status: 201 });
  } catch (e: any) {
    if (e?.code === "P2002") return NextResponse.json({ error: "You already joined this camp" }, { status: 409 });
    console.error("[BLOOD_CAMP_JOIN]", e);
    return NextResponse.json({ error: "Failed to join camp" }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  try {
    const donor = await prisma.bloodDonor.findUnique({ where: { userId: user.id }, select: { id: true } });
    if (!donor) return NextResponse.json({ error: "Register as a donor first" }, { status: 403 });
    const signup = await prisma.bloodCampSignup.findUnique({ where: { campId_donorId: { campId: id, donorId: donor.id } } });
    if (!signup || signup.status !== "BOOKED")
      return NextResponse.json({ error: "No active booking found" }, { status: 404 });
    await prisma.bloodCampSignup.update({ where: { id: signup.id }, data: { status: "CANCELLED" } });
    return NextResponse.json({ success: true });
  } catch (e) {
    console.error("[BLOOD_CAMP_LEAVE]", e);
    return NextResponse.json({ error: "Failed to cancel booking" }, { status: 500 });
  }
}
