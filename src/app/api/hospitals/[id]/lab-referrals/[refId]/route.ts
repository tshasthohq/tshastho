import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { canAccessBranch, getClientIp, logHospitalAudit, requireHospitalAccess } from '@/lib/hospital-access';
import { errorResponse, ErrorCodes } from '@/lib/errors';
import { LAB_ORDER_ROLES, LAB_RESULT_ROLES } from '@/lib/hospital-lab';
import { notifyUser } from '@/lib/hospital-notify';

const schema = z.object({
  action: z.enum(['RECEIVE', 'CANCEL']),
  reportUrl: z.string().trim().max(500).regex(/^https?:\/\//i, 'Report link must start with http(s)://').optional(),
  resultNote: z.string().trim().max(1000).optional(),
});

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string; refId: string }> }) {
  const { id, refId } = await params;
  try {
    const b = schema.parse(await req.json());
    const access = await requireHospitalAccess(id, {
      roles: b.action === 'RECEIVE' ? LAB_RESULT_ROLES : LAB_ORDER_ROLES,
    });
    if (access.error) return access.error;
    const { member, user } = access;
    const r = await prisma.hospitalLabReferral.findFirst({
      where: { id: refId, hospitalId: id },
      include: { labOrder: { select: { orderNo: true, patientUserId: true, patientName: true } } },
    });
    if (!r || !canAccessBranch(member, r.branchId)) {
      return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Referral not found', 404);
    }
    if (r.status !== 'SENT') return errorResponse(ErrorCodes.CONFLICT, 'Referral already closed', 409);
    if (b.action === 'RECEIVE' && !b.reportUrl && !b.resultNote) {
      return errorResponse(ErrorCodes.VALIDATION_ERROR, 'Add a report link or a note', 400);
    }
    const upd =
      b.action === 'RECEIVE'
        ? await prisma.hospitalLabReferral.updateMany({
            where: { id: r.id, status: 'SENT' },
            data: { status: 'REPORT_RECEIVED', reportUrl: b.reportUrl || null, resultNote: b.resultNote || null },
          })
        : await prisma.hospitalLabReferral.updateMany({
            where: { id: r.id, status: 'SENT' },
            data: { status: 'CANCELLED' },
          });
    if (upd.count === 0) return errorResponse(ErrorCodes.CONFLICT, 'Referral already closed', 409);

    if (b.action === 'CANCEL' && r.bookingId) {
      await prisma.diagnosticBooking.updateMany({
        where: { id: r.bookingId, status: 'PENDING' },
        data: { status: 'CANCELLED', cancelReason: 'Cancelled by referring hospital' },
      });
      const c = await prisma.diagnostic.findUnique({ where: { id: r.diagnosticId }, select: { userId: true } });
      if (c) {
        await notifyUser({
          userId: c.userId,
          title: 'Referral cancelled',
          message: 'Booking ' + (r.bookingNo || '') + ' was cancelled by the referring hospital.',
        });
      }
    }
    if (b.action === 'RECEIVE' && r.labOrder.patientUserId) {
      await notifyUser({
        userId: r.labOrder.patientUserId,
        title: 'Report received',
        message: 'Your report from ' + r.centerName + ' is available (' + r.labOrder.orderNo + ').',
        link: '/dashboard/lab-reports',
      });
    }
    await logHospitalAudit({
      hospitalId: id,
      userId: user.id,
      branchId: r.branchId,
      action: b.action === 'RECEIVE' ? 'LAB_REFER_RECEIVE' : 'LAB_REFER_CANCEL',
      resource: 'HospitalLabReferral',
      resourceId: r.id,
      ipAddress: getClientIp(req),
      details: { orderNo: r.labOrder.orderNo, centerName: r.centerName },
    });
    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof z.ZodError) {
      return errorResponse(ErrorCodes.VALIDATION_ERROR, e.issues[0]?.message || 'Invalid input', 400);
    }
    console.error('[LAB_REFER_PATCH]', e);
    return NextResponse.json({ error: 'Failed to update' }, { status: 500 });
  }
}
