import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { canAccessBranch, getClientIp, logHospitalAudit, requireHospitalAccess } from '@/lib/hospital-access';
import { errorResponse, ErrorCodes } from '@/lib/errors';
import { AMB_ROLES, ErErr } from '@/lib/hospital-emergency';

const schema = z.object({
  action: z.enum(['DISPATCH', 'COMPLETE', 'CANCEL']),
  fare: z.number().min(0).max(10000000).optional(),
  distanceKm: z.number().min(0).max(5000).optional(),
});

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string; tripId: string }> }) {
  const { id, tripId } = await params;
  const access = await requireHospitalAccess(id, { roles: AMB_ROLES });
  if (access.error) return access.error;
  const { member, user } = access;
  try {
    const b = schema.parse(await req.json());
    const trip = await prisma.hospitalAmbulanceTrip.findFirst({ where: { id: tripId, hospitalId: id }, select: { id: true, branchId: true, ambulanceId: true, status: true } });
    if (!trip || !canAccessBranch(member, trip.branchId)) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Not found', 404);
    const now = new Date();
    await prisma.$transaction(async (tx) => {
      if (b.action === 'DISPATCH') {
        const r = await tx.hospitalAmbulanceTrip.updateMany({ where: { id: tripId, status: 'REQUESTED' }, data: { status: 'DISPATCHED', dispatchedAt: now } });
        if (r.count === 0) throw new ErErr(409, 'Trip status already changed. Refresh.');
        const a = await tx.hospitalAmbulance.updateMany({ where: { id: trip.ambulanceId, status: 'AVAILABLE', isActive: true }, data: { status: 'ON_TRIP' } });
        if (a.count === 0) throw new ErErr(409, 'This ambulance is not available right now.');
      } else if (b.action === 'COMPLETE') {
        const r = await tx.hospitalAmbulanceTrip.updateMany({
          where: { id: tripId, status: 'DISPATCHED' },
          data: { status: 'COMPLETED', completedAt: now, ...(b.fare !== undefined ? { fare: b.fare } : {}), ...(b.distanceKm !== undefined ? { distanceKm: b.distanceKm } : {}) },
        });
        if (r.count === 0) throw new ErErr(409, 'Only a dispatched trip can be completed.');
        await tx.hospitalAmbulance.updateMany({ where: { id: trip.ambulanceId, status: 'ON_TRIP' }, data: { status: 'AVAILABLE' } });
      } else {
        const r = await tx.hospitalAmbulanceTrip.updateMany({ where: { id: tripId, status: { in: ['REQUESTED', 'DISPATCHED'] } }, data: { status: 'CANCELLED' } });
        if (r.count === 0) throw new ErErr(409, 'Trip status already changed. Refresh.');
        if (trip.status === 'DISPATCHED') await tx.hospitalAmbulance.updateMany({ where: { id: trip.ambulanceId, status: 'ON_TRIP' }, data: { status: 'AVAILABLE' } });
      }
    });
    await logHospitalAudit({ hospitalId: id, userId: user.id, branchId: trip.branchId, action: 'AMB_TRIP_' + b.action, resource: 'HospitalAmbulanceTrip', resourceId: tripId, ipAddress: getClientIp(req) });
    return NextResponse.json({ success: true });
  } catch (e: any) {
    if (e instanceof z.ZodError) return errorResponse(ErrorCodes.VALIDATION_ERROR, e.issues[0].message, 400);
    if (e instanceof ErErr) return NextResponse.json({ error: e.message }, { status: e.status });
    console.error('[TRIP_PATCH]', e);
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Update failed', 500);
  }
}
