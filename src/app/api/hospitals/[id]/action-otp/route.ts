import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { rateLimit } from '@/lib/rate-limit';
import { getClientIp, logHospitalAudit, requireHospitalAccess } from '@/lib/hospital-access';
import { HttpError } from '@/lib/hospital-team';
import {
  OTP_ACTIONS,
  OTP_ACTION_LABELS,
  OTP_MINUTES,
  discardActionOtp,
  issueActionOtp,
} from '@/lib/hospital-otp';
import { sendActionOtpEmail } from '@/lib/hospital-otp-email';

const bodySchema = z.strictObject({
  action: z.enum(OTP_ACTIONS),
  targetId: z.string().trim().min(1).max(200),
});

function maskEmail(e: string) {
  const [name, domain] = e.split('@');
  if (!domain) return '***';
  return `${name.slice(0, 2)}***@${domain}`;
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const access = await requireHospitalAccess(id, { roles: ['OWNER'] });
  if (access.error) return access.error;
  const { user, hospital } = access;

  const email = String(user.email ?? '').trim();
  if (!email) {
    return NextResponse.json({ error: 'Your account has no email address' }, { status: 400 });
  }

  const limit = rateLimit(`hospital-otp:${user.id}`);
  if (!limit.success) {
    return NextResponse.json({ error: 'Too many requests. Please try again later.' }, { status: 429 });
  }

  let b: z.infer<typeof bodySchema>;
  try {
    b = bodySchema.parse(await req.json());
  } catch (e) {
    const msg = e instanceof z.ZodError ? e.issues[0]?.message : 'Invalid JSON';
    return NextResponse.json({ error: `Invalid request: ${msg}` }, { status: 400 });
  }

  let targetId = b.targetId;
  if (b.action === 'OWNER_INVITE') {
    const parsed = z.string().email().safeParse(targetId.toLowerCase());
    if (!parsed.success) return NextResponse.json({ error: 'Invalid email' }, { status: 400 });
    targetId = parsed.data;
  } else {
    const m = await prisma.hospitalMember.findFirst({
      where: { id: targetId, hospitalId: id, status: { not: 'REMOVED' } },
      select: { id: true },
    });
    if (!m) return NextResponse.json({ error: 'Member not found' }, { status: 404 });
  }

  try {
    const issued = await issueActionOtp({ userId: user.id, hospitalId: id, action: b.action, targetId });
    try {
      await sendActionOtpEmail({
        to: email,
        hospitalName: hospital.name,
        actionLabel: OTP_ACTION_LABELS[b.action],
        code: issued.code,
        minutes: OTP_MINUTES,
      });
    } catch (e) {
      await discardActionOtp(issued.id);
      console.error('[HOSPITAL_OTP_EMAIL]', e instanceof Error ? e.message : 'send failed');
      return NextResponse.json({ error: 'Could not send the code. Please try again.' }, { status: 502 });
    }
  } catch (e) {
    if (e instanceof HttpError) return NextResponse.json({ error: e.message }, { status: e.status });
    throw e;
  }

  await logHospitalAudit({
    hospitalId: id,
    userId: user.id,
    action: 'HOSPITAL_OTP_SENT',
    resource: 'HospitalActionOtp',
    ipAddress: getClientIp(req),
    details: { action: b.action },
  });

  return NextResponse.json({ success: true, sentTo: maskEmail(email), minutes: OTP_MINUTES });
}
