import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";
import { writeAudit } from "@/lib/diagnostic/audit";

export async function GET() {
  const c = await diagCtx(true);
  if (c.error) return c.error;
  const rows = await prisma.diagnosticIncentiveRule.findMany({ where: { diagnosticId: c.diagnostic.id }, orderBy: [{ isActive: "desc" }, { createdAt: "desc" }] });
  return NextResponse.json(rows);
}

const Base = z.object({
  name: z.string().trim().min(1).max(80),
  scopeRole: z.string().max(40).optional().nullable(),
  scopeStaffId: z.string().max(40).optional().nullable(),
  metric: z.enum(["ORDERS", "ORDER_VALUE", "COLLECTION", "SAMPLES", "RESULTS", "VERIFIED", "CRITICAL", "SCORE"]),
  mode: z.enum(["PER_UNIT", "PERCENT", "SLAB", "FLAT_IF"]),
  amount: z.coerce.number().min(0).max(100000000).default(0),
  threshold: z.coerce.number().min(0).default(0),
  slabs: z.array(z.object({ min: z.coerce.number().min(0), amount: z.coerce.number().min(0) })).max(20).optional().nullable(),
  minScore: z.coerce.number().int().min(0).max(100).optional().nullable(),
  capAmount: z.coerce.number().min(0).optional().nullable(),
  effectiveFrom: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});
const Patch = Base.partial().extend({ id: z.string().min(1), isActive: z.boolean().optional() });

const clean = (d: any) => ({ ...d, scopeRole: d.scopeRole || null, scopeStaffId: d.scopeStaffId || null, minScore: d.minScore ?? null, capAmount: d.capAmount ?? null });

export async function POST(req: Request) {
  const c = await diagCtx(true);
  if (c.error) return c.error;
  const p = Base.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ message: "Invalid data" }, { status: 400 });
  if (p.data.mode === "SLAB" && !p.data.slabs?.length) return NextResponse.json({ message: "Slab dorkar" }, { status: 400 });
  const row = await prisma.diagnosticIncentiveRule.create({ data: { diagnosticId: c.diagnostic.id, createdBy: c.user.id, ...clean(p.data), slabs: p.data.slabs ?? undefined } });
  await writeAudit(prisma, { diagnosticId: c.diagnostic.id, entity: "INCENTIVE_RULE", entityId: row.id, entityLabel: `${row.name} ${row.metric}/${row.mode}`, action: "CREATE", user: c.user } as any);
  return NextResponse.json(row);
}

export async function PATCH(req: Request) {
  const c = await diagCtx(true);
  if (c.error) return c.error;
  const p = Patch.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ message: "Invalid data" }, { status: 400 });
  const { id, ...data } = p.data;
  const old = await prisma.diagnosticIncentiveRule.findFirst({ where: { id, diagnosticId: c.diagnostic.id } });
  if (!old) return NextResponse.json({ message: "Pawa jayni" }, { status: 404 });
  const row = await prisma.diagnosticIncentiveRule.update({ where: { id }, data: { ...(data as any), slabs: data.slabs ?? undefined } });
  await writeAudit(prisma, { diagnosticId: c.diagnostic.id, entity: "INCENTIVE_RULE", entityId: id, entityLabel: row.name, action: "UPDATE", user: c.user } as any);
  return NextResponse.json(row);
}
