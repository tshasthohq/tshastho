import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendPush } from "@/lib/push";
import { errorResponse, ErrorCodes } from "@/lib/errors";

export const dynamic = "force-dynamic";
const WINDOW_MS = 30 * 3600000;

export async function POST(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("x-cron-secret") !== secret) {
    return errorResponse(ErrorCodes.AUTH_REQUIRED, "Unauthorized", 401);
  }
  try {
    const now = new Date();
    const camps = await prisma.bloodCamp.findMany({
      where: { bloodBankId: { in: (await prisma.bloodBank.findMany({ where: { user: { status: "APPROVED" } }, select: { id: true } })).map((b) => b.id) }, status: "OPEN", startsAt: { gt: now, lte: new Date(now.getTime() + WINDOW_MS) } },
      select: { id: true, title: true, venue: true, startsAt: true },
    });
    let sent = 0;
    for (const camp of camps) {
      const signups = await prisma.bloodCampSignup.findMany({ where: { campId: camp.id, status: "BOOKED" }, select: { donorId: true } });
      if (!signups.length) continue;
      const donors = await prisma.bloodDonor.findMany({ where: { id: { in: signups.map((s) => s.donorId) } }, select: { userId: true } });
      const userIds = donors.map((d) => d.userId);
      if (!userIds.length) continue;
      const link = `/blood-bank/camps?camp=${camp.id}`;
      const done = await prisma.notification.findMany({ where: { category: "BLOOD_REMIND", link, userId: { in: userIds } }, select: { userId: true } });
      const have = new Set(done.map((n) => n.userId));
      const todo = userIds.filter((u) => !have.has(u));
      if (!todo.length) continue;
      const when = camp.startsAt.toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Dhaka" });
      const title = "Blood camp reminder";
      const message = `"${camp.title}" is on ${when} at ${camp.venue}. Please eat well and drink water before you come.`;
      await prisma.notification.createMany({
        data: todo.map((userId) => ({ userId, title, message, type: "info", category: "BLOOD_REMIND", link })),
      });
      for (const userId of todo) {
        try { await sendPush(userId, { title, body: message, url: link, tag: `camp-${camp.id}` }); } catch {}
      }
      sent += todo.length;
    }
    return NextResponse.json({ success: true, camps: camps.length, reminded: sent });
  } catch (e) {
    console.error("[BLOOD_CAMP_REMINDERS]", e);
    return errorResponse(ErrorCodes.INTERNAL_ERROR, "Failed", 500);
  }
}
