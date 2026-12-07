import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/auth/guards';
import { REFERRAL_UNLOCK_LABEL, lockedReferralForUser } from '@/lib/wallet/lock';

export const dynamic = 'force-dynamic';

const dhakaToday = () => new Date(Date.now() + 6 * 3600000).toISOString().slice(0, 10);
async function safe<T>(p: Promise<T>, fallback: T): Promise<T> { try { return await p; } catch { return fallback; } }

// GET /api/user/profile-summary - real counters for the patient profile page
export async function GET() {
  const auth = await requireAuth();
  if (auth.error) return auth.error;
  const userId = auth.user!.id;
  const now = new Date();

  const lockedBonus = await safe(lockedReferralForUser(userId), 0);
  const [wallet, dues, rxTotal, rxActive, orders, next, labs, unread, donor, referrals] = await Promise.all([
    safe(prisma.walletAccount.findUnique({ where: { userId }, select: { balance: true, availableBalance: true } }), null),
    safe(prisma.due.findMany({ where: { patientId: userId, status: { not: 'PAID' } }, select: { amount: true, paidAmount: true } }), []),
    safe(prisma.prescription.count({ where: { patientId: userId } }), 0),
    safe(prisma.prescription.count({ where: { patientId: userId, status: 'VERIFIED', OR: [{ validUntil: null }, { validUntil: { gte: now } }] } }), 0),
    safe(prisma.order.count({ where: { patientId: userId } }), 0),
    safe(prisma.appointment.findFirst({ where: { patientId: userId, status: 'CONFIRMED', date: { gte: dhakaToday() } }, orderBy: [{ date: 'asc' }, { time: 'asc' }], select: { date: true, time: true } }), null),
    safe(prisma.diagnosticBooking.count({ where: { userId } }), 0),
    safe(prisma.notification.count({ where: { userId, isRead: false } }), 0),
    safe(prisma.bloodDonor.findUnique({ where: { userId }, select: { isAvailable: true, verified: true, suspended: true } }), null),
    safe(prisma.user.count({ where: { referredById: userId } }), 0),
  ]);

  const due = dues.reduce((a, d) => a + (Number(d.amount) - Number(d.paidAmount)), 0);
  return NextResponse.json({
    success: true,
    summary: {
      wallet: wallet ? Number(wallet.balance) : 0,
      walletLocked: lockedBonus,
      unlockLabel: REFERRAL_UNLOCK_LABEL,
      due: Math.max(0, Math.round(due * 100) / 100),
      prescriptions: rxTotal,
      activePrescriptions: rxActive,
      orders,
      nextAppointment: next,
      labBookings: labs,
      unread,
      donor: donor ? { registered: true, available: donor.isAvailable, verified: donor.verified, suspended: donor.suspended } : { registered: false },
      referrals,
    },
  });
}
