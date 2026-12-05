import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { canAccessBranch, getClientIp, logHospitalAudit, requireHospitalAccess } from '@/lib/hospital-access';
import { errorResponse, ErrorCodes } from '@/lib/errors';
import { findPatientUserId } from '@/lib/hospital-link';
import { AMB_ROLES } from '@/lib/hospital-emergency';

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const access = await requireHospitalAccess(id, { roles: AMB_ROLES });
  if (access.error) return access.error;
  const { member } = access;
  try {
    const closed = new URL(req.url).searchParams.get('status') === 'closed';
    const rows = await prisma.hospitalAmbulanceTrip.findMany({
      where: { hospitalId: id, status: closed ? { in: ['COMPLETED', 'CANCELLED'] } : { in: ['REQUESTED', 'DISPATCHED'] } },
      orderBy: closed ? { createdAt: 'desc' } : { requestedAt: 'asc' },
      take: closed ? 50 : 200,
      include: { ambulance: { select: { regNo: true, type: true, driverName: true, driverPhone: true } } },
    });
    const trips = rows.filter((r) => canAccessBranch(member, r.branchId)).map((r) => ({ ...r, fare: Number(r.fare) }));
    return NextResponse.json({ success: true, trips });
  } catch (e) {
    console.error('[TRIP_LIST]', e);
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Could not load trips', 500);
  }
}

const createSchema = z.object({
  ambulanceId: z.string().min(1, 'Choose an ambulance'),
  patientName: z.string().trim().min(1, 'Patient name required').max(120),
  patientPhone: z.string().trim().max(30).optional(),
  pickup: z.string().trim().min(1, 'Pickup required').max(300),
  destination: z.string().trim().min(1, 'Destination required').max(300),
  fare: z.number().min(0).max(10000000).optional(),
  notes: z.string().trim().max(500).optional(),
});

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const access = await requireHospitalAccess(id, { roles: AMB_ROLES });
  if (access.error) return access.error;
  const { member, user } = access;
  try {
    const b = createSchema.parse(await req.json());
    const amb = await prisma.hospitalAmbulance.findFirst({ where: { id: b.ambulanceId, hospitalId: id, isActive: true }, select: { id: true, branchId: true } });
    if (!amb || !canAccessBranch(member, amb.branchId)) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Ambulance not found', 404);
    const patientUserId = await findPatientUserId(b.patientPhone);
    const trip = await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${'amb|' + amb.branchId}))`;
      const agg = await tx.hospitalAmbulanceTrip.aggregate({ where: { branchId: amb.branchId }, _max: { seq: true } });
      const seq = (agg._max.seq ?? 0) + 1;
      return tx.hospitalAmbulanceTrip.create({
        data: {
          hospitalId: id, branchId: amb.branchId, seq, tripNo: 'AMB-' + String(seq).padStart(5, '0'),
          ambulanceId: amb.id, patientName: b.patientName, patientPhone: b.patientPhone || null, patientUserId,
          pickup: b.pickup, destination: b.destination, fare: b.fare ?? 0, notes: b.notes || null, createdById: user.id,
        },
        select: { id: true, tripNo: true },
      });
    });
    await logHospitalAudit({ hospitalId: id, userId: user.id, branchId: amb.branchId, action: 'AMB_TRIP_CREATE', resource: 'HospitalAmbulanceTrip', resourceId: trip.id, ipAddress: getClientIp(req), details: { tripNo: trip.tripNo } });
    return NextResponse.json({ success: true, trip }, { status: 201 });
  } catch (e: any) {
    if (e instanceof z.ZodError) return errorResponse(ErrorCodes.VALIDATION_ERROR, e.issues[0].message, 400);
    console.error('[TRIP_CREATE]', e);
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Could not create trip', 500);
  }
}
