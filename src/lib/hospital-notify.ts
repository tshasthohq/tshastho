import { prisma } from '@/lib/prisma';
import { transporter } from '@/lib/mailer';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export type NotifyInput = {
  userId: string;
  title: string;
  message: string;
  link?: string;
  email?: boolean;
};

/** In-app notification + email. Never throws. */
export async function notifyUser(n: NotifyInput): Promise<void> {
  try {
    await prisma.notification.create({
      data: { userId: n.userId, title: n.title, message: n.message, type: 'info', category: 'HOSPITAL', link: n.link ?? null },
    });
  } catch (e) {
    console.error('[NOTIFY_INAPP]', e);
  }
  if (n.email === false) return;
  try {
    if (!process.env.SMTP_USER || !process.env.SMTP_PASS) return;
    const u = await prisma.user.findUnique({ where: { id: n.userId }, select: { email: true } });
    if (!u?.email) return;
    const base = (process.env.NEXT_PUBLIC_APP_URL || process.env.APP_URL || '').replace(/\/$/, '');
    const url = n.link ? (n.link.startsWith('http') ? n.link : base ? base + n.link : '') : '';
    const text = `${n.message}${url ? '\n\n' + url : ''}\n\n- Tshastho`;
    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="color-scheme" content="light"></head>
<body style="margin:0;padding:0;background-color:#f4f7f6;font-family:Arial,Helvetica,sans-serif;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f7f6;padding:24px 12px;"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background-color:#ffffff;border-radius:16px;padding:28px;">
<tr><td style="color:#0f172a;font-size:18px;font-weight:bold;">${esc(n.title)}</td></tr>
<tr><td style="color:#334155;font-size:14px;line-height:22px;padding-top:12px;">${esc(n.message)}</td></tr>
${url ? `<tr><td style="padding:20px 0 0;"><a href="${esc(url)}" style="display:inline-block;background-color:#2563eb;color:#ffffff;text-decoration:none;font-size:14px;font-weight:bold;padding:12px 22px;border-radius:12px;">Open</a></td></tr>` : ''}
<tr><td style="color:#64748b;font-size:12px;padding-top:20px;">Tshastho</td></tr>
</table></td></tr></table></body></html>`;
    await transporter.sendMail({
      from: `"Tshastho Support" <${process.env.SMTP_USER}>`,
      to: u.email,
      subject: n.title,
      text,
      html,
    });
  } catch (e) {
    console.error('[NOTIFY_EMAIL]', e);
  }
}

export async function notifyHospitalOwners(hospitalId: string, title: string, message: string, link?: string): Promise<void> {
  try {
    const owners = await prisma.hospitalMember.findMany({
      where: { hospitalId, role: 'OWNER', status: 'ACTIVE' },
      select: { userId: true },
    });
    for (const o of owners) await notifyUser({ userId: o.userId, title, message, link });
  } catch (e) {
    console.error('[NOTIFY_OWNERS]', e);
  }
}
