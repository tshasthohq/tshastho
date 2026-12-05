import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { canAccessBranch, getClientIp, logHospitalAudit, requireHospitalAccess } from '@/lib/hospital-access';
import { errorResponse, ErrorCodes } from '@/lib/errors';
import { findPatientUserId } from '@/lib/hospital-link';
import { ER_ROLES, ER_ACTIVE, TRIAGE_RANK } from '@/lib/hospital-emergency';

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const access = await requireHospitalAccess(id, { roles: ER_ROLES });
  if (access.error) return access.error;
  const { member } = access;
  try {
    const url = new URL(req.url);
    const branch = url.searchParams.get('branch') || undefined;
    const closed = url.searchParams.get('status') === 'closed';
    const rows = await prisma.hospitalEmergencyCase.findMany({
      where: {
        hospitalId: id,
        ...(branch ? { branchId: branch } : {}),
        status: closed ? { notIn: [...ER_ACTIVE] } : { in: [...ER_ACTIVE] },
      },
      orderBy: closed ? { closedAt: 'desc' } : { arrivedAt: 'asc' },
      take: closed ? 50 : 200,
    });
    const list = rows.filter((r) => canAccessBranch(member, r.branchId));
    if (!closed) list.sort((a, b) => (TRIAGE_RANK[a.triage] - TRIAGE_RANK[b.triage]) || (a.arrivedAt.getTime() - b.arrivedAt.getTime()));
    return NextResponse.json({ success: true, cases: list });
  } catch (e) {
    console.error('[ER_LIST]', e);
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Could not load emergency cases', 500);
  }
}

const createSchema = z.object({
  branchId: z.string().min(1),
  patientName: z.string().trim().min(1, 'Patient name required').max(120),
  patientPhone: z.string().trim().max(30).optional(),
  age: z.number().int().min(0).max(130).optional(),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER']).optional(),
  complaint: z.string().trim().min(1, 'Complaint required').max(500),
  triage: z.enum(['RED', 'ORANGE', 'YELLOW', 'GREEN']),
  vitals: z.object({ bp: z.string().max(20), pulse: z.number(), temp: z.number(), spo2: z.number() }).partial().optional(),
  notes: z.string().trim().max(1000).optional(),
});

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const access = await requireHospitalAccess(id, { roles: ER_ROLES });
  if (access.error) return access.error;
  const { member, user } = access;
  try {
    const b = createSchema.parse(await req.json());
    const branch = await prisma.hospitalBranch.findFirst({ where: { id: b.branchId, hospitalId: id, isActive: true }, select: { id: true } });
    if (!branch || !canAccessBranch(member, branch.id)) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Branch not found', 404);
    const patientUserId = await findPatientUserId(b.patientPhone);
    const created = await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${'er|' + branch.id}))`;
      const agg = await tx.hospitalEmergencyCase.aggregate({ where: { branchId: branch.id }, _max: { seq: true } });
      const seq = (agg._max.seq ?? 0) + 1;
      return tx.hospitalEmergencyCase.create({
        data: {
          hospitalId: id,
          branchId: branch.id,
          seq,
          caseNo: 'ER-' + String(seq).padStart(5, '0'),
          patientName: b.patientName,
          patientPhone: b.patientPhone || null, patientUserId,
          age: b.age ?? null,
          gender: b.gender ?? null,
          complaint: b.complaint,
          triage: b.triage,
          vitals: b.vitals ? (b.vitals as any) : undefined,
          notes: b.notes || null,
          createdById: user.id,
        },
        select: { id: true, caseNo: true },
      });
    });
    await logHospitalAudit({ hospitalId: id, userId: user.id, branchId: branch.id, action: 'ER_CASE_CREATE', resource: 'HospitalEmergencyCase', resourceId: created.id, ipAddress: getClientIp(req), details: { caseNo: created.caseNo, triage: b.triage } });
    return NextResponse.json({ success: true, case: created }, { status: 201 });
  } catch (e: any) {
    if (e instanceof z.ZodError) return errorResponse(ErrorCodes.VALIDATION_ERROR, e.issues[0].message, 400);
    console.error('[ER_CREATE]', e);
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Could not register case', 500);
  }
}
