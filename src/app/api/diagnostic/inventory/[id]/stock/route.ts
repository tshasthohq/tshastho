import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { mgrCtx } from "@/lib/diagnostic/hrMgr";
import { writeAudit } from "@/lib/diagnostic/audit";
import { stockIn, deduct, discardBatch } from "@/lib/diagnostic/inventory";

const n = (v: any) => Number(v || 0);
const D = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

const Body = z.object({
  action: z.enum(["IN", "USE", "WASTE", "COUNT", "DISCARD_BATCH"]),
  qty: z.number().min(0).max(100000000).optional(),
  counted: z.number().min(0).max(100000000).optional(),
  lotNo: z.string().trim().max(40).optional().nullable(),
  expiryDate: D.optional().nullable(),
  costPerUnit: z.number().min(0).max(100000000).optional().nullable(),
  supplier: z.string().trim().max(120).optional().nullable(),
  note: z.string().trim().max(300).optional().nullable(),
  batchId: z.string().optional(),
  kind: z.enum(["EXPIRED", "WASTE"]).optional(),
});

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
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
  const d = p.data;
  const base = { diagnosticId: did, itemId: id, note: d.note || null, userId: c.user.id as string };
  const log = (reason: string) =>
    writeAudit(prisma, { diagnosticId: did, entity: "INVENTORY", entityId: id, entityLabel: item.name, action: "UPDATE", user: c.user, reason } as any).catch(() => {});

  if (d.action === "IN") {
    if (!d.qty || d.qty <= 0) return NextResponse.json({ message: "Quantity din" }, { status: 400 });
    await prisma.$transaction((tx) => stockIn(tx, { ...base, qty: d.qty!, lotNo: d.lotNo, expiryDate: d.expiryDate, costPerUnit: d.costPerUnit ?? null, supplier: d.supplier }));
    await log("stock in " + d.qty);
    return NextResponse.json({ success: true });
  }
  if (d.action === "USE" || d.action === "WASTE") {
    if (!d.qty || d.qty <= 0) return NextResponse.json({ message: "Quantity din" }, { status: 400 });
    if (d.qty > n(item.stock)) return NextResponse.json({ message: "Stock-e matro " + n(item.stock) + " " + item.unit + " ache" }, { status: 409 });
    await prisma.$transaction((tx) => deduct(tx, { ...base, qty: d.qty!, type: d.action as "USE" | "WASTE" }));
    await log(d.action.toLowerCase() + " " + d.qty);
    return NextResponse.json({ success: true });
  }
  if (d.action === "COUNT") {
    if (d.counted === undefined) return NextResponse.json({ message: "Gona quantity din" }, { status: 400 });
    const delta = Math.round((d.counted - n(item.stock)) * 1000) / 1000;
    if (delta === 0) return NextResponse.json({ success: true, delta: 0 });
    await prisma.$transaction(async (tx) => {
      if (delta > 0) await stockIn(tx, { ...base, qty: delta, lotNo: "COUNT", type: "ADJUST_IN", note: d.note || "physical count" });
      else await deduct(tx, { ...base, qty: -delta, type: "ADJUST_OUT", note: d.note || "physical count" });
    });
    await log("count " + d.counted + " (delta " + delta + ")");
    return NextResponse.json({ success: true, delta });
  }
  // DISCARD_BATCH
  if (!d.batchId) return NextResponse.json({ message: "Batch dorkar" }, { status: 400 });
  const res = await prisma.$transaction((tx) => discardBatch(tx, { diagnosticId: did, batchId: d.batchId!, type: d.kind || "EXPIRED", note: d.note || null, userId: c.user.id }));
  if (!res) return NextResponse.json({ message: "Nothing in this batch" }, { status: 409 });
  await log("discard batch " + res.qty);
  return NextResponse.json({ success: true });
}
