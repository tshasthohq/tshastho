import { pinGate } from "@/lib/diagnostic/security";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";
import { writeAudit } from "@/lib/diagnostic/audit";

const n = (v: any) => Number(v || 0);

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const c = await diagCtx(true);
  if (c.error) return c.error;
  { const pg = await pinGate(c, req); if (pg) return pg; }
  const { id } = await params;
  const p = z.object({ reason: z.string().trim().min(3, "Enter a reason").max(300) }).safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ message: p.error.issues[0]?.message || "Invalid data" }, { status: 400 });
  const did = c.diagnostic.id;
  const pm = await prisma.diagnosticPayrollPayment.findFirst({ where: { id, diagnosticId: did, voidedAt: null } });
  if (!pm) return NextResponse.json({ message: "Payment not found" }, { status: 404 });
  const line = await prisma.diagnosticPayrollLine.findUnique({ where: { id: pm.lineId } });
  const now = new Date();
  await prisma.$transaction(async (tx) => {
    await tx.diagnosticPayrollPayment.update({ where: { id }, data: { voidedAt: now, voidedBy: c.user.id, voidReason: p.data.reason } });
    if (pm.expenseId) await tx.diagnosticExpense.update({ where: { id: pm.expenseId }, data: { voidedAt: now, voidedBy: c.user.id, voidReason: "Salary payment void: " + p.data.reason } });
    if (line) await tx.diagnosticPayrollLine.update({ where: { id: line.id }, data: { paidAmount: Math.max(0, n(line.paidAmount) - n(pm.amount)) } });
  });
  await writeAudit(prisma, {
    diagnosticId: did, entity: "PAYROLL_PAYMENT", entityId: id, entityLabel: `void ৳${n(pm.amount)} ${pm.method}`,
    action: "VOID", user: c.user, reason: p.data.reason,
  } as any);
  return NextResponse.json({ ok: true });
}
