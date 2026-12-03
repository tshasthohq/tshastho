import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { guardSuperAdmin, HttpErr, PLATFORM_PAY_METHODS } from '@/lib/platform-billing';

const schema = z.object({
  action: z.enum(['PAY', 'VOID']),
  method: z.enum(PLATFORM_PAY_METHODS).optional(),
  reference: z.string().trim().max(100).optional(),
});

export async function PATCH(req: Request, { params }: { params: Promise<{ invId: string }> }) {
  const g = await guardSuperAdmin();
  if (g.error) return g.error;
  const { invId } = await params;
  try {
    const b = schema.parse(await req.json());
    if (b.action === 'PAY' && !b.method) return NextResponse.json({ error: 'Payment method is required' }, { status: 400 });
    await prisma.$transaction(async (tx) => {
      const inv = await tx.platformInvoice.findUnique({ where: { id: invId } });
      if (!inv) throw new HttpErr(404, 'Invoice not found');
      if (b.action === 'VOID') {
        const r = await tx.platformInvoice.updateMany({ where: { id: invId, status: 'OPEN' }, data: { status: 'VOID' } });
        if (r.count === 0) throw new HttpErr(409, 'Invoice is not open');
        return;
      }
      const r = await tx.platformInvoice.updateMany({
        where: { id: invId, status: 'OPEN' },
        data: { status: 'PAID', paidAt: new Date(), paymentMethod: b.method, paymentRef: b.reference || null, recordedById: g.userId },
      });
      if (r.count === 0) throw new HttpErr(409, 'Invoice is not open');
      await tx.hospitalSubscription.update({
        where: { id: inv.subscriptionId },
        data: { status: 'ACTIVE', currentPeriodStart: inv.periodStart, currentPeriodEnd: inv.periodEnd },
      });
    });
    return NextResponse.json({ success: true });
  } catch (e: any) {
    if (e instanceof z.ZodError) return NextResponse.json({ error: e.issues[0].message }, { status: 400 });
    if (e instanceof HttpErr) return NextResponse.json({ error: e.message }, { status: e.status });
    console.error('[PLATFORM_INVOICE_PATCH]', e);
    return NextResponse.json({ error: 'Could not update invoice' }, { status: 500 });
  }
}
