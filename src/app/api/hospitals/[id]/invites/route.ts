import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { rateLimit } from '@/lib/rate-limit';
import { getClientIp, logHospitalAudit, requireHospitalAccess } from '@/lib/hospital-access';
import { HttpError, ROLE_LABELS, ROLE_VALUES, assignableRoles, needsBranches, newInviteToken } from '@/lib/hospital-team';
import { verifyActionOtp } from '@/lib/hospital-otp';
import { sendHospitalInviteEmail } from '@/lib/hospital-invite-email';

const INVITE_DAYS = 7;
const MAX_PENDING = 50;

const bodySchema = z.strictObject({
  email: z.string().trim().toLowerCase().email().max(200),
  role: z.enum(ROLE_VALUES),
  branchIds: z.array(z.string().trim().min(1)).max(100).optional(),
  otp: z.string().trim().regex(/^\d{6}$/).optional(),
});

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const access = await requireHospitalAccess(id, { roles: ['OWNER', 'ADMIN'], requireApproved: false });
  if (access.error) return access.error;

  const invites = await prisma.hospitalInvite.findMany({
    where: { hospitalId: id, status: 'PENDING', expiresAt: { gt: new Date() } },
    orderBy: { createdAt: 'desc' },
    take: 100,
    select: { id: true, email: true, role: true, branchIds: true, expiresAt: true, createdAt: true },
  });

  return NextResponse.json({ invites });
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const access = await requireHospitalAccess(id, { roles: ['OWNER', 'ADMIN'] });
  if (access.error) return access.error;
  const { user, member, hospital } = access;

  const limit = rateLimit(`hospital-invite:${user.id}`);
  if (!limit.success) {
    return NextResponse.json({ error: 'Too many invites. Please try again later.' }, { status: 429 });
  }

  let b: z.infer<typeof bodySchema>;
  try {
    b = bodySchema.parse(await req.json());
  } catch (e) {
    const msg = e instanceof z.ZodError ? e.issues[0]?.message : 'Invalid JSON';
    return NextResponse.json({ error: `Invalid request: ${msg}` }, { status: 400 });
  }

  if (!assignableRoles(member.role).includes(b.role)) {
    return NextResponse.json({ error: 'You cannot invite someone with this role' }, { status: 403 });
  }

  let branchIds: string[] = [];
  if (needsBranches(b.role)) {
    branchIds = Array.from(new Set(b.branchIds ?? []));
    if (branchIds.length === 0) {
      return NextResponse.json({ error: 'Pick at least one branch' }, { status: 400 });
    }
    const found = await prisma.hospitalBranch.count({
      where: { id: { in: branchIds }, hospitalId: id, deletedAt: null },
    });
    if (found !== branchIds.length) {
      return NextResponse.json({ error: 'Invalid branch selected' }, { status: 400 });
    }
  }

  const pending = await prisma.hospitalInvite.count({
    where: { hospitalId: id, status: 'PENDING', expiresAt: { gt: new Date() } },
  });
  if (pending >= MAX_PENDING) {
    return NextResponse.json({ error: 'Too many pending invites. Revoke some first.' }, { status: 400 });
  }

  const existingUser = await prisma.user.findFirst({
    where: { email: { equals: b.email, mode: 'insensitive' } },
    select: { id: true },
  });
  if (existingUser) {
    const m = await prisma.hospitalMember.findUnique({
      where: { hospitalId_userId: { hospitalId: id, userId: existingUser.id } },
      select: { status: true },
    });
    if (m?.status === 'ACTIVE') {
      return NextResponse.json({ error: 'This person is already a member' }, { status: 409 });
    }
    if (m?.status === 'SUSPENDED') {
      return NextResponse.json(
        { error: 'This person is suspended. Re-activate them from the team list instead.' },
        { status: 409 }
      );
    }
  }

  if (b.role === 'OWNER') {
    if (!b.otp) {
      return NextResponse.json(
        { error: 'Confirmation code required', otpRequired: true, action: 'OWNER_INVITE' },
        { status: 428 }
      );
    }
    try {
      await verifyActionOtp(
        { userId: user.id, hospitalId: id, action: 'OWNER_INVITE', targetId: b.email },
        b.otp
      );
    } catch (e) {
      if (e instanceof HttpError) return NextResponse.json({ error: e.message }, { status: e.status });
      throw e;
    }
  }

  const { token, tokenHash } = newInviteToken();
  const invite = await prisma.$transaction(async (tx) => {
    await tx.hospitalInvite.updateMany({
      where: { hospitalId: id, email: b.email, status: 'PENDING' },
      data: { status: 'REVOKED' },
    });
    return tx.hospitalInvite.create({
      data: {
        hospitalId: id,
        email: b.email,
        role: b.role,
        branchIds,
        tokenHash,
        invitedById: user.id,
        expiresAt: new Date(Date.now() + INVITE_DAYS * 24 * 60 * 60 * 1000),
      },
      select: { id: true },
    });
  });

  const base = (process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000').replace(/\/+$/, '');
  try {
    await sendHospitalInviteEmail({
      to: b.email,
      hospitalName: hospital.name,
      roleLabel: ROLE_LABELS[b.role],
      inviterName: String(user.name ?? 'A team member'),
      link: `${base}/hospital/invite/${token}`,
      days: INVITE_DAYS,
    });
  } catch (e) {
    await prisma.hospitalInvite.update({ where: { id: invite.id }, data: { status: 'REVOKED' } });
    console.error('[HOSPITAL_INVITE_EMAIL]', e instanceof Error ? e.message : 'send failed');
    return NextResponse.json({ error: 'Could not send the invitation email. Please try again.' }, { status: 502 });
  }

  await logHospitalAudit({
    hospitalId: id,
    userId: user.id,
    action: 'HOSPITAL_INVITE_SENT',
    resource: 'HospitalInvite',
    resourceId: invite.id,
    ipAddress: getClientIp(req),
    details: { role: b.role, branchCount: branchIds.length },
  });

  return NextResponse.json({ success: true, inviteId: invite.id }, { status: 201 });
}
