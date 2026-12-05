import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getClientIp, logHospitalAudit, requireHospitalAccess } from '@/lib/hospital-access';
import { errorResponse, ErrorCodes } from '@/lib/errors';
import { INS_ROLES } from '@/lib/hospital-emergency';

const schema = z.object({
  patientName: z.string().trim().min(1).max(120).optional(),
  patientPhone: z.string().trim().max(30).nullable().optional(),
  coveragePercent: z.number().int().min(1).max(100).optional(),
  validTill: z.string().nullable().optional(),
  isActive: z.boolean().optional(),
});

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string; polId: string }> }) {
  const { id, polId } = await params;
  const access = await requireHospitalAccess(id, { roles: INS_ROLES });
  if (access.error) return access.error;
  const { user } = access;
  try {
    const b = schema.parse(await req.json());
    let validTill: Date | null | undefined = undefined;
    if (b.validTill !== undefined) {
      validTill = b.validTill ? new Date(b.validTill) : null;
      if (validTill && isNaN(validTill.getTime())) return errorResponse(ErrorCodes.VALIDATION_ERROR, 'Invalid valid-till date', 400);
    }
    const r = await prisma.hospitalPatientPolicy.updateMany({
      where: { id: polId, hospitalId: id },
      data: {
        ...(b.patientName !== undefined ? { patientName: b.patientName } : {}),
        ...(b.patientPhone !== undefined ? { patientPhone: b.patientPhone || null } : {}),
        ...(b.coveragePercent !== undefined ? { coveragePercent: b.coveragePercent } : {}),
        ...(validTill !== undefined ? { validTill } : {}),
        ...(b.isActive !== undefined ? { isActive: b.isActive } : {}),
      },
    });
    if (r.count === 0) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Not found', 404);
    await logHospitalAudit({ hospitalId: id, userId: user.id, action: 'POLICY_UPDATE', resource: 'HospitalPatientPolicy', resourceId: polId, ipAddress: getClientIp(req) });
    return NextResponse.json({ success: true });
  } catch (e: any) {
    if (e instanceof z.ZodError) return errorResponse(ErrorCodes.VALIDATION_ERROR, e.issues[0].message, 400);
    console.error('[POLICY_PATCH]', e);
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Update failed', 500);
  }
}
