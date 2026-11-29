import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendPush } from "@/lib/push";
import { errorResponse, ErrorCodes } from "@/lib/errors";

export const dynamic = "force-dynamic";
const HOUR = 3600000;
const DAY = 24 * HOUR;

export async function POST(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("x-cron-secret") !== secret) {
    return errorResponse(ErrorCodes.AUTH_REQUIRED, "Unauthorized", 401);
  }
  try {
    const now = Date.now();
    const requests = await prisma.bloodRequest.findMany({
      where: {
        status: { in: ["OPEN", "MATCHED"] },
        createdAt: { gt: new Date(now - 14 * DAY) },
        OR: [
          { neededBy: null, createdAt: { lt: new Date(now - 24 * HOUR) } },
          { neededBy: { lt: new Date(now - 6 * HOUR) } },
        ],
      },
      select: { id: true, requesterId: true, hospital: true },
      take: 500,
    });
    let sent = 0;
    for (const r of requests) {
      const link = `/blood-bank/me?followup=${r.id}`;
      const done = await prisma.notification.findFirst({
        where: { userId: r.requesterId, category: "BLOOD_REMIND", link },
        select: { id: true },
      });
      if (done) continue;
      const title = "Did you get the blood you needed?";
      const message = `Your request at ${r.hospital} is still open. If you got blood, please mark it as received; if not needed any more, cancel it, so donors are not contacted unnecessarily.`;
      await prisma.notification.create({ data: { userId: r.requesterId, title, message, type: "info", category: "BLOOD_REMIND", link } });
      try { await sendPush(r.requesterId, { title, body: message, url: link, tag: `followup-${r.id}` }); } catch {}
      sent++;
    }
    return NextResponse.json({ success: true, checked: requests.length, reminded: sent });
  } catch (e) {
    console.error("[BLOOD_REQUEST_FOLLOWUPS]", e);
    return errorResponse(ErrorCodes.INTERNAL_ERROR, "Failed", 500);
  }
}
