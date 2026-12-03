import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { canAccessBranch, getClientIp, logHospitalAudit, requireHospitalAccess } from '@/lib/hospital-access';
import { errorResponse, ErrorCodes } from '@/lib/errors';
import { notifyUser } from '@/lib/hospital-notify';
import { BED_ROLES } from '@/lib/hospital-beds';
import { fromCents, toCents } from '@/lib/hospital-billing';

const schema = z.object({ note: z.string().trim().max(500).optional() });

export async function POST(req: Request, { params }: { params: Promise<{ id: string; admId: string }> }) {
  const { id, admId } = await params;
  const access = await requireHospitalAccess(id, { roles: BED_ROLES });
  if (access.error) return access.error;
  const { member, user } = access;
  try {
    const { note } = schema.parse(await req.json().catch(() => ({})));
    const adm = await prisma.hospitalAdmission.findFirst({
      where: { id: admId, hospitalId: id },
      select: {
        id: true,
        branchId: true,
        bedId: true,
        admittedAt: true,
        patientName: true,
      patientUserId: true,
        bed: { select: { bedNo: true, dailyRate: true, ward: { select: { name: true } } } },
      },
    });
    if (!adm || !canAccessBranch(member, adm.branchId)) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Not found', 404);

    const now = new Date();
    await prisma.$transaction(async (tx) => {
      const r = await tx.hospitalAdmission.updateMany({
        where: { id: admId, status: 'ADMITTED' },
        data: { status: 'DISCHARGED', dischargedAt: now, dischargeNote: note || null },
      });
      if (r.count === 0) throw new Error('DONE');
      await tx.hospitalBed.updateMany({ where: { id: adm.bedId }, data: { status: 'CLEANING' } });
    });

    const days = Math.max(1, Math.ceil((now.getTime() - adm.admittedAt.getTime()) / 86400000));
    const rate = Number(adm.bed.dailyRate);
    const amount = fromCents(toCents(rate) * days);
    await logHospitalAudit({
      hospitalId: id,
      userId: user.id,
      branchId: adm.branchId,
      action: 'PATIENT_DISCHARGE',
      resource: 'HospitalAdmission',
      resourceId: admId,
      ipAddress: getClientIp(req),
      details: { days, amount },
    });
    if (adm.patientUserId) {
      await notifyUser({
        userId: adm.patientUserId,
        title: 'Discharged',
        message: `${adm.patientName}, you have been discharged (${days} day${days > 1 ? 's' : ''} stay). Please settle your bill at the hospital counter.`,
      });
    }
    return NextResponse.json({
      success: true,
      bill: {
        patientName: adm.patientName,
        days,
        rate,
        amount: Number(amount),
        description: `Bed charge - ${adm.bed.ward.name}/${adm.bed.bedNo} (${days} day${days > 1 ? 's' : ''} x ${rate})`,
      },
    });
  } catch (error: any) {
    if (error instanceof z.ZodError) return errorResponse(ErrorCodes.VALIDATION_ERROR, error.issues[0].message, 400);
    if (error?.message === 'DONE') return errorResponse(ErrorCodes.CONFLICT, 'Patient is already discharged', 409);
    console.error('[HOSPITAL_DISCHARGE]', error);
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Could not discharge patient', 500);
  }
}
