import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { canAccessBranch, getClientIp, logHospitalAudit, requireHospitalAccess } from '@/lib/hospital-access';
import { errorResponse, ErrorCodes } from '@/lib/errors';
import { LAB_ORDER_ROLES } from '@/lib/hospital-lab';
import { notifyUser } from '@/lib/hospital-notify';

const schema = z.object({
  diagnosticId: z.string().min(1),
  testNames: z.array(z.string().trim().min(1).max(200)).min(1).max(40).optional(),
  preferredDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  note: z.string().trim().max(500).optional(),
});

type P = { params: Promise<{ id: string; orderId: string }> };

function loadOrder(id: string, orderId: string) {
  return prisma.hospitalLabOrder.findFirst({
    where: { id: orderId, hospitalId: id },
    include: {
      items: { select: { testName: true } },
      branch: { select: { name: true, hospital: { select: { name: true } } } },
    },
  });
}

export async function GET(_req: Request, { params }: P) {
  const { id, orderId } = await params;
  const access = await requireHospitalAccess(id, { roles: LAB_ORDER_ROLES });
  if (access.error) return access.error;
  const { member } = access;
  const o = await loadOrder(id, orderId);
  if (!o || !canAccessBranch(member, o.branchId)) {
    return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Order not found', 404);
  }
  const refs = await prisma.hospitalLabReferral.findMany({
    where: { labOrderId: o.id, hospitalId: id },
    orderBy: { createdAt: 'desc' },
  });
  const ids = refs.map((r) => r.bookingId).filter((x): x is string => !!x);
  const bks = ids.length
    ? await prisma.diagnosticBooking.findMany({ where: { id: { in: ids } }, select: { id: true, status: true, orderId: true } })
    : [];
  const m = new Map(bks.map((b) => [b.id, b]));
  return NextResponse.json({
    referrals: refs.map((r) => {
      const b = r.bookingId ? m.get(r.bookingId) : undefined;
      return { ...r, bookingStatus: b?.status ?? null, centerOrdered: !!b?.orderId };
    }),
  });
}

export async function POST(req: Request, { params }: P) {
  const { id, orderId } = await params;
  const access = await requireHospitalAccess(id, { roles: LAB_ORDER_ROLES });
  if (access.error) return access.error;
  const { member, user } = access;
  try {
    const b = schema.parse(await req.json());
    const o = await loadOrder(id, orderId);
    if (!o || !canAccessBranch(member, o.branchId)) {
      return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Order not found', 404);
    }
    if (String(o.status) === 'CANCELLED') {
      return errorResponse(ErrorCodes.VALIDATION_ERROR, 'Order is cancelled', 400);
    }
    if (!o.patientPhone) {
      return errorResponse(ErrorCodes.VALIDATION_ERROR, 'Patient phone is required to refer', 400);
    }
    const center = await prisma.diagnostic.findFirst({
      where: { id: b.diagnosticId, user: { isActive: true } },
      select: { id: true, userId: true, centerName: true },
    });
    if (!center) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Center not found', 404);
    const dup = await prisma.hospitalLabReferral.findFirst({
      where: { labOrderId: o.id, diagnosticId: center.id, status: 'SENT' },
      select: { id: true },
    });
    if (dup) return errorResponse(ErrorCodes.CONFLICT, 'Already referred to this center', 409);

    const hospName = o.branch.hospital.name;
    const testNames = b.testNames ?? o.items.map((i) => i.testName);
    const note = ('Referred by ' + hospName + ' (' + o.orderNo + '). ' + (b.note || '')).trim();
    const ymd = new Date(Date.now() + 6 * 3600 * 1000).toISOString().slice(2, 10).replace(/-/g, '');
    let booking: { id: string; bookingNo: string } | null = null;
    for (let i = 0; i < 5 && !booking; i++) {
      try {
        booking = await prisma.diagnosticBooking.create({
          data: {
            diagnosticId: center.id,
            bookingNo: 'BK-' + ymd + '-' + String(Math.floor(1000 + Math.random() * 9000)),
            userId: o.patientUserId,
            name: o.patientName,
            phone: o.patientPhone,
            preferredDate: b.preferredDate,
            note,
            items: testNames.map((n) => ({ type: 'REFERRAL', id: '', name: n, price: 0 })) as any,
            total: 0,
          },
          select: { id: true, bookingNo: true },
        });
      } catch (e: any) {
        if (e?.code !== 'P2002') throw e;
      }
    }
    if (!booking) return NextResponse.json({ error: 'Try again' }, { status: 500 });

    let ref;
    try {
      ref = await prisma.hospitalLabReferral.create({
        data: {
          hospitalId: id,
          branchId: o.branchId,
          labOrderId: o.id,
          diagnosticId: center.id,
          centerName: center.centerName,
          bookingId: booking.id,
          bookingNo: booking.bookingNo,
          testNames,
          note: b.note || null,
          createdById: user.id,
        },
      });
    } catch (e) {
      await prisma.diagnosticBooking.delete({ where: { id: booking.id } }).catch(() => {});
      throw e;
    }
    await logHospitalAudit({
      hospitalId: id,
      userId: user.id,
      branchId: o.branchId,
      action: 'LAB_REFER',
      resource: 'HospitalLabReferral',
      resourceId: ref.id,
      ipAddress: getClientIp(req),
      details: { orderNo: o.orderNo, diagnosticId: center.id, bookingNo: booking.bookingNo },
    });
    await notifyUser({
      userId: center.userId,
      title: 'New referral from ' + hospName,
      message: testNames.length + ' test(s) for ' + o.patientName + '. Booking ' + booking.bookingNo + '.',
    });
    if (o.patientUserId) {
      await notifyUser({
        userId: o.patientUserId,
        title: 'Referred to ' + center.centerName,
        message: 'Your hospital referred ' + testNames.length + ' test(s) to ' + center.centerName + '. Booking ' + booking.bookingNo + '.',
      });
    }
    return NextResponse.json({ referral: ref }, { status: 201 });
  } catch (e) {
    if (e instanceof z.ZodError) {
      return errorResponse(ErrorCodes.VALIDATION_ERROR, e.issues[0]?.message || 'Invalid input', 400);
    }
    console.error('[LAB_REFER]', e);
    return NextResponse.json({ error: 'Failed to refer' }, { status: 500 });
  }
}
