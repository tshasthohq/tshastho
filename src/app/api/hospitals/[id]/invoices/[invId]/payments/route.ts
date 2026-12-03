import { NextResponse } from 'next/server';
import { notifyUser } from '@/lib/hospital-notify';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { canAccessBranch, getClientIp, logHospitalAudit, requireHospitalAccess } from '@/lib/hospital-access';
import { errorResponse, ErrorCodes } from '@/lib/errors';
import { BILLING_ROLES, PAY_METHODS, fromCents, invoiceStatus, toCents } from '@/lib/hospital-billing';

const schema = z.object({
  amount: z.coerce.number().min(0.01),
  method: z.enum(PAY_METHODS),
  reference: z.string().trim().max(100).optional(),
});

export async function POST(req: Request, { params }: { params: Promise<{ id: string; invId: string }> }) {
  const { id, invId } = await params;
  const access = await requireHospitalAccess(id, { roles: BILLING_ROLES });
  if (access.error) return access.error;
  const { member, user } = access;

  try {
    const data = schema.parse(await req.json());
    const inv = await prisma.hospitalInvoice.findFirst({
      where: { id: invId, hospitalId: id },
      select: { id: true, branchId: true },
    });
    if (!inv || !canAccessBranch(member, inv.branchId)) {
      return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Not found', 404);
    }
    const amountC = toCents(data.amount);

    await prisma.$transaction(
      async (tx) => {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${'invpay|' + invId}))`;
        const cur = await tx.hospitalInvoice.findUnique({ where: { id: invId }, select: { total: true, paidAmount: true, status: true } });
        if (!cur || cur.status === 'VOID') throw new Error('VOID');
        const dueC = toCents(cur.total) - toCents(cur.paidAmount);
        if (amountC > dueC) throw new Error('OVERPAY');
        const newPaidC = toCents(cur.paidAmount) + amountC;
        await tx.hospitalPayment.create({
          data: {
            invoiceId: invId,
            hospitalId: id,
            branchId: inv.branchId,
            amount: fromCents(amountC),
            method: data.method,
            reference: data.reference || null,
            receivedById: user.id,
          },
        });
        await tx.hospitalInvoice.update({
          where: { id: invId },
          data: { paidAmount: fromCents(newPaidC), status: invoiceStatus(toCents(cur.total), newPaidC) },
        });
      },
      { maxWait: 10000, timeout: 20000 }
    );
    await logHospitalAudit({
      hospitalId: id,
      userId: user.id,
      branchId: inv.branchId,
      action: 'PAYMENT_ADD',
      resource: 'HospitalInvoice',
      resourceId: invId,
      ipAddress: getClientIp(req),
      details: { amount: fromCents(amountC), method: data.method },
    });
    const after = await prisma.hospitalInvoice.findUnique({
      where: { id: invId },
      select: { invoiceNo: true, patientUserId: true, total: true, paidAmount: true, status: true },
    });
    if (after?.patientUserId) {
      const paid = Number(after.paidAmount);
      const total = Number(after.total);
      await notifyUser({
        userId: after.patientUserId,
        title: 'Payment received',
        message: paid >= total
          ? `Payment received. Invoice ${after.invoiceNo} is fully paid (BDT ${total.toFixed(2)}). Thank you.`
          : `Payment received for invoice ${after.invoiceNo}. Paid BDT ${paid.toFixed(2)} of ${total.toFixed(2)}.`,
      });
    }
    return NextResponse.json({ success: true });
  } catch (error: any) {
    if (error instanceof z.ZodError) return errorResponse(ErrorCodes.VALIDATION_ERROR, error.issues[0].message, 400);
    if (error?.message === 'VOID') return errorResponse(ErrorCodes.CONFLICT, 'This invoice is void', 409);
    if (error?.message === 'OVERPAY') return errorResponse(ErrorCodes.VALIDATION_ERROR, 'Payment is more than the due amount', 400);
    console.error('[HOSPITAL_PAYMENT]', error);
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Could not add payment', 500);
  }
}
