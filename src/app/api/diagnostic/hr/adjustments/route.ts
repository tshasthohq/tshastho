import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";
import { writeAudit } from "@/lib/diagnostic/audit";

const M = z.string().regex(/^\d{4}-\d{2}$/);

async function blocked(did: string, month: string) {
  const run = await prisma.diagnosticPayrollRun.findUnique({ where: { diagnosticId_month: { diagnosticId: did, month } } });
  return run && run.status !== "DRAFT" ? run.status : null;
}

export async function GET(req: Request) {
  const c = await diagCtx(true);
  if (c.error) return c.error;
  const month = new URL(req.url).searchParams.get("month") || "";
  if (!M.safeParse(month).success) return NextResponse.json({ message: "Invalid month" }, { status: 400 });
  const rows = await prisma.diagnosticStaffAdjustment.findMany({ where: { diagnosticId: c.diagnostic.id, month, voidedAt: null }, orderBy: { createdAt: "desc" } });
  const staff = await prisma.diagnosticStaff.findMany({ where: { id: { in: rows.map((r) => r.staffId) } } });
  const users = await prisma.user.findMany({ where: { id: { in: staff.map((s) => s.userId) } }, select: { id: true, name: true } });
  const un = new Map(users.map((u) => [u.id, u.name]));
  const sn = new Map(staff.map((s) => [s.id, un.get(s.userId) || "Staff"]));
  return NextResponse.json(rows.map((r) => ({ ...r, staffName: sn.get(r.staffId) })));
}

const Body = z.object({
  staffId: z.string().min(1), month: M,
  type: z.enum(["BONUS", "INCENTIVE", "FESTIVAL", "DEDUCTION"]),
  amount: z.coerce.number().positive(), note: z.string().trim().max(200).optional(),
});

export async function POST(req: Request) {
  const c = await diagCtx(true);
  if (c.error) return c.error;
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ message: "Invalid data" }, { status: 400 });
  const d = p.data;
  const did = c.diagnostic.id;
  const b = await blocked(did, d.month);
  if (b) return NextResponse.json({ message: `Payroll ${b}. Age Reopen korun.` }, { status: 409 });
  const staff = await prisma.diagnosticStaff.findFirst({ where: { id: d.staffId, diagnosticId: did } });
  if (!staff) return NextResponse.json({ message: "Staff pawa jayni" }, { status: 404 });
  const row = await prisma.diagnosticStaffAdjustment.create({ data: { diagnosticId: did, createdBy: c.user.id, ...d } });
  await writeAudit(prisma, { diagnosticId: did, entity: "STAFF_ADJUSTMENT", entityId: row.id, entityLabel: `${d.month} ${d.type} ৳${d.amount}`, action: "CREATE", user: c.user, reason: d.note } as any);
  return NextResponse.json(row);
}

export async function PATCH(req: Request) {
  const c = await diagCtx(true);
  if (c.error) return c.error;
  const p = z.object({ id: z.string().min(1), reason: z.string().trim().min(3, "Karon likhun").max(300) }).safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ message: p.error.issues[0]?.message || "Invalid data" }, { status: 400 });
  const did = c.diagnostic.id;
  const a = await prisma.diagnosticStaffAdjustment.findFirst({ where: { id: p.data.id, diagnosticId: did, voidedAt: null } });
  if (!a) return NextResponse.json({ message: "Pawa jayni" }, { status: 404 });
  const b = await blocked(did, a.month);
  if (b) return NextResponse.json({ message: `Payroll ${b}. Age Reopen korun.` }, { status: 409 });
  await prisma.diagnosticStaffAdjustment.update({ where: { id: a.id }, data: { voidedAt: new Date(), voidedBy: c.user.id } });
  await writeAudit(prisma, { diagnosticId: did, entity: "STAFF_ADJUSTMENT", entityId: a.id, entityLabel: `${a.month} ${a.type} ৳${Number(a.amount)}`, action: "VOID", user: c.user, reason: p.data.reason } as any);
  return NextResponse.json({ ok: true });
}
