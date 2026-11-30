import { transporter } from '@/lib/mailer';

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export async function sendClaimDecisionEmail(opts: {
  to: string | null | undefined;
  name?: string | null;
  decision: 'APPROVED' | 'REJECTED';
  reason?: string | null;
}) {
  if (!opts.to || !process.env.SMTP_USER) return { success: false, skipped: true };
  const base = process.env.NEXT_PUBLIC_APP_URL || process.env.NEXTAUTH_URL || '';
  const name = esc(opts.name || 'Doctor');
  const approved = opts.decision === 'APPROVED';
  const subject = approved
    ? 'Your Tshastho doctor profile is approved'
    : 'Update on your Tshastho profile claim';
  const body = approved
    ? `<p>Your claim has been <strong>approved</strong>. Your profile is now live and patients can book appointments with you.</p>
       ${base ? `<p><a href="${base}/login" style="display:inline-block;background:#2563eb;color:#fff;padding:10px 20px;border-radius:10px;text-decoration:none;font-weight:600">Log in to your dashboard</a></p>` : ''}`
    : `<p>We could not verify your claim for this profile.</p>
       ${opts.reason ? `<p><strong>Reason:</strong> ${esc(opts.reason)}</p>` : ''}
       <p>If you believe this is a mistake, you can submit a new claim with your correct BMDC details or contact our support team.</p>`;
  const html = `<div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:0 auto;padding:20px;color:#0f172a">
    <h2 style="color:#2563eb;margin:0 0 12px">Tshastho</h2>
    <p>Hi Dr. ${name},</p>${body}
    <hr style="border:none;border-top:1px solid #e2e8f0;margin:24px 0">
    <p style="color:#94a3b8;font-size:12px">Tshastho: Connected Healthcare. Trusted Care.</p></div>`;
  try {
    await transporter.sendMail({ from: `"Tshastho" <${process.env.SMTP_USER}>`, to: opts.to, subject, html });
    return { success: true };
  } catch (e) {
    console.error('[claim-email] failed', (e as Error).message);
    return { success: false };
  }
}
