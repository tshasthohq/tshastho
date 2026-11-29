import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import {
  canAccessBranch,
  getClientIp,
  logHospitalAudit,
  requireHospitalAccess,
} from '@/lib/hospital-access';
import { branchPatchSchema, branchSelect, toBranchData, type BranchPatch } from '@/lib/hospital-branch';

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string; branchId: string }> }
) {
  const { id, branchId } = await params;
  const access = await requireHospitalAccess(id, { roles: ['OWNER', 'ADMIN', 'BRANCH_MANAGER'] });
  if (access.error) return access.error;
  const { user, member } = access;

  const branch = await prisma.hospitalBranch.findFirst({
    where: { id: branchId, hospitalId: id, deletedAt: null },
    select: { id: true, isMain: true, isActive: true },
  });
  if (!branch || !canAccessBranch(member, branch.id)) {
    return NextResponse.json({ error: 'Branch not found' }, { status: 404 });
  }

  let b: BranchPatch;
  try {
    b = branchPatchSchema.parse(await req.json());
  } catch (e) {
    const msg = e instanceof z.ZodError ? e.issues[0]?.message : 'Invalid JSON';
    return NextResponse.json({ error: `Invalid request: ${msg}` }, { status: 400 });
  }

  const canToggle = ['OWNER', 'ADMIN'].includes(member.role);
  if (b.isActive !== undefined && !canToggle) {
    return NextResponse.json({ error: 'Only an owner or admin can activate or deactivate a branch' }, { status: 403 });
  }

  const data = toBranchData(b);
  const fields = Object.keys(data);
  if (fields.length === 0) {
    return NextResponse.json({ error: 'Nothing to update' }, { status: 400 });
  }

  if (b.isActive === false && branch.isActive) {
    if (branch.isMain) {
      return NextResponse.json({ error: 'The main branch cannot be deactivated' }, { status: 409 });
    }
    const activeCount = await prisma.hospitalBranch.count({
      where: { hospitalId: id, deletedAt: null, isActive: true },
    });
    if (activeCount <= 1) {
      return NextResponse.json({ error: 'At least one branch must stay active' }, { status: 409 });
    }
  }

  const updated = await prisma.hospitalBranch.update({
    where: { id: branch.id },
    data,
    select: branchSelect,
  });

  const action =
    b.isActive === undefined
      ? 'HOSPITAL_BRANCH_UPDATED'
      : b.isActive
        ? 'HOSPITAL_BRANCH_ACTIVATED'
        : 'HOSPITAL_BRANCH_DEACTIVATED';

  await logHospitalAudit({
    hospitalId: id,
    branchId: branch.id,
    userId: user.id,
    action,
    resource: 'HospitalBranch',
    resourceId: branch.id,
    ipAddress: getClientIp(req),
    details: { fields },
  });

  return NextResponse.json({ success: true, branch: updated });
}
