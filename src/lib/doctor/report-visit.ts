import { prisma } from '@/lib/prisma';

export const DEFAULT_REPORT_FREE_DAYS = 7;

export async function freeDaysFor(doctorId: string): Promise<number> {
  const s = await prisma.doctorPracticeSettings.findUnique({ where: { doctorId }, select: { reportVisitFreeDays: true } });
  return s ? s.reportVisitFreeDays : DEFAULT_REPORT_FREE_DAYS;
}

export async function reportVisitInfo(doctorId: string, localPatientId: string) {
  const days = await freeDaysFor(doctorId);
  if (days <= 0) return { eligible: false, days, lastRx: null as any };
  const since = new Date(Date.now() - days * 86400000);
  const lastRx = await prisma.localPrescription.findFirst({
    where: { doctorId, localPatientId, visitDate: { gte: since }, investigations: { not: null } },
    orderBy: { visitDate: 'desc' },
    select: { id: true, prescriptionNo: true, visitDate: true, investigations: true },
  });
  const has = !!lastRx && !!(lastRx.investigations || '').trim();
  return { eligible: has, days, lastRx: has ? lastRx : null };
}
