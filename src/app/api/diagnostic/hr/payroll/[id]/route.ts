import { pinGate } from "@/lib/diagnostic/security";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";
import { writeAudit } from "@/lib/diagnostic/audit";

const Body = z.object({ action: z.enum(["APPROVE", "LOCK", "REOPEN"]), reason: z.string().trim().max(300).optional() });
const n = (v: any) => Number(v || 0);

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const c = await diagCtx(true);
  if (c.error) return c.error;
  { const pg = await pinGate(c, req); if (pg) return pg; }
  const { id } = await params;
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ message: "Invalid data" }, { status: 400 });
  const { action, reason } = p.data;
  const did = c.diagnostic.id;
  const run = await prisma.diagnosticPayrollRun.findFirst({ where: { id, diagnosticId: did } });
  if (!run) return NextResponse.json({ message: "Run pawa jayni" }, { status: 404 });
  const lines = await prisma.diagnosticPayrollLine.findMany({ where: { runId: id } });

  if (action === "APPROVE") {
    if (run.status !== "DRAFT") return NextResponse.json({ message: "Shudhu DRAFT approve kora jay" }, { status: 409 });
    if (!lines.length) return NextResponse.json({ message: "Kono line nai" }, { status: 400 });
    await prisma.diagnosticPayrollRun.update({ where: { id }, data: { status: "APPROVED", approvedBy: c.user.id, approvedAt: new Date() } });
  } else if (action === "LOCK") {
    if (run.status !== "APPROVED") return NextResponse.json({ message: "Age approve korun" }, { status: 409 });
    try {
      await prisma.$transaction(async (tx) => {
        for (const l of lines) {
          const plan: { advanceId: string; amount: number }[] = (l.snapshot as any)?.advancePlan || [];
          for (const a of plan) {
            const adv = await tx.diagnosticStaffAdvance.findFirst({ where: { id: a.advanceId, diagnosticId: did, status: "ACTIVE" } });
            if (!adv || n(adv.amount) - n(adv.recovered) < a.amount - 0.001) throw new Error("ADV_CHANGED");
            const rec = n(adv.recovered) + a.amount;
            await tx.diagnosticStaffAdvance.update({ where: { id: adv.id }, data: { recovered: rec, status: rec >= n(adv.amount) - 0.001 ? "CLEARED" : "ACTIVE" } });
            await tx.diagnosticAdvanceRecovery.create({ data: { diagnosticId: did, advanceId: adv.id, lineId: l.id, month: run.month, amount: a.amount } });
          }
        }
        await tx.diagnosticPayrollRun.update({ where: { id }, data: { status: "LOCKED", lockedBy: c.user.id, lockedAt: new Date() } });
      });
    } catch (e: any) {
      if (e.message === "ADV_CHANGED") return NextResponse.json({ message: "Kono advance/loan badle geche. Reopen kore abar generate korun." }, { status: 409 });
      throw e;
    }
  } else {
    if (run.status === "DRAFT") return NextResponse.json({ message: "Already DRAFT" }, { status: 409 });
    if (!reason || reason.length < 3) return NextResponse.json({ message: "Reopen-er karon likhun" }, { status: 400 });
    if (run.status === "LOCKED") {
      if (lines.some((l) => n(l.paidAmount) > 0)) return NextResponse.json({ message: "Payment hoye geche, age payment void korun" }, { status: 409 });
      await prisma.$transaction(async (tx) => {
        const recs = await tx.diagnosticAdvanceRecovery.findMany({ where: { diagnosticId: did, lineId: { in: lines.map((l) => l.id) } } });
        for (const r of recs) {
          const adv = await tx.diagnosticStaffAdvance.findUnique({ where: { id: r.advanceId } });
          if (adv) {
            const rec = Math.max(0, n(adv.recovered) - n(r.amount));
            await tx.diagnosticStaffAdvance.update({ where: { id: adv.id }, data: { recovered: rec, status: adv.status === "CANCELLED" ? "CANCELLED" : "ACTIVE" } });
          }
        }
        await tx.diagnosticAdvanceRecovery.deleteMany({ where: { id: { in: recs.map((r) => r.id) } } });
        await tx.diagnosticPayrollRun.update({ where: { id }, data: { status: "DRAFT", approvedAt: null, approvedBy: null, lockedAt: null, lockedBy: null } });
      });
    } else {
      await prisma.diagnosticPayrollRun.update({ where: { id }, data: { status: "DRAFT", approvedAt: null, approvedBy: null } });
    }
  }
  await writeAudit(prisma, {
    diagnosticId: did, entity: "PAYROLL", entityId: id, entityLabel: `${run.month} ${run.status} -> ${action}`,
    action: "UPDATE", user: c.user, reason,
  } as any);
  return NextResponse.json({ ok: true });
}
