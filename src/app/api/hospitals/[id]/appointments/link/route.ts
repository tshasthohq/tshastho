import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/auth/guards';
import { errorResponse, ErrorCodes } from '@/lib/errors';
import { z } from 'zod';

const schema = z.object({
  appointmentId: z.string().min(1),
  branchId: z.string().min(1),
});

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;
  const user = auth.user!;
  const { id: hospitalId } = await params;

  try {
    const data = schema.parse(await req.json());

    const hospital = await prisma.hospital.findFirst({
      where: { id: hospitalId, deletedAt: null, status: 'APPROVED' },
      select: { id: true },
    });
    if (!hospital) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Hospital not found', 404);

    const branch = await prisma.hospitalBranch.findFirst({
      where: { id: data.branchId, hospitalId },
      select: { id: true },
    });
    if (!branch) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Branch not found', 404);

    const appt = await prisma.appointment.findUnique({
      where: { id: data.appointmentId },
      select: { id: true, patientId: true, doctorId: true, date: true, status: true, hospitalLink: true },
    });
    if (!appt || appt.patientId !== user.id) {
      return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Appointment not found', 404);
    }
    if (['CANCELLED', 'COMPLETED', 'NO_SHOW'].includes(String(appt.status))) {
      return errorResponse(ErrorCodes.VALIDATION_ERROR, 'This appointment is not active', 400);
    }
    if (appt.hospitalLink) {
      return NextResponse.json({ success: true, tokenNo: appt.hospitalLink.tokenNo, already: true });
    }

    const link = await prisma.hospitalDoctor.findUnique({
      where: { branchId_doctorId: { branchId: data.branchId, doctorId: appt.doctorId } },
      select: { status: true, hospitalId: true },
    });
    if (!link || link.status !== 'ACTIVE' || link.hospitalId !== hospitalId) {
      return errorResponse(ErrorCodes.VALIDATION_ERROR, 'Doctor is not active at this branch', 400);
    }

    const created = await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${'hq|' + data.branchId + '|' + appt.doctorId + '|' + appt.date}))`;
      const again = await tx.hospitalAppointment.findUnique({ where: { appointmentId: appt.id } });
      if (again) return again;
      const agg = await tx.hospitalAppointment.aggregate({
        where: { branchId: data.branchId, doctorId: appt.doctorId, queueDate: appt.date },
        _max: { tokenNo: true },
      });
      return tx.hospitalAppointment.create({
        data: {
          appointmentId: appt.id,
          hospitalId,
          branchId: data.branchId,
          doctorId: appt.doctorId,
          queueDate: appt.date,
          tokenNo: (agg._max.tokenNo || 0) + 1,
        },
      });
    }, { maxWait: 10000, timeout: 20000 });

    return NextResponse.json({ success: true, tokenNo: created.tokenNo }, { status: 201 });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return errorResponse(ErrorCodes.VALIDATION_ERROR, error.issues[0].message, 400);
    }
    if (error?.code === 'P2002') {
      return errorResponse(ErrorCodes.CONFLICT, 'Please try again', 409);
    }
    console.error('[HOSPITAL_LINK]', error);
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Could not link appointment', 500);
  }
}
