import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth/guards";

export const dynamic = "force-dynamic";
const GIFT_AT = 5;

function denied(a: any) {
  return a.error instanceof Response ? a.error : NextResponse.json({ error: "Forbidden" }, { status: 403 });
}

export async function GET() {
  const a: any = await requireRole(["SUPER_ADMIN"]);
  if (a?.error) return denied(a);
  try {
    const [rows, waiting] = await Promise.all([
      prisma.bloodDonor.findMany({
        where: { giftClaimedAt: { not: null } },
        select: {
          id: true, bloodGroup: true, verifiedDonations: true, giftClaimedAt: true, giftSentAt: true,
          giftPhone: true, giftAddress: true, user: { select: { name: true, email: true } },
        },
        orderBy: { giftClaimedAt: "asc" },
        take: 200,
      }),
      prisma.bloodDonor.count({ where: { verifiedDonations: { gte: GIFT_AT }, giftClaimedAt: null, suspended: false } }),
    ]);
    return NextResponse.json({ rows, waiting });
  } catch (e) {
    console.error("[ADMIN_BLOOD_GIFTS_GET]", e);
    return NextResponse.json({ error: "Failed to load" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const a: any = await requireRole(["SUPER_ADMIN"]);
  if (a?.error) return denied(a);
  try {
    const b = await req.json().catch(() => ({}));
    const id = typeof b.donorId === "string" ? b.donorId : "";
    if (!id) return NextResponse.json({ error: "donorId required" }, { status: 400 });
    const r = await prisma.bloodDonor.updateMany({
      where: { id, giftClaimedAt: { not: null }, giftSentAt: null },
      data: { giftSentAt: new Date() },
    });
    if (r.count === 0) return NextResponse.json({ error: "Not found or already sent" }, { status: 409 });
    return NextResponse.json({ success: true });
  } catch (e) {
    console.error("[ADMIN_BLOOD_GIFTS_PATCH]", e);
    return NextResponse.json({ error: "Failed to update" }, { status: 500 });
  }
}
