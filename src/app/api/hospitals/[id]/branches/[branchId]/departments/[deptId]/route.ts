import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import {
  canAccessBranch,
  getClientIp,
  logHospitalAudit,
  requireHospitalAccess,
} from '@/lib/hospital-access';

const bodySchema = z
  .strictObject({
    name: z.string().trim().min(2).max(100),
    nameBn: z.string().trim().max(100),
    isActive: z.boolean(),
  })
  .partial();

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string; branchId: string; deptId: string }> }
) {
  const { id, branchId, deptId } = await params;
  const access = await requireHospitalAccess(id, { roles: ['OWNER', 'ADMIN', 'BRANCH_MANAGER'] });
  if (access.error) return access.error;
  const { user, member } = access;

  const branch = await prisma.hospitalBranch.findFirst({
    where: { id: branchId, hospitalId: id, deletedAt: null },
    select: { id: true },
  });
  if (!branch || !canAccessBranch(member, branch.id)) {
    return NextResponse.json({ error: 'Branch not found' }, { status: 404 });
  }

  const dept = await prisma.hospitalDepartment.findFirst({
    where: { id: deptId, branchId: branch.id },
    select: { id: true },
  });
  if (!dept) return NextResponse.json({ error: 'Department not found' }, { status: 404 });

  let b: z.infer<typeof bodySchema>;
  try {
    b = bodySchema.parse(await req.json());
  } catch (e) {
    const msg = e instanceof z.ZodError ? e.issues[0]?.message : 'Invalid JSON';
    return NextResponse.json({ error: `Invalid request: ${msg}` }, { status: 400 });
  }

  const data: { name?: string; nameBn?: string | null; isActive?: boolean } = {};
  if (b.name !== undefined) data.name = b.name;
  if (b.nameBn !== undefined) data.nameBn = b.nameBn === '' ? null : b.nameBn;
  if (b.isActive !== undefined) data.isActive = b.isActive;
  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: 'Nothing to update' }, { status: 400 });
  }

  if (data.name) {
    const dup = await prisma.hospitalDepartment.findFirst({
      where: { branchId: branch.id, id: { not: dept.id }, name: { equals: data.name, mode: 'insensitive' } },
      select: { id: true },
    });
    if (dup) {
      return NextResponse.json({ error: 'Another department already has this name' }, { status: 409 });
    }
  }

  try {
    await prisma.hospitalDepartment.update({ where: { id: dept.id }, data });
  } catch (e) {
    if ((e as { code?: string } | null)?.code === 'P2002') {
      return NextResponse.json({ error: 'Another department already has this name' }, { status: 409 });
    }
    throw e;
  }

  const action =
    b.isActive === undefined
      ? 'HOSPITAL_DEPARTMENT_UPDATED'
      : b.isActive
        ? 'HOSPITAL_DEPARTMENT_ACTIVATED'
        : 'HOSPITAL_DEPARTMENT_DEACTIVATED';

  await logHospitalAudit({
    hospitalId: id,
    branchId: branch.id,
    userId: user.id,
    action,
    resource: 'HospitalDepartment',
    resourceId: dept.id,
    ipAddress: getClientIp(req),
    details: { fields: Object.keys(data) },
  });

  return NextResponse.json({ success: true });
}
