import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { canAccessBranch, getClientIp, logHospitalAudit, requireHospitalAccess } from '@/lib/hospital-access';
import { errorResponse, ErrorCodes } from '@/lib/errors';
import { BILLING_ROLES, fromCents, invoiceStatus, toCents } from '@/lib/hospital-billing';
import { LabErr } from '@/lib/hospital-lab';

export async function POST(req: Request, { params }: { params: Promise<{ id: string; orderId: string }> }) {
  const { id, orderId } = await params;
  const access = await requireHospitalAccess(id, { roles: BILLING_ROLES });
  if (access.error) return access.error;
  const { member, user } = access;

  const o = await prisma.hospitalLabOrder.findFirst({ where: { id: orderId, hospitalId: id }, include: { items: true } });
  if (!o || !canAccessBranch(member, o.branchId)) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Order not found', 404);
  if (o.status === 'CANCELLED') return errorResponse(ErrorCodes.VALIDATION_ERROR, 'Cancelled order cannot be billed', 400);
  if (o.invoiceId) return errorResponse(ErrorCodes.CONFLICT, 'This order is already billed', 409);

  try {
    const inv = await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${'inv|' + o.branchId}))`;
      const claim = await tx.hospitalLabOrder.updateMany({ where: { id: orderId, invoiceId: null }, data: { invoiceId: 'PENDING' } });
      if (claim.count === 0) throw new LabErr(409, 'This order is already billed');
      const agg = await tx.hospitalInvoice.aggregate({ where: { branchId: o.branchId }, _max: { seq: true } });
      const seq = (agg._max.seq || 0) + 1;
      const totalC = o.items.reduce((s, i) => s + toCents(i.price), 0);
      const created = await tx.hospitalInvoice.create({
        data: {
          hospitalId: id,
          branchId: o.branchId,
          seq,
          invoiceNo: `${o.branchId.slice(-4).toUpperCase()}-${String(seq).padStart(6, '0')}`,
          patientUserId: o.patientUserId,
          patientName: o.patientName,
          patientPhone: o.patientPhone,
          subtotal: fromCents(totalC),
          discount: fromCents(0),
          total: fromCents(totalC),
          paidAmount: fromCents(0),
          status: invoiceStatus(totalC, 0),
          notes: `Lab order ${o.orderNo}`,
          createdById: user.id,
          items: {
            create: o.items.map((i) => ({
              description: `Lab: ${i.testName}`,
              qty: 1,
              unitPrice: fromCents(toCents(i.price)),
              amount: fromCents(toCents(i.price)),
              serviceId: null,
            })),
          },
        },
        select: { id: true, invoiceNo: true },
      });
      await tx.hospitalLabOrder.update({ where: { id: orderId }, data: { invoiceId: created.id } });
      return created;
    });
    await logHospitalAudit({
      hospitalId: id,
      userId: user.id,
      branchId: o.branchId,
      action: 'HOSPITAL_LAB_BILLED',
      resource: 'HospitalLabOrder',
      resourceId: orderId,
      ipAddress: getClientIp(req),
      details: { invoiceId: inv.id },
    });
    return NextResponse.json({ success: true, invoice: inv }, { status: 201 });
  } catch (e: any) {
    if (e instanceof LabErr) return NextResponse.json({ error: e.message }, { status: e.status });
    console.error('[LAB_BILL]', e);
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Could not create bill', 500);
  }
}
