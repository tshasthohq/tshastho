import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { requireHospitalAccess } from '@/lib/hospital-access';
import { errorResponse, ErrorCodes } from '@/lib/errors';
import { LAB_CATALOG_ROLES } from '@/lib/hospital-lab';

const schema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  category: z.string().trim().max(60).optional(),
  sampleType: z.string().trim().max(60).optional(),
  unit: z.string().trim().max(30).optional(),
  referenceRange: z.string().trim().max(120).optional(),
  price: z.coerce.number().min(0).max(10000000).optional(),
  isActive: z.boolean().optional(),
});

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string; testId: string }> }) {
  const { id, testId } = await params;
  const access = await requireHospitalAccess(id, { roles: LAB_CATALOG_ROLES });
  if (access.error) return access.error;
  try {
    const b = schema.parse(await req.json());
    const d: Record<string, unknown> = {};
    if (b.name !== undefined) d.name = b.name;
    for (const k of ['category', 'sampleType', 'unit', 'referenceRange'] as const) {
      if (b[k] !== undefined) d[k] = b[k] || null;
    }
    if (b.price !== undefined) d.price = b.price;
    if (b.isActive !== undefined) d.isActive = b.isActive;
    if (Object.keys(d).length === 0) return errorResponse(ErrorCodes.VALIDATION_ERROR, 'Nothing to update', 400);
    const r = await prisma.hospitalLabTest.updateMany({ where: { id: testId, hospitalId: id }, data: d });
    if (r.count === 0) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Test not found', 404);
    return NextResponse.json({ success: true });
  } catch (e: any) {
    if (e instanceof z.ZodError) return errorResponse(ErrorCodes.VALIDATION_ERROR, e.issues[0].message, 400);
    if (e?.code === 'P2002') return errorResponse(ErrorCodes.CONFLICT, 'A test with this name already exists', 409);
    console.error('[LAB_TEST_EDIT]', e);
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Could not update test', 500);
  }
}
