import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import {
  canAccessBranch,
  getClientIp,
  logHospitalAudit,
  requireHospitalAccess,
} from '@/lib/hospital-access';
import { SERVICE_CATEGORY_VALUES } from '@/lib/hospital-service-presets';

const bodySchema = z
  .strictObject({
    category: z.enum(SERVICE_CATEGORY_VALUES),
    name: z.string().trim().min(2).max(100),
    nameBn: z.string().trim().max(100),
    description: z.string().trim().max(300),
    isActive: z.boolean(),
  })
  .partial();

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string; branchId: string; serviceId: string }> }
) {
  const { id, branchId, serviceId } = await params;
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

  const svc = await prisma.hospitalService.findFirst({
    where: { id: serviceId, branchId: branch.id },
    select: { id: true },
  });
  if (!svc) return NextResponse.json({ error: 'Service not found' }, { status: 404 });

  let b: z.infer<typeof bodySchema>;
  try {
    b = bodySchema.parse(await req.json());
  } catch (e) {
    const msg = e instanceof z.ZodError ? e.issues[0]?.message : 'Invalid JSON';
    return NextResponse.json({ error: `Invalid request: ${msg}` }, { status: 400 });
  }

  const data: {
    category?: (typeof SERVICE_CATEGORY_VALUES)[number];
    name?: string;
    nameBn?: string | null;
    description?: string | null;
    isActive?: boolean;
  } = {};
  if (b.category !== undefined) data.category = b.category;
  if (b.name !== undefined) data.name = b.name;
  if (b.nameBn !== undefined) data.nameBn = b.nameBn === '' ? null : b.nameBn;
  if (b.description !== undefined) data.description = b.description === '' ? null : b.description;
  if (b.isActive !== undefined) data.isActive = b.isActive;
  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: 'Nothing to update' }, { status: 400 });
  }

  if (data.name) {
    const dup = await prisma.hospitalService.findFirst({
      where: { branchId: branch.id, id: { not: svc.id }, name: { equals: data.name, mode: 'insensitive' } },
      select: { id: true },
    });
    if (dup) {
      return NextResponse.json({ error: 'Another service already has this name' }, { status: 409 });
    }
  }

  try {
    await prisma.hospitalService.update({ where: { id: svc.id }, data });
  } catch (e) {
    if ((e as { code?: string } | null)?.code === 'P2002') {
      return NextResponse.json({ error: 'Another service already has this name' }, { status: 409 });
    }
    throw e;
  }

  const action =
    b.isActive === undefined
      ? 'HOSPITAL_SERVICE_UPDATED'
      : b.isActive
        ? 'HOSPITAL_SERVICE_ACTIVATED'
        : 'HOSPITAL_SERVICE_DEACTIVATED';

  await logHospitalAudit({
    hospitalId: id,
    branchId: branch.id,
    userId: user.id,
    action,
    resource: 'HospitalService',
    resourceId: svc.id,
    ipAddress: getClientIp(req),
    details: { fields: Object.keys(data) },
  });

  return NextResponse.json({ success: true });
}
