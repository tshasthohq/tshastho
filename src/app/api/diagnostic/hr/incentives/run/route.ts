import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";
import { writeAudit } from "@/lib/diagnostic/audit";
import { computeIncentives } from "@/lib/diagnostic/incentive";

const M = z.string().regex(/^\d{4}-\d{2}$/);

export async function GET(req: Request) {
  const c = await diagCtx(true);
  if (c.error) return c.error;
  const month = new URL(req.url).searchParams.get("month") || "";
  if (!M.safeParse(month).success) return NextResponse.json({ message: "Invalid month" }, { status: 400 });
  return NextResponse.json(await computeIncentives(c.diagnostic.id, month));
}

export async function POST(req: Request) {
  const c = await diagCtx(true);
  if (c.error) return c.error;
  const p = z.object({ month: M }).safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ message: "Invalid month" }, { status: 400 });
  const { month } = p.data;
  const did = c.diagnostic.id;
  const run = await prisma.diagnosticPayrollRun.findUnique({ where: { diagnosticId_month: { diagnosticId: did, month } } });
  if (run && run.status !== "DRAFT") return NextResponse.json({ message: `Payroll ${run.status}. Age Reopen korun.` }, { status: 409 });
  const calc = await computeIncentives(did, month);
  const now = new Date();
  await prisma.$transaction(async (tx) => {
    await tx.diagnosticStaffAdjustment.updateMany({
      where: { diagnosticId: did, month, type: "INCENTIVE", voidedAt: null, note: { startsWith: "AUTO:" } },
      data: { voidedAt: now, voidedBy: c.user.id },
    });
    for (const i of calc.items)
      await tx.diagnosticStaffAdjustment.create({
        data: { diagnosticId: did, staffId: i.staffId, month, type: "INCENTIVE", amount: i.amount, note: `AUTO: ${i.ruleName} (${i.metric} ${i.value})`, createdBy: c.user.id },
      });
  });
  await writeAudit(prisma, { diagnosticId: did, entity: "INCENTIVE_RUN", entityId: month, entityLabel: `${month} apply ${calc.items.length} items, total ${calc.total}`, action: "UPDATE", user: c.user } as any);
  return NextResponse.json({ ok: true, count: calc.items.length, total: calc.total });
}
