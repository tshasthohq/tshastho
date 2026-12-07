import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/auth/guards';
import { REFERRAL_UNLOCK_AT, REFERRAL_UNLOCK_LABEL, lockedReferralForUser } from '@/lib/wallet/lock';

export const dynamic = 'force-dynamic';
const REWARD = 50; // same bonus the register API credits to the referrer

const mask = (n?: string | null) => {
  const s = (n || '').trim();
  if (!s) return 'New member';
  const [first, ...rest] = s.split(/\s+/);
  return rest.length ? `${first} ${rest[rest.length - 1].charAt(0)}.` : first;
};

// GET /api/user/referrals - my code + the people who joined with it
export async function GET() {
  const auth = await requireAuth();
  if (auth.error) return auth.error;
  const userId = auth.user!.id;
  try {
    const [me, joined, wallet] = await Promise.all([
      prisma.user.findUnique({ where: { id: userId }, select: { myReferralCode: true } }),
      prisma.user.findMany({ where: { referredById: userId }, orderBy: { createdAt: 'desc' }, take: 100, select: { id: true, name: true, createdAt: true } }),
      prisma.walletAccount.findUnique({ where: { userId }, select: { id: true } }),
    ]);
    let earned = 0;
    if (wallet) {
      const agg = await prisma.walletTransaction.aggregate({ where: { walletId: wallet.id, type: 'REFERRAL', direction: 'CREDIT' }, _sum: { amount: true } });
      earned = Number(agg._sum.amount || 0);
    }
    return NextResponse.json({
      success: true,
      code: me?.myReferralCode || null,
      reward: REWARD,
      earned,
      locked: await lockedReferralForUser(userId),
      unlockAt: REFERRAL_UNLOCK_AT.toISOString(),
      unlockLabel: REFERRAL_UNLOCK_LABEL,
      referrals: joined.map((u) => ({ id: u.id, name: mask(u.name), joinedAt: u.createdAt })),
    });
  } catch (e) {
    console.error('[USER_REFERRALS_GET]', e);
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
  }
}

// POST /api/user/referrals - make a referral code for accounts that do not have one yet
export async function POST() {
  const auth = await requireAuth();
  if (auth.error) return auth.error;
  const userId = auth.user!.id;
  try {
    const me = await prisma.user.findUnique({ where: { id: userId }, select: { myReferralCode: true } });
    if (me?.myReferralCode) return NextResponse.json({ success: true, code: me.myReferralCode });
    for (let i = 0; i < 5; i++) {
      const code = 'TSH-' + crypto.randomBytes(3).toString('hex').toUpperCase();
      try {
        await prisma.user.update({ where: { id: userId }, data: { myReferralCode: code } });
        return NextResponse.json({ success: true, code }, { status: 201 });
      } catch (e: any) {
        if (e?.code !== 'P2002') throw e;
      }
    }
    return NextResponse.json({ message: 'Could not create a code, try again' }, { status: 500 });
  } catch (e) {
    console.error('[USER_REFERRALS_POST]', e);
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
  }
}
