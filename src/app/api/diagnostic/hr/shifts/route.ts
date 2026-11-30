import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";
import { writeAudit } from "@/lib/diagnostic/audit";

export async function GET() {
  const c = await diagCtx(false, "hr.manage");
  if (c.error) return c.error;
  const rows = await prisma.diagnosticShift.findMany({
    where: { diagnosticId: c.diagnostic.id }, orderBy: [{ isActive: "desc" }, { startTime: "asc" }],
  });
  return NextResponse.json(rows);
}

const T = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const Create = z.object({
  name: z.string().trim().min(1).max(60), branchId: z.string().optional().nullable(),
  startTime: T, endTime: T, graceMin: z.coerce.number().int().min(0).max(120).default(10),
  isNight: z.boolean().optional(),
});
const Patch = Create.partial().extend({ id: z.string().min(1), isActive: z.boolean().optional() });

export async function POST(req: Request) {
  const c = await diagCtx(true);
  if (c.error) return c.error;
  const p = Create.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ message: "Invalid data" }, { status: 400 });
  const row = await prisma.diagnosticShift.create({ data: { diagnosticId: c.diagnostic.id, ...p.data, branchId: p.data.branchId || null } });
  await writeAudit(prisma, { diagnosticId: c.diagnostic.id, entity: "SHIFT", entityId: row.id, entityLabel: `${row.name} ${row.startTime}-${row.endTime}`, action: "CREATE", user: c.user } as any);
  return NextResponse.json(row);
}

export async function PATCH(req: Request) {
  const c = await diagCtx(true);
  if (c.error) return c.error;
  const p = Patch.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ message: "Invalid data" }, { status: 400 });
  const { id, ...data } = p.data;
  const old = await prisma.diagnosticShift.findFirst({ where: { id, diagnosticId: c.diagnostic.id } });
  if (!old) return NextResponse.json({ message: "Shift pawa jayni" }, { status: 404 });
  const row = await prisma.diagnosticShift.update({ where: { id }, data });
  await writeAudit(prisma, { diagnosticId: c.diagnostic.id, entity: "SHIFT", entityId: id, entityLabel: `${row.name} ${row.startTime}-${row.endTime}`, action: "UPDATE", user: c.user } as any);
  return NextResponse.json(row);
}
