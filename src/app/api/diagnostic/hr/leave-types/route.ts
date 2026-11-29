import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";
import { writeAudit } from "@/lib/diagnostic/audit";

const SEED = [
  { name: "Casual Leave", daysPerYear: 10, isPaid: true },
  { name: "Sick Leave", daysPerYear: 14, isPaid: true },
  { name: "Annual Leave", daysPerYear: 15, isPaid: true },
  { name: "Maternity Leave", daysPerYear: 112, isPaid: true },
  { name: "Unpaid Leave", daysPerYear: 0, isPaid: false },
];

export async function GET() {
  const c = await diagCtx(false);
  if (c.error) return c.error;
  const did = c.diagnostic.id;
  if ((await prisma.diagnosticLeaveType.count({ where: { diagnosticId: did } })) === 0)
    await prisma.diagnosticLeaveType.createMany({ data: SEED.map((s) => ({ diagnosticId: did, ...s })) });
  const rows = await prisma.diagnosticLeaveType.findMany({
    where: { diagnosticId: did, ...(c.staff ? { isActive: true } : {}) }, orderBy: { createdAt: "asc" },
  });
  return NextResponse.json(rows);
}

const Create = z.object({
  name: z.string().trim().min(1).max(60), daysPerYear: z.coerce.number().min(0).max(365),
  isPaid: z.boolean().default(true),
});
const Patch = Create.partial().extend({ id: z.string().min(1), isActive: z.boolean().optional() });

export async function POST(req: Request) {
  const c = await diagCtx(true);
  if (c.error) return c.error;
  const p = Create.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ message: "Invalid data" }, { status: 400 });
  const row = await prisma.diagnosticLeaveType.create({ data: { diagnosticId: c.diagnostic.id, ...p.data } });
  await writeAudit(prisma, { diagnosticId: c.diagnostic.id, entity: "LEAVE_TYPE", entityId: row.id, entityLabel: row.name, action: "CREATE", user: c.user } as any);
  return NextResponse.json(row);
}

export async function PATCH(req: Request) {
  const c = await diagCtx(true);
  if (c.error) return c.error;
  const p = Patch.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ message: "Invalid data" }, { status: 400 });
  const { id, ...data } = p.data;
  const old = await prisma.diagnosticLeaveType.findFirst({ where: { id, diagnosticId: c.diagnostic.id } });
  if (!old) return NextResponse.json({ message: "Pawa jayni" }, { status: 404 });
  const row = await prisma.diagnosticLeaveType.update({ where: { id }, data });
  await writeAudit(prisma, { diagnosticId: c.diagnostic.id, entity: "LEAVE_TYPE", entityId: id, entityLabel: row.name, action: "UPDATE", user: c.user } as any);
  return NextResponse.json(row);
}
