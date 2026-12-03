import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getClientIp, logHospitalAudit, requireHospitalAccess } from '@/lib/hospital-access';
import { errorResponse, ErrorCodes } from '@/lib/errors';
import { LAB_ORDER_ROLES, LAB_CATALOG_ROLES, hasRole } from '@/lib/hospital-lab';

const schema = z.object({
  name: z.string().trim().min(2).max(120),
  category: z.string().trim().max(60).optional(),
  sampleType: z.string().trim().max(60).optional(),
  unit: z.string().trim().max(30).optional(),
  referenceRange: z.string().trim().max(120).optional(),
  price: z.coerce.number().min(0).max(10000000),
});

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const access = await requireHospitalAccess(id, { roles: LAB_ORDER_ROLES });
  if (access.error) return access.error;
  const { member } = access;
  const canManage = hasRole(member.role, LAB_CATALOG_ROLES);
  const all = canManage && new URL(req.url).searchParams.get('all') === '1';
  const tests = await prisma.hospitalLabTest.findMany({
    where: { hospitalId: id, ...(all ? {} : { isActive: true }) },
    orderBy: [{ category: 'asc' }, { name: 'asc' }],
  });
  return NextResponse.json({
    canManage,
    tests: tests.map((t) => ({
      id: t.id,
      name: t.name,
      category: t.category,
      sampleType: t.sampleType,
      unit: t.unit,
      referenceRange: t.referenceRange,
      price: Number(t.price),
      isActive: t.isActive,
    })),
  });
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const access = await requireHospitalAccess(id, { roles: LAB_CATALOG_ROLES });
  if (access.error) return access.error;
  const { user } = access;
  try {
    const b = schema.parse(await req.json());
    const t = await prisma.hospitalLabTest.create({
      data: {
        hospitalId: id,
        name: b.name,
        category: b.category || null,
        sampleType: b.sampleType || null,
        unit: b.unit || null,
        referenceRange: b.referenceRange || null,
        price: b.price,
      },
      select: { id: true },
    });
    await logHospitalAudit({
      hospitalId: id,
      userId: user.id,
      action: 'HOSPITAL_LAB_TEST_CREATED',
      resource: 'HospitalLabTest',
      resourceId: t.id,
      ipAddress: getClientIp(req),
    });
    return NextResponse.json({ success: true, test: t }, { status: 201 });
  } catch (e: any) {
    if (e instanceof z.ZodError) return errorResponse(ErrorCodes.VALIDATION_ERROR, e.issues[0].message, 400);
    if (e?.code === 'P2002') return errorResponse(ErrorCodes.CONFLICT, 'A test with this name already exists', 409);
    console.error('[LAB_TEST_CREATE]', e);
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Could not save test', 500);
  }
}
