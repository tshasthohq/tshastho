import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getBankContext } from "@/lib/blood-bank";
import { CROSSMATCH_VALID_HOURS } from "@/lib/blood-rules";

export const dynamic = "force-dynamic";

export async function GET() {
  const ctx = await getBankContext();
  if ("error" in ctx) return ctx.error;
  const { bankId } = ctx;

  try {
    const bank = await prisma.bloodBank.findUnique({ where: { id: bankId }, select: { district: true } });
    if (!bank) return NextResponse.json({ error: "Blood bank not found" }, { status: 404 });
    const now = new Date();

    const [requests, stock] = await Promise.all([
      prisma.bloodRequest.findMany({
        where: {
          district: bank.district,
          status: { in: ["OPEN", "MATCHED"] },
          OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
        },
        select: {
          id: true, bloodGroup: true, units: true, hospital: true, upazila: true, urgency: true,
          neededBy: true, note: true, createdAt: true, contactPhone: true, patientName: true,
          bankOffers: { select: { bloodBankId: true, status: true, units: true, holdUntil: true } },
        },
        orderBy: [{ urgency: "asc" }, { createdAt: "desc" }],
        take: 50,
      }),
      prisma.bloodBag.groupBy({
        by: ["bloodGroup"],
        where: { bloodBankId: bankId, status: "AVAILABLE", testsClear: true, expiresAt: { gt: now }, crossmatches: { none: { result: "COMPATIBLE", doneAt: { gt: new Date(Date.now() - CROSSMATCH_VALID_HOURS * 3600000) } } } },
        _count: { _all: true },
      }),
    ]);

    const have = new Map(stock.map((x) => [x.bloodGroup, x._count._all]));
    const list = requests.map((r) => {
      const live = r.bankOffers.filter((o) => o.status === "ACTIVE" && o.holdUntil > now);
      const mine = live.find((o) => o.bloodBankId === bankId);
      return {
        id: r.id, bloodGroup: r.bloodGroup, units: r.units, hospital: r.hospital, upazila: r.upazila,
        urgency: r.urgency, neededBy: r.neededBy, note: r.note, createdAt: r.createdAt,
        available: have.get(r.bloodGroup) || 0,
        otherOffers: live.filter((o) => o.bloodBankId !== bankId).length,
        myOffer: mine ? { units: mine.units, holdUntil: mine.holdUntil } : null,
        contactPhone: mine ? r.contactPhone : null,
        patientName: mine ? r.patientName : null,
      };
    });
    return NextResponse.json({ requests: list });
  } catch (e) {
    console.error("[BLOOD_BANK_REQUESTS]", e);
    return NextResponse.json({ error: "Failed to load requests" }, { status: 500 });
  }
}
