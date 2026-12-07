import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { canAccessBranch, getClientIp, logHospitalAudit, requireHospitalAccess } from '@/lib/hospital-access';
import { errorResponse, ErrorCodes } from '@/lib/errors';
import { STOCK_MANAGE_ROLES, STOCK_VIEW_ROLES, stockKey } from '@/lib/hospital-stock';

const createSchema = z.object({
  name: z.string().trim().min(2).max(120),
  category: z.string().trim().max(60).optional().or(z.literal('')),
  unit: z.string().trim().min(1).max(20).default('pcs'),
  reorderLevel: z.coerce.number().int().min(0).max(1000000).default(0),
  unitCost: z.coerce.number().min(0).max(10000000).default(0),
});

// GET ?branchId=&q=&low=1&all=1  -> items with the branch balance
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const access = await requireHospitalAccess(id, { roles: STOCK_VIEW_ROLES });
  if (access.error) return access.error;

  const sp = new URL(req.url).searchParams;
  const branchId = sp.get('branchId') || '';
  if (!branchId) return errorResponse(ErrorCodes.VALIDATION_ERROR, 'branchId is required', 400);
  const branch = await prisma.hospitalBranch.findFirst({ where: { id: branchId, hospitalId: id }, select: { id: true } });
  if (!branch || !canAccessBranch(access.member, branchId)) {
    return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Branch not found', 404);
  }

  const q = (sp.get('q') || '').trim();
  const items = await prisma.hospitalStockItem.findMany({
    where: {
      hospitalId: id,
      ...(sp.get('all') === '1' ? {} : { isActive: true }),
      ...(q ? { name: { contains: q, mode: 'insensitive' } } : {}),
    },
    orderBy: { name: 'asc' },
    take: 300,
    select: {
      id: true, name: true, category: true, unit: true, reorderLevel: true, unitCost: true, isActive: true,
      balances: { where: { branchId }, select: { qty: true } },
    },
  });

  let rows = items.map((i) => {
    const qty = i.balances[0]?.qty ?? 0;
    return {
      id: i.id, name: i.name, category: i.category, unit: i.unit, reorderLevel: i.reorderLevel,
      unitCost: Number(i.unitCost), isActive: i.isActive, qty, low: i.reorderLevel > 0 && qty <= i.reorderLevel,
    };
  });
  if (sp.get('low') === '1') rows = rows.filter((r) => r.low);
  return NextResponse.json({ items: rows, lowCount: rows.filter((r) => r.low).length });
}

// POST: create an item
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const access = await requireHospitalAccess(id, { roles: STOCK_MANAGE_ROLES });
  if (access.error) return access.error;

  let b: z.infer<typeof createSchema>;
  try {
    b = createSchema.parse(await req.json());
  } catch (e) {
    const msg = e instanceof z.ZodError ? (e.issues[0]?.message ?? 'Invalid input') : 'Invalid input';
    return errorResponse(ErrorCodes.VALIDATION_ERROR, msg, 400);
  }

  const nameKey = stockKey(b.name);
  const dup = await prisma.hospitalStockItem.findUnique({ where: { hospitalId_nameKey: { hospitalId: id, nameKey } }, select: { id: true } });
  if (dup) return errorResponse(ErrorCodes.CONFLICT, 'An item with this name already exists', 409);

  const item = await prisma.hospitalStockItem.create({
    data: {
      hospitalId: id, name: b.name, nameKey, category: b.category || null,
      unit: b.unit, reorderLevel: b.reorderLevel, unitCost: b.unitCost,
    },
    select: { id: true },
  });
  await logHospitalAudit({
    hospitalId: id, userId: access.user.id, action: 'STOCK_ITEM_CREATED',
    resource: 'HospitalStockItem', resourceId: item.id, ipAddress: getClientIp(req),
  });
  return NextResponse.json({ ok: true, id: item.id }, { status: 201 });
}
