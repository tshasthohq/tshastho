import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const c = await diagCtx(false);
  if (c.error) return c.error;
  const { id } = await params;
  const did = c.diagnostic.id;
  const line = await prisma.diagnosticPayrollLine.findFirst({ where: { id, diagnosticId: did } });
  if (!line) return NextResponse.json({ message: "Payslip pawa jayni" }, { status: 404 });
  if (c.staff && line.staffId !== c.staff.id) return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  const run = await prisma.diagnosticPayrollRun.findUnique({ where: { id: line.runId } });
  if (!run) return NextResponse.json({ message: "Run pawa jayni" }, { status: 404 });
  if (c.staff && run.status !== "LOCKED") return NextResponse.json({ message: "Payslip ekhono ready noy" }, { status: 409 });
  const staff = await prisma.diagnosticStaff.findUnique({ where: { id: line.staffId } });
  const [user, profile, payments, branch] = await Promise.all([
    staff ? prisma.user.findUnique({ where: { id: staff.userId }, select: { name: true, phone: true, email: true } }) : null,
    prisma.diagnosticStaffProfile.findUnique({ where: { staffId: line.staffId } }),
    prisma.diagnosticPayrollPayment.findMany({ where: { diagnosticId: did, lineId: id, voidedAt: null }, orderBy: { paidAt: "asc" } }),
    staff?.branchId ? prisma.diagnosticBranch.findUnique({ where: { id: staff.branchId } }) : null,
  ]);
  const snap: any = line.snapshot || {};
  return NextResponse.json({
    diagnostic: c.diagnostic,
    run: { id: run.id, month: run.month, status: run.status },
    line: { ...line, snapshot: undefined },
    structure: snap.structure || null,
    employee: {
      name: user?.name, phone: user?.phone, role: staff?.role, designation: profile?.designation,
      joinDate: profile?.joinDate, branch: (branch as any)?.name || null,
    },
    payments: payments.map((p) => ({ amount: p.amount, method: p.method, ref: p.ref, paidAt: p.paidAt })),
  });
}
