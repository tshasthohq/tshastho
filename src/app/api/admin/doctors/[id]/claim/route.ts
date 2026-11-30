import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth/guards';
import { z } from 'zod';
import { sendClaimDecisionEmail } from '@/lib/doctor-claim-email';

const schema = z.object({
  action: z.enum(['APPROVE', 'REJECT', 'REOPEN']),
  reason: z.string().trim().max(500).optional(),
  claimId: z.string().optional(),
});

const fail = (message: string, status: number) => NextResponse.json({ success: false, message }, { status });

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireRole(['SUPER_ADMIN']);
  if (auth.error) return auth.error;
  const { id } = await params;
  const claims = await prisma.doctorClaim.findMany({
    where: { doctorId: id },
    orderBy: { createdAt: 'desc' },
    select: { id: true, status: true, reason: true, createdAt: true, reviewedAt: true, user: { select: { name: true, email: true, phone: true } } },
  });
  return NextResponse.json({ success: true, claims });
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireRole(['SUPER_ADMIN']);
  if (auth.error) return auth.error;
  const adminId = auth.user!.id;

  const { id } = await params;
  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) return fail('Invalid action', 400);
  const { action, reason, claimId } = parsed.data;

  const doctor = await prisma.doctor.findUnique({ where: { id } });
  if (!doctor) return fail('Doctor not found', 404);

  // REOPEN: bring a rejected claim back to PENDING (only if nobody else holds the profile)
  if (action === 'REOPEN') {
    if (!claimId) return fail('claimId required', 400);
    if (doctor.userId || doctor.claimStatus !== 'UNCLAIMED') return fail('Profile already has an active or pending claim', 409);
    const claim = await prisma.doctorClaim.findFirst({ where: { id: claimId, doctorId: id, status: 'REJECTED' } });
    if (!claim) return fail('Rejected claim not found', 404);
    await prisma.$transaction([
      prisma.doctor.update({ where: { id }, data: { claimStatus: 'PENDING', userId: claim.userId } }),
      prisma.user.update({ where: { id: claim.userId }, data: { status: 'PENDING' } }),
      prisma.doctorClaim.update({ where: { id: claim.id }, data: { status: 'PENDING', reason: null, reviewedAt: null, reviewedById: null } }),
    ]);
    return NextResponse.json({ success: true, message: 'Claim reopened for review' });
  }

  if (doctor.claimStatus !== 'PENDING' || !doctor.userId) return fail('No pending claim on this profile', 409);
  const userId = doctor.userId;
  const acct = await prisma.user.findUnique({ where: { id: userId }, select: { email: true, name: true } });
  const now = new Date();
  const closeClaim = (status: 'APPROVED' | 'REJECTED') =>
    prisma.doctorClaim.updateMany({
      where: { doctorId: id, userId, status: 'PENDING' },
      data: { status, reason: reason || null, reviewedAt: now, reviewedById: adminId },
    });

  if (action === 'APPROVE') {
    await prisma.$transaction([
      prisma.doctor.update({ where: { id }, data: { claimStatus: 'CLAIMED', verificationStatus: 'VERIFIED' } }),
      prisma.user.update({ where: { id: userId }, data: { status: 'APPROVED' } }),
      closeClaim('APPROVED'),
      prisma.notification.create({
        data: { userId, title: 'Profile Verified', message: 'Your doctor profile has been verified. You can now log in.' },
      }),
    ]);
    await sendClaimDecisionEmail({ to: acct?.email, name: doctor.fullName || acct?.name, decision: 'APPROVED' });
    return NextResponse.json({ success: true, message: 'Claim approved' });
  }

  // REJECT: unlink the account, return the profile to the directory, keep the claim as history
  await prisma.$transaction([
    prisma.doctor.update({ where: { id }, data: { claimStatus: 'UNCLAIMED', userId: null } }),
    prisma.user.update({ where: { id: userId }, data: { status: 'REJECTED' } }),
    closeClaim('REJECTED'),
    prisma.notification.create({
      data: {
        userId,
        title: 'Profile claim not approved',
        message: reason ? `Your claim was not approved: ${reason}` : 'Your claim could not be verified. Please contact support if this is a mistake.',
      },
    }),
  ]);
  await sendClaimDecisionEmail({ to: acct?.email, name: doctor.fullName || acct?.name, decision: 'REJECTED', reason });
  return NextResponse.json({ success: true, message: 'Claim rejected', reason: reason || null });
}
