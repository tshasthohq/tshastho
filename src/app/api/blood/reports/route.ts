import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/user";
import { clean } from "@/lib/blood";

export const dynamic = "force-dynamic";

const TARGETS = ["REQUEST", "DONOR"];
const REASONS = ["FAKE", "SPAM", "WRONG_INFO", "ABUSE", "OTHER"];
const DAILY_CAP = 10;

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const b = await req.json().catch(() => ({}));
    const targetType = String(b.targetType || "");
    const targetId = typeof b.targetId === "string" ? b.targetId : "";
    const reason = String(b.reason || "");
    if (!TARGETS.includes(targetType) || !targetId)
      return NextResponse.json({ error: "Invalid report target" }, { status: 400 });
    if (!REASONS.includes(reason))
      return NextResponse.json({ error: "Select a reason" }, { status: 400 });

    const ownerId =
      targetType === "REQUEST"
        ? (await prisma.bloodRequest.findUnique({ where: { id: targetId }, select: { requesterId: true } }))?.requesterId
        : (await prisma.bloodDonor.findUnique({ where: { id: targetId }, select: { userId: true } }))?.userId;
    if (!ownerId) return NextResponse.json({ error: "Not found" }, { status: 404 });
    if (ownerId === user.id)
      return NextResponse.json({ error: "You cannot report your own post or profile" }, { status: 400 });

    const today = await prisma.bloodReport.count({
      where: { reporterId: user.id, createdAt: { gt: new Date(Date.now() - 24 * 3600 * 1000) } },
    });
    if (today >= DAILY_CAP)
      return NextResponse.json({ error: "Daily report limit reached. Please try again tomorrow." }, { status: 429 });

    await prisma.bloodReport.create({
      data: { reporterId: user.id, targetType, targetId, reason, note: clean(b.note, 300) || null },
    });
    return NextResponse.json({ success: true }, { status: 201 });
  } catch (e: any) {
    if (e?.code === "P2002")
      return NextResponse.json({ error: "You already reported this" }, { status: 409 });
    console.error("[BLOOD_REPORT_POST]", e);
    return NextResponse.json({ error: "Failed to send report" }, { status: 500 });
  }
}
