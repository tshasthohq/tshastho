import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getClientIp, logHospitalAudit, requireHospitalAccess } from '@/lib/hospital-access';
import { errorResponse, ErrorCodes } from '@/lib/errors';
import { INS_ROLES, INS_MANAGE_ROLES } from '@/lib/hospital-emergency';

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const access = await requireHospitalAccess(id, { roles: INS_ROLES });
  if (access.error) return access.error;
  try {
    const all = new URL(req.url).searchParams.get('all') === '1';
    const rows = await prisma.hospitalInsurer.findMany({
      where: { hospitalId: id, ...(all ? {} : { isActive: true }) },
      orderBy: { name: 'asc' },
      include: { _count: { select: { policies: true, claims: true } } },
    });
    return NextResponse.json({ success: true, canManage: INS_MANAGE_ROLES.includes(access.member.role), insurers: rows });
  } catch (e) {
    console.error('[INSURER_LIST]', e);
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Could not load insurers', 500);
  }
}

const createSchema = z.object({
  name: z.string().trim().min(2, 'Name required').max(120),
  type: z.enum(['INSURANCE', 'CORPORATE']).default('INSURANCE'),
  contactName: z.string().trim().max(100).optional(),
  phone: z.string().trim().max(30).optional(),
  email: z.string().trim().email('Invalid email').max(120).optional().or(z.literal('')),
});

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const access = await requireHospitalAccess(id, { roles: INS_MANAGE_ROLES });
  if (access.error) return access.error;
  const { user } = access;
  try {
    const b = createSchema.parse(await req.json());
    const ins = await prisma.hospitalInsurer.create({
      data: { hospitalId: id, name: b.name, type: b.type, contactName: b.contactName || null, phone: b.phone || null, email: b.email || null },
      select: { id: true, name: true },
    });
    await logHospitalAudit({ hospitalId: id, userId: user.id, action: 'INSURER_ADD', resource: 'HospitalInsurer', resourceId: ins.id, ipAddress: getClientIp(req), details: { name: ins.name } });
    return NextResponse.json({ success: true, insurer: ins }, { status: 201 });
  } catch (e: any) {
    if (e instanceof z.ZodError) return errorResponse(ErrorCodes.VALIDATION_ERROR, e.issues[0].message, 400);
    if (e?.code === 'P2002') return errorResponse(ErrorCodes.CONFLICT, 'This company already exists', 409);
    console.error('[INSURER_CREATE]', e);
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Could not add company', 500);
  }
}
