import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { mgrCtx } from "@/lib/diagnostic/hrMgr";
import { writeAudit } from "@/lib/diagnostic/audit";

const n = (v: any) => Number(v || 0);

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const a = await mgrCtx(true);
  if (a.err) return a.err;
  const c = a.c, mgr = a.mgr;
  const did = c.diagnostic.id as string;
  const { id } = await params;
  const item = await prisma.diagnosticInventoryItem.findFirst({ where: { id, diagnosticId: did } });
  if (!item) return NextResponse.json({ message: "Not found" }, { status: 404 });
  if (c.staff && item.branchId && item.branchId !== c.staff.branchId) return NextResponse.json({ message: "Onno branch" }, { status: 403 });
  const [batches, moves, maps] = await Promise.all([
    prisma.diagnosticInventoryBatch.findMany({ where: { itemId: id, qtyLeft: { gt: 0 } }, orderBy: [{ expiryDate: { sort: "asc", nulls: "last" } }, { createdAt: "asc" }] }),
    prisma.diagnosticStockMove.findMany({ where: { itemId: id }, orderBy: { createdAt: "desc" }, take: 40 }),
    prisma.diagnosticTestReagent.findMany({ where: { itemId: id } }),
  ]);
  const tests: any[] = maps.length ? await (prisma as any).diagnosticTest.findMany({ where: { id: { in: maps.map((m) => m.testId) } } }) : [];
  const tn = new Map(tests.map((t: any) => [t.id, t.name || t.testName || t.id]));
  return NextResponse.json({
    canManage: !c.staff || !!mgr,
    item: { ...item, stock: n(item.stock), minLevel: n(item.minLevel) },
    batches: batches.map((b) => ({ ...b, qtyIn: n(b.qtyIn), qtyLeft: n(b.qtyLeft) })),
    moves: moves.map((m) => ({ ...m, qty: n(m.qty), balanceAfter: n(m.balanceAfter) })),
    mappings: maps.map((m) => ({ id: m.id, testId: m.testId, testName: tn.get(m.testId) || m.testId, qtyPerTest: n(m.qtyPerTest) })),
  });
}

const Body = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  code: z.string().trim().max(30).optional().nullable(),
  category: z.enum(["REAGENT", "CONSUMABLE", "KIT", "PART", "OTHER"]).optional(),
  unit: z.string().trim().min(1).max(20).optional(),
  minLevel: z.number().min(0).max(100000000).optional(),
  costPerUnit: z.number().min(0).max(100000000).optional().nullable(),
  supplier: z.string().trim().max(120).optional().nullable(),
  note: z.string().trim().max(300).optional().nullable(),
  isActive: z.boolean().optional(),
});

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const a = await mgrCtx();
  if (a.err) return a.err;
  const c = a.c, mgr = a.mgr;
  const did = c.diagnostic.id as string;
  const { id } = await params;
  const item = await prisma.diagnosticInventoryItem.findFirst({ where: { id, diagnosticId: did } });
  if (!item) return NextResponse.json({ message: "Not found" }, { status: 404 });
  if (mgr && item.branchId && item.branchId !== mgr.branchId) return NextResponse.json({ message: "Onno branch" }, { status: 403 });
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ message: "Invalid information" }, { status: 400 });
  const d: any = p.data;
  const data: any = {};
  for (const k of ["name", "category", "unit", "minLevel", "isActive"]) if (d[k] !== undefined) data[k] = d[k];
  for (const k of ["code", "supplier", "note"]) if (d[k] !== undefined) data[k] = d[k] || null;
  if (d.costPerUnit !== undefined) data.costPerUnit = d.costPerUnit;
  await prisma.diagnosticInventoryItem.update({ where: { id }, data });
  await writeAudit(prisma, { diagnosticId: did, entity: "INVENTORY", entityId: id, entityLabel: item.name, action: "UPDATE", user: c.user, reason: Object.keys(data).join(",") } as any).catch(() => {});
  return NextResponse.json({ success: true });
}
