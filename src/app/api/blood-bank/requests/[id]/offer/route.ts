import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { clean, groupLabel } from "@/lib/blood";
import { getBankContext, logAction } from "@/lib/blood-bank";
import { CROSSMATCH_VALID_HOURS } from "@/lib/blood-rules";

export const dynamic = "force-dynamic";
const HOLD_HOURS = 6;

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await getBankContext();
  if ("error" in ctx) return ctx.error;
  const { bankId, userId } = ctx;
  const { id } = await params;

  try {
    const b = await req.json().catch(() => ({}));
    const [request, bank] = await Promise.all([
      prisma.bloodRequest.findUnique({
        where: { id },
        select: { requesterId: true, bloodGroup: true, units: true, hospital: true, district: true, status: true, expiresAt: true },
      }),
      prisma.bloodBank.findUnique({ where: { id: bankId }, select: { name: true, phone: true, district: true } }),
    ]);
    if (!request || !bank) return NextResponse.json({ error: "Request not found" }, { status: 404 });
    if (request.district !== bank.district)
      return NextResponse.json({ error: "This request is in a different district" }, { status: 403 });
    if (!["OPEN", "MATCHED"].includes(request.status) || (request.expiresAt && request.expiresAt < new Date()))
      return NextResponse.json({ error: "This request is no longer open" }, { status: 410 });

    const available = await prisma.bloodBag.count({
      where: { bloodBankId: bankId, bloodGroup: request.bloodGroup, status: "AVAILABLE", testsClear: true, expiresAt: { gt: new Date() }, crossmatches: { none: { result: "COMPATIBLE", doneAt: { gt: new Date(Date.now() - CROSSMATCH_VALID_HOURS * 3600000) } } } },
    });
    if (available < 1)
      return NextResponse.json({ error: `You have no tested ${groupLabel(request.bloodGroup)} bags right now` }, { status: 409 });

    const units = Math.min(available, request.units, Math.max(1, Math.floor(Number(b.units)) || 1));
    const message = clean(b.message, 200) || null;
    const holdUntil = new Date(Date.now() + HOLD_HOURS * 3600000);

    const prev = await prisma.bloodBankOffer.findUnique({
      where: { requestId_bloodBankId: { requestId: id, bloodBankId: bankId } },
      select: { status: true, holdUntil: true, units: true },
    });
    const fresh = !prev || prev.status !== "ACTIVE" || prev.holdUntil < new Date() || prev.units !== units;

    await prisma.bloodBankOffer.upsert({
      where: { requestId_bloodBankId: { requestId: id, bloodBankId: bankId } },
      create: { requestId: id, bloodBankId: bankId, units, message, holdUntil },
      update: { units, message, status: "ACTIVE", holdUntil },
    });

    try {
      if (fresh) await prisma.notification.create({
        data: {
          userId: request.requesterId,
          title: `${bank.name} can help`,
          message: `${bank.name} has ${units} bag(s) of ${groupLabel(request.bloodGroup)} for ${request.hospital}. Call ${bank.phone} to confirm.`,
          type: "info",
          category: "BLOOD_OFFER",
          link: "/blood-bank/me",
        },
      });
    } catch (e) {
      console.error("[BLOOD_OFFER_NOTIFY]", e);
    }

    await logAction(bankId, userId, "BLOOD_OFFER", `${groupLabel(request.bloodGroup)} x${units} for ${request.hospital}`);
    return NextResponse.json({ success: true, units, holdUntil });
  } catch (e) {
    console.error("[BLOOD_OFFER_POST]", e);
    return NextResponse.json({ error: "Failed to send offer" }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await getBankContext();
  if ("error" in ctx) return ctx.error;
  const { id } = await params;
  try {
    await prisma.bloodBankOffer.updateMany({
      where: { requestId: id, bloodBankId: ctx.bankId },
      data: { status: "WITHDRAWN" },
    });
    await logAction(ctx.bankId, ctx.userId, "BLOOD_OFFER_WITHDRAWN", id);
    return NextResponse.json({ success: true });
  } catch (e) {
    console.error("[BLOOD_OFFER_DELETE]", e);
    return NextResponse.json({ error: "Failed to withdraw offer" }, { status: 500 });
  }
}
