import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { canAccessBranch, getClientIp, logHospitalAudit, requireHospitalAccess } from '@/lib/hospital-access';
import { errorResponse, ErrorCodes } from '@/lib/errors';
import { fromCents, invoiceStatus, toCents } from '@/lib/hospital-billing';
import { DISPENSE_ROLES } from '@/lib/hospital-rx';
import { StockErr, applyStockMove, stockKey } from '@/lib/hospital-stock';

const schema = z.object({
  createBill: z.boolean().default(true),
  notes: z.string().trim().max(300).optional(),
  items: z
    .array(
      z.object({
        prescriptionItemId: z.string().optional(),
        medicineName: z.string().trim().min(1).max(120),
        qty: z.coerce.number().int().min(1).max(10000),
        unitPrice: z.coerce.number().min(0).max(10000000),
      })
    )
    .min(1)
    .max(50),
});

export async function POST(req: Request, { params }: { params: Promise<{ id: string; rxId: string }> }) {
  const { id, rxId } = await params;
  const access = await requireHospitalAccess(id, { roles: DISPENSE_ROLES });
  if (access.error) return access.error;
  const { member, user } = access;
  try {
    const b = schema.parse(await req.json());
    const rx = await prisma.prescription.findFirst({
      where: { id: rxId, appointment: { is: { hospitalLink: { is: { hospitalId: id } } } } },
      select: {
        id: true,
        patientId: true,
        patient: { select: { name: true } },
        appointment: { select: { hospitalLink: { select: { branchId: true } } } },
      },
    });
    const branchId = rx?.appointment?.hospitalLink?.branchId;
    if (!rx || !branchId || !canAccessBranch(member, branchId)) {
      return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Prescription not found', 404);
    }
    const patientName = rx.patient.name || 'Patient';
    const lines = b.items.map((i) => ({ ...i, unitC: toCents(i.unitPrice) }));
    const totalC = lines.reduce((s, i) => s + i.unitC * i.qty, 0);

    const result = await prisma.$transaction(async (tx) => {
      const d = await tx.hospitalRxDispense.create({
        data: {
          hospitalId: id,
          branchId,
          prescriptionId: rx.id,
          patientUserId: rx.patientId,
          patientName,
          dispensedById: user.id,
          totalAmount: fromCents(totalC),
          notes: b.notes || null,
          items: {
            create: lines.map((i) => ({
              prescriptionItemId: i.prescriptionItemId ?? null,
              medicineName: i.medicineName,
              qty: i.qty,
              unitPrice: fromCents(i.unitC),
              amount: fromCents(i.unitC * i.qty),
            })),
          },
        },
        select: { id: true },
      });
      // Deduct hospital stock for matching, active items (no match = dispense works as before)
      for (const l of lines) {
        const stockItem = await tx.hospitalStockItem.findUnique({
          where: { hospitalId_nameKey: { hospitalId: id, nameKey: stockKey(l.medicineName) } },
          select: { id: true, isActive: true },
        });
        if (stockItem && stockItem.isActive) {
          await applyStockMove(tx, {
            hospitalId: id, itemId: stockItem.id, branchId, type: 'DISPENSE', delta: -l.qty,
            userId: user.id, reason: l.medicineName, refType: 'RX_DISPENSE', refId: d.id,
          });
        }
      }

      let invoiceId: string | null = null;
      if (b.createBill && totalC > 0) {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${'inv|' + branchId}))`;
        const agg = await tx.hospitalInvoice.aggregate({ where: { branchId }, _max: { seq: true } });
        const seq = (agg._max.seq || 0) + 1;
        const inv = await tx.hospitalInvoice.create({
          data: {
            hospitalId: id,
            branchId,
            seq,
            invoiceNo: `${branchId.slice(-4).toUpperCase()}-${String(seq).padStart(6, '0')}`,
            patientUserId: rx.patientId,
            patientName,
            subtotal: fromCents(totalC),
            discount: fromCents(0),
            total: fromCents(totalC),
            paidAmount: fromCents(0),
            status: invoiceStatus(totalC, 0),
            notes: 'Pharmacy: prescription dispense',
            createdById: user.id,
            items: {
              create: lines.map((i) => ({
                description: `Medicine: ${i.medicineName}`,
                qty: i.qty,
                unitPrice: fromCents(i.unitC),
                amount: fromCents(i.unitC * i.qty),
                serviceId: null,
              })),
            },
          },
          select: { id: true },
        });
        invoiceId = inv.id;
        await tx.hospitalRxDispense.update({ where: { id: d.id }, data: { invoiceId } });
      }
      return { id: d.id, invoiceId };
    });
    await logHospitalAudit({
      hospitalId: id,
      userId: user.id,
      branchId,
      action: 'HOSPITAL_RX_DISPENSED',
      resource: 'Prescription',
      resourceId: rx.id,
      ipAddress: getClientIp(req),
      details: { total: totalC / 100, billed: !!result.invoiceId },
    });
    return NextResponse.json({ success: true, dispense: result }, { status: 201 });
  } catch (e: any) {
    if (e instanceof StockErr) return errorResponse(ErrorCodes.CONFLICT, e.message + ' (check Stock page)', 409);
    if (e instanceof z.ZodError) return errorResponse(ErrorCodes.VALIDATION_ERROR, e.issues[0].message, 400);
    if (e?.code === 'P2002') return errorResponse(ErrorCodes.CONFLICT, 'This prescription is already dispensed', 409);
    console.error('[RX_DISPENSE]', e);
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Could not dispense', 500);
  }
}
