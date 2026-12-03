import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { canAccessBranch, getClientIp, logHospitalAudit, requireHospitalAccess } from '@/lib/hospital-access';
import { errorResponse, ErrorCodes } from '@/lib/errors';
import { VOID_ROLES } from '@/lib/hospital-billing';

const schema = z.object({ reason: z.string().trim().min(5, 'Please write a reason (min 5 characters)').max(300) });

export async function POST(req: Request, { params }: { params: Promise<{ id: string; invId: string }> }) {
  const { id, invId } = await params;
  const access = await requireHospitalAccess(id, { roles: VOID_ROLES });
  if (access.error) return access.error;
  const { member, user } = access;

  try {
    const { reason } = schema.parse(await req.json());
    const inv = await prisma.hospitalInvoice.findFirst({
      where: { id: invId, hospitalId: id },
      select: { id: true, branchId: true, paidAmount: true },
    });
    if (!inv || !canAccessBranch(member, inv.branchId)) {
      return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Not found', 404);
    }
    if (Number(inv.paidAmount) > 0 && !['OWNER', 'ADMIN'].includes(member.role)) {
      return NextResponse.json({ error: 'Only an Owner or Admin can void an invoice that has payments' }, { status: 403 });
    }
    const r = await prisma.hospitalInvoice.updateMany({
      where: { id: invId, status: { not: 'VOID' } },
      data: { status: 'VOID', voidReason: reason, voidedAt: new Date() },
    });
    if (r.count === 0) return errorResponse(ErrorCodes.CONFLICT, 'Already void', 409);
    await logHospitalAudit({
      hospitalId: id,
      userId: user.id,
      branchId: inv.branchId,
      action: 'INVOICE_VOID',
      resource: 'HospitalInvoice',
      resourceId: invId,
      ipAddress: getClientIp(req),
      details: { reason, paidAmount: Number(inv.paidAmount) },
    });
    return NextResponse.json({ success: true });
  } catch (error: any) {
    if (error instanceof z.ZodError) return errorResponse(ErrorCodes.VALIDATION_ERROR, error.issues[0].message, 400);
    console.error('[HOSPITAL_VOID]', error);
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Could not void invoice', 500);
  }
}
