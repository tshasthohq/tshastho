import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { bankCtx } from "@/lib/blood-camp-auth";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Ctx) {
  const a = await bankCtx();
  if ("res" in a) return a.res;
  const { id } = await params;
  let b: any;
  try { b = await req.json(); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  const action = String(b?.action ?? "");
  if (action !== "CANCEL" && action !== "DONE") return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  try {
    const camp = await prisma.bloodCamp.findUnique({ where: { id }, select: { bloodBankId: true, title: true, startsAt: true } });
    if (!camp || camp.bloodBankId !== a.bankId) return NextResponse.json({ error: "Camp not found" }, { status: 404 });

    if (action === "DONE") {
      if (camp.startsAt > new Date()) return NextResponse.json({ error: "Camp has not started yet" }, { status: 409 });
      const r = await prisma.bloodCamp.updateMany({ where: { id, status: "OPEN" }, data: { status: "DONE" } });
      if (r.count === 0) return NextResponse.json({ error: "Camp is not open" }, { status: 409 });
      return NextResponse.json({ success: true });
    }

    const r = await prisma.bloodCamp.updateMany({ where: { id, status: "OPEN" }, data: { status: "CANCELLED" } });
    if (r.count === 0) return NextResponse.json({ error: "Camp is not open" }, { status: 409 });

    const booked = await prisma.bloodCampSignup.findMany({ where: { campId: id, status: "BOOKED" }, select: { donorId: true } });
    let notified = 0;
    if (booked.length) {
      const donors = await prisma.bloodDonor.findMany({ where: { id: { in: booked.map((s) => s.donorId) } }, select: { userId: true } });
      if (donors.length) {
        await prisma.notification.createMany({
          data: donors.map((d) => ({
            userId: d.userId,
            title: "Blood donation camp cancelled",
            message: `"${camp.title}" has been cancelled by the organiser. Sorry for the inconvenience.`,
            type: "alert",
            category: "BLOOD_ALERT",
            link: "/blood-bank/camps",
          })),
        });
        notified = donors.length;
      }
    }
    return NextResponse.json({ success: true, notified });
  } catch (e) {
    console.error("[BANK_CAMP_PATCH]", e);
    return NextResponse.json({ error: "Failed to update camp" }, { status: 500 });
  }
}
