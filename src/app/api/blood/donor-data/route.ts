import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/user";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const donor = await prisma.bloodDonor.findUnique({ where: { userId: user.id } });
    if (!donor) return NextResponse.json({ error: "No donor profile found" }, { status: 404 });
    const [responses, camps] = await Promise.all([
      prisma.bloodRequestResponse.findMany({ where: { donorId: donor.id }, select: { requestId: true, status: true } }),
      prisma.bloodCampSignup.findMany({ where: { donorId: donor.id }, select: { campId: true, status: true, createdAt: true } }),
    ]);
    const data = { exportedAt: new Date().toISOString(), donor, responses, camps };
    return new NextResponse(JSON.stringify(data, null, 2), {
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": 'attachment; filename="my-donor-data.json"',
        "Cache-Control": "no-store",
      },
    });
  } catch (e) {
    console.error("[DONOR_DATA_GET]", e);
    return NextResponse.json({ error: "Failed to export data" }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  let b: any;
  try { b = await req.json(); } catch { b = null; }
  if (b?.confirm !== "DELETE") return NextResponse.json({ error: 'Type "DELETE" to confirm' }, { status: 400 });
  try {
    const donor = await prisma.bloodDonor.findUnique({ where: { userId: user.id }, select: { id: true } });
    if (!donor) return NextResponse.json({ error: "No donor profile found" }, { status: 404 });
    await prisma.$transaction([
      prisma.bloodCampSignup.deleteMany({ where: { donorId: donor.id } }),
      prisma.bloodDonor.delete({ where: { id: donor.id } }),
    ]);
    return NextResponse.json({ success: true });
  } catch (e: any) {
    if (e?.code === "P2003") return NextResponse.json({ error: "Could not delete right now. Please contact support." }, { status: 409 });
    console.error("[DONOR_DATA_DELETE]", e);
    return NextResponse.json({ error: "Failed to delete profile" }, { status: 500 });
  }
}
