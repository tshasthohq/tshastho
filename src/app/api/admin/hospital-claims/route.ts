import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth/guards';

const STATUSES = ['PENDING', 'APPROVED', 'REJECTED'] as const;

export async function GET(req: NextRequest) {
  const { user, error } = await requireRole(['SUPER_ADMIN']);
  if (error || !user) return error ?? NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const status = new URL(req.url).searchParams.get('status') ?? 'PENDING';
  if (!STATUSES.includes(status as (typeof STATUSES)[number])) {
    return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
  }

  const claims = await prisma.hospitalOwnershipClaim.findMany({
    where: { status: status as (typeof STATUSES)[number] },
    orderBy: { createdAt: 'desc' },
    take: 100,
    select: {
      id: true, name: true, phone: true, email: true, designation: true,
      message: true, proofUrl: true, status: true, reviewNote: true,
      reviewedAt: true, createdAt: true,
      hospital: { select: { id: true, name: true, slug: true, isListing: true } },
      user: { select: { id: true, name: true, email: true, phone: true, role: true } },
    },
  });
  return NextResponse.json({ claims });
}
