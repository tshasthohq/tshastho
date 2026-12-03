import { prisma } from "@/lib/prisma";
import { dhakaDate } from "@/lib/diagnostic/hr";

const n = (v: any) => Number(v || 0);
const r3 = (x: number) => Math.round(x * 1000) / 1000;

export type MoveType = "IN" | "USE" | "WASTE" | "EXPIRED" | "ADJUST_IN" | "ADJUST_OUT";
type Ref = { refType?: string | null; refId?: string | null; note?: string | null; userId?: string | null };

export async function stockIn(
  tx: any,
  a: Ref & { diagnosticId: string; itemId: string; qty: number; lotNo?: string | null; expiryDate?: string | null; costPerUnit?: number | null; supplier?: string | null; type?: "IN" | "ADJUST_IN" },
) {
  const qty = r3(a.qty);
  const batch = await tx.diagnosticInventoryBatch.create({
    data: {
      diagnosticId: a.diagnosticId, itemId: a.itemId, lotNo: a.lotNo || null, expiryDate: a.expiryDate || null,
      qtyIn: qty, qtyLeft: qty, costPerUnit: a.costPerUnit ?? null, supplier: a.supplier || null,
      receivedDate: dhakaDate(), createdBy: a.userId || null,
    },
  });
  const it = await tx.diagnosticInventoryItem.update({
    where: { id: a.itemId },
    data: { stock: { increment: qty }, ...(a.costPerUnit != null ? { costPerUnit: a.costPerUnit } : {}), ...(a.supplier ? { supplier: a.supplier } : {}) },
    select: { stock: true },
  });
  await tx.diagnosticStockMove.create({
    data: {
      diagnosticId: a.diagnosticId, itemId: a.itemId, batchId: batch.id, type: a.type || "IN", qty, balanceAfter: n(it.stock),
      refType: a.refType || null, refId: a.refId || null, note: a.note || null, createdBy: a.userId || null,
    },
  });
  return batch;
}

// FEFO: earliest expiry first. If batches run short, the remainder is recorded without a batch (stock goes negative so the shortage is visible).
export async function deduct(tx: any, a: Ref & { diagnosticId: string; itemId: string; qty: number; type: MoveType }) {
  const total = r3(a.qty);
  if (total <= 0) return { total: 0, short: 0 };
  const batches = await tx.diagnosticInventoryBatch.findMany({
    where: { itemId: a.itemId, qtyLeft: { gt: 0 } },
    orderBy: [{ expiryDate: { sort: "asc", nulls: "last" } }, { createdAt: "asc" }],
  });
  let need = total;
  const parts: { batchId: string | null; qty: number }[] = [];
  for (const b of batches) {
    if (need <= 0) break;
    const take = r3(Math.min(need, n(b.qtyLeft)));
    if (take <= 0) continue;
    await tx.diagnosticInventoryBatch.update({ where: { id: b.id }, data: { qtyLeft: { decrement: take } } });
    parts.push({ batchId: b.id, qty: take });
    need = r3(need - take);
  }
  if (need > 0) parts.push({ batchId: null, qty: need });
  const it = await tx.diagnosticInventoryItem.update({ where: { id: a.itemId }, data: { stock: { decrement: total } }, select: { stock: true } });
  let bal = r3(n(it.stock) + total);
  for (const p of parts) {
    bal = r3(bal - p.qty);
    await tx.diagnosticStockMove.create({
      data: {
        diagnosticId: a.diagnosticId, itemId: a.itemId, batchId: p.batchId, type: a.type, qty: p.qty, balanceAfter: bal,
        refType: a.refType || null, refId: a.refId || null, note: a.note || null, createdBy: a.userId || null,
      },
    });
  }
  return { total, short: need };
}

export async function discardBatch(tx: any, a: Ref & { diagnosticId: string; batchId: string; type: "EXPIRED" | "WASTE" }) {
  const b = await tx.diagnosticInventoryBatch.findFirst({ where: { id: a.batchId, diagnosticId: a.diagnosticId } });
  if (!b || n(b.qtyLeft) <= 0) return null;
  const qty = r3(n(b.qtyLeft));
  await tx.diagnosticInventoryBatch.update({ where: { id: b.id }, data: { qtyLeft: 0 } });
  const it = await tx.diagnosticInventoryItem.update({ where: { id: b.itemId }, data: { stock: { decrement: qty } }, select: { stock: true } });
  await tx.diagnosticStockMove.create({
    data: {
      diagnosticId: a.diagnosticId, itemId: b.itemId, batchId: b.id, type: a.type, qty, balanceAfter: n(it.stock),
      refType: a.refType || null, refId: a.refId || null, note: a.note || null, createdBy: a.userId || null,
    },
  });
  return { itemId: b.itemId, qty };
}

// Called from the lab flow when a result is entered. Idempotent per order item. Never throws.
export async function consumeForOrderItem(a: { diagnosticId: string; testId: string; orderItemId: string; userId?: string | null }) {
  try {
    const maps = await prisma.diagnosticTestReagent.findMany({ where: { diagnosticId: a.diagnosticId, testId: a.testId } });
    if (!maps.length) return { used: 0 };
    const done = await prisma.diagnosticStockMove.count({ where: { diagnosticId: a.diagnosticId, refType: "ORDER_ITEM", refId: a.orderItemId } });
    if (done) return { used: 0, already: true };
    await prisma.$transaction(async (tx) => {
      for (const m of maps) {
        await deduct(tx, { diagnosticId: a.diagnosticId, itemId: m.itemId, qty: n(m.qtyPerTest), type: "USE", refType: "ORDER_ITEM", refId: a.orderItemId, note: "auto (lab result)", userId: a.userId || null });
      }
    });
    return { used: maps.length };
  } catch {
    return { used: 0, error: true };
  }
}
