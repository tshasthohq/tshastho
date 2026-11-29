import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth/guards';
import { getClientIp, logHospitalAudit } from '@/lib/hospital-access';

const bodySchema = z.object({ action: z.enum(['ACCEPT', 'DECLINE', 'LEAVE']) });

const FROM = { ACCEPT: 'PENDING', DECLINE: 'PENDING', LEAVE: 'ACTIVE' } as const;
const NEXT = { ACCEPT: 'ACTIVE', DECLINE: 'REJECTED', LEAVE: 'REMOVED' } as const;

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { user, error } = await requireRole(['DOCTOR']);
  if (error || !user) {
    return error ?? NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }
  const { id } = await params;

  let action: z.infer<typeof bodySchema>['action'];
  try {
    action = bodySchema.parse(await req.json()).action;
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }

  const doctor = await prisma.doctor.findUnique({ where: { userId: user.id }, select: { id: true } });
  if (!doctor) return NextResponse.json({ error: 'Doctor profile not found' }, { status: 404 });

  const link = await prisma.hospitalDoctor.findFirst({
    where: { id, doctorId: doctor.id },
    select: { id: true, status: true, hospitalId: true, branchId: true },
  });
  if (!link) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  if (link.status !== FROM[action]) {
    return NextResponse.json({ error: `Cannot ${action.toLowerCase()} when status is ${link.status}` }, { status: 409 });
  }

  await prisma.hospitalDoctor.update({
    where: { id: link.id },
    data: { status: NEXT[action], respondedAt: new Date() },
  });

  await logHospitalAudit({
    hospitalId: link.hospitalId,
    branchId: link.branchId,
    userId: user.id,
    action: `HOSPITAL_DOCTOR_${action}`,
    resource: 'HospitalDoctor',
    resourceId: link.id,
    ipAddress: getClientIp(req),
  });

  return NextResponse.json({ success: true, status: NEXT[action] });
}
