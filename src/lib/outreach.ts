import { createHmac, timingSafeEqual } from 'crypto';

const secret = () => process.env.NEXTAUTH_SECRET || process.env.JWT_SECRET || 'tshastho-outreach-salt';
export const normEmail = (e: string) => e.trim().toLowerCase();
export const baseUrl = () => (process.env.NEXT_PUBLIC_APP_URL || process.env.NEXTAUTH_URL || '').replace(/\/$/, '');

export function signEmail(email: string) {
  return createHmac('sha256', secret()).update('unsub:' + normEmail(email)).digest('hex').slice(0, 32);
}
export function verifyEmail(email: string, token: string) {
  const a = Buffer.from(signEmail(email));
  const b = Buffer.from(token || '');
  return a.length === b.length && timingSafeEqual(a, b);
}
export function unsubscribeUrl(email: string) {
  return `${baseUrl()}/api/outreach/unsubscribe?e=${encodeURIComponent(normEmail(email))}&t=${signEmail(email)}`;
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function buildInvite(opts: { name?: string | null; bmdc: string; views: number; email: string }) {
  const name = esc(opts.name || 'Doctor');
  const claim = `${baseUrl()}/register/doctor?bmdc=${encodeURIComponent(opts.bmdc)}`;
  const unsub = unsubscribeUrl(opts.email);
  const viewsLine = opts.views > 0
    ? `<p>Your profile was viewed <strong>${opts.views}</strong> time${opts.views === 1 ? '' : 's'} in the last 30 days.</p>`
    : '';
  const subject = 'Your doctor profile is listed on Tshastho';
  const html = `<div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:0 auto;padding:20px;color:#0f172a">
<h2 style="color:#2563eb;margin:0 0 12px">Tshastho</h2>
<p>Dear Dr. ${name},</p>
<p>Your name and professional details from the public BMDC register are listed in the Tshastho doctor directory, so patients can find you.</p>
${viewsLine}
<p>You can claim your profile for free to confirm your details and receive online appointment bookings.</p>
<p><a href="${claim}" style="display:inline-block;background:#2563eb;color:#fff;padding:10px 20px;border-radius:10px;text-decoration:none;font-weight:600">Claim your profile</a></p>
<p style="font-size:13px;color:#475569">You will need to upload your BMDC certificate or ID so our team can verify it is you. If you would like your listing changed or removed, just reply to this email.</p>
<hr style="border:none;border-top:1px solid #e2e8f0;margin:24px 0">
<p style="color:#94a3b8;font-size:12px">You received this because your professional details appear in the public BMDC register. <a href="${unsub}" style="color:#94a3b8">Unsubscribe</a> and we will not email you again.</p></div>`;
  const text = `Dear Dr. ${opts.name || ''},\n\nYour name and professional details from the public BMDC register are listed in the Tshastho doctor directory.\n${opts.views > 0 ? `Your profile was viewed ${opts.views} times in the last 30 days.\n` : ''}Claim your profile for free: ${claim}\n\nTo stop receiving emails: ${unsub}`;
  return { subject, html, text, unsub };
}
