import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";

export async function GET() {
  const c = await diagCtx(false);
  if (c.error) return c.error;
  if (!c.staff) return NextResponse.json({ message: "Shudhu staff-er jonno" }, { status: 403 });
  const lines = await prisma.diagnosticPayrollLine.findMany({ where: { diagnosticId: c.diagnostic.id, staffId: c.staff.id } });
  const runs = await prisma.diagnosticPayrollRun.findMany({ where: { id: { in: lines.map((l) => l.runId) }, status: "LOCKED" } });
  const rm = new Map(runs.map((r) => [r.id, r.month]));
  return NextResponse.json(
    lines.filter((l) => rm.has(l.runId)).map((l) => ({ lineId: l.id, month: rm.get(l.runId), netPay: l.netPay, paidAmount: l.paidAmount }))
      .sort((a, b) => String(b.month).localeCompare(String(a.month)))
  );
}
