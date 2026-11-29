import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireHospitalAccess } from '@/lib/hospital-access';
import { assignableRoles } from '@/lib/hospital-team';

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const access = await requireHospitalAccess(id, { roles: ['OWNER', 'ADMIN'], requireApproved: false });
  if (access.error) return access.error;
  const { user, member } = access;

  const [members, branches] = await Promise.all([
    prisma.hospitalMember.findMany({
      where: { hospitalId: id, status: { not: 'REMOVED' } },
      orderBy: { createdAt: 'asc' },
      take: 300,
      select: {
        id: true,
        role: true,
        status: true,
        branchIds: true,
        createdAt: true,
        user: { select: { id: true, name: true, email: true, phone: true } },
      },
    }),
    prisma.hospitalBranch.findMany({
      where: { hospitalId: id, deletedAt: null },
      orderBy: [{ isMain: 'desc' }, { name: 'asc' }],
      select: { id: true, name: true, city: true, isActive: true },
    }),
  ]);

  return NextResponse.json({
    myRole: member.role,
    myUserId: user.id,
    assignable: assignableRoles(member.role),
    members,
    branches,
  });
}
