import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getClientIp, logHospitalAudit, requireHospitalAccess } from '@/lib/hospital-access';
import { errorResponse, ErrorCodes } from '@/lib/errors';
import { findPatientUserId } from '@/lib/hospital-link';
import { INS_ROLES } from '@/lib/hospital-emergency';

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const access = await requireHospitalAccess(id, { roles: INS_ROLES });
  if (access.error) return access.error;
  try {
    const url = new URL(req.url);
    const insurerId = url.searchParams.get('insurerId') || undefined;
    const q = (url.searchParams.get('q') || '').trim();
    const rows = await prisma.hospitalPatientPolicy.findMany({
      where: {
        hospitalId: id,
        ...(insurerId ? { insurerId } : {}),
        ...(q ? { OR: [
          { patientName: { contains: q, mode: 'insensitive' } },
          { policyNo: { contains: q, mode: 'insensitive' } },
          { patientPhone: { contains: q } },
        ] } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: { insurer: { select: { name: true, type: true } } },
    });
    return NextResponse.json({ success: true, policies: rows });
  } catch (e) {
    console.error('[POLICY_LIST]', e);
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Could not load policies', 500);
  }
}

const createSchema = z.object({
  insurerId: z.string().min(1, 'Choose a company'),
  patientName: z.string().trim().min(1, 'Patient name required').max(120),
  patientPhone: z.string().trim().max(30).optional(),
  policyNo: z.string().trim().min(1, 'Policy number required').max(60),
  coveragePercent: z.number().int().min(1).max(100).default(100),
  validTill: z.string().optional(),
});

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const access = await requireHospitalAccess(id, { roles: INS_ROLES });
  if (access.error) return access.error;
  const { user } = access;
  try {
    const b = createSchema.parse(await req.json());
    const ins = await prisma.hospitalInsurer.findFirst({ where: { id: b.insurerId, hospitalId: id, isActive: true }, select: { id: true } });
    if (!ins) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Company not found', 404);
    let validTill: Date | null = null;
    if (b.validTill) {
      validTill = new Date(b.validTill);
      if (isNaN(validTill.getTime())) return errorResponse(ErrorCodes.VALIDATION_ERROR, 'Invalid valid-till date', 400);
    }
    const patientUserId = await findPatientUserId(b.patientPhone);
    const pol = await prisma.hospitalPatientPolicy.create({
      data: { hospitalId: id, insurerId: ins.id, patientName: b.patientName, patientPhone: b.patientPhone || null, patientUserId, policyNo: b.policyNo, coveragePercent: b.coveragePercent, validTill },
      select: { id: true, policyNo: true },
    });
    await logHospitalAudit({ hospitalId: id, userId: user.id, action: 'POLICY_ADD', resource: 'HospitalPatientPolicy', resourceId: pol.id, ipAddress: getClientIp(req), details: { policyNo: pol.policyNo } });
    return NextResponse.json({ success: true, policy: pol }, { status: 201 });
  } catch (e: any) {
    if (e instanceof z.ZodError) return errorResponse(ErrorCodes.VALIDATION_ERROR, e.issues[0].message, 400);
    if (e?.code === 'P2002') return errorResponse(ErrorCodes.CONFLICT, 'This policy number already exists for this company', 409);
    console.error('[POLICY_CREATE]', e);
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Could not add policy', 500);
  }
}
