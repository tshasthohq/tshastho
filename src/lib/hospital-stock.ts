import type { HospitalRole } from '@/lib/hospital-access';

export const STOCK_MANAGE_ROLES: HospitalRole[] = ['OWNER', 'ADMIN', 'BRANCH_MANAGER', 'PHARMACIST'];
export const STOCK_VIEW_ROLES: HospitalRole[] = [...STOCK_MANAGE_ROLES, 'ACCOUNTANT', 'DOCTOR', 'NURSE'];

export class StockErr extends Error {
  status: number;
  constructor(message: string, status = 409) {
    super(message);
    this.status = status;
  }
}

/** Normalised key used to match item names (also used when dispensing). */
export const stockKey = (name: string) => name.trim().toLowerCase().replace(/\s+/g, ' ');

export type StockMoveType = 'RECEIVE' | 'ISSUE' | 'ADJUST' | 'DISPENSE';

/**
 * The only place a stock balance changes. Must run inside a prisma transaction (`tx`).
 * `delta` is signed. Returns the new balance. Throws StockErr when it would go below zero.
 */
export async function applyStockMove(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  tx: any,
  p: {
    hospitalId: string;
    itemId: string;
    branchId: string;
    type: StockMoveType;
    delta: number;
    userId: string;
    reason?: string | null;
    refType?: string | null;
    refId?: string | null;
  },
): Promise<number> {
  const bal = await tx.hospitalStockBalance.upsert({
    where: { itemId_branchId: { itemId: p.itemId, branchId: p.branchId } },
    create: { itemId: p.itemId, branchId: p.branchId, qty: p.delta },
    update: { qty: { increment: p.delta } },
    select: { qty: true },
  });
  if (bal.qty < 0) throw new StockErr('Not enough stock for this item');
  await tx.hospitalStockMove.create({
    data: {
      hospitalId: p.hospitalId,
      itemId: p.itemId,
      branchId: p.branchId,
      type: p.type,
      qty: p.delta,
      balanceAfter: bal.qty,
      reason: p.reason ?? null,
      refType: p.refType ?? null,
      refId: p.refId ?? null,
      createdById: p.userId,
    },
  });
  return bal.qty as number;
}
