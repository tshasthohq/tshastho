import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getClientIp, logHospitalAudit, requireHospitalAccess } from '@/lib/hospital-access';
import { errorResponse, ErrorCodes } from '@/lib/errors';
import { STOCK_MANAGE_ROLES, stockKey } from '@/lib/hospital-stock';

const schema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  category: z.string().trim().max(60).optional(),
  unit: z.string().trim().min(1).max(20).optional(),
  reorderLevel: z.coerce.number().int().min(0).max(1000000).optional(),
  unitCost: z.coerce.number().min(0).max(10000000).optional(),
  isActive: z.boolean().optional(),
});

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string; itemId: string }> }) {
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

  const item = await prisma.hospitalStockItem.findFirst({ where: { id: itemId, hospitalId: id }, select: { id: true } });
  if (!item) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Item not found', 404);

  const data: Record<string, unknown> = {};
  if (b.name !== undefined) {
    const nameKey = stockKey(b.name);
    const dup = await prisma.hospitalStockItem.findFirst({
      where: { hospitalId: id, nameKey, id: { not: itemId } }, select: { id: true },
    });
    if (dup) return errorResponse(ErrorCodes.CONFLICT, 'An item with this name already exists', 409);
    data.name = b.name;
    data.nameKey = nameKey;
  }
  if (b.category !== undefined) data.category = b.category || null;
  if (b.unit !== undefined) data.unit = b.unit;
  if (b.reorderLevel !== undefined) data.reorderLevel = b.reorderLevel;
  if (b.unitCost !== undefined) data.unitCost = b.unitCost;
  if (b.isActive !== undefined) data.isActive = b.isActive;
  if (!Object.keys(data).length) return errorResponse(ErrorCodes.VALIDATION_ERROR, 'Nothing to update', 400);

  await prisma.hospitalStockItem.update({ where: { id: itemId }, data });
  await logHospitalAudit({
    hospitalId: id, userId: access.user.id, action: 'STOCK_ITEM_UPDATED',
    resource: 'HospitalStockItem', resourceId: itemId, ipAddress: getClientIp(req),
  });
  return NextResponse.json({ ok: true });
}
