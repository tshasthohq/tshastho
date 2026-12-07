import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireHospitalAccess, canAccessBranch } from '@/lib/hospital-access';

const ROLES = ['OWNER', 'ADMIN', 'BRANCH_MANAGER', 'DOCTOR', 'NURSE', 'RECEPTIONIST'] as const;

export async function GET(_req: Request, { params }: { params: Promise<{ id: string; caseId: string }> }) {
  const { id, caseId } = await params;
  const access = await requireHospitalAccess(id, { roles: [...ROLES] });
  if (access.error) return access.error;

  const c = await prisma.hospitalEmergencyCase.findFirst({
    where: { id: caseId, hospitalId: id },
    select: {
      branchId: true, caseNo: true, patientName: true, patientPhone: true, age: true, gender: true,
      complaint: true, triage: true, status: true, vitals: true, notes: true, arrivedAt: true, closedAt: true,
      branch: { select: { name: true, city: true } },
    },
  });
  if (!c || !canAccessBranch(access.member, c.branchId)) {
    return NextResponse.json({ error: 'Case not found' }, { status: 404 });
  }
  const { branch, branchId, ...rest } = c;
  void branchId;
  return NextResponse.json({
    slip: { ...rest, hospitalName: access.hospital.name, branchName: branch.name, branchCity: branch.city },
  });
}
