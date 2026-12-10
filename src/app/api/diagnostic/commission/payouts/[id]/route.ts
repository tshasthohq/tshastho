import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";
import { writeAudit } from "@/lib/diagnostic/audit";

const schema = z.object({ reason: z.string().trim().min(3).max(300) });

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const c = await diagCtx(true);
  if (c.error) return c.error;
  const { id } = await params;
  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ message: "Enter a reason for the void (min 3 characters)" }, { status: 400 });

  const out = await prisma.$transaction(async (tx) => {
    const p = await tx.diagnosticCommissionPayout.findFirst({
      where: { id, diagnosticId: c.diagnostic.id },
      include: { referrer: true },
    });
    if (!p) return { err: "Payout paoa jayni", code: 404 };
    if (p.voidedAt) return { err: "Ei payout age-i void kora hoyeche", code: 400 };
    await tx.diagnosticCommissionPayout.update({
      where: { id },
      data: { voidedAt: new Date(), voidedBy: String((c.user as any).id ?? ""), voidReason: parsed.data.reason },
    });
    await writeAudit(tx, {
      diagnosticId: c.diagnostic.id, entity: "COMMISSION_PAYOUT", entityId: id,
      entityLabel: `${p.referrer.type}: ${p.referrer.name} · ৳${Number(p.amount)} VOID`,
      action: "VOID", user: c.user, reason: parsed.data.reason,
    });
    return { ok: true };
  });
  if ("err" in out) return NextResponse.json({ message: out.err }, { status: out.code });
  return NextResponse.json({ success: true });
}
