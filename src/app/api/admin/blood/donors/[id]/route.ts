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

const DELETABLE_ROLES = ["CUSTOMER"];

export async function DELETE(req: Request, { params }: Ctx) {
  const auth = await requireRole(["SUPER_ADMIN"]);
  if (auth.error) return auth.error;
  const { id } = await params;
  const withAccount = new URL(req.url).searchParams.get("account") === "1";
  try {
    const donor = await prisma.bloodDonor.findUnique({ where: { id }, select: { userId: true, user: { select: { role: true } } } });
    if (!donor) return NextResponse.json({ error: "Donor not found" }, { status: 404 });
    if (withAccount) {
      if (!DELETABLE_ROLES.includes(String(donor.user?.role))) {
        return NextResponse.json({ error: "This account has another role (doctor, shop, etc). Delete the donor profile only, or suspend it." }, { status: 400 });
      }
      await prisma.user.delete({ where: { id: donor.userId } });
    } else {
      await prisma.bloodDonor.delete({ where: { id } });
    }
    return NextResponse.json({ success: true });
  } catch (e) {
    console.error("[ADMIN_DONOR_DELETE]", e);
    return NextResponse.json({ error: withAccount ? "Account has linked records and cannot be deleted. Delete the profile only." : "Failed to delete donor" }, { status: 409 });
  }
}
