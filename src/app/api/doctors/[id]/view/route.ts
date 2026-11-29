import { NextResponse } from 'next/server';
import { createHash } from 'crypto';
import { prisma } from '@/lib/prisma';

const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|headless/i;

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ua = req.headers.get('user-agent') || '';
  if (!ua || BOT.test(ua)) return NextResponse.json({ success: true, counted: false });

  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown';
  const day = new Date().toISOString().slice(0, 10);
  const salt = process.env.NEXTAUTH_SECRET || process.env.JWT_SECRET || 'tshastho-view-salt';
  const visitorHash = createHash('sha256').update(`${ip}|${ua}|${day}|${salt}`).digest('hex').slice(0, 32);

  try {
    const exists = await prisma.doctor.findUnique({ where: { id }, select: { id: true } });
    if (!exists) return NextResponse.json({ success: false }, { status: 404 });
    const r = await prisma.doctorProfileView.createMany({
      data: [{ doctorId: id, day, visitorHash }],
      skipDuplicates: true,
    });
    return NextResponse.json({ success: true, counted: r.count > 0 });
  } catch {
    return NextResponse.json({ success: false }, { status: 500 });
  }
}
