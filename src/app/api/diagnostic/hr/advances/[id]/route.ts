import { advCtx, advScope } from "@/lib/diagnostic/advAccess";
import { pinGate } from "@/lib/diagnostic/security";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";
import { writeAudit } from "@/lib/diagnostic/audit";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const ac = await advCtx();
  if (ac.err) return ac.err;
  const c: any = ac.c;
  { const pg = await pinGate(c, req); if (pg) return pg; }
  const { id } = await params;
  const p = z.object({ reason: z.string().trim().min(3, "Enter a reason").max(300) }).safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ message: p.error.issues[0]?.message || "Invalid data" }, { status: 400 });
  const did = c.diagnostic.id;
  const a = await prisma.diagnosticStaffAdvance.findFirst({ where: { id, diagnosticId: did } });
  if (!a) return NextResponse.json({ message: "Not found" }, { status: 404 });
  if (ac.mgr && !(await advScope(ac.mgr, did, a.staffId)))
    return NextResponse.json({ message: "Shudhu nijer branch-er staff-er advance cancel korte paren" }, { status: 403 });
  if (a.status !== "ACTIVE" || Number(a.recovered) > 0) return NextResponse.json({ message: "Kichu kata hoye gele ba shesh hole cancel kora jay na" }, { status: 409 });
  const now = new Date();
  await prisma.$transaction(async (tx) => {
    await tx.diagnosticStaffAdvance.update({ where: { id }, data: { status: "CANCELLED", cancelledBy: c.user.id, cancelReason: p.data.reason } });
    if (a.expenseId) await tx.diagnosticExpense.update({ where: { id: a.expenseId }, data: { voidedAt: now, voidedBy: c.user.id, voidReason: "Advance cancel: " + p.data.reason } });
  });
  await writeAudit(prisma, { diagnosticId: did, entity: "STAFF_ADVANCE", entityId: id, entityLabel: `cancel ৳${Number(a.amount)}`, action: "VOID", user: c.user, reason: p.data.reason } as any);
  return NextResponse.json({ ok: true });
}
