import { transporter } from '@/lib/mailer';

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const oneLine = (s: string) => s.replace(/[\r\n]+/g, ' ').trim();

export async function sendActionOtpEmail(p: {
  to: string;
  hospitalName: string;
  actionLabel: string;
  code: string;
  minutes: number;
}) {
  const hospital = oneLine(p.hospitalName);

  const text =
    `Your Tshastho confirmation code is ${p.code}.\n\n` +
    `It lets you ${p.actionLabel} for ${hospital}. It is valid for ${p.minutes} minutes and works once.\n\n` +
    `আপনার Tshastho confirmation code: ${p.code}\n\n` +
    `If you did not ask for this, do not share the code. Someone may be using your account, so please change your password.`;

  const html = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>Confirmation code</title>
</head>
<body style="margin:0;padding:0;background-color:#f4f7f6;font-family:Arial,Helvetica,sans-serif;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f7f6;padding:24px 12px;">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background-color:#ffffff;border-radius:16px;padding:28px;">
<tr><td style="color:#0f172a;font-size:18px;font-weight:bold;">Confirmation code</td></tr>
<tr><td style="color:#334155;font-size:14px;line-height:22px;padding-top:12px;">
Use this code to ${esc(p.actionLabel)} for <b>${esc(hospital)}</b>.
</td></tr>
<tr><td align="center" style="padding:20px 0;">
<div style="display:inline-block;background-color:#eff6ff;color:#1d4ed8;font-size:32px;font-weight:bold;letter-spacing:8px;padding:14px 24px;border-radius:12px;">${p.code}</div>
</td></tr>
<tr><td style="color:#64748b;font-size:12px;line-height:18px;">
Valid for ${p.minutes} minutes and works once. If you did not ask for this, do not share the code and change your password.
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;

  await transporter.sendMail({
    from: `"Tshastho Support" <${process.env.SMTP_USER}>`,
    to: p.to,
    subject: 'Your Tshastho confirmation code',
    text,
    html,
  });
}
