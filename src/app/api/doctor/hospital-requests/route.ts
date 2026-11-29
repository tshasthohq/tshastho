import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth/guards';

export async function GET() {
  const { user, error } = await requireRole(['DOCTOR']);
  if (error || !user) {
    return error ?? NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const doctor = await prisma.doctor.findUnique({ where: { userId: user.id }, select: { id: true } });
  if (!doctor) return NextResponse.json({ requests: [], active: [] });

  const select = {
    id: true,
    department: true,
    designation: true,
    createdAt: true,
    hospital: { select: { name: true, nameBn: true } },
    branch: { select: { name: true, city: true, address: true } },
  } as const;
  const hospital = { status: 'APPROVED' as const, deletedAt: null };

  const [requests, active] = await Promise.all([
    prisma.hospitalDoctor.findMany({
      where: { doctorId: doctor.id, status: 'PENDING', hospital },
      orderBy: { createdAt: 'desc' },
      take: 50,
      select,
    }),
    prisma.hospitalDoctor.findMany({
      where: { doctorId: doctor.id, status: 'ACTIVE', hospital },
      orderBy: { createdAt: 'desc' },
      take: 50,
      select,
    }),
  ]);

  return NextResponse.json({ requests, active });
}
