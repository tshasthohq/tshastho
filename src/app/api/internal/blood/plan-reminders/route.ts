import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendPush } from "@/lib/push";
import { errorResponse, ErrorCodes } from "@/lib/errors";

export const dynamic = "force-dynamic";
const DAY = 86400000;

export async function POST(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("x-cron-secret") !== secret) {
    return errorResponse(ErrorCodes.AUTH_REQUIRED, "Unauthorized", 401);
  }
  try {
    const now = Date.now();
    // plans nobody acted on for 30 days are switched off
    const expired = await prisma.bloodRegularPlan.updateMany({
      where: { active: true, nextDueAt: { lt: new Date(now - 30 * DAY) } },
      data: { active: false },
    });
    const plans = await prisma.bloodRegularPlan.findMany({
      where: { active: true, nextDueAt: { lte: new Date(now + 4 * DAY) } },
      select: { id: true, requesterId: true, patientName: true, nextDueAt: true },
      take: 500,
    });
    let reminded = 0;
    for (const p of plans) {
      const link = `/blood-bank/request?plan=${p.id}`;
      const recent = await prisma.notification.findFirst({
        where: { userId: p.requesterId, category: "BLOOD_REMIND", link, createdAt: { gt: new Date(now - 3 * DAY) } },
        select: { id: true },
      });
      if (recent) continue;
      const when = p.nextDueAt.toLocaleDateString("en-GB", { dateStyle: "medium", timeZone: "Asia/Dhaka" });
      const title = "Regular blood plan reminder";
      const message = `Blood for ${p.patientName} is due around ${when}. Tap to post the request in one step.`;
      await prisma.notification.create({ data: { userId: p.requesterId, title, message, type: "info", category: "BLOOD_REMIND", link } });
      try { await sendPush(p.requesterId, { title, body: message, url: link, tag: `plan-${p.id}` }); } catch {}
      reminded++;
    }
    return NextResponse.json({ success: true, reminded, expired: expired.count });
  } catch (e) {
    console.error("[BLOOD_PLAN_REMINDERS]", e);
    return errorResponse(ErrorCodes.INTERNAL_ERROR, "Failed", 500);
  }
}
