import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth/guards";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Ctx) {
  const auth = await requireRole(["SUPER_ADMIN"]);
  if (auth.error) return auth.error;
  const { id } = await params;
  let b: any;
  try { b = await req.json(); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  if (typeof b?.suspended !== "boolean") return NextResponse.json({ error: "suspended must be true or false" }, { status: 400 });
  const reason = String(b?.reason ?? "").trim().slice(0, 200) || "Admin moderation";
  try {
    const donor = await prisma.bloodDonor.findUnique({ where: { id }, select: { userId: true } });
    if (!donor) return NextResponse.json({ error: "Donor not found" }, { status: 404 });
    await prisma.bloodDonor.update({
      where: { id },
      data: b.suspended
        ? { suspended: true, suspendedReason: reason, isAvailable: false }
        : { suspended: false, suspendedReason: null },
    });
    await prisma.notification.create({
      data: {
        userId: donor.userId,
        title: b.suspended ? "Your donor profile was paused" : "Your donor profile was reinstated",
        message: b.suspended
          ? "An admin paused your donor profile. You will not receive blood requests. Please contact support if you think this is a mistake."
          : "An admin reinstated your donor profile. Open My blood profile and switch availability on when you are ready.",
        type: "info",
        category: "BLOOD_ALERT",
        link: "/blood-bank/me",
      },
    });
    return NextResponse.json({ success: true, suspended: b.suspended });
  } catch (e) {
    console.error("[ADMIN_DONOR_SUSPEND]", e);
    return NextResponse.json({ error: "Failed to update donor" }, { status: 500 });
  }
}
