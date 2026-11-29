import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { bankCtx } from "@/lib/blood-camp-auth";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Ctx) {
  const a = await bankCtx();
  if ("res" in a) return a.res;
  const { id } = await params;
  try {
    const camp = await prisma.bloodCamp.findUnique({ where: { id }, select: { bloodBankId: true } });
    if (!camp || camp.bloodBankId !== a.bankId) return NextResponse.json({ error: "Camp not found" }, { status: 404 });
    const signups = await prisma.bloodCampSignup.findMany({
      where: { campId: id, status: { in: ["BOOKED", "ATTENDED"] } },
      orderBy: { createdAt: "asc" },
      select: { id: true, status: true, donorId: true },
    });
    const donors = signups.length
      ? await prisma.bloodDonor.findMany({
          where: { id: { in: signups.map((s) => s.donorId) } },
          select: { id: true, bloodGroup: true, user: { select: { name: true } } },
        })
      : [];
    const map = new Map(donors.map((d) => [d.id, d]));
    // name + blood group only; no phone is exposed
    const list = signups.map((s) => {
      const d = map.get(s.donorId);
      return { id: s.id, status: s.status, name: d?.user?.name || "Donor", bloodGroup: d?.bloodGroup ?? null };
    });
    return NextResponse.json({ signups: list }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("[BANK_CAMP_SIGNUPS]", e);
    return NextResponse.json({ error: "Failed to load signups" }, { status: 500 });
  }
}
