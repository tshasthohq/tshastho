import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { canAccessBranch, getClientIp, logHospitalAudit, requireHospitalAccess } from '@/lib/hospital-access';
import { errorResponse, ErrorCodes } from '@/lib/errors';
import { notifyUser } from '@/lib/hospital-notify';
import { findPatientUserId } from '@/lib/hospital-link';
import { BILLING_ROLES, PAY_METHODS, fromCents, invoiceStatus, toCents } from '@/lib/hospital-billing';

const schema = z.object({
  branchId: z.string().min(1),
  hospitalAppointmentId: z.string().optional(),
  patientName: z.string().trim().min(2).max(100),
  patientPhone: z.string().trim().max(20).optional(),
  items: z
    .array(
      z.object({
        description: z.string().trim().min(1).max(200),
        qty: z.coerce.number().int().min(1).max(10000),
        unitPrice: z.coerce.number().min(0).max(10000000),
        serviceId: z.string().optional(),
      })
    )
    .min(1)
    .max(50),
  discount: z.coerce.number().min(0).default(0),
  notes: z.string().trim().max(500).optional(),
  payment: z
    .object({
      amount: z.coerce.number().min(0.01),
      method: z.enum(PAY_METHODS),
      reference: z.string().trim().max(100).optional(),
    })
    .optional(),
});

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const access = await requireHospitalAccess(id, { roles: BILLING_ROLES });
  if (access.error) return access.error;
  const { member } = access;

  const all = await prisma.hospitalBranch.findMany({
    where: { hospitalId: id, deletedAt: null, isActive: true },
    orderBy: [{ isMain: 'desc' }, { name: 'asc' }],
    select: { id: true, name: true, city: true },
  });
  const branches = all.filter((b) => canAccessBranch(member, b.id));

  const url = new URL(req.url);
  const branchId = url.searchParams.get('branchId');
  const status = url.searchParams.get('status');
  const q = (url.searchParams.get('q') || '').trim();
  const page = Math.max(1, Number(url.searchParams.get('page') || 1) || 1);

  if (branchId && !branches.some((b) => b.id === branchId)) {
    return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Not found', 404);
  }
  const where: any = { hospitalId: id, branchId: branchId ? branchId : { in: branches.map((b) => b.id) } };
  if (status && ['OPEN', 'PARTIAL', 'PAID', 'VOID'].includes(status)) where.status = status;
  if (q) {
    where.OR = [
      { invoiceNo: { contains: q, mode: 'insensitive' } },
      { patientName: { contains: q, mode: 'insensitive' } },
      { patientPhone: { contains: q } },
    ];
  }
  const [rows, count] = await Promise.all([
    prisma.hospitalInvoice.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * 30,
      take: 30,
      select: { id: true, invoiceNo: true, patientName: true, patientPhone: true, total: true, paidAmount: true, status: true, createdAt: true, branchId: true },
    }),
    prisma.hospitalInvoice.count({ where }),
  ]);
  const invoices = rows.map((r) => ({ ...r, total: Number(r.total), paidAmount: Number(r.paidAmount) }));
  return NextResponse.json({ branches, invoices, count, page });
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const access = await requireHospitalAccess(id, { roles: BILLING_ROLES });
  if (access.error) return access.error;
  const { member, user } = access;

  try {
    const data = schema.parse(await req.json());
    if (!canAccessBranch(member, data.branchId)) {
      return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Not found', 404);
    }
    const branch = await prisma.hospitalBranch.findFirst({
      where: { id: data.branchId, hospitalId: id, deletedAt: null, isActive: true },
      select: { id: true },
    });
    if (!branch) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Branch not found', 404);

    let patientUserId: string | null = null;
    if (data.hospitalAppointmentId) {
      const ha = await prisma.hospitalAppointment.findFirst({
        where: { id: data.hospitalAppointmentId, hospitalId: id, branchId: data.branchId },
        select: { id: true, appointment: { select: { patientId: true } } },
      });
      if (!ha) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Queue token not found', 404);
      const dup = await prisma.hospitalInvoice.findFirst({
        where: { hospitalAppointmentId: ha.id, status: { not: 'VOID' } },
        select: { id: true },
      });
      if (dup) return errorResponse(ErrorCodes.CONFLICT, 'A bill already exists for this token', 409);
      patientUserId = ha.appointment.patientId ?? null;
    }

    if (!patientUserId) patientUserId = await findPatientUserId(data.patientPhone);

    const subC = data.items.reduce((s, i) => s + toCents(i.unitPrice) * i.qty, 0);
    const discC = toCents(data.discount);
    if (discC > subC) return errorResponse(ErrorCodes.VALIDATION_ERROR, 'Discount is more than subtotal', 400);
    const totalC = subC - discC;
    const payC = data.payment ? toCents(data.payment.amount) : 0;
    if (payC > totalC) return errorResponse(ErrorCodes.VALIDATION_ERROR, 'Payment is more than total', 400);

    const created = await prisma.$transaction(
      async (tx) => {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${'inv|' + data.branchId}))`;
        const agg = await tx.hospitalInvoice.aggregate({ where: { branchId: data.branchId }, _max: { seq: true } });
        const seq = (agg._max.seq || 0) + 1;
        const invoiceNo = `${data.branchId.slice(-4).toUpperCase()}-${String(seq).padStart(6, '0')}`;
        return tx.hospitalInvoice.create({
          data: {
            hospitalId: id,
            branchId: data.branchId,
            seq,
            invoiceNo,
            hospitalAppointmentId: data.hospitalAppointmentId ?? null,
            patientUserId,
            patientName: data.patientName,
            patientPhone: data.patientPhone || null,
            subtotal: fromCents(subC),
            discount: fromCents(discC),
            total: fromCents(totalC),
            paidAmount: fromCents(payC),
            status: invoiceStatus(totalC, payC),
            notes: data.notes || null,
            createdById: user.id,
            items: {
              create: data.items.map((i) => ({
                description: i.description,
                qty: i.qty,
                unitPrice: fromCents(toCents(i.unitPrice)),
                amount: fromCents(toCents(i.unitPrice) * i.qty),
                serviceId: i.serviceId ?? null,
              })),
            },
            ...(payC > 0
              ? {
                  payments: {
                    create: {
                      hospitalId: id,
                      branchId: data.branchId,
                      amount: fromCents(payC),
                      method: data.payment!.method,
                      reference: data.payment!.reference || null,
                      receivedById: user.id,
                    },
                  },
                }
              : {}),
          },
          select: { id: true, invoiceNo: true },
        });
      },
      { maxWait: 10000, timeout: 20000 }
    );
    if (patientUserId) {
      await notifyUser({
        userId: patientUserId,
        title: 'New bill',
        message: `A bill (${created.invoiceNo}) of BDT ${Number(fromCents(totalC)).toFixed(2)} has been created for you.`,
      });
    }
    await logHospitalAudit({
      hospitalId: id,
      userId: user.id,
      branchId: data.branchId,
      action: 'INVOICE_CREATE',
      resource: 'HospitalInvoice',
      resourceId: created.id,
      ipAddress: getClientIp(req),
      details: { invoiceNo: created.invoiceNo, total: fromCents(totalC), paid: fromCents(payC) },
    });
    return NextResponse.json({ success: true, invoice: created }, { status: 201 });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return errorResponse(ErrorCodes.VALIDATION_ERROR, error.issues[0].message, 400);
    }
    if (error?.code === 'P2002') return errorResponse(ErrorCodes.CONFLICT, 'Please try again', 409);
    console.error('[HOSPITAL_INVOICE]', error);
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Could not create invoice', 500);
  }
}
