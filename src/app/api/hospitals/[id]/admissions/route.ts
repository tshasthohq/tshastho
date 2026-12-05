import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { canAccessBranch, getClientIp, logHospitalAudit, requireHospitalAccess } from '@/lib/hospital-access';
import { errorResponse, ErrorCodes } from '@/lib/errors';
import { findPatientUserId } from '@/lib/hospital-link';
import { BED_ROLES } from '@/lib/hospital-beds';

const schema = z.object({
  bedId: z.string().min(1),
  patientName: z.string().trim().min(2).max(100),
  patientPhone: z.string().trim().max(20).optional(),
  age: z.coerce.number().int().min(0).max(130).optional(),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER']).optional(),
  doctorId: z.string().optional(),
  diagnosis: z.string().trim().max(300).optional(),
});

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const access = await requireHospitalAccess(id, { roles: BED_ROLES });
  if (access.error) return access.error;
  const { member, user } = access;
  try {
    const data = schema.parse(await req.json());
    const linkedUserId = await findPatientUserId(data.patientPhone);
      const adm = await prisma.$transaction(
      async (tx) => {
        const bed = await tx.hospitalBed.findFirst({ where: { id: data.bedId, hospitalId: id, isActive: true }, select: { id: true, branchId: true } });
        if (!bed || !canAccessBranch(member, bed.branchId)) throw new Error('NOBED');
        if (data.doctorId) {
          const link = await tx.hospitalDoctor.findUnique({
            where: { branchId_doctorId: { branchId: bed.branchId, doctorId: data.doctorId } },
            select: { status: true },
          });
          if (!link || link.status !== 'ACTIVE') throw new Error('NODOC');
        }
        const r = await tx.hospitalBed.updateMany({ where: { id: bed.id, status: 'AVAILABLE' }, data: { status: 'OCCUPIED' } });
        if (r.count === 0) throw new Error('TAKEN');
        return tx.hospitalAdmission.create({
          data: {
            hospitalId: id,
            branchId: bed.branchId,
            bedId: bed.id,
            patientName: data.patientName,
            patientPhone: data.patientPhone || null, patientUserId: linkedUserId,
            age: data.age ?? null,
            gender: data.gender ?? null,
            doctorId: data.doctorId || null,
            diagnosis: data.diagnosis || null,
            createdById: user.id,
          },
          select: { id: true, branchId: true },
        });
      },
      { maxWait: 10000, timeout: 20000 }
    );
    await logHospitalAudit({
      hospitalId: id,
      userId: user.id,
      branchId: adm.branchId,
      action: 'PATIENT_ADMIT',
      resource: 'HospitalAdmission',
      resourceId: adm.id,
      ipAddress: getClientIp(req),
      details: { bedId: data.bedId },
    });
    return NextResponse.json({ success: true, admissionId: adm.id }, { status: 201 });
  } catch (error: any) {
    if (error instanceof z.ZodError) return errorResponse(ErrorCodes.VALIDATION_ERROR, error.issues[0].message, 400);
    if (error?.message === 'NOBED') return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Bed not found', 404);
    if (error?.message === 'NODOC') return errorResponse(ErrorCodes.VALIDATION_ERROR, 'Doctor is not active at this branch', 400);
    if (error?.message === 'TAKEN') return errorResponse(ErrorCodes.CONFLICT, 'This bed is not available any more', 409);
    console.error('[HOSPITAL_ADMIT]', error);
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Could not admit patient', 500);
  }
}
