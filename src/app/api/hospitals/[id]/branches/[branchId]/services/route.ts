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

const MAX_PER_BRANCH = 100;
const ROLES = ['OWNER', 'ADMIN', 'BRANCH_MANAGER'] as const;

const bodySchema = z.strictObject({
  category: z.enum(SERVICE_CATEGORY_VALUES),
  name: z.string().trim().min(2).max(100),
  nameBn: z.string().trim().max(100).optional(),
  description: z.string().trim().max(300).optional(),
});

const SELECT = {
  id: true,
  category: true,
  name: true,
  nameBn: true,
  description: true,
  isActive: true,
} as const;

async function findBranch(hospitalId: string, branchId: string) {
  return prisma.hospitalBranch.findFirst({
    where: { id: branchId, hospitalId, deletedAt: null },
    select: { id: true },
  });
}

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string; branchId: string }> }
) {
  const { id, branchId } = await params;
  const access = await requireHospitalAccess(id, { roles: [...ROLES], requireApproved: false });
  if (access.error) return access.error;

  const branch = await findBranch(id, branchId);
  if (!branch || !canAccessBranch(access.member, branch.id)) {
    return NextResponse.json({ error: 'Branch not found' }, { status: 404 });
  }

  const services = await prisma.hospitalService.findMany({
    where: { branchId: branch.id },
    orderBy: [{ category: 'asc' }, { name: 'asc' }],
    take: 200,
    select: SELECT,
  });
  return NextResponse.json({ services });
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string; branchId: string }> }
) {
  const { id, branchId } = await params;
  const access = await requireHospitalAccess(id, { roles: [...ROLES] });
  if (access.error) return access.error;
  const { user, member } = access;

  const branch = await findBranch(id, branchId);
  if (!branch || !canAccessBranch(member, branch.id)) {
    return NextResponse.json({ error: 'Branch not found' }, { status: 404 });
  }

  let b: z.infer<typeof bodySchema>;
  try {
    b = bodySchema.parse(await req.json());
  } catch (e) {
    const msg = e instanceof z.ZodError ? e.issues[0]?.message : 'Invalid JSON';
    return NextResponse.json({ error: `Invalid request: ${msg}` }, { status: 400 });
  }
  const nameBn = b.nameBn ? b.nameBn : null;
  const description = b.description ? b.description : null;

  const same = await prisma.hospitalService.findFirst({
    where: { branchId: branch.id, name: { equals: b.name, mode: 'insensitive' } },
    select: { id: true, isActive: true },
  });

  let serviceId: string;
  let action = 'HOSPITAL_SERVICE_ADDED';

  if (same) {
    if (same.isActive) {
      return NextResponse.json({ error: 'This service already exists in this branch' }, { status: 409 });
    }
    await prisma.hospitalService.update({
      where: { id: same.id },
      data: { isActive: true, category: b.category, ...(nameBn ? { nameBn } : {}), ...(description ? { description } : {}) },
    });
    serviceId = same.id;
    action = 'HOSPITAL_SERVICE_ACTIVATED';
  } else {
    const total = await prisma.hospitalService.count({ where: { branchId: branch.id } });
    if (total >= MAX_PER_BRANCH) {
      return NextResponse.json({ error: 'Service limit reached for this branch' }, { status: 400 });
    }
    try {
      const created = await prisma.hospitalService.create({
        data: { branchId: branch.id, category: b.category, name: b.name, nameBn, description },
        select: { id: true },
      });
      serviceId = created.id;
    } catch (e) {
      if ((e as { code?: string } | null)?.code === 'P2002') {
        return NextResponse.json({ error: 'This service already exists in this branch' }, { status: 409 });
      }
      throw e;
    }
  }

  await logHospitalAudit({
    hospitalId: id,
    branchId: branch.id,
    userId: user.id,
    action,
    resource: 'HospitalService',
    resourceId: serviceId,
    ipAddress: getClientIp(req),
    details: { name: b.name, category: b.category },
  });

  return NextResponse.json({ success: true, serviceId }, { status: 201 });
}
