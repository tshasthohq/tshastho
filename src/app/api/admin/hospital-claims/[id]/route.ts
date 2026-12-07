import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth/guards';
import { errorResponse, ErrorCodes } from '@/lib/errors';
import { getClientIp, logHospitalAudit } from '@/lib/hospital-access';
import { notifyUser } from '@/lib/hospital-notify';

const schema = z.object({
  action: z.enum(['APPROVE', 'REJECT']),
  note: z.string().trim().max(500).optional(),
});

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { user: admin, error } = await requireRole(['SUPER_ADMIN']);
  if (error || !admin) return error ?? NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  let body: z.infer<typeof schema>;
  try {
    body = schema.parse(await req.json());
  } catch (e) {
    const msg = e instanceof z.ZodError ? (e.issues[0]?.message ?? 'Invalid input') : 'Invalid input';
    return errorResponse(ErrorCodes.VALIDATION_ERROR, msg, 400);
  }
  if (body.action === 'REJECT' && (!body.note || body.note.length < 3)) {
    return errorResponse(ErrorCodes.VALIDATION_ERROR, 'Please give a reason for rejecting', 400);
  }

  const claim = await prisma.hospitalOwnershipClaim.findUnique({
    where: { id },
    select: {
      id: true, status: true, hospitalId: true, userId: true,
      hospital: { select: { id: true, name: true, isListing: true, deletedAt: true } },
      user: { select: { id: true, role: true } },
    },
  });
  if (!claim) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Claim not found', 404);
  if (claim.status !== 'PENDING') return errorResponse(ErrorCodes.CONFLICT, 'Claim already reviewed', 409);

  const now = new Date();
  const note = body.note || null;

  if (body.action === 'REJECT') {
    await prisma.hospitalOwnershipClaim.update({
      where: { id },
      data: { status: 'REJECTED', reviewedById: admin.id, reviewNote: note, reviewedAt: now },
    });
    await logHospitalAudit({
      hospitalId: claim.hospitalId, userId: admin.id, action: 'OWNERSHIP_CLAIM_REJECTED',
      resource: 'HospitalOwnershipClaim', resourceId: id, ipAddress: getClientIp(req),
    });
    await notifyUser({
      userId: claim.userId,
      title: 'Hospital claim rejected',
      message: `Your claim for ${claim.hospital.name} was not approved. Reason: ${note}`,
    });
    return NextResponse.json({ ok: true });
  }

  // APPROVE
  if (claim.hospital.deletedAt || !claim.hospital.isListing) {
    return errorResponse(ErrorCodes.CONFLICT, 'This listing is no longer claimable', 409);
  }
  if (claim.user.role !== 'CUSTOMER' && claim.user.role !== 'HOSPITAL_ADMIN') {
    return errorResponse(ErrorCodes.CONFLICT, 'Claimant account type cannot own a hospital', 409);
  }

  const others = await prisma.hospitalOwnershipClaim.findMany({
    where: { hospitalId: claim.hospitalId, status: 'PENDING', id: { not: id } },
    select: { id: true, userId: true },
  });

  await prisma.$transaction(async (tx) => {
    await tx.hospitalMember.upsert({
      where: { hospitalId_userId: { hospitalId: claim.hospitalId, userId: claim.userId } },
      create: { hospitalId: claim.hospitalId, userId: claim.userId, role: 'OWNER', status: 'ACTIVE', branchIds: [] },
      update: { role: 'OWNER', status: 'ACTIVE' },
    });
    await tx.hospital.update({ where: { id: claim.hospitalId }, data: { isListing: false } });
    if (claim.user.role === 'CUSTOMER') {
      await tx.user.update({ where: { id: claim.userId }, data: { role: 'HOSPITAL_ADMIN' } });
    }
    await tx.hospitalOwnershipClaim.update({
      where: { id },
      data: { status: 'APPROVED', reviewedById: admin.id, reviewNote: note, reviewedAt: now },
    });
    if (others.length) {
      await tx.hospitalOwnershipClaim.updateMany({
        where: { id: { in: others.map((o) => o.id) } },
        data: { status: 'REJECTED', reviewedById: admin.id, reviewNote: 'Another claim was approved for this hospital', reviewedAt: now },
      });
    }
  });

  await logHospitalAudit({
    hospitalId: claim.hospitalId, userId: admin.id, action: 'OWNERSHIP_CLAIM_APPROVED',
    resource: 'HospitalOwnershipClaim', resourceId: id, ipAddress: getClientIp(req),
  });
  await notifyUser({
    userId: claim.userId,
    title: 'Hospital claim approved',
    message: `You are now the owner of ${claim.hospital.name}. Open the hospital dashboard to manage it.`,
    link: '/hospital',
  });
  await Promise.all(
    others.map((o) =>
      notifyUser({
        userId: o.userId,
        title: 'Hospital claim rejected',
        message: `Another claim for ${claim.hospital.name} was approved.`,
      }),
    ),
  );
  return NextResponse.json({ ok: true });
}
