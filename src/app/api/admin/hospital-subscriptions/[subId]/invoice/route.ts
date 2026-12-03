import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { guardSuperAdmin, addPeriod, HttpErr } from '@/lib/platform-billing';
import { notifyHospitalOwners } from '@/lib/hospital-notify';

export async function POST(_req: Request, { params }: { params: Promise<{ subId: string }> }) {
  const g = await guardSuperAdmin();
  if (g.error) return g.error;
  const { subId } = await params;
  try {
    const inv = await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('platform_invoice'))`;
      const sub = await tx.hospitalSubscription.findUnique({ where: { id: subId }, include: { plan: true } });
      if (!sub) throw new HttpErr(404, 'Subscription not found');
      const open = await tx.platformInvoice.count({ where: { subscriptionId: subId, status: 'OPEN' } });
      if (open > 0) throw new HttpErr(409, 'An open invoice already exists');
      const agg = await tx.platformInvoice.aggregate({ _max: { seq: true } });
      const seq = (agg._max.seq ?? 0) + 1;
      const now = new Date();
      const periodStart = sub.currentPeriodEnd > now ? sub.currentPeriodEnd : now;
      const dueDate = sub.currentPeriodEnd > now ? sub.currentPeriodEnd : new Date(now.getTime() + 3 * 86400000);
      return tx.platformInvoice.create({
        data: {
          seq,
          number: 'PINV-' + String(seq).padStart(5, '0'),
          subscriptionId: sub.id,
          hospitalId: sub.hospitalId,
          periodStart,
          periodEnd: addPeriod(periodStart, sub.billingCycle),
          amount: sub.billingCycle === 'YEARLY' ? sub.plan.priceYearly : sub.plan.priceMonthly,
          dueDate,
        },
        select: { id: true, number: true, hospitalId: true, dueDate: true },
      });
    });
    await notifyHospitalOwners(
      inv.hospitalId,
      'New subscription invoice',
      `Invoice ${inv.number} has been generated. Due date: ${inv.dueDate.toISOString().slice(0, 10)}. Please pay to keep your plan active.`,
      `/hospital/${inv.hospitalId}/subscription`,
    );
    return NextResponse.json({ success: true, invoice: inv }, { status: 201 });
  } catch (e: any) {
    if (e instanceof HttpErr) return NextResponse.json({ error: e.message }, { status: e.status });
    console.error('[PLATFORM_INVOICE]', e);
    return NextResponse.json({ error: 'Could not create invoice' }, { status: 500 });
  }
}
