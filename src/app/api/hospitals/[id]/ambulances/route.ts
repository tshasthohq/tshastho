import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { canAccessBranch, getClientIp, logHospitalAudit, requireHospitalAccess } from '@/lib/hospital-access';
import { errorResponse, ErrorCodes } from '@/lib/errors';
import { AMB_ROLES } from '@/lib/hospital-emergency';

const MANAGE = ['OWNER', 'ADMIN', 'BRANCH_MANAGER'];

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const access = await requireHospitalAccess(id, { roles: AMB_ROLES });
  if (access.error) return access.error;
  const { member } = access;
  try {
    const all = new URL(req.url).searchParams.get('all') === '1';
    const rows = await prisma.hospitalAmbulance.findMany({
      where: { hospitalId: id, ...(all ? {} : { isActive: true }) },
      orderBy: [{ branchId: 'asc' }, { regNo: 'asc' }],
    });
    return NextResponse.json({
      success: true,
      canManage: MANAGE.includes(member.role),
      ambulances: rows.filter((r) => canAccessBranch(member, r.branchId)),
    });
  } catch (e) {
    console.error('[AMB_LIST]', e);
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Could not load ambulances', 500);
  }
}

const createSchema = z.object({
  branchId: z.string().min(1),
  regNo: z.string().trim().min(3, 'Registration number required').max(30),
  type: z.enum(['BASIC', 'ICU', 'FREEZER']).default('BASIC'),
  driverName: z.string().trim().min(1, 'Driver name required').max(100),
  driverPhone: z.string().trim().max(30).optional(),
});

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const access = await requireHospitalAccess(id, { roles: AMB_ROLES });
  if (access.error) return access.error;
  const { member, user } = access;
  if (!MANAGE.includes(member.role)) return NextResponse.json({ error: 'Only managers can add ambulances' }, { status: 403 });
  try {
    const b = createSchema.parse(await req.json());
    const branch = await prisma.hospitalBranch.findFirst({ where: { id: b.branchId, hospitalId: id, isActive: true }, select: { id: true } });
    if (!branch || !canAccessBranch(member, branch.id)) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Branch not found', 404);
    const amb = await prisma.hospitalAmbulance.create({
      data: { hospitalId: id, branchId: branch.id, regNo: b.regNo.toUpperCase(), type: b.type, driverName: b.driverName, driverPhone: b.driverPhone || null },
      select: { id: true, regNo: true },
    });
    await logHospitalAudit({ hospitalId: id, userId: user.id, branchId: branch.id, action: 'AMBULANCE_ADD', resource: 'HospitalAmbulance', resourceId: amb.id, ipAddress: getClientIp(req), details: { regNo: amb.regNo } });
    return NextResponse.json({ success: true, ambulance: amb }, { status: 201 });
  } catch (e: any) {
    if (e instanceof z.ZodError) return errorResponse(ErrorCodes.VALIDATION_ERROR, e.issues[0].message, 400);
    if (e?.code === 'P2002') return errorResponse(ErrorCodes.CONFLICT, 'This registration number already exists', 409);
    console.error('[AMB_CREATE]', e);
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Could not add ambulance', 500);
  }
}
