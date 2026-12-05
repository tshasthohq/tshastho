import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { canAccessBranch, getClientIp, logHospitalAudit, requireHospitalAccess } from '@/lib/hospital-access';
import { errorResponse, ErrorCodes } from '@/lib/errors';
import { findPatientUserId } from '@/lib/hospital-link';
import { LAB_ORDER_ROLES } from '@/lib/hospital-lab';

const schema = z.object({
  branchId: z.string().min(1),
  hospitalAppointmentId: z.string().optional(),
  admissionId: z.string().optional(),
  patientName: z.string().trim().min(2).max(100),
  patientPhone: z.string().trim().max(20).optional(),
  doctorName: z.string().trim().max(100).optional(),
  notes: z.string().trim().max(500).optional(),
  testIds: z.array(z.string().min(1)).min(1).max(30),
});

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const access = await requireHospitalAccess(id, { roles: LAB_ORDER_ROLES });
  if (access.error) return access.error;
  const { member } = access;
  const sp = new URL(req.url).searchParams;
  const branchId = sp.get('branchId') || '';
  const status = sp.get('status') || '';
  const q = (sp.get('q') || '').trim();

  const branches = await prisma.hospitalBranch.findMany({ where: { hospitalId: id, deletedAt: null }, select: { id: true } });
  const allowed = branches.map((b) => b.id).filter((b) => canAccessBranch(member, b));
  const branchFilter = branchId ? (allowed.includes(branchId) ? [branchId] : []) : allowed;

  const orders = await prisma.hospitalLabOrder.findMany({
    where: {
      hospitalId: id,
      branchId: { in: branchFilter },
      ...(['ORDERED', 'SAMPLE_COLLECTED', 'COMPLETED', 'CANCELLED'].includes(status) ? { status: status as any } : {}),
      ...(q
        ? {
            OR: [
              { patientName: { contains: q, mode: 'insensitive' as const } },
              { patientPhone: { contains: q } },
              { orderNo: { contains: q, mode: 'insensitive' as const } },
            ],
          }
        : {}),
    },
    orderBy: { createdAt: 'desc' },
    take: 100,
    include: { items: { select: { id: true, testName: true, price: true, resultValue: true } } },
  });

  return NextResponse.json({
    orders: orders.map((o) => ({
      id: o.id,
      orderNo: o.orderNo,
      branchId: o.branchId,
      patientName: o.patientName,
      patientPhone: o.patientPhone,
      doctorName: o.doctorName,
      status: o.status,
      invoiceId: o.invoiceId,
      createdAt: o.createdAt,
      total: o.items.reduce((s, i) => s + Number(i.price), 0),
      itemCount: o.items.length,
      doneCount: o.items.filter((i) => i.resultValue !== null).length,
      tests: o.items.map((i) => i.testName),
    })),
  });
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const access = await requireHospitalAccess(id, { roles: LAB_ORDER_ROLES });
  if (access.error) return access.error;
  const { member, user } = access;
  try {
    const b = schema.parse(await req.json());
    if (!canAccessBranch(member, b.branchId)) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Not found', 404);
    const branch = await prisma.hospitalBranch.findFirst({
      where: { id: b.branchId, hospitalId: id, deletedAt: null, isActive: true },
      select: { id: true },
    });
    if (!branch) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Branch not found', 404);

    let patientUserId: string | null = null;
    if (b.hospitalAppointmentId) {
      const ha = await prisma.hospitalAppointment.findFirst({
        where: { id: b.hospitalAppointmentId, hospitalId: id, branchId: b.branchId },
        select: { id: true, appointment: { select: { patientId: true } } },
      });
      if (!ha) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Queue token not found', 404);
      patientUserId = ha.appointment.patientId ?? null;
    }
    if (b.admissionId) {
      const adm = await prisma.hospitalAdmission.findFirst({
        where: { id: b.admissionId, hospitalId: id, branchId: b.branchId },
        select: { id: true },
      });
      if (!adm) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Admission not found', 404);
    }

    if (!patientUserId) patientUserId = await findPatientUserId(b.patientPhone);

    const ids = Array.from(new Set(b.testIds));
    const tests = await prisma.hospitalLabTest.findMany({ where: { id: { in: ids }, hospitalId: id, isActive: true } });
    if (tests.length !== ids.length) return errorResponse(ErrorCodes.VALIDATION_ERROR, 'Some selected tests are not available', 400);

    const created = await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${'lab|' + b.branchId}))`;
      const agg = await tx.hospitalLabOrder.aggregate({ where: { branchId: b.branchId }, _max: { seq: true } });
      const seq = (agg._max.seq || 0) + 1;
      return tx.hospitalLabOrder.create({
        data: {
          hospitalId: id,
          branchId: b.branchId,
          seq,
          orderNo: 'LAB-' + String(seq).padStart(5, '0'),
          hospitalAppointmentId: b.hospitalAppointmentId ?? null,
          admissionId: b.admissionId ?? null,
          patientUserId,
          patientName: b.patientName,
          patientPhone: b.patientPhone || null,
          orderedById: user.id,
          doctorName: b.doctorName || null,
          notes: b.notes || null,
          items: {
            create: tests.map((t) => ({
              testId: t.id,
              testName: t.name,
              price: t.price,
              unit: t.unit,
              referenceRange: t.referenceRange,
            })),
          },
        },
        select: { id: true, orderNo: true },
      });
    });
    await logHospitalAudit({
      hospitalId: id,
      userId: user.id,
      branchId: b.branchId,
      action: 'HOSPITAL_LAB_ORDERED',
      resource: 'HospitalLabOrder',
      resourceId: created.id,
      ipAddress: getClientIp(req),
      details: { tests: tests.length },
    });
    return NextResponse.json({ success: true, order: created }, { status: 201 });
  } catch (e: any) {
    if (e instanceof z.ZodError) return errorResponse(ErrorCodes.VALIDATION_ERROR, e.issues[0].message, 400);
    console.error('[LAB_ORDER_CREATE]', e);
    return errorResponse(ErrorCodes.INTERNAL_ERROR, 'Could not create order', 500);
  }
}
