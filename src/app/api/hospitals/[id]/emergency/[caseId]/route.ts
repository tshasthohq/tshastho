import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { canAccessBranch, getClientIp, logHospitalAudit, requireHospitalAccess } from '@/lib/hospital-access';
import { errorResponse, ErrorCodes } from '@/lib/errors';
import { ER_ROLES, ER_ACTIVE } from '@/lib/hospital-emergency';

const schema = z.object({
  action: z.enum(['START', 'TRIAGE', 'ADMIT', 'DISCHARGE', 'REFER', 'DECEASED']),
  triage: z.enum(['RED', 'ORANGE', 'YELLOW', 'GREEN']).optional(),
  notes: z.string().trim().max(1000).optional(),
});

const CLOSE_STATUS = { ADMIT: 'ADMITTED', DISCHARGE: 'DISCHARGED', REFER: 'REFERRED', DECEASED: 'DECEASED' } as const;
const CLINICAL = ['OWNER', 'ADMIN', 'BRANCH_MANAGER', 'DOCTOR'];

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string; caseId: string }> }) {
  const { id, caseId } = await params;
  const access = await requireHospitalAccess(id, { roles: ER_ROLES });
  if (access.error) return access.error;
  const { member, user } = access;
  try {
    const b = schema.parse(await req.json());
    const row = await prisma.hospitalEmergencyCase.findFirst({ where: { id: caseId, hospitalId: id }, select: { id: true, branchId: true } });
    if (!row || !canAccessBranch(member, row.branchId)) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Not found', 404);
    if (b.action !== 'TRIAGE' && b.action !== 'START' && !CLINICAL.includes(member.role) && b.action === 'DECEASED') {
      return NextResponse.json({ error: 'Only clinical/admin staff can record this' }, { status: 403 });
    }
    if (b.action === 'DECEASED' && !CLINICAL.includes(member.role)) {
      return NextResponse.json({ error: 'Only doctors or admins can record this' }, { status: 403 });
    }
    const now = new Date();
    let r;
    if (b.action === 'START') {
      r = await prisma.hospitalEmergencyCase.updateMany({
        where: { id: caseId, status: 'WAITING' },
        data: { status: 'IN_TREATMENT', ...(member.role === 'DOCTOR' ? { doctorId: user.id } : {}) },
      });
    } else if (b.action === 'TRIAGE') {
      if (!b.triage) return errorResponse(ErrorCodes.VALIDATION_ERROR, 'Triage level required', 400);
      r = await prisma.hospitalEmergencyCase.updateMany({ where: { id: caseId, status: { in: [...ER_ACTIVE] } }, data: { triage: b.triage } });
    } else {
      r = await prisma.hospitalEmergencyCase.updateMany({
        where: { id: caseId, status: { in: [...ER_ACTIVE] } },
        data: { status: CLOSE_STATUS[b.action], closedAt: now, ...(b.notes ? { notes: b.notes } : {}) },
      });
    }
    if (r.count === 0) return errorResponse(ErrorCodes.CONFLICT, 'Status already changed. Refresh and try again.', 409);
    await logHospitalAudit({ hospitalId: id, userId: user.id, branchId: row.branchId, action: 'ER_CASE_' + b.action, resource: 'HospitalEmergencyCase', resourceId: caseId, ipAddress: getClientIp(req) });
    return NextResponse.json({ success: true });
  } catch (e: any) {
    if (e instanceof z.ZodError) return errorResponse(ErrorCodes.VALIDATION_ERROR, e.issues[0].message, 400);
    console.error('[ER_PATCH]', e);
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Update failed', 500);
  }
}
