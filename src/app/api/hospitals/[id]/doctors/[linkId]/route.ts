import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import {
  canAccessBranch,
  getClientIp,
  logHospitalAudit,
  requireHospitalAccess,
} from '@/lib/hospital-access';

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string; linkId: string }> }
) {
  const { id, linkId } = await params;
  const access = await requireHospitalAccess(id, { roles: ['OWNER', 'ADMIN', 'BRANCH_MANAGER'] });
  if (access.error) return access.error;
  const { user, member } = access;

  const link = await prisma.hospitalDoctor.findFirst({
    where: { id: linkId, hospitalId: id, status: { not: 'REMOVED' } },
    select: { id: true, branchId: true, doctorId: true },
  });
  if (!link || !canAccessBranch(member, link.branchId)) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  await prisma.hospitalDoctor.update({ where: { id: link.id }, data: { status: 'REMOVED' } });

  await logHospitalAudit({
    hospitalId: id,
    branchId: link.branchId,
    userId: user.id,
    action: 'HOSPITAL_DOCTOR_REMOVED',
    resource: 'HospitalDoctor',
    resourceId: link.id,
    ipAddress: getClientIp(req),
    details: { doctorId: link.doctorId },
  });

  return NextResponse.json({ success: true });
}
