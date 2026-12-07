import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireHospitalAccess, canAccessBranch } from '@/lib/hospital-access';

const ROLES = ['OWNER', 'ADMIN', 'BRANCH_MANAGER', 'DOCTOR', 'NURSE', 'RECEPTIONIST', 'ACCOUNTANT'] as const;

export async function GET(_req: Request, { params }: { params: Promise<{ id: string; tripId: string }> }) {
  const { id, tripId } = await params;
  const access = await requireHospitalAccess(id, { roles: [...ROLES] });
  if (access.error) return access.error;

  const t = await prisma.hospitalAmbulanceTrip.findFirst({
    where: { id: tripId, hospitalId: id },
    select: {
      branchId: true, tripNo: true, patientName: true, patientPhone: true, pickup: true, destination: true,
      distanceKm: true, fare: true, status: true, notes: true, requestedAt: true, dispatchedAt: true, completedAt: true,
      ambulance: { select: { regNo: true, type: true } },
      branch: { select: { name: true, city: true } },
    },
  });
  if (!t || !canAccessBranch(access.member, t.branchId)) {
    return NextResponse.json({ error: 'Trip not found' }, { status: 404 });
  }
  const { branch, branchId, fare, ...rest } = t;
  void branchId;
  return NextResponse.json({
    slip: { ...rest, fare: Number(fare), hospitalName: access.hospital.name, branchName: branch.name, branchCity: branch.city },
  });
}
