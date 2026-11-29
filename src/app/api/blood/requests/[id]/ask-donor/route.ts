import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/user";
import { groupLabel, isEligible } from "@/lib/blood";
import { sendPush } from "@/lib/push";

export const dynamic = "force-dynamic";
const MAX_ASKS_PER_REQUEST = 5;

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;

  try {
    const b = await req.json().catch(() => ({}));
    const donorId = typeof b.donorId === "string" ? b.donorId : "";
    if (!donorId) return NextResponse.json({ error: "Donor is required" }, { status: 400 });

    const request = await prisma.bloodRequest.findUnique({
      where: { id },
      select: { requesterId: true, status: true, bloodGroup: true, units: true, hospital: true, district: true, urgency: true, expiresAt: true },
    });
    if (!request) return NextResponse.json({ error: "Request not found" }, { status: 404 });
    if (request.requesterId !== user.id)
      return NextResponse.json({ error: "Not allowed" }, { status: 403 });
    if (request.status !== "OPEN" || (request.expiresAt && request.expiresAt < new Date()))
      return NextResponse.json({ error: "This request is no longer open" }, { status: 410 });

    const donor = await prisma.bloodDonor.findUnique({
      where: { id: donorId },
      select: { userId: true, bloodGroup: true, gender: true, lastDonationDate: true, isAvailable: true },
    });
    if (!donor) return NextResponse.json({ error: "Donor not found" }, { status: 404 });
    if (donor.userId === user.id)
      return NextResponse.json({ error: "You cannot ask yourself" }, { status: 400 });
    if (donor.bloodGroup !== request.bloodGroup)
      return NextResponse.json({ error: "Donor blood group does not match this request" }, { status: 400 });
    if (!donor.isAvailable || !isEligible(donor.lastDonationDate, donor.gender))
      return NextResponse.json({ error: "This donor is not available right now" }, { status: 409 });

    const link = `/blood-bank?ask=${id}`;
    const [already, asked] = await Promise.all([
      prisma.notification.findFirst({ where: { userId: donor.userId, category: "BLOOD_ASK", link }, select: { id: true } }),
      prisma.notification.count({ where: { category: "BLOOD_ASK", link } }),
    ]);
    if (already) return NextResponse.json({ error: "You already asked this donor" }, { status: 409 });
    if (asked >= MAX_ASKS_PER_REQUEST)
      return NextResponse.json({ error: "You have asked enough donors for this request. Please wait for responses." }, { status: 429 });

    const urgent = request.urgency === "CRITICAL";
    const title = `${urgent ? "Urgent: " : ""}${groupLabel(request.bloodGroup)} blood needed`;
    const message = `A patient needs ${request.units} bag(s) at ${request.hospital}, ${request.district}. Open Blood Requests and tap Respond if you can help.`;
    await prisma.notification.create({
      data: { userId: donor.userId, title, message, type: "alert", category: "BLOOD_ASK", link },
    });
    try {
      await sendPush(donor.userId, { title, body: message, url: link, tag: `blood-ask-${id}` });
    } catch (e) {
      console.error("[BLOOD_ASK_PUSH]", e);
    }

    return NextResponse.json({ success: true });
  } catch (e) {
    console.error("[BLOOD_ASK_DONOR]", e);
    return NextResponse.json({ error: "Failed to send request" }, { status: 500 });
  }
}
