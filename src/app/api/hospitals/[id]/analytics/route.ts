import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { canAccessBranch, requireHospitalAccess } from '@/lib/hospital-access';
import { errorResponse, ErrorCodes } from '@/lib/errors';
import { toCents } from '@/lib/hospital-billing';
import { ANALYTICS_ROLES, dayEnd, dayStart, dhakaDate, isDate } from '@/lib/hospital-insights';

const c = (x: number) => Number((x / 100).toFixed(2));

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const access = await requireHospitalAccess(id, { roles: ANALYTICS_ROLES });
  if (access.error) return access.error;
  const { member } = access;

  const all = await prisma.hospitalBranch.findMany({
    where: { hospitalId: id, deletedAt: null, isActive: true },
    orderBy: [{ isMain: 'desc' }, { name: 'asc' }],
    select: { id: true, name: true, city: true },
  });
  const branches = all.filter((b) => canAccessBranch(member, b.id));
  const url = new URL(req.url);
  const bp = url.searchParams.get('branchId');
  if (bp && !branches.some((b) => b.id === bp)) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Not found', 404);
  const branchIds = bp ? [bp] : branches.map((b) => b.id);

  const toP = url.searchParams.get('to');
  const fromP = url.searchParams.get('from');
  const to = isDate(toP) ? toP : dhakaDate(new Date());
  const from = isDate(fromP) ? fromP : dhakaDate(new Date(Date.now() - 29 * 86400000));
  if (from > to) return errorResponse(ErrorCodes.VALIDATION_ERROR, 'From date is after To date', 400);
  if (dayEnd(to).getTime() - dayStart(from).getTime() > 366 * 86400000) {
    return errorResponse(ErrorCodes.VALIDATION_ERROR, 'Maximum range is one year', 400);
  }
  const range = { gte: dayStart(from), lte: dayEnd(to) };
  const scope = { hospitalId: id, branchId: { in: branchIds } };

  const [payments, invoices, queue, walkIns, admitted, discharged, current, beds] = await Promise.all([
    prisma.hospitalPayment.findMany({ where: { ...scope, createdAt: range }, select: { amount: true, method: true, createdAt: true }, take: 50000 }),
    prisma.hospitalInvoice.groupBy({ by: ['status'], where: { ...scope, createdAt: range }, _count: { _all: true }, _sum: { total: true, paidAmount: true } }),
    prisma.hospitalAppointment.groupBy({ by: ['doctorId', 'queueStatus'], where: { ...scope, queueDate: { gte: from, lte: to } }, _count: { _all: true } }),
    prisma.hospitalAppointment.count({ where: { ...scope, queueDate: { gte: from, lte: to }, appointment: { source: 'WALK_IN' } } }),
    prisma.hospitalAdmission.count({ where: { ...scope, admittedAt: range } }),
    prisma.hospitalAdmission.count({ where: { ...scope, dischargedAt: range } }),
    prisma.hospitalAdmission.count({ where: { ...scope, status: 'ADMITTED' } }),
    prisma.hospitalBed.groupBy({ by: ['status'], where: { ...scope, isActive: true }, _count: { _all: true } }),
  ]);

  let collectedC = 0;
  const byMethodC: Record<string, number> = {};
  const dailyC: Record<string, number> = {};
  for (const p of payments) {
    const amt = toCents(p.amount);
    collectedC += amt;
    byMethodC[p.method] = (byMethodC[p.method] || 0) + amt;
    const day = dhakaDate(p.createdAt);
    dailyC[day] = (dailyC[day] || 0) + amt;
  }
  const daily: { date: string; amount: number }[] = [];
  for (let t = dayStart(from).getTime(); t <= dayEnd(to).getTime(); t += 86400000) {
    const day = dhakaDate(new Date(t));
    daily.push({ date: day, amount: c(dailyC[day] || 0) });
  }

  let invoicedC = 0;
  let dueC = 0;
  let invoiceCount = 0;
  const byStatus: Record<string, number> = {};
  for (const g of invoices) {
    byStatus[g.status] = g._count._all;
    if (g.status !== 'VOID') {
      invoiceCount += g._count._all;
      invoicedC += toCents(g._sum.total ?? 0);
      dueC += toCents(g._sum.total ?? 0) - toCents(g._sum.paidAmount ?? 0);
    }
  }

  let visits = 0;
  let done = 0;
  let skipped = 0;
  const per: Record<string, { total: number; done: number }> = {};
  for (const g of queue) {
    const n = g._count._all;
    visits += n;
    if (g.queueStatus === 'DONE') done += n;
    if (g.queueStatus === 'SKIPPED') skipped += n;
    if (!per[g.doctorId]) per[g.doctorId] = { total: 0, done: 0 };
    per[g.doctorId].total += n;
    if (g.queueStatus === 'DONE') per[g.doctorId].done += n;
  }
  const top = Object.entries(per).sort((a, b) => b[1].total - a[1].total).slice(0, 10);
  const docs = await prisma.doctor.findMany({
    where: { id: { in: top.map((t) => t[0]) } },
    select: { id: true, specialty: true, user: { select: { name: true } } },
  });
  const dm = new Map(docs.map((d) => [d.id, d]));

  const bedTotal = beds.reduce((s, b) => s + b._count._all, 0);
  const bedOcc = beds.filter((b) => b.status === 'OCCUPIED').reduce((s, b) => s + b._count._all, 0);

  return NextResponse.json({
    branches,
    range: { from, to },
    revenue: {
      collected: c(collectedC),
      invoiced: c(invoicedC),
      due: c(dueC),
      invoices: invoiceCount,
      byStatus,
      byMethod: Object.entries(byMethodC).map(([method, amt]) => ({ method, amount: c(amt) })),
      daily,
    },
    visits: { total: visits, done, skipped, walkIn: walkIns, online: visits - walkIns },
    doctors: top.map(([did, v]) => ({
      id: did,
      name: dm.get(did)?.user?.name ?? 'Doctor',
      specialty: dm.get(did)?.specialty ?? '',
      total: v.total,
      done: v.done,
    })),
    admissions: { admitted, discharged, current },
    beds: { total: bedTotal, occupied: bedOcc },
  });
}
