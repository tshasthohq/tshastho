import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { canAccessBranch, getClientIp, logHospitalAudit, requireHospitalAccess } from '@/lib/hospital-access';
import { errorResponse, ErrorCodes } from '@/lib/errors';
import { STOCK_MANAGE_ROLES, StockErr, applyStockMove } from '@/lib/hospital-stock';

const schema = z.object({
  branchId: z.string().min(1),
  action: z.enum(['RECEIVE', 'ISSUE', 'ADJUST']),
  qty: z.coerce.number().int().min(0).max(1000000),
  reason: z.string().trim().max(200).optional(),
});

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string; itemId: string }> }) {
  const { id, itemId } = await params;
  const access = await requireHospitalAccess(id, { roles: STOCK_MANAGE_ROLES });
  if (access.error) return access.error;

  let b: z.infer<typeof schema>;
  try {
    b = schema.parse(await req.json());
  } catch (e) {
    const msg = e instanceof z.ZodError ? (e.issues[0]?.message ?? 'Invalid input') : 'Invalid input';
    return errorResponse(ErrorCodes.VALIDATION_ERROR, msg, 400);
  }
  if (b.action !== 'ADJUST' && b.qty < 1) return errorResponse(ErrorCodes.VALIDATION_ERROR, 'Quantity must be at least 1', 400);
  if (b.action === 'ADJUST' && (!b.reason || b.reason.length < 3)) {
    return errorResponse(ErrorCodes.VALIDATION_ERROR, 'Please give a reason for the adjustment', 400);
  }

  const [item, branch] = await Promise.all([
    prisma.hospitalStockItem.findFirst({ where: { id: itemId, hospitalId: id, isActive: true }, select: { id: true } }),
    prisma.hospitalBranch.findFirst({ where: { id: b.branchId, hospitalId: id }, select: { id: true } }),
  ]);
  if (!item || !branch || !canAccessBranch(access.member, b.branchId)) {
    return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Item or branch not found', 404);
  }

  try {
    const balance = await prisma.$transaction(async (tx) => {
      let delta = b.qty;
      if (b.action === 'ISSUE') delta = -b.qty;
      if (b.action === 'ADJUST') {
        const cur = await tx.hospitalStockBalance.findUnique({
          where: { itemId_branchId: { itemId, branchId: b.branchId } }, select: { qty: true },
        });
        delta = b.qty - (cur?.qty ?? 0);
        if (delta === 0) throw new StockErr('The counted quantity matches the current stock');
      }
      return applyStockMove(tx, {
        hospitalId: id, itemId, branchId: b.branchId, type: b.action, delta,
        userId: access.user.id, reason: b.reason || null,
      });
    });
    await logHospitalAudit({
      hospitalId: id, userId: access.user.id, branchId: b.branchId, action: 'STOCK_' + b.action,
      resource: 'HospitalStockItem', resourceId: itemId, ipAddress: getClientIp(req),
      details: { qty: b.qty, balance },
    });
    return NextResponse.json({ ok: true, balance });
  } catch (e) {
    if (e instanceof StockErr) return errorResponse(ErrorCodes.CONFLICT, e.message, 409);
    throw e;
  }
}
