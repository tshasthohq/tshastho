import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { mgrCtx } from "@/lib/diagnostic/hrMgr";
import { writeAudit } from "@/lib/diagnostic/audit";
import { stockIn } from "@/lib/diagnostic/inventory";
import { dhakaDate } from "@/lib/diagnostic/hr";

const n = (v: any) => Number(v || 0);
const addD = (s: string, k: number) => {
  const x = new Date(s + "T00:00:00Z");
  x.setUTCDate(x.getUTCDate() + k);
  return x.toISOString().slice(0, 10);
};
const D = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
export const CATS = ["REAGENT", "CONSUMABLE", "KIT", "PART", "OTHER"];

export async function GET(req: Request) {
  const a = await mgrCtx(true);
  if (a.err) return a.err;
  const c = a.c, mgr = a.mgr;
  const did = c.diagnostic.id as string;
  const today = dhakaDate();
  const canManage = !c.staff || !!mgr;
  const u = new URL(req.url);
  const status = u.searchParams.get("status") || "all";
  const q = (u.searchParams.get("q") || "").trim();

  const where: any = { diagnosticId: did, isActive: status !== "inactive" };
  if (c.staff) where.OR = [{ branchId: null }, { branchId: c.staff.branchId || "__none__" }];
  if (q) where.AND = [{ OR: [{ name: { contains: q, mode: "insensitive" } }, { code: { contains: q, mode: "insensitive" } }] }];
  const items = await prisma.diagnosticInventoryItem.findMany({ where, orderBy: { name: "asc" }, take: 500 });
  const ex = await prisma.diagnosticInventoryBatch.findMany({
    where: { diagnosticId: did, qtyLeft: { gt: 0 }, expiryDate: { not: null, lte: addD(today, 30) }, itemId: { in: items.map((i) => i.id) } },
    select: { itemId: true, expiryDate: true },
  });
  const near = new Map<string, string>();
  for (const b of ex) {
    const cur = near.get(b.itemId);
    if (b.expiryDate && (!cur || b.expiryDate < cur)) near.set(b.itemId, b.expiryDate);
  }
  let rows = items.map((i) => {
    const stock = n(i.stock), min = n(i.minLevel);
    const nearest = near.get(i.id) || null;
    return { ...i, stock, minLevel: min, out: stock <= 0, low: stock > 0 && min > 0 && stock <= min, nearestExpiry: nearest, expired: !!nearest && nearest < today };
  });
  if (status === "low") rows = rows.filter((r) => r.low);
  else if (status === "out") rows = rows.filter((r) => r.out);
  else if (status === "expiring") rows = rows.filter((r) => r.nearestExpiry);
  return NextResponse.json({ canManage, items: rows });
}

const Body = z.object({
  name: z.string().trim().min(2).max(120),
  code: z.string().trim().max(30).optional().nullable(),
  category: z.enum(["REAGENT", "CONSUMABLE", "KIT", "PART", "OTHER"]).default("REAGENT"),
  unit: z.string().trim().min(1).max(20).default("pcs"),
  minLevel: z.number().min(0).max(100000000).default(0),
  costPerUnit: z.number().min(0).max(100000000).optional().nullable(),
  supplier: z.string().trim().max(120).optional().nullable(),
  note: z.string().trim().max(300).optional().nullable(),
  branchId: z.string().optional().nullable(),
  openingQty: z.number().min(0).max(100000000).optional().nullable(),
  lotNo: z.string().trim().max(40).optional().nullable(),
  expiryDate: D.optional().nullable(),
});

export async function POST(req: Request) {
  const a = await mgrCtx();
  if (a.err) return a.err;
  const c = a.c, mgr = a.mgr;
  const did = c.diagnostic.id as string;
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ message: "Invalid information" }, { status: 400 });
  const d = p.data;
  let branchId: string | null = mgr ? mgr.branchId || null : d.branchId || null;
  if (branchId) {
    const b = await prisma.diagnosticBranch.findFirst({ where: { id: branchId, diagnosticId: did }, select: { id: true } });
    if (!b) return NextResponse.json({ message: "Branch not found" }, { status: 400 });
  }
  const id = await prisma.$transaction(async (tx) => {
    const it = await tx.diagnosticInventoryItem.create({
      data: { diagnosticId: did, branchId, name: d.name, code: d.code || null, category: d.category, unit: d.unit, minLevel: d.minLevel, costPerUnit: d.costPerUnit ?? null, supplier: d.supplier || null, note: d.note || null },
    });
    if (d.openingQty && d.openingQty > 0) {
      await stockIn(tx, { diagnosticId: did, itemId: it.id, qty: d.openingQty, lotNo: d.lotNo, expiryDate: d.expiryDate, costPerUnit: d.costPerUnit ?? null, note: "opening stock", userId: c.user.id });
    }
    return it.id;
  });
  await writeAudit(prisma, { diagnosticId: did, entity: "INVENTORY", entityId: id, entityLabel: d.name, action: "CREATE" } as any).catch(() => {});
  return NextResponse.json({ success: true, id });
}
