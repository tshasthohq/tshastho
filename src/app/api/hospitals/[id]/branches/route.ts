import { checkPlanLimit } from '@/lib/hospital-subscription';
import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getClientIp, logHospitalAudit, requireHospitalAccess } from '@/lib/hospital-access';
import { branchCreateSchema, branchSelect, nul } from '@/lib/hospital-branch';

const MAX_BRANCHES = 100;

function makeCode(city: string) {
  const base = city.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 3) || 'BR';
  return `${base}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
}

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const access = await requireHospitalAccess(id, { requireApproved: false });
  if (access.error) return access.error;
  const { member } = access;

  const limited = !['OWNER', 'ADMIN'].includes(member.role);
  const branches = await prisma.hospitalBranch.findMany({
    where: {
      hospitalId: id,
      deletedAt: null,
      ...(limited ? { id: { in: member.branchIds } } : {}),
    },
    orderBy: [{ isMain: 'desc' }, { name: 'asc' }],
    select: branchSelect,
  });

  return NextResponse.json({ role: member.role, branches });
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const access = await requireHospitalAccess(id, { roles: ['OWNER', 'ADMIN'] });
  if (access.error) return access.error;
  const { user } = access;

  let b: z.infer<typeof branchCreateSchema>;
  try {
    b = branchCreateSchema.parse(await req.json());
  } catch (e) {
    const msg = e instanceof z.ZodError ? e.issues[0]?.message : 'Invalid JSON';
    return NextResponse.json({ error: `Invalid request: ${msg}` }, { status: 400 });
  }

  const planMsg = await checkPlanLimit(id, 'branches');
  if (planMsg) return NextResponse.json({ error: planMsg }, { status: 403 });

  const total = await prisma.hospitalBranch.count({ where: { hospitalId: id, deletedAt: null } });
  if (total >= MAX_BRANCHES) {
    return NextResponse.json({ error: 'Branch limit reached. Please contact support.' }, { status: 400 });
  }

  let branch: { id: string; name: string; code: string } | null = null;
  for (let i = 0; i < 4 && !branch; i++) {
    try {
      branch = await prisma.hospitalBranch.create({
        data: {
          hospitalId: id,
          code: makeCode(b.city),
          name: b.name,
          address: b.address,
          city: b.city,
          area: nul(b.area) ?? null,
          district: nul(b.district) ?? null,
          phone: nul(b.phone) ?? null,
          emergencyPhone: nul(b.emergencyPhone) ?? null,
          bedCount: b.bedCount ?? null,
          is24x7: b.is24x7 ?? false,
          hasEmergency: b.hasEmergency ?? false,
          openTime: nul(b.openTime) ?? null,
          closeTime: nul(b.closeTime) ?? null,
          latitude: b.latitude ?? null,
          longitude: b.longitude ?? null,
          isMain: false,
        },
        select: { id: true, name: true, code: true },
      });
    } catch (e) {
      if ((e as { code?: string } | null)?.code !== 'P2002') throw e;
    }
  }
  if (!branch) {
    return NextResponse.json({ error: 'Could not create branch. Please try again.' }, { status: 409 });
  }

  await logHospitalAudit({
    hospitalId: id,
    branchId: branch.id,
    userId: user.id,
    action: 'HOSPITAL_BRANCH_CREATED',
    resource: 'HospitalBranch',
    resourceId: branch.id,
    ipAddress: getClientIp(req),
    details: { name: branch.name, code: branch.code },
  });

  return NextResponse.json({ success: true, branchId: branch.id }, { status: 201 });
}
