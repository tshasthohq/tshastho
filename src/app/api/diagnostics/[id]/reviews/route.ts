import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth/user';

export const dynamic = 'force-dynamic';

// Public list of patient reviews for a diagnostic center.
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const url = new URL(req.url);
  const take = Math.min(50, Math.max(1, parseInt(url.searchParams.get('limit') || '20', 10) || 20));
  try {
    const rows = await prisma.diagnosticReview.findMany({
      where: { diagnosticId: id, isPublic: true },
      orderBy: { createdAt: 'desc' },
      take,
    });
    const users = await prisma.user.findMany({
      where: { id: { in: rows.map((r) => r.patientId) } },
      select: { id: true, name: true, avatarUrl: true },
    });
    const byId = new Map(users.map((u) => [u.id, u]));
    const reviews = rows.map((r) => ({
      id: r.id,
      rating: r.rating,
      comment: r.comment,
      createdAt: r.createdAt.toISOString(),
      name: byId.get(r.patientId)?.name || 'Patient',
      avatar: byId.get(r.patientId)?.avatarUrl || null,
    }));
    return NextResponse.json({ success: true, reviews });
  } catch {
    return NextResponse.json({ error: 'Failed to load reviews' }, { status: 500 });
  }
}

// A logged-in patient writes one review per center.
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Please log in to write a review.' }, { status: 401 });
  if (user.role !== 'CUSTOMER') return NextResponse.json({ error: 'Only patients can write reviews.' }, { status: 403 });
  const { id } = await params;
  let body: { rating?: unknown; comment?: unknown };
  try { body = await req.json(); } catch { return NextResponse.json({ error: 'Invalid request' }, { status: 400 }); }
  const rating = Number(body.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return NextResponse.json({ error: 'Rating must be between 1 and 5.' }, { status: 400 });
  }
  const comment = typeof body.comment === 'string' ? body.comment.trim().slice(0, 600) : '';

  try {
    const hospital = await prisma.diagnostic.findFirst({ where: { id, user: { status: 'APPROVED' } }, select: { id: true } });
    if (!hospital) return NextResponse.json({ error: 'Center not found.' }, { status: 404 });
    const existing = await prisma.diagnosticReview.findUnique({ where: { diagnosticId_patientId: { diagnosticId: id, patientId: user.id } } });
    if (existing) return NextResponse.json({ error: 'You have already reviewed this center.' }, { status: 400 });

    await prisma.$transaction(async (tx) => {
      await tx.diagnosticReview.create({ data: { diagnosticId: id, patientId: user.id, rating, comment: comment || null } });
      const agg = await tx.diagnosticReview.aggregate({ where: { diagnosticId: id, isPublic: true }, _avg: { rating: true }, _count: { rating: true } });
      await tx.diagnostic.update({ where: { id }, data: { averageRating: agg._avg.rating || 0, totalReviews: agg._count.rating || 0 } });
    });
    return NextResponse.json({ success: true });
  } catch (e) {
    console.error('[DIAGNOSTIC_REVIEW]', e);
    return NextResponse.json({ error: 'Failed to submit review.' }, { status: 500 });
  }
}
