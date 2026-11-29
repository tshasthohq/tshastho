import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth/guards';

export async function GET() {
  const auth = await requireRole(['DOCTOR']);
  if (auth.error) return auth.error;

  const doctor = await prisma.doctor.findUnique({ where: { userId: auth.user!.id }, select: { id: true } });
  if (!doctor) return NextResponse.json({ success: false, message: 'Doctor profile not found' }, { status: 404 });

  const now = Date.now();
  const d7 = new Date(now - 7 * 86400000);
  const d14 = new Date(now - 14 * 86400000);

  const [thisWeek, lastWeek, total, bookingsWeek, bookingsTotal, since] = await Promise.all([
    prisma.doctorProfileView.count({ where: { doctorId: doctor.id, createdAt: { gte: d7 } } }),
    prisma.doctorProfileView.count({ where: { doctorId: doctor.id, createdAt: { gte: d14, lt: d7 } } }),
    prisma.doctorProfileView.count({ where: { doctorId: doctor.id } }),
    prisma.appointment.count({ where: { doctorId: doctor.id, createdAt: { gte: d7 } } }),
    prisma.appointment.count({ where: { doctorId: doctor.id } }),
    prisma.doctorProfileView.findFirst({ where: { doctorId: doctor.id }, orderBy: { createdAt: 'asc' }, select: { createdAt: true } }),
  ]);

  return NextResponse.json({
    success: true,
    views: { thisWeek, lastWeek, total, trackingSince: since?.createdAt ?? null },
    bookings: { thisWeek: bookingsWeek, total: bookingsTotal },
  });
}
