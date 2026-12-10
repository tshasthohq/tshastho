import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";
import { writeAudit } from "@/lib/diagnostic/audit";
import { computePayroll } from "@/lib/diagnostic/payroll";

const M = z.string().regex(/^\d{4}-\d{2}$/);

export async function GET(req: Request) {
  const c = await diagCtx(true);
  if (c.error) return c.error;
  const month = new URL(req.url).searchParams.get("month") || "";
  if (!M.safeParse(month).success) return NextResponse.json({ message: "Invalid month" }, { status: 400 });
  const did = c.diagnostic.id;
  const run = await prisma.diagnosticPayrollRun.findUnique({ where: { diagnosticId_month: { diagnosticId: did, month } } });
  if (!run) return NextResponse.json({ run: null, lines: [] });
  const lines = await prisma.diagnosticPayrollLine.findMany({ where: { runId: run.id } });
  const [pays, staff] = await Promise.all([prisma.diagnosticPayrollPayment.findMany({ where: { diagnosticId: did, lineId: { in: lines.map((l) => l.id) }, voidedAt: null }, orderBy: { paidAt: "asc" } }), prisma.diagnosticStaff.findMany({ where: { id: { in: lines.map((l) => l.staffId) } } })]);
  const users = await prisma.user.findMany({ where: { id: { in: staff.map((s) => s.userId) } }, select: { id: true, name: true } });
  const un = new Map(users.map((u) => [u.id, u.name]));
  const sn = new Map(staff.map((s) => [s.id, { name: un.get(s.userId) || "Staff", role: s.role }]));
  return NextResponse.json({
    run,
    lines: lines.map((l) => ({ ...l, payments: pays.filter((x) => x.lineId === l.id), ...(sn.get(l.staffId) || { name: "Staff", role: "" }) })).sort((a: any, b: any) => a.name.localeCompare(b.name)),
  });
}

export async function POST(req: Request) {
  const c = await diagCtx(true);
  if (c.error) return c.error;
  const p = z.object({ month: M }).safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ message: "Invalid month" }, { status: 400 });
  const { month } = p.data;
  const did = c.diagnostic.id;
  const old = await prisma.diagnosticPayrollRun.findUnique({ where: { diagnosticId_month: { diagnosticId: did, month } } });
  if (old && old.status !== "DRAFT") return NextResponse.json({ message: `Run ${old.status}, notun kore generate kora jabe na. Age Reopen korun.` }, { status: 409 });
  const calc = await computePayroll(did, month);
  const run = await prisma.$transaction(async (tx) => {
    const r = old
      ? await tx.diagnosticPayrollRun.update({ where: { id: old.id }, data: { totalGross: calc.totalGross, totalDeduct: calc.totalDeduct, totalNet: calc.totalNet } })
      : await tx.diagnosticPayrollRun.create({ data: { diagnosticId: did, month, createdBy: c.user.id, totalGross: calc.totalGross, totalDeduct: calc.totalDeduct, totalNet: calc.totalNet } });
    await tx.diagnosticPayrollLine.deleteMany({ where: { runId: r.id } });
    await tx.diagnosticPayrollLine.createMany({ data: calc.lines.map((l) => ({ ...l, runId: r.id })) });
    return r;
  });
  await writeAudit(prisma, {
    diagnosticId: did, entity: "PAYROLL", entityId: run.id, entityLabel: `${month} generate (${calc.lines.length} staff, net ${calc.totalNet})`,
    action: old ? "UPDATE" : "CREATE", user: c.user,
  } as any);
  return NextResponse.json({ ok: true, runId: run.id, count: calc.lines.length, totalNet: calc.totalNet });
}
