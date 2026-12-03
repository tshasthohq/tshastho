import { checkPlanLimit } from '@/lib/hospital-subscription';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/auth/guards';
import { getClientIp, logHospitalAudit } from '@/lib/hospital-access';
import { HttpError, ROLE_LABELS, assignableRoles, hashInviteToken, needsBranches } from '@/lib/hospital-team';

const tokenSchema = z.string().trim().regex(/^[a-f0-9]{64}$/);

function maskEmail(e: string) {
  const [name, domain] = e.split('@');
  if (!domain) return '***';
  return `${name.slice(0, 2)}***@${domain}`;
}

function fail(e: unknown) {
  if (e instanceof HttpError) return NextResponse.json({ error: e.message }, { status: e.status });
  if ((e as { code?: string } | null)?.code === 'P2034') {
    return NextResponse.json({ error: 'Please try again.' }, { status: 409 });
  }
  console.error('[HOSPITAL_INVITE_ACCEPT]', e instanceof Error ? e.message : e);
  return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
}

export async function GET(req: Request) {
  const auth = await requireAuth();
  if (auth.error || !auth.user) {
    return auth.error ?? NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const parsed = tokenSchema.safeParse(new URL(req.url).searchParams.get('token') ?? '');
  if (!parsed.success) return NextResponse.json({ error: 'Invalid invite link' }, { status: 400 });

  const invite = await prisma.hospitalInvite.findUnique({
    where: { tokenHash: hashInviteToken(parsed.data) },
    select: {
      email: true,
      role: true,
      status: true,
      expiresAt: true,
      hospital: { select: { name: true, deletedAt: true } },
    },
  });
  if (!invite || invite.status !== 'PENDING' || invite.hospital.deletedAt || invite.expiresAt < new Date()) {
    return NextResponse.json({ error: 'This invite is not valid or has expired' }, { status: 404 });
  }

  const mine = String(auth.user.email ?? '').toLowerCase();
  const invited = (invite.email ?? '').toLowerCase();
  return NextResponse.json({
    hospitalName: invite.hospital.name,
    roleLabel: ROLE_LABELS[invite.role],
    invitedEmail: maskEmail(invited),
    emailMatches: invited !== '' && mine === invited,
  });
}

export async function POST(req: Request) {
  const auth = await requireAuth();
  if (auth.error || !auth.user) {
    return auth.error ?? NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }
  const user = auth.user;

  let token: string;
  try {
    token = z.object({ token: tokenSchema }).parse(await req.json()).token;
  } catch {
    return NextResponse.json({ error: 'Invalid invite link' }, { status: 400 });
  }

  try {
    const result = await prisma.$transaction(
      async (tx) => {
        const invite = await tx.hospitalInvite.findUnique({
          where: { tokenHash: hashInviteToken(token) },
          select: {
            id: true,
            hospitalId: true,
            email: true,
            role: true,
            branchIds: true,
            status: true,
            expiresAt: true,
            invitedById: true,
            hospital: { select: { status: true, deletedAt: true } },
          },
        });
        if (!invite || invite.status !== 'PENDING') {
          throw new HttpError(404, 'This invite is not valid or was already used');
        }
        if (invite.expiresAt < new Date()) throw new HttpError(410, 'This invite has expired');
        if (invite.hospital.deletedAt || invite.hospital.status !== 'APPROVED') {
          throw new HttpError(403, 'This hospital is not active');
        }

        const invited = (invite.email ?? '').toLowerCase();
        if (!invited || String(user.email ?? '').toLowerCase() !== invited) {
          throw new HttpError(403, 'This invite was sent to a different email address. Log in with the invited email.');
        }

        // the person who invited must still be allowed to grant this role
        let inviterRole: string | null = null;
        if (invite.invitedById) {
          const m = await tx.hospitalMember.findUnique({
            where: { hospitalId_userId: { hospitalId: invite.hospitalId, userId: invite.invitedById } },
            select: { role: true, status: true },
          });
          if (m && m.status === 'ACTIVE') {
            inviterRole = m.role;
          } else {
            const u = await tx.user.findUnique({
              where: { id: invite.invitedById },
              select: { role: true, status: true },
            });
            if (u && u.role === 'SUPER_ADMIN' && u.status === 'APPROVED') inviterRole = 'OWNER';
          }
        }
        if (!inviterRole || !assignableRoles(inviterRole).includes(invite.role)) {
          throw new HttpError(403, 'This invite is no longer valid');
        }

        let branchIds: string[] = [];
        if (needsBranches(invite.role)) {
          const valid = await tx.hospitalBranch.findMany({
            where: { id: { in: invite.branchIds }, hospitalId: invite.hospitalId, deletedAt: null },
            select: { id: true },
          });
          branchIds = valid.map((b) => b.id);
          if (branchIds.length === 0) {
            throw new HttpError(409, 'The branches for this invite no longer exist. Ask for a new invite.');
          }
        }

        const existing = await tx.hospitalMember.findUnique({
          where: { hospitalId_userId: { hospitalId: invite.hospitalId, userId: user.id } },
          select: { id: true, status: true },
        });
        if (existing?.status === 'ACTIVE') {
          throw new HttpError(409, 'You are already a member of this hospital');
        }
        if (existing?.status === 'SUSPENDED') {
          throw new HttpError(409, 'Your access is suspended. Ask an owner to re-activate it.');
        }

        const planMsg = await checkPlanLimit(invite.hospitalId, 'staff', tx);
          if (planMsg) throw new HttpError(403, planMsg);

          if (existing) {
          await tx.hospitalMember.update({
            where: { id: existing.id },
            data: { role: invite.role, status: 'ACTIVE', branchIds },
          });
        } else {
          await tx.hospitalMember.create({
            data: { hospitalId: invite.hospitalId, userId: user.id, role: invite.role, status: 'ACTIVE', branchIds },
          });
        }
        await tx.hospitalInvite.update({
          where: { id: invite.id },
          data: { status: 'ACCEPTED', acceptedAt: new Date() },
        });
        return { hospitalId: invite.hospitalId, role: invite.role };
      },
      { isolationLevel: 'Serializable' }
    );

    await logHospitalAudit({
      hospitalId: result.hospitalId,
      userId: user.id,
      action: 'HOSPITAL_INVITE_ACCEPTED',
      resource: 'HospitalMember',
      ipAddress: getClientIp(req),
      details: { role: result.role },
    });

    return NextResponse.json({ success: true, hospitalId: result.hospitalId });
  } catch (e) {
    return fail(e);
  }
}
