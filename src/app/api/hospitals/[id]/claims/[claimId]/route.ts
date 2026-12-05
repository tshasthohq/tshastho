import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getClientIp, logHospitalAudit, requireHospitalAccess } from '@/lib/hospital-access';
import { errorResponse, ErrorCodes } from '@/lib/errors';
import { PAY_METHODS, fromCents, invoiceStatus, toCents } from '@/lib/hospital-billing';
import { INS_MANAGE_ROLES, ErErr } from '@/lib/hospital-emergency';

const schema = z.object({
  action: z.enum(['APPROVE', 'REJECT', 'SETTLE']),
  approvedAmount: z.number().min(0.01).optional(),
  method: z.enum(PAY_METHODS).optional(),
  reference: z.string().trim().max(100).optional(),
  notes: z.string().trim().max(500).optional(),
});

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string; claimId: string }> }) {
  const { id, claimId } = await params;
  const access = await requireHospitalAccess(id, { roles: INS_MANAGE_ROLES });
  if (access.error) return access.error;
  const { user } = access;
  try {
    const b = schema.parse(await req.json());
    const claim = await prisma.hospitalClaim.findFirst({
      where: { id: claimId, hospitalId: id },
      select: { id: true, branchId: true, claimNo: true, invoiceId: true, claimAmount: true, approvedAmount: true, status: true },
    });
    if (!claim) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Not found', 404);
    const now = new Date();
    let paidC = 0;

    if (b.action === 'APPROVE') {
      const aC = b.approvedAmount !== undefined ? toCents(b.approvedAmount) : toCents(claim.claimAmount);
      if (aC > toCents(claim.claimAmount)) return errorResponse(ErrorCodes.VALIDATION_ERROR, 'Approved amount is more than the claim', 400);
      const r = await prisma.hospitalClaim.updateMany({
        where: { id: claimId, status: 'SUBMITTED' },
        data: { status: 'APPROVED', approvedAmount: fromCents(aC), ...(b.notes ? { notes: b.notes } : {}) },
      });
      if (r.count === 0) throw new ErErr(409, 'Claim status already changed. Refresh.');
    } else if (b.action === 'REJECT') {
      const r = await prisma.hospitalClaim.updateMany({
        where: { id: claimId, status: { in: ['SUBMITTED', 'APPROVED'] } },
        data: { status: 'REJECTED', resolvedAt: now, ...(b.notes ? { notes: b.notes } : {}) },
      });
      if (r.count === 0) throw new ErErr(409, 'Claim status already changed. Refresh.');
    } else {
      await prisma.$transaction(
        async (tx) => {
          await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${'invpay|' + claim.invoiceId}))`;
          const r = await tx.hospitalClaim.updateMany({ where: { id: claimId, status: 'APPROVED' }, data: { status: 'SETTLED', resolvedAt: now } });
          if (r.count === 0) throw new ErErr(409, 'Only an approved claim can be settled.');
          const cur = await tx.hospitalInvoice.findUnique({ where: { id: claim.invoiceId }, select: { total: true, paidAmount: true, status: true } });
          if (!cur || cur.status === 'VOID') throw new ErErr(409, 'The invoice is void.');
          const dueC = toCents(cur.total) - toCents(cur.paidAmount);
          paidC = Math.min(toCents(claim.approvedAmount ?? claim.claimAmount), Math.max(dueC, 0));
          if (paidC > 0) {
            await tx.hospitalPayment.create({
              data: {
                invoiceId: claim.invoiceId, hospitalId: id, branchId: claim.branchId, amount: fromCents(paidC),
                method: b.method ?? 'BANK', reference: `Claim ${claim.claimNo}${b.reference ? ' / ' + b.reference : ''}`, receivedById: user.id,
              },
            });
            const newPaidC = toCents(cur.paidAmount) + paidC;
            await tx.hospitalInvoice.update({
              where: { id: claim.invoiceId },
              data: { paidAmount: fromCents(newPaidC), status: invoiceStatus(toCents(cur.total), newPaidC) },
            });
          }
        },
        { maxWait: 10000, timeout: 20000 },
      );
    }
    await logHospitalAudit({
      hospitalId: id, userId: user.id, branchId: claim.branchId, action: 'CLAIM_' + b.action, resource: 'HospitalClaim', resourceId: claimId,
      ipAddress: getClientIp(req), details: b.action === 'SETTLE' ? { paid: fromCents(paidC) } : undefined,
    });
    return NextResponse.json({ success: true, ...(b.action === 'SETTLE' ? { paid: Number(fromCents(paidC)) } : {}) });
  } catch (e: any) {
    if (e instanceof z.ZodError) return errorResponse(ErrorCodes.VALIDATION_ERROR, e.issues[0].message, 400);
    if (e instanceof ErErr) return NextResponse.json({ error: e.message }, { status: e.status });
    console.error('[CLAIM_PATCH]', e);
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Update failed', 500);
  }
}
