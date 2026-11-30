import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth/guards';
import { transporter } from '@/lib/mailer';
import { baseUrl, buildInvite, normEmail } from '@/lib/outreach';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function POST(req: Request) {
  const auth = await requireRole(['SUPER_ADMIN']);
  if (auth.error) return auth.error;

  const body = await req.json().catch(() => ({}));
  const dryRun = body.dryRun !== false; // safe default: never sends unless dryRun === false
  const limit = Math.min(Math.max(Number(body.limit) || 30, 1), 30);

  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const optouts = new Set((await prisma.outreachOptOut.findMany({ select: { email: true } })).map((o) => o.email));
  const recent = new Set(
    (await prisma.doctorOutreach.findMany({ where: { status: 'SENT', createdAt: { gte: since } }, select: { doctorId: true } })).map((r) => r.doctorId)
  );
  const candidates = await prisma.doctor.findMany({
    where: { claimStatus: 'UNCLAIMED', email: { not: null } },
    select: { id: true, email: true, fullName: true, licenseNumber: true },
    orderBy: { createdAt: 'asc' },
    take: 2000,
  });
  const eligible = candidates.filter((d) => d.email && !recent.has(d.id) && !optouts.has(normEmail(d.email)));

  if (dryRun) {
    return NextResponse.json({ success: true, dryRun: true, eligible: eligible.length, wouldSend: Math.min(eligible.length, limit), baseUrlSet: !!baseUrl() });
  }
  if (!baseUrl()) return NextResponse.json({ success: false, error: 'Set NEXT_PUBLIC_APP_URL to your public site URL first' }, { status: 400 });
  if (!process.env.SMTP_USER) return NextResponse.json({ success: false, error: 'SMTP is not configured' }, { status: 500 });

  let sent = 0, failed = 0;
  for (const d of eligible.slice(0, limit)) {
    const email = normEmail(d.email as string);
    const views = await prisma.doctorProfileView.count({ where: { doctorId: d.id, createdAt: { gte: since } } });
    const m = buildInvite({ name: d.fullName, bmdc: d.licenseNumber, views, email });
    try {
      await transporter.sendMail({
        from: `"Tshastho" <${process.env.SMTP_USER}>`,
        to: email,
        subject: m.subject,
        html: m.html,
        text: m.text,
        headers: { 'List-Unsubscribe': `<${m.unsub}>` },
      });
      await prisma.doctorOutreach.create({ data: { doctorId: d.id, email, status: 'SENT', viewsAtSend: views } });
      sent++;
    } catch (e) {
      await prisma.doctorOutreach.create({ data: { doctorId: d.id, email, status: 'FAILED', error: (e as Error).message.slice(0, 300), viewsAtSend: views } });
      failed++;
    }
    await sleep(400);
  }
  return NextResponse.json({ success: true, dryRun: false, sent, failed, remaining: Math.max(eligible.length - limit, 0) });
}
