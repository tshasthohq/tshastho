import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { canAccessBranch, getClientIp, logHospitalAudit, requireHospitalAccess } from '@/lib/hospital-access';
import { errorResponse, ErrorCodes } from '@/lib/errors';
import { AMB_ROLES } from '@/lib/hospital-emergency';

const MANAGE = ['OWNER', 'ADMIN', 'BRANCH_MANAGER'];
const schema = z.object({
  driverName: z.string().trim().min(1).max(100).optional(),
  driverPhone: z.string().trim().max(30).nullable().optional(),
  type: z.enum(['BASIC', 'ICU', 'FREEZER']).optional(),
  status: z.enum(['AVAILABLE', 'MAINTENANCE']).optional(),
  isActive: z.boolean().optional(),
});

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string; ambId: string }> }) {
  const { id, ambId } = await params;
  const access = await requireHospitalAccess(id, { roles: AMB_ROLES });
  if (access.error) return access.error;
  const { member, user } = access;
  if (!MANAGE.includes(member.role)) return NextResponse.json({ error: 'Only managers can edit ambulances' }, { status: 403 });
  try {
    const b = schema.parse(await req.json());
    const amb = await prisma.hospitalAmbulance.findFirst({ where: { id: ambId, hospitalId: id }, select: { id: true, branchId: true, status: true } });
    if (!amb || !canAccessBranch(member, amb.branchId)) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Not found', 404);
    if (amb.status === 'ON_TRIP' && (b.status !== undefined || b.isActive !== undefined)) {
      return errorResponse(ErrorCodes.CONFLICT, 'Ambulance is on a trip. Complete or cancel the trip first.', 409);
    }
    await prisma.hospitalAmbulance.update({
      where: { id: ambId },
      data: {
        ...(b.driverName !== undefined ? { driverName: b.driverName } : {}),
        ...(b.driverPhone !== undefined ? { driverPhone: b.driverPhone || null } : {}),
        ...(b.type !== undefined ? { type: b.type } : {}),
        ...(b.status !== undefined ? { status: b.status } : {}),
        ...(b.isActive !== undefined ? { isActive: b.isActive } : {}),
      },
    });
    await logHospitalAudit({ hospitalId: id, userId: user.id, branchId: amb.branchId, action: 'AMBULANCE_UPDATE', resource: 'HospitalAmbulance', resourceId: ambId, ipAddress: getClientIp(req) });
    return NextResponse.json({ success: true });
  } catch (e: any) {
    if (e instanceof z.ZodError) return errorResponse(ErrorCodes.VALIDATION_ERROR, e.issues[0].message, 400);
    console.error('[AMB_PATCH]', e);
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Update failed', 500);
  }
}
