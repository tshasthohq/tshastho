import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { guardSuperAdmin } from '@/lib/platform-billing';
import { ensureSubscription } from '@/lib/hospital-subscription';

export async function GET() {
  const g = await guardSuperAdmin();
  if (g.error) return g.error;
  const [subs, missing] = await Promise.all([
    prisma.hospitalSubscription.findMany({
      orderBy: { currentPeriodEnd: 'asc' },
      take: 200,
      include: {
        hospital: { select: { id: true, name: true } },
        plan: { select: { name: true, code: true, priceMonthly: true, priceYearly: true } },
        invoices: { where: { status: 'OPEN' }, orderBy: { seq: 'desc' }, take: 1 },
      },
    }),
    prisma.hospital.count({ where: { status: 'APPROVED', subscription: { is: null } } }),
  ]);
  return NextResponse.json({
    missing,
    subscriptions: subs.map((s) => ({
      id: s.id,
      hospitalId: s.hospital.id,
      hospitalName: s.hospital.name,
      planName: s.plan.name,
      status: s.status,
      billingCycle: s.billingCycle,
      currentPeriodEnd: s.currentPeriodEnd,
      price: Number(s.billingCycle === 'YEARLY' ? s.plan.priceYearly : s.plan.priceMonthly),
      openInvoice: s.invoices[0]
        ? { id: s.invoices[0].id, number: s.invoices[0].number, amount: Number(s.invoices[0].amount), dueDate: s.invoices[0].dueDate }
        : null,
    })),
  });
}

export async function POST(req: Request) {
  const g = await guardSuperAdmin();
  if (g.error) return g.error;
  const body = await req.json().catch(() => ({}));
  if (body?.action !== 'sync') return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
  const list = await prisma.hospital.findMany({
    where: { status: 'APPROVED', subscription: { is: null } },
    select: { id: true },
    take: 200,
  });
  let created = 0;
  for (const h of list) {
    const s = await ensureSubscription(h.id);
    if (!s) return NextResponse.json({ error: 'Create plans first (Admin > Hospital Plans)' }, { status: 400 });
    created++;
  }
  return NextResponse.json({ success: true, created });
}
