import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { canAccessBranch, requireHospitalAccess, type HospitalRole } from '@/lib/hospital-access';
import { errorResponse, ErrorCodes } from '@/lib/errors';

const ROLES: HospitalRole[] = ['OWNER', 'ADMIN', 'BRANCH_MANAGER', 'RECEPTIONIST', 'NURSE'];
const schema = z.object({
  branchId: z.string().min(1),
  doctorId: z.string().min(1),
  name: z.string().trim().min(2).max(100),
  phone: z.string().trim().max(20).optional(),
});

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const access = await requireHospitalAccess(id, { roles: ROLES });
  if (access.error) return access.error;
  const { member, user } = access;

  try {
    const data = schema.parse(await req.json());
    if (!canAccessBranch(member, data.branchId)) {
      return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Not found', 404);
    }
    const branch = await prisma.hospitalBranch.findFirst({
      where: { id: data.branchId, hospitalId: id, deletedAt: null, isActive: true },
      select: { id: true },
    });
    if (!branch) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Branch not found', 404);

    const link = await prisma.hospitalDoctor.findUnique({
      where: { branchId_doctorId: { branchId: data.branchId, doctorId: data.doctorId } },
      select: { status: true, hospitalId: true },
    });
    if (!link || link.status !== 'ACTIVE' || link.hospitalId !== id) {
      return errorResponse(ErrorCodes.VALIDATION_ERROR, 'Doctor is not active at this branch', 400);
    }

    const now = new Date(Date.now() + 6 * 3600 * 1000);
    const date = now.toISOString().slice(0, 10);
    const time = now.toISOString().slice(11, 16);

    const created = await prisma.$transaction(
      async (tx) => {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${'hq|' + data.branchId + '|' + data.doctorId + '|' + date}))`;
        const agg = await tx.hospitalAppointment.aggregate({
          where: { branchId: data.branchId, doctorId: data.doctorId, queueDate: date },
          _max: { tokenNo: true },
        });
        const appt = await tx.appointment.create({
          data: {
            doctorId: data.doctorId,
            date,
            time,
            status: 'CONFIRMED',
            slotType: 'IN_PERSON',
            source: 'WALK_IN',
            walkInName: data.name,
            walkInPhone: data.phone || null,
            arrivedAt: new Date(),
            bookedById: user.id,
            paymentStatus: 'UNPAID',
            consultationFee: 0,
          },
        });
        return tx.hospitalAppointment.create({
          data: {
            appointmentId: appt.id,
            hospitalId: id,
            branchId: data.branchId,
            doctorId: data.doctorId,
            queueDate: date,
            tokenNo: (agg._max.tokenNo || 0) + 1,
            checkedInAt: new Date(),
          },
        });
      },
      { maxWait: 10000, timeout: 20000 }
    );

    return NextResponse.json({ success: true, tokenNo: created.tokenNo }, { status: 201 });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return errorResponse(ErrorCodes.VALIDATION_ERROR, error.issues[0].message, 400);
    }
    if (error?.code === 'P2002') return errorResponse(ErrorCodes.CONFLICT, 'Please try again', 409);
    console.error('[HOSPITAL_WALKIN]', error);
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Could not add walk-in', 500);
  }
}
