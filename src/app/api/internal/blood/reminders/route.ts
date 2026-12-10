// POST /api/internal/blood/reminders: daily cron, "you can donate again" reminders
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { errorResponse, ErrorCodes } from "@/lib/errors";
import { sendPush } from "@/lib/push";
import { DONATION_GAP_DAYS } from "@/lib/blood-rules";

export const dynamic = "force-dynamic";

const DAY = 24 * 3600 * 1000;
const WINDOW_DAYS = 3; // catches donors even if one daily run was missed
const DEDUPE_DAYS = 30; // one reminder per donor per 30 days
const MAX = 500;
const PUSH_BATCH = 25;

export async function POST(req: Request) {
  const secret = req.headers.get("x-cron-secret");
  if (!secret || secret !== process.env.CRON_SECRET) {
    return errorResponse(ErrorCodes.AUTH_REQUIRED, "Invalid cron secret", 401);
  }
  try {
    const now = Date.now();
    const band = (gap: number) => ({
      gt: new Date(now - (gap + WINDOW_DAYS) * DAY),
      lte: new Date(now - gap * DAY),
    });
    const donors = await prisma.bloodDonor.findMany({
      where: {
        verified: true,
        isAvailable: true,
        OR: [
          { gender: "FEMALE", lastDonationDate: band(DONATION_GAP_DAYS.female) },
          { gender: { not: "FEMALE" }, lastDonationDate: band(DONATION_GAP_DAYS.male) },
        ],
      },
      select: { userId: true },
      take: MAX,
    });
    if (!donors.length) return NextResponse.json({ success: true, reminded: 0 });

    const already = await prisma.notification.findMany({
      where: {
        category: "BLOOD_REMIND",
        userId: { in: donors.map((d) => d.userId) },
        createdAt: { gt: new Date(now - DEDUPE_DAYS * DAY) },
      },
      select: { userId: true },
    });
    const skip = new Set(already.map((a) => a.userId));
    const todo = donors.filter((d) => !skip.has(d.userId));
    if (!todo.length) return NextResponse.json({ success: true, reminded: 0 });

    const title = "You can donate blood again";
    const message =
      "Your waiting period is over. If you are healthy, someone nearby may need your blood group. Thank you for being a donor.";
    await prisma.notification.createMany({
      data: todo.map((d) => ({ userId: d.userId, title, message, type: "info", category: "BLOOD_REMIND", link: "/blood-bank/me" })),
    });
    for (let i = 0; i < todo.length; i += PUSH_BATCH) {
      await Promise.allSettled(
        todo.slice(i, i + PUSH_BATCH).map((d) => sendPush(d.userId, { title, body: message, url: "/blood-bank/me", tag: "blood-remind" })),
      );
    }
    return NextResponse.json({ success: true, reminded: todo.length });
  } catch (error) {
    console.error("[BLOOD_REMIND_CRON]", error);
    return errorResponse(ErrorCodes.INTERNAL_ERROR, "Reminder run failed", 500);
  }
}
