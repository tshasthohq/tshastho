import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/auth/guards';
import { errorResponse, ErrorCodes } from '@/lib/errors';
import { getClientIp, logHospitalAudit } from '@/lib/hospital-access';
import { notifyUser } from '@/lib/hospital-notify';

const schema = z.object({
  name: z.string().trim().min(2).max(100),
  phone: z.string().trim().regex(/^[0-9+\-\s]{6,20}$/, 'Enter a valid phone number'),
  email: z.string().trim().email().max(150).optional().or(z.literal('')),
  designation: z.string().trim().min(2).max(100),
  message: z.string().trim().max(1000).optional().or(z.literal('')),
  proofUrl: z.string().trim().max(500).regex(/^https?:\/\//i, 'Proof must be an http(s) link').optional().or(z.literal('')),
});

// GET: my latest claim for this hospital (or null)
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const auth = await requireAuth();
  if (auth.error || !auth.user) return NextResponse.json({ claim: null });
  const claim = await prisma.hospitalOwnershipClaim.findFirst({
    where: { hospitalId: id, userId: auth.user.id },
    orderBy: { createdAt: 'desc' },
    select: { id: true, status: true, reviewNote: true, createdAt: true },
  });
  return NextResponse.json({ claim });
}

// POST: submit an ownership claim for an information listing
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const auth = await requireAuth();
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: 'Please sign in to claim this hospital' }, { status: 401 });
  }
  const user = auth.user;
  if (user.role !== 'CUSTOMER' && user.role !== 'HOSPITAL_ADMIN') {
    return NextResponse.json(
      { error: 'Please use a separate patient account to claim a hospital' },
      { status: 403 },
    );
  }

  const hospital = await prisma.hospital.findFirst({
    where: { id, deletedAt: null, isListing: true, status: 'APPROVED' },
    select: { id: true, name: true },
  });
  if (!hospital) return errorResponse(ErrorCodes.RESOURCE_NOT_FOUND, 'Listing not found or already claimed', 404);

  let body: z.infer<typeof schema>;
  try {
    body = schema.parse(await req.json());
  } catch (e) {
    const msg = e instanceof z.ZodError ? (e.issues[0]?.message ?? 'Invalid input') : 'Invalid input';
    return errorResponse(ErrorCodes.VALIDATION_ERROR, msg, 400);
  }

  const dup = await prisma.hospitalOwnershipClaim.findFirst({
    where: { hospitalId: id, userId: user.id, status: 'PENDING' },
    select: { id: true },
  });
  if (dup) return errorResponse(ErrorCodes.CONFLICT, 'You already have a pending claim for this hospital', 409);

  const pendingMine = await prisma.hospitalOwnershipClaim.count({ where: { userId: user.id, status: 'PENDING' } });
  if (pendingMine >= 3) {
    return errorResponse(ErrorCodes.CONFLICT, 'You have too many pending claims. Please wait for review.', 409);
  }

  const claim = await prisma.hospitalOwnershipClaim.create({
    data: {
      hospitalId: id,
      userId: user.id,
      name: body.name,
      phone: body.phone,
      email: body.email || null,
      designation: body.designation,
      message: body.message || null,
      proofUrl: body.proofUrl || null,
    },
    select: { id: true },
  });

  await logHospitalAudit({
    hospitalId: id,
    userId: user.id,
    action: 'OWNERSHIP_CLAIM_SUBMITTED',
    resource: 'HospitalOwnershipClaim',
    resourceId: claim.id,
    ipAddress: getClientIp(req),
  });

  const admins = await prisma.user.findMany({
    where: { role: 'SUPER_ADMIN', isActive: true },
    select: { id: true },
    take: 10,
  });
  await Promise.all(
    admins.map((a) =>
      notifyUser({
        userId: a.id,
        title: 'New hospital ownership claim',
        message: `${body.name} (${body.designation}) wants to claim ${hospital.name}.`,
        link: '/admin/hospitals/claims',
      }),
    ),
  );

  return NextResponse.json({ ok: true, id: claim.id }, { status: 201 });
}
