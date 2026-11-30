import crypto from 'crypto';
import { prisma } from '@/lib/prisma';
import { HttpError } from '@/lib/hospital-team';

export const OTP_ACTIONS = ['MEMBER_CHANGE', 'MEMBER_REMOVE', 'OWNER_INVITE'] as const;
export type OtpAction = (typeof OTP_ACTIONS)[number];

export const OTP_ACTION_LABELS: Record<OtpAction, string> = {
  MEMBER_CHANGE: 'change an owner\'s access',
  MEMBER_REMOVE: 'remove an owner',
  OWNER_INVITE: 'invite a new owner',
};

export const OTP_MINUTES = 10;
const MAX_ATTEMPTS = 5;
const RESEND_MS = 60 * 1000;

export type OtpContext = {
  userId: string;
  hospitalId: string;
  action: OtpAction;
  targetId: string;
};

// the code is bound to user + hospital + action + target
function hashCode(c: OtpContext, code: string): string {
  return crypto
    .createHash('sha256')
    .update(`${c.userId}|${c.hospitalId}|${c.action}|${c.targetId}|${code}`)
    .digest('hex');
}

export async function issueActionOtp(c: OtpContext): Promise<{ id: string; code: string }> {
  const recent = await prisma.hospitalActionOtp.findFirst({
    where: { ...c, usedAt: null, createdAt: { gt: new Date(Date.now() - RESEND_MS) } },
    select: { id: true },
  });
  if (recent) throw new HttpError(429, 'Please wait a minute before asking for another code');

  await prisma.hospitalActionOtp.deleteMany({
    where: { expiresAt: { lt: new Date(Date.now() - 24 * 60 * 60 * 1000) } },
  });
  await prisma.hospitalActionOtp.updateMany({
    where: { ...c, usedAt: null },
    data: { usedAt: new Date() },
  });

  const code = String(crypto.randomInt(0, 1000000)).padStart(6, '0');
  const row = await prisma.hospitalActionOtp.create({
    data: { ...c, codeHash: hashCode(c, code), expiresAt: new Date(Date.now() + OTP_MINUTES * 60 * 1000) },
    select: { id: true },
  });
  return { id: row.id, code };
}

export async function discardActionOtp(id: string) {
  await prisma.hospitalActionOtp.updateMany({ where: { id, usedAt: null }, data: { usedAt: new Date() } });
}

export async function verifyActionOtp(c: OtpContext, code: string): Promise<void> {
  const row = await prisma.hospitalActionOtp.findFirst({
    where: { ...c, usedAt: null, expiresAt: { gt: new Date() } },
    orderBy: { createdAt: 'desc' },
    select: { id: true, codeHash: true, attempts: true },
  });
  if (!row) throw new HttpError(400, 'Code expired or not requested. Please ask for a new code.');

  // count the attempt first, atomically, so parallel guesses cannot beat the limit
  const counted = await prisma.hospitalActionOtp.updateMany({
    where: { id: row.id, usedAt: null, attempts: { lt: MAX_ATTEMPTS } },
    data: { attempts: { increment: 1 } },
  });
  if (counted.count !== 1) {
    throw new HttpError(429, 'Too many wrong attempts. Please ask for a new code.');
  }

  const a = Buffer.from(row.codeHash, 'hex');
  const b = Buffer.from(hashCode(c, code), 'hex');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    const left = Math.max(0, MAX_ATTEMPTS - (row.attempts + 1));
    throw new HttpError(400, `Wrong code. ${left} attempt${left === 1 ? '' : 's'} left.`);
  }

  const used = await prisma.hospitalActionOtp.updateMany({
    where: { id: row.id, usedAt: null },
    data: { usedAt: new Date() },
  });
  if (used.count !== 1) {
    throw new HttpError(409, 'This code was already used. Please ask for a new code.');
  }
}
