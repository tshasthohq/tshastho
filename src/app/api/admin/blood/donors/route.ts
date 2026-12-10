import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth/guards";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const auth = await requireRole(["SUPER_ADMIN"]);
  if (auth.error) return auth.error;
  const status = new URL(req.url).searchParams.get("status");
  const where = status === "verified" ? { verified: true } : status === "all" ? {} : { verified: false };
  try {
    const donors = await prisma.bloodDonor.findMany({
      where,
      orderBy: { id: "desc" },
      take: 100,
      select: {
        id: true, bloodGroup: true, gender: true, district: true, upazila: true,
        verified: true, suspended: true, suspendedReason: true, nidUploadedAt: true,
        user: { select: { name: true, phone: true } },
      },
    });
    return NextResponse.json({ donors }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("[ADMIN_DONORS_GET]", e);
    return NextResponse.json({ error: "Failed to load donors" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const auth = await requireRole(["SUPER_ADMIN"]);
  if (auth.error) return auth.error;
  let b: any;
  try { b = await req.json(); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  if (typeof b?.donorId !== "string" || typeof b?.verified !== "boolean")
    return NextResponse.json({ error: "donorId and verified are required" }, { status: 400 });
  try {
    const r = await prisma.bloodDonor.updateMany({ where: { id: b.donorId }, data: { verified: b.verified } });
    if (r.count === 0) return NextResponse.json({ error: "Donor not found" }, { status: 404 });
    if (b.verified) {
      try {
        const d = await prisma.bloodDonor.findUnique({ where: { id: b.donorId }, select: { userId: true } });
        if (d) await prisma.notification.create({ data: { userId: d.userId, title: "You are verified!", message: "Your donor profile is approved. You now appear in the donor list and can receive blood requests.", type: "info", category: "BLOOD_MILESTONE", link: "/blood-bank/me" } });
      } catch {}
    }
    return NextResponse.json({ success: true });
  } catch (e) {
    console.error("[ADMIN_DONORS_PATCH]", e);
    return NextResponse.json({ error: "Failed to update donor" }, { status: 500 });
  }
}
