import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { canAccessBranch, requireHospitalAccess } from '@/lib/hospital-access';
import { errorResponse, ErrorCodes } from '@/lib/errors';
import { BED_MANAGE_ROLES, BED_ROLES } from '@/lib/hospital-beds';

const schema = z.object({
  status: z.enum(['AVAILABLE', 'CLEANING', 'MAINTENANCE']).optional(),
  dailyRate: z.coerce.number().min(0).max(10000000).optional(),
  isActive: z.boolean().optional(),
});

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string; bedId: string }> }) {
  const { id, bedId } = await params;
  const access = await requireHospitalAccess(id, { roles: BED_ROLES });
  if (access.error) return access.error;
  const { member } = access;
  try {
    const data = schema.parse(await req.json());
    const bed = await prisma.hospitalBed.findFirst({ where: { id: bedId, hospitalId: id }, select: { id: true, branchId: true } });
    if (!bed || !canAccessBranch(member, bed.branchId)) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Not found', 404);

    if ((data.dailyRate !== undefined || data.isActive !== undefined) && !BED_MANAGE_ROLES.includes(member.role as any)) {
      return NextResponse.json({ error: 'Only an Owner, Admin or Branch Manager can change rate or remove a bed' }, { status: 403 });
    }
    const patch: any = {};
    if (data.status) patch.status = data.status;
    if (data.dailyRate !== undefined) patch.dailyRate = data.dailyRate.toFixed(2);
    if (data.isActive !== undefined) patch.isActive = data.isActive;
    if (Object.keys(patch).length === 0) return errorResponse(ErrorCodes.VALIDATION_ERROR, 'Nothing to update', 400);

    const needsFree = !!data.status || data.isActive === false;
    const r = await prisma.hospitalBed.updateMany({
      where: { id: bedId, ...(needsFree ? { status: { not: 'OCCUPIED' as const } } : {}) },
      data: patch,
    });
    if (r.count === 0) return errorResponse(ErrorCodes.CONFLICT, 'This bed is occupied. Discharge the patient first.', 409);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    if (error instanceof z.ZodError) return errorResponse(ErrorCodes.VALIDATION_ERROR, error.issues[0].message, 400);
    console.error('[HOSPITAL_BED]', error);
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Could not update bed', 500);
  }
}
