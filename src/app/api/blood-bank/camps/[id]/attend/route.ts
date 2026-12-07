import { NextResponse } from "next/server";
import { notifyVerified } from "@/lib/blood-notify";
import { prisma } from "@/lib/prisma";
import { bankCtx } from "@/lib/blood-camp-auth";
import { isEligible } from "@/lib/blood";

export const dynamic = "force-dynamic";
const DAY = 86400000;
type Ctx = { params: Promise<{ id: string }> };

export async function POST(req: Request, { params }: Ctx) {
  const a = await bankCtx();
  if ("res" in a) return a.res;
  const { id } = await params;
  let b: any;
  try { b = await req.json(); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  const signupId = String(b?.signupId ?? "");
  if (!signupId) return NextResponse.json({ error: "signupId required" }, { status: 400 });
  try {
    const camp = await prisma.bloodCamp.findUnique({ where: { id }, select: { bloodBankId: true, status: true, startsAt: true, endsAt: true } });
    if (!camp || camp.bloodBankId !== a.bankId) return NextResponse.json({ error: "Camp not found" }, { status: 404 });
    const now = Date.now();
    if (camp.status === "CANCELLED") return NextResponse.json({ error: "Camp was cancelled" }, { status: 409 });
    if (camp.startsAt.getTime() > now) return NextResponse.json({ error: "Camp has not started yet" }, { status: 409 });
    if (camp.endsAt.getTime() + DAY < now) return NextResponse.json({ error: "Attendance window closed" }, { status: 409 });

    const signup = await prisma.bloodCampSignup.findUnique({ where: { id: signupId }, select: { id: true, campId: true, donorId: true } });
    if (!signup || signup.campId !== id) return NextResponse.json({ error: "Signup not found" }, { status: 404 });

    const marked = await prisma.bloodCampSignup.updateMany({ where: { id: signupId, status: "BOOKED" }, data: { status: "ATTENDED" } });
    if (marked.count === 0) return NextResponse.json({ error: "Already marked or cancelled" }, { status: 409 });

    const donor = await prisma.bloodDonor.findUnique({ where: { id: signup.donorId }, select: { id: true, gender: true, lastDonationDate: true } });
    let donorUpdated = false;
    let donorNote: string | null = null;
    if (!donor) donorNote = "Donor profile not found";
    else if (!isEligible(donor.lastDonationDate, donor.gender)) donorNote = "Attendance saved, but the donor was not eligible yet so their record was not changed";
    else {
      await prisma.bloodDonor.update({ where: { id: donor.id }, data: { lastDonationDate: new Date(), totalDonations: { increment: 1 }, verifiedDonations: { increment: 1 } } });
      await notifyVerified(donor.id).catch(() => {});
      donorUpdated = true;
    }
    return NextResponse.json({ success: true, donorUpdated, donorNote });
  } catch (e) {
    console.error("[BANK_CAMP_ATTEND]", e);
    return NextResponse.json({ error: "Failed to mark attendance" }, { status: 500 });
  }
}
