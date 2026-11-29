import { transporter } from '@/lib/mailer';

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const oneLine = (s: string) => s.replace(/[\r\n]+/g, ' ').trim();

export async function sendHospitalInviteEmail(p: {
  to: string;
  hospitalName: string;
  roleLabel: string;
  inviterName: string;
  link: string;
  days: number;
}) {
  const hospital = oneLine(p.hospitalName);
  const inviter = oneLine(p.inviterName);

  const text =
    `Hi,\n\n${inviter} invited you to join ${hospital} on Tshastho as ${p.roleLabel}.\n\n` +
    `Open this link while logged in with this email address (${p.to}):\n${p.link}\n\n` +
    `আপনাকে ${hospital} এ ${p.roleLabel} হিসেবে যুক্ত হতে আমন্ত্রণ জানানো হয়েছে। এই email দিয়ে login করে উপরের link টি খুলুন।\n\n` +
    `This link works once and expires in ${p.days} days. If you were not expecting this, you can ignore this email.`;

  const html = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>Hospital invitation</title>
</head>
<body style="margin:0;padding:0;background-color:#f4f7f6;font-family:Arial,Helvetica,sans-serif;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f7f6;padding:24px 12px;">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background-color:#ffffff;border-radius:16px;padding:28px;">
<tr><td style="color:#0f172a;font-size:18px;font-weight:bold;">Hospital invitation</td></tr>
<tr><td style="color:#334155;font-size:14px;line-height:22px;padding-top:12px;">
<b>${esc(inviter)}</b> invited you to join <b>${esc(hospital)}</b> on Tshastho as <b>${esc(p.roleLabel)}</b>.<br><br>
আপনাকে <b>${esc(hospital)}</b> এ <b>${esc(p.roleLabel)}</b> হিসেবে যুক্ত হতে আমন্ত্রণ জানানো হয়েছে।
</td></tr>
<tr><td style="padding:20px 0;">
<a href="${esc(p.link)}" style="display:inline-block;background-color:#2563eb;color:#ffffff;text-decoration:none;font-size:14px;font-weight:bold;padding:12px 22px;border-radius:12px;">Accept invitation</a>
</td></tr>
<tr><td style="color:#64748b;font-size:12px;line-height:18px;">
Log in with <b>${esc(p.to)}</b> before opening the link. It works once and expires in ${p.days} days. If you were not expecting this, you can ignore this email.
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;

  await transporter.sendMail({
    from: `"Tshastho Support" <${process.env.SMTP_USER}>`,
    to: p.to,
    subject: `You're invited to join ${hospital} on Tshastho`,
    text,
    html,
  });
}
