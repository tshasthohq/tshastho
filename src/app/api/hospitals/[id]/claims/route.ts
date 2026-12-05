import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { canAccessBranch, getClientIp, logHospitalAudit, requireHospitalAccess } from '@/lib/hospital-access';
import { errorResponse, ErrorCodes } from '@/lib/errors';
import { fromCents, toCents } from '@/lib/hospital-billing';
import { INS_ROLES, INS_MANAGE_ROLES } from '@/lib/hospital-emergency';

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const access = await requireHospitalAccess(id, { roles: INS_ROLES });
  if (access.error) return access.error;
  const { member } = access;
  try {
    const status = new URL(req.url).searchParams.get('status') || undefined;
    const rows = await prisma.hospitalClaim.findMany({
      where: { hospitalId: id, ...(status ? { status: status as any } : {}) },
      orderBy: { createdAt: 'desc' },
      take: 200,
      include: { insurer: { select: { name: true, type: true } }, policy: { select: { policyNo: true, patientName: true } } },
    });
    const invs = await prisma.hospitalInvoice.findMany({
      where: { id: { in: rows.map((r) => r.invoiceId) } },
      select: { id: true, invoiceNo: true, patientName: true, total: true, paidAmount: true, branchId: true },
    });
    const byId = new Map(invs.map((i) => [i.id, i]));
    const claims = rows
      .filter((r) => { const i = byId.get(r.invoiceId); return !i || canAccessBranch(member, i.branchId); })
      .map((r) => {
        const i = byId.get(r.invoiceId);
        return {
          ...r,
          claimAmount: Number(r.claimAmount),
          approvedAmount: r.approvedAmount == null ? null : Number(r.approvedAmount),
          invoice: i ? { invoiceNo: i.invoiceNo, patientName: i.patientName, total: Number(i.total), paidAmount: Number(i.paidAmount) } : null,
        };
      });
    return NextResponse.json({ success: true, canManage: INS_MANAGE_ROLES.includes(member.role), claims });
  } catch (e) {
    console.error('[CLAIM_LIST]', e);
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Could not load claims', 500);
  }
}

const createSchema = z.object({
  invoiceId: z.string().min(1, 'Choose an invoice'),
  insurerId: z.string().min(1, 'Choose a company'),
  policyId: z.string().optional(),
  claimAmount: z.number().min(0.01).optional(),
  notes: z.string().trim().max(500).optional(),
});

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const access = await requireHospitalAccess(id, { roles: INS_ROLES });
  if (access.error) return access.error;
  const { member, user } = access;
  try {
    const b = createSchema.parse(await req.json());
    const inv = await prisma.hospitalInvoice.findFirst({
      where: { id: b.invoiceId, hospitalId: id },
      select: { id: true, branchId: true, status: true, total: true, paidAmount: true },
    });
    if (!inv || !canAccessBranch(member, inv.branchId)) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Invoice not found', 404);
    if (inv.status === 'VOID') return errorResponse(ErrorCodes.CONFLICT, 'This invoice is void', 409);
    const ins = await prisma.hospitalInsurer.findFirst({ where: { id: b.insurerId, hospitalId: id, isActive: true }, select: { id: true } });
    if (!ins) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Company not found', 404);
    let pol: { id: string; coveragePercent: number; validTill: Date | null } | null = null;
    if (b.policyId) {
      pol = await prisma.hospitalPatientPolicy.findFirst({
        where: { id: b.policyId, hospitalId: id, insurerId: ins.id, isActive: true },
        select: { id: true, coveragePercent: true, validTill: true },
      });
      if (!pol) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Policy not found for this company', 404);
      if (pol.validTill && pol.validTill.getTime() < Date.now()) return errorResponse(ErrorCodes.VALIDATION_ERROR, 'This policy has expired', 400);
    }
    const totalC = toCents(inv.total);
    const dueC = totalC - toCents(inv.paidAmount);
    if (dueC <= 0) return errorResponse(ErrorCodes.CONFLICT, 'This invoice has nothing due', 409);
    let cC: number;
    if (b.claimAmount !== undefined) {
      cC = toCents(b.claimAmount);
      if (cC > dueC) return errorResponse(ErrorCodes.VALIDATION_ERROR, 'Claim is more than the due amount', 400);
    } else if (pol) {
      cC = Math.min(Math.round((totalC * pol.coveragePercent) / 100), dueC);
    } else {
      return errorResponse(ErrorCodes.VALIDATION_ERROR, 'Enter a claim amount or choose a policy', 400);
    }
    const claim = await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${'claim|' + id}))`;
      const agg = await tx.hospitalClaim.aggregate({ where: { hospitalId: id }, _max: { seq: true } });
      const seq = (agg._max.seq ?? 0) + 1;
      return tx.hospitalClaim.create({
        data: {
          hospitalId: id, branchId: inv.branchId, seq, claimNo: 'CLM-' + String(seq).padStart(5, '0'),
          invoiceId: inv.id, insurerId: ins.id, policyId: pol?.id ?? null, claimAmount: fromCents(cC), notes: b.notes || null, createdById: user.id,
        },
        select: { id: true, claimNo: true },
      });
    });
    await logHospitalAudit({ hospitalId: id, userId: user.id, branchId: inv.branchId, action: 'CLAIM_CREATE', resource: 'HospitalClaim', resourceId: claim.id, ipAddress: getClientIp(req), details: { claimNo: claim.claimNo, amount: fromCents(cC) } });
    return NextResponse.json({ success: true, claim }, { status: 201 });
  } catch (e: any) {
    if (e instanceof z.ZodError) return errorResponse(ErrorCodes.VALIDATION_ERROR, e.issues[0].message, 400);
    if (e?.code === 'P2002') return errorResponse(ErrorCodes.CONFLICT, 'A claim already exists for this invoice', 409);
    console.error('[CLAIM_CREATE]', e);
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Could not create claim', 500);
  }
}
