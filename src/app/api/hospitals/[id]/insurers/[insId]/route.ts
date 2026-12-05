import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getClientIp, logHospitalAudit, requireHospitalAccess } from '@/lib/hospital-access';
import { errorResponse, ErrorCodes } from '@/lib/errors';
import { INS_MANAGE_ROLES } from '@/lib/hospital-emergency';

const schema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  type: z.enum(['INSURANCE', 'CORPORATE']).optional(),
  contactName: z.string().trim().max(100).nullable().optional(),
  phone: z.string().trim().max(30).nullable().optional(),
  email: z.string().trim().email('Invalid email').max(120).nullable().optional().or(z.literal('')),
  isActive: z.boolean().optional(),
});

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string; insId: string }> }) {
  const { id, insId } = await params;
  const access = await requireHospitalAccess(id, { roles: INS_MANAGE_ROLES });
  if (access.error) return access.error;
  const { user } = access;
  try {
    const b = schema.parse(await req.json());
    const r = await prisma.hospitalInsurer.updateMany({
      where: { id: insId, hospitalId: id },
      data: {
        ...(b.name !== undefined ? { name: b.name } : {}),
        ...(b.type !== undefined ? { type: b.type } : {}),
        ...(b.contactName !== undefined ? { contactName: b.contactName || null } : {}),
        ...(b.phone !== undefined ? { phone: b.phone || null } : {}),
        ...(b.email !== undefined ? { email: b.email || null } : {}),
        ...(b.isActive !== undefined ? { isActive: b.isActive } : {}),
      },
    });
    if (r.count === 0) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Not found', 404);
    await logHospitalAudit({ hospitalId: id, userId: user.id, action: 'INSURER_UPDATE', resource: 'HospitalInsurer', resourceId: insId, ipAddress: getClientIp(req) });
    return NextResponse.json({ success: true });
  } catch (e: any) {
    if (e instanceof z.ZodError) return errorResponse(ErrorCodes.VALIDATION_ERROR, e.issues[0].message, 400);
    if (e?.code === 'P2002') return errorResponse(ErrorCodes.CONFLICT, 'This company name already exists', 409);
    console.error('[INSURER_PATCH]', e);
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Update failed', 500);
  }
}
