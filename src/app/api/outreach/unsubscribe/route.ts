import { prisma } from '@/lib/prisma';
import { normEmail, verifyEmail } from '@/lib/outreach';

export const dynamic = 'force-dynamic';

const page = (msg: string, status = 200) =>
  new Response(`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><body style="font-family:Arial,sans-serif;display:flex;min-height:100vh;align-items:center;justify-content:center;background:#f1f5f9"><div style="background:#fff;padding:28px;border-radius:16px;max-width:420px;text-align:center"><h2 style="color:#2563eb;margin:0 0 8px">Tshastho</h2><p>${msg}</p></div>`,
    { status, headers: { 'Content-Type': 'text/html; charset=utf-8' } });

export async function GET(req: Request) {
  const u = new URL(req.url);
  const e = normEmail(u.searchParams.get('e') || '');
  const t = u.searchParams.get('t') || '';
  if (!e || !verifyEmail(e, t)) return page('This unsubscribe link is not valid.', 400);
  await prisma.outreachOptOut.upsert({ where: { email: e }, update: {}, create: { email: e } });
  return page('You have been unsubscribed. We will not send you invitation emails again.');
}
