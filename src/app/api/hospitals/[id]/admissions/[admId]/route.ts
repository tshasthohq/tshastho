import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { canAccessBranch, requireHospitalAccess } from '@/lib/hospital-access';
import { errorResponse, ErrorCodes } from '@/lib/errors';
import { BED_ROLES } from '@/lib/hospital-beds';

export async function GET(_req: Request, { params }: { params: Promise<{ id: string; admId: string }> }) {
  const { id, admId } = await params;
  const access = await requireHospitalAccess(id, { roles: BED_ROLES });
  if (access.error) return access.error;
  const { member } = access;
  try {
    const a = await prisma.hospitalAdmission.findFirst({
      where: { id: admId, hospitalId: id },
      include: {
        bed: { select: { bedNo: true, dailyRate: true, ward: { select: { name: true } } } },
        branch: { select: { name: true, city: true } },
        hospital: { select: { name: true } },
      },
    });
    if (!a || !canAccessBranch(member, a.branchId)) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Not found', 404);
    const end = a.dischargedAt ?? new Date();
    const days = Math.max(1, Math.ceil((end.getTime() - a.admittedAt.getTime()) / 86400000));
    const rate = Number(a.bed.dailyRate);
    return NextResponse.json({
      success: true,
      admission: {
        id: a.id,
        status: a.status,
        patientName: a.patientName,
        patientPhone: a.patientPhone,
        age: a.age,
        gender: a.gender,
        diagnosis: a.diagnosis,
        admittedAt: a.admittedAt,
        dischargedAt: a.dischargedAt,
        dischargeNote: a.dischargeNote,
        invoiceId: a.invoiceId,
        wardName: a.bed.ward.name,
        bedNo: a.bed.bedNo,
        dailyRate: rate,
        days,
        bedCharge: rate * days,
        hospitalName: a.hospital.name,
        branchName: a.branch.name,
        branchCity: a.branch.city,
      },
    });
  } catch (e) {
    console.error('[ADMISSION_GET]', e);
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Could not load admission', 500);
  }
}
