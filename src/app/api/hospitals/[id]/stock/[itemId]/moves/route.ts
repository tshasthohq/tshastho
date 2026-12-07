import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { canAccessBranch, requireHospitalAccess } from '@/lib/hospital-access';
import { errorResponse, ErrorCodes } from '@/lib/errors';
import { STOCK_VIEW_ROLES } from '@/lib/hospital-stock';

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string; itemId: string }> }) {
  const { id, itemId } = await params;
  const access = await requireHospitalAccess(id, { roles: STOCK_VIEW_ROLES });
  if (access.error) return access.error;

  const branchId = new URL(req.url).searchParams.get('branchId') || '';
  if (!branchId || !canAccessBranch(access.member, branchId)) {
    return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Branch not found', 404);
  }
  const moves = await prisma.hospitalStockMove.findMany({
    where: { hospitalId: id, itemId, branchId },
    orderBy: { createdAt: 'desc' },
    take: 30,
    select: { id: true, type: true, qty: true, balanceAfter: true, reason: true, refType: true, createdAt: true },
  });
  return NextResponse.json({ moves });
}
