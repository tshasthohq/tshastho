import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { guardSuperAdmin, GRACE_DAYS } from '@/lib/platform-billing';
import { notifyHospitalOwners } from '@/lib/hospital-notify';

export async function POST() {
  const g = await guardSuperAdmin();
  if (g.error) return g.error;
  const now = new Date();
  const cutoff = new Date(now.getTime() - GRACE_DAYS * 86400000);

  const suspendWhere = { status: { in: ['TRIAL', 'ACTIVE', 'PAST_DUE'] }, currentPeriodEnd: { lt: cutoff } } as const;
  const toSuspend = await prisma.hospitalSubscription.findMany({ where: { status: { in: [...suspendWhere.status.in] }, currentPeriodEnd: { lt: cutoff } }, select: { hospitalId: true } });
  const suspended = await prisma.hospitalSubscription.updateMany({
    where: { status: { in: ['TRIAL', 'ACTIVE', 'PAST_DUE'] }, currentPeriodEnd: { lt: cutoff } },
    data: { status: 'SUSPENDED' },
  });
  const toPastDue = await prisma.hospitalSubscription.findMany({ where: { status: { in: ['TRIAL', 'ACTIVE'] }, currentPeriodEnd: { lt: now } }, select: { hospitalId: true } });
  const pastDue = await prisma.hospitalSubscription.updateMany({
    where: { status: { in: ['TRIAL', 'ACTIVE'] }, currentPeriodEnd: { lt: now } },
    data: { status: 'PAST_DUE' },
  });

  for (const x of toSuspend) {
    await notifyHospitalOwners(x.hospitalId, 'Subscription suspended', 'Your hospital subscription has been suspended because it is overdue. Please pay the invoice to restore access.', `/hospital/${x.hospitalId}/subscription`);
  }
  for (const x of toPastDue) {
    await notifyHospitalOwners(x.hospitalId, 'Subscription payment overdue', `Your subscription period has ended. Please pay within ${GRACE_DAYS} days to avoid suspension.`, `/hospital/${x.hospitalId}/subscription`);
  }
  return NextResponse.json({ success: true, suspended: suspended.count, pastDue: pastDue.count });
}
