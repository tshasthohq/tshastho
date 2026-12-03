import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { canAccessBranch, requireHospitalAccess } from '@/lib/hospital-access';
import { errorResponse, ErrorCodes } from '@/lib/errors';
import { BED_MANAGE_ROLES, BED_ROLES } from '@/lib/hospital-beds';

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const access = await requireHospitalAccess(id, { roles: BED_ROLES });
  if (access.error) return access.error;
  const { member } = access;
  const canManage = BED_MANAGE_ROLES.includes(member.role as any);

  const all = await prisma.hospitalBranch.findMany({
    where: { hospitalId: id, deletedAt: null, isActive: true },
    orderBy: [{ isMain: 'desc' }, { name: 'asc' }],
    select: { id: true, name: true, city: true },
  });
  const branches = all.filter((b) => canAccessBranch(member, b.id));
  const branchId = new URL(req.url).searchParams.get('branchId');
  const empty = { total: 0, available: 0, occupied: 0, cleaning: 0, maintenance: 0 };
  if (!branchId) return NextResponse.json({ branches, wards: [], summary: empty, canManage });
  if (!branches.some((b) => b.id === branchId)) {
    return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Not found', 404);
  }

  const wards = await prisma.hospitalWard.findMany({
    where: { hospitalId: id, branchId, isActive: true },
    orderBy: { name: 'asc' },
    select: {
      id: true,
      name: true,
      type: true,
      floor: true,
      beds: {
        where: { isActive: true },
        orderBy: { bedNo: 'asc' },
        select: {
          id: true,
          bedNo: true,
          status: true,
          dailyRate: true,
          admissions: {
            where: { status: 'ADMITTED' },
            take: 1,
            select: { id: true, patientName: true, patientPhone: true, admittedAt: true, doctorId: true, diagnosis: true },
          },
        },
      },
    },
  });

  const summary = { ...empty };
  const out = wards.map((w) => ({
    ...w,
    beds: w.beds.map((b) => {
      summary.total++;
      if (b.status === 'AVAILABLE') summary.available++;
      else if (b.status === 'OCCUPIED') summary.occupied++;
      else if (b.status === 'CLEANING') summary.cleaning++;
      else summary.maintenance++;
      return { id: b.id, bedNo: b.bedNo, status: b.status, dailyRate: Number(b.dailyRate), admission: b.admissions[0] ?? null };
    }),
  }));
  return NextResponse.json({ branches, wards: out, summary, canManage });
}

const createSchema = z.object({
  wardId: z.string().min(1),
  bedNos: z.array(z.string().trim().min(1).max(20)).min(1).max(100),
  dailyRate: z.coerce.number().min(0).max(10000000).default(0),
});

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const access = await requireHospitalAccess(id, { roles: BED_MANAGE_ROLES });
  if (access.error) return access.error;
  const { member } = access;
  try {
    const data = createSchema.parse(await req.json());
    const ward = await prisma.hospitalWard.findFirst({ where: { id: data.wardId, hospitalId: id }, select: { id: true, branchId: true } });
    if (!ward || !canAccessBranch(member, ward.branchId)) {
      return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Ward not found', 404);
    }
    const bedNos = Array.from(new Set(data.bedNos));
    const r = await prisma.hospitalBed.createMany({
      data: bedNos.map((bedNo) => ({ hospitalId: id, branchId: ward.branchId, wardId: ward.id, bedNo, dailyRate: data.dailyRate.toFixed(2) })),
      skipDuplicates: true,
    });
    return NextResponse.json({ success: true, created: r.count, skipped: bedNos.length - r.count }, { status: 201 });
  } catch (error: any) {
    if (error instanceof z.ZodError) return errorResponse(ErrorCodes.VALIDATION_ERROR, error.issues[0].message, 400);
    console.error('[HOSPITAL_BEDS]', error);
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Could not create beds', 500);
  }
}
