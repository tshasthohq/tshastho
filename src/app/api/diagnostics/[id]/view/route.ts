import { NextResponse } from 'next/server';
import { createHash } from 'crypto';
import { prisma } from '@/lib/prisma';

const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|headless/i;

const hits = new Map<string, { n: number; reset: number }>();
function limited(ip: string) {
  const now = Date.now();
  if (hits.size > 5000) { for (const [k, v] of hits) if (v.reset < now) hits.delete(k); }
  const h = hits.get(ip);
  if (!h || h.reset < now) { hits.set(ip, { n: 1, reset: now + 60_000 }); return false; }
  h.n++;
  return h.n > 60;
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ua = req.headers.get('user-agent') || '';
  if (!ua || BOT.test(ua)) return NextResponse.json({ success: true, counted: false });

  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown';
  if (limited(ip)) return NextResponse.json({ success: true, counted: false }, { status: 429 });
  const day = new Date().toISOString().slice(0, 10);
  const salt = process.env.NEXTAUTH_SECRET || process.env.JWT_SECRET || 'tshastho-view-salt';
  const visitorHash = createHash('sha256').update(`${ip}|${ua}|${day}|${salt}`).digest('hex').slice(0, 32);

  try {
    const exists = await prisma.diagnostic.findFirst({ where: { id, user: { status: 'APPROVED' } }, select: { id: true } });
    if (!exists) return NextResponse.json({ success: false }, { status: 404 });
    const r = await prisma.diagnosticView.createMany({
      data: [{ diagnosticId: id, day, visitorHash }],
      skipDuplicates: true,
    });
    if (r.count > 0) await prisma.diagnostic.update({ where: { id }, data: { viewCount: { increment: 1 } } });
    return NextResponse.json({ success: true, counted: r.count > 0 });
  } catch {
    return NextResponse.json({ success: false }, { status: 500 });
  }
}
