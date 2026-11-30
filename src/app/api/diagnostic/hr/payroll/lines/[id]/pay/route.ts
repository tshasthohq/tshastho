import { pinGate } from "@/lib/diagnostic/security";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";
import { writeAudit } from "@/lib/diagnostic/audit";

const Body = z.object({
  amount: z.coerce.number().positive(),
  method: z.enum(["CASH", "BKASH", "BANK"]).default("CASH"),
  ref: z.string().trim().max(80).optional(),
  note: z.string().trim().max(200).optional(),
});
const n = (v: any) => Number(v || 0);

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const c = await diagCtx(true);
  if (c.error) return c.error;
  { const pg = await pinGate(c, req); if (pg) return pg; }
  const { id } = await params;
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ message: "Invalid data" }, { status: 400 });
  const d = p.data;
  const did = c.diagnostic.id;
  const line = await prisma.diagnosticPayrollLine.findFirst({ where: { id, diagnosticId: did } });
  if (!line) return NextResponse.json({ message: "Line pawa jayni" }, { status: 404 });
  const run = await prisma.diagnosticPayrollRun.findUnique({ where: { id: line.runId } });
  if (!run || run.status !== "LOCKED") return NextResponse.json({ message: "Payroll Lock na hole payment dewa jay na" }, { status: 409 });
  const due = n(line.netPay) - n(line.paidAmount);
  if (d.amount > due + 0.001) return NextResponse.json({ message: `Baki ache shudhu ৳${due.toFixed(2)}` }, { status: 400 });

  const staff = await prisma.diagnosticStaff.findUnique({ where: { id: line.staffId } });
  const user = staff ? await prisma.user.findUnique({ where: { id: staff.userId }, select: { name: true } }) : null;
  const name = user?.name || "Staff";

  const pay = await prisma.$transaction(async (tx) => {
    const exp = await tx.diagnosticExpense.create({
      data: { diagnosticId: did, date: new Date(), category: "Salary", amount: d.amount, method: d.method, note: `Salary ${run.month} - ${name}${d.ref ? ` (${d.ref})` : ""}`, createdBy: c.user.id },
    });
    const pm = await tx.diagnosticPayrollPayment.create({
      data: { diagnosticId: did, lineId: id, staffId: line.staffId, amount: d.amount, method: d.method, ref: d.ref, note: d.note, expenseId: exp.id, createdBy: c.user.id },
    });
    await tx.diagnosticPayrollLine.update({ where: { id }, data: { paidAmount: n(line.paidAmount) + d.amount } });
    return pm;
  });
  await writeAudit(prisma, {
    diagnosticId: did, entity: "PAYROLL_PAYMENT", entityId: pay.id, entityLabel: `${run.month} ${name} ৳${d.amount} ${d.method}`,
    action: "CREATE", user: c.user,
  } as any);
  return NextResponse.json({ ok: true, paymentId: pay.id });
}
