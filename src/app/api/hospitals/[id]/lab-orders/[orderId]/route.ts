import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { canAccessBranch, getClientIp, logHospitalAudit, requireHospitalAccess } from '@/lib/hospital-access';
import { errorResponse, ErrorCodes } from '@/lib/errors';
import { LAB_ORDER_ROLES, LAB_RESULT_ROLES, LabErr, hasRole } from '@/lib/hospital-lab';
import { notifyUser } from '@/lib/hospital-notify';

const patchSchema = z.object({
  action: z.enum(['COLLECT', 'RESULT', 'CANCEL']),
  results: z
    .array(
      z.object({
        itemId: z.string().min(1),
        resultValue: z.string().trim().min(1).max(200),
        isAbnormal: z.boolean().optional(),
        remarks: z.string().trim().max(300).optional(),
      })
    )
    .max(40)
    .optional(),
});

type P = { params: Promise<{ id: string; orderId: string }> };

export async function GET(_req: Request, { params }: P) {
  const { id, orderId } = await params;
  const access = await requireHospitalAccess(id, { roles: LAB_ORDER_ROLES });
  if (access.error) return access.error;
  const { member } = access;
  const o = await prisma.hospitalLabOrder.findFirst({
    where: { id: orderId, hospitalId: id },
    include: { items: { orderBy: { testName: 'asc' } }, branch: { select: { name: true, city: true, hospital: { select: { name: true } } } } },
  });
  if (!o || !canAccessBranch(member, o.branchId)) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Order not found', 404);
  return NextResponse.json({
    canResult: hasRole(member.role, LAB_RESULT_ROLES),
    order: {
      id: o.id,
      orderNo: o.orderNo,
      branchId: o.branchId,
      hospitalName: o.branch.hospital.name,
      branchName: o.branch.name,
      branchCity: o.branch.city,
      patientName: o.patientName,
      patientPhone: o.patientPhone,
      doctorName: o.doctorName,
      notes: o.notes,
      status: o.status,
      invoiceId: o.invoiceId,
      createdAt: o.createdAt,
      sampleCollectedAt: o.sampleCollectedAt,
      completedAt: o.completedAt,
      items: o.items.map((i) => ({
        id: i.id,
        testName: i.testName,
        price: Number(i.price),
        unit: i.unit,
        referenceRange: i.referenceRange,
        resultValue: i.resultValue,
        isAbnormal: i.isAbnormal,
        remarks: i.remarks,
        resultAt: i.resultAt,
      })),
    },
  });
}

export async function PATCH(req: Request, { params }: P) {
  const { id, orderId } = await params;
  const access = await requireHospitalAccess(id, { roles: LAB_ORDER_ROLES });
  if (access.error) return access.error;
  const { member, user } = access;
  try {
    const b = patchSchema.parse(await req.json());
    if (b.action !== 'CANCEL' && !hasRole(member.role, LAB_RESULT_ROLES)) {
      return NextResponse.json({ error: 'Only lab staff can do this' }, { status: 403 });
    }
    const o = await prisma.hospitalLabOrder.findFirst({ where: { id: orderId, hospitalId: id }, select: { id: true, branchId: true } });
    if (!o || !canAccessBranch(member, o.branchId)) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Order not found', 404);

    await prisma.$transaction(async (tx) => {
      const now = new Date();
      if (b.action === 'COLLECT') {
        const r = await tx.hospitalLabOrder.updateMany({
          where: { id: orderId, status: 'ORDERED' },
          data: { status: 'SAMPLE_COLLECTED', sampleCollectedAt: now },
        });
        if (r.count === 0) throw new LabErr(409, 'Order is not waiting for a sample');
      } else if (b.action === 'CANCEL') {
        const r = await tx.hospitalLabOrder.updateMany({
          where: { id: orderId, status: { in: ['ORDERED', 'SAMPLE_COLLECTED'] } },
          data: { status: 'CANCELLED' },
        });
        if (r.count === 0) throw new LabErr(409, 'Order can no longer be cancelled');
      } else {
        if (!b.results || b.results.length === 0) throw new LabErr(400, 'Enter at least one result');
        const cur = await tx.hospitalLabOrder.findFirst({ where: { id: orderId, status: 'SAMPLE_COLLECTED' }, select: { id: true } });
        if (!cur) throw new LabErr(409, 'Collect the sample before entering results');
        for (const r of b.results) {
          const u = await tx.hospitalLabOrderItem.updateMany({
            where: { id: r.itemId, orderId },
            data: { resultValue: r.resultValue, isAbnormal: r.isAbnormal ?? false, remarks: r.remarks || null, resultAt: now, enteredById: user.id },
          });
          if (u.count === 0) throw new LabErr(400, 'Unknown test in results');
        }
        const left = await tx.hospitalLabOrderItem.count({ where: { orderId, resultValue: null } });
        if (left === 0) {
          await tx.hospitalLabOrder.updateMany({ where: { id: orderId, status: 'SAMPLE_COLLECTED' }, data: { status: 'COMPLETED', completedAt: now } });
        }
      }
    });
    await logHospitalAudit({
      hospitalId: id,
      userId: user.id,
      branchId: o.branchId,
      action: 'HOSPITAL_LAB_' + b.action,
      resource: 'HospitalLabOrder',
      resourceId: orderId,
      ipAddress: getClientIp(req),
    });
    if (b.action === 'RESULT') {
      const done = await prisma.hospitalLabOrder.findFirst({
        where: { id: orderId, hospitalId: id, status: 'COMPLETED' },
        select: { orderNo: true, patientUserId: true },
      });
      if (done?.patientUserId) {
        await notifyUser({
          userId: done.patientUserId,
          title: 'Lab report ready',
          message: `Your lab report (${done.orderNo}) is ready. You can view it in your Lab Reports.`,
          link: '/dashboard/lab-reports',
        });
      }
    }
    return NextResponse.json({ success: true });
  } catch (e: any) {
    if (e instanceof z.ZodError) return errorResponse(ErrorCodes.VALIDATION_ERROR, e.issues[0].message, 400);
    if (e instanceof LabErr) return NextResponse.json({ error: e.message }, { status: e.status });
    console.error('[LAB_ORDER_PATCH]', e);
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Could not update order', 500);
  }
}
