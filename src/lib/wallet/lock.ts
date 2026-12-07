// Referral bonus lock: bonus money is added to the wallet but cannot be spent before this date.
import { prisma } from '@/lib/prisma';

/** 01 Feb 2027, 00:00 in Bangladesh time (UTC+6). */
export const REFERRAL_UNLOCK_AT = new Date('2027-01-31T18:00:00.000Z');
export const REFERRAL_UNLOCK_LABEL = '01 Feb 2027';

/** Sum of referral bonuses that are still locked for this wallet (0 once the date has passed). */
export async function lockedReferralAmount(db: { walletTransaction: { aggregate: (a: any) => Promise<any> } }, walletId: string): Promise<number> {
  if (Date.now() >= REFERRAL_UNLOCK_AT.getTime()) return 0;
  const agg = await db.walletTransaction.aggregate({
    where: { walletId, type: 'REFERRAL', direction: 'CREDIT', status: 'COMPLETED' },
    _sum: { amount: true },
  });
  return Number(agg?._sum?.amount ?? 0);
}

export async function lockedReferralForUser(userId: string): Promise<number> {
  if (Date.now() >= REFERRAL_UNLOCK_AT.getTime()) return 0;
  const w = await prisma.walletAccount.findUnique({ where: { userId }, select: { id: true } });
  return w ? lockedReferralAmount(prisma as any, w.id) : 0;
}

export const lockMessage = (locked: number, spendable: number) =>
  `Referral bonus ৳${Math.round(locked)} is locked until ${REFERRAL_UNLOCK_LABEL}. You can spend ৳${Math.max(0, Math.floor(spendable))} right now.`;
