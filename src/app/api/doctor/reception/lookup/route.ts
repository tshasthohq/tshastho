import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth/guards';
import { errorResponse, ErrorCodes } from '@/lib/errors';
import { getDoctorContext } from '@/lib/auth/doctor-context';
import { reportVisitInfo } from '@/lib/doctor/report-visit';

export async function GET(req: Request) {
  const auth = await requireRole(['DOCTOR', 'DOCTOR_STAFF']);
  if (auth.error) return auth.error;
  const user = auth.user!;
  const doctor = await getDoctorContext(user);
  if (!doctor) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Doctor not found', 404);
  if (user.role === 'DOCTOR_STAFF') {
    const staff = await prisma.doctorStaff.findUnique({ where: { userId: user.id } });
    const perms: any = (staff && staff.permissions) || {};
    if (!staff || staff.status !== 'ACTIVE' || perms.canBookAppointments === false) return errorResponse(ErrorCodes.FORBIDDEN, 'No permission', 403);
  }
  const q = (new URL(req.url).searchParams.get('q') || '').trim();
  if (q.length < 2) return NextResponse.json({ success: true, patients: [] });
  const list = await prisma.localPatient.findMany({
    where: { doctorId: doctor.id, OR: [{ name: { contains: q, mode: 'insensitive' } }, { phone: { contains: q } }] },
    orderBy: { lastVisitDate: 'desc' },
    take: 5,
    select: { id: true, name: true, phone: true, lastVisitDate: true },
  });
  const patients = await Promise.all(list.map(async (p) => {
    const r = await reportVisitInfo(doctor.id, p.id);
    return { id: p.id, name: p.name, phone: p.phone, lastVisitDate: p.lastVisitDate, reportVisit: r.eligible, freeDays: r.days, lastRxDate: r.lastRx ? r.lastRx.visitDate : null, lastRxNo: r.lastRx ? r.lastRx.prescriptionNo : null };
  }));
  return NextResponse.json({ success: true, patients });
}
