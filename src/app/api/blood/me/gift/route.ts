import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/user";

export const dynamic = "force-dynamic";

const GIFT_AT = 5;
const clean = (v: unknown, max: number) =>
  typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, max) : "";

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const b = await req.json().catch(() => ({}));
    const phone = clean(b.phone, 20).replace(/[\s-]/g, "");
    const address = clean(b.address, 300);
    if (!/^(\+?88)?01[3-9]\d{8}$/.test(phone))
      return NextResponse.json({ error: "Enter a valid Bangladeshi mobile number" }, { status: 400 });
    if (address.length < 10)
      return NextResponse.json({ error: "Please enter your full delivery address" }, { status: 400 });
    const r = await prisma.bloodDonor.updateMany({
      where: { userId: user.id, suspended: false, verifiedDonations: { gte: GIFT_AT }, giftClaimedAt: null },
      data: { giftClaimedAt: new Date(), giftPhone: phone, giftAddress: address },
    });
    if (r.count === 0)
      return NextResponse.json({ error: "Gift is not available for this account, or it was already claimed" }, { status: 409 });
    return NextResponse.json({ success: true });
  } catch (e) {
    console.error("[BLOOD_GIFT_CLAIM]", e);
    return NextResponse.json({ error: "Failed to claim gift" }, { status: 500 });
  }
}
