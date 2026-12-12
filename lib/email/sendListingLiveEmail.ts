import 'server-only';

export type ListingLiveEmailParams = {
  to: string;
  businessName: string;
  subject: string;
  paragraphs: string[];
  profileUrl: string;
  dashboardUrl: string;
  primaryLabel: string;
  primaryUrl: string;
  appUrl: string;
  payUrl: string;
};

/**
 * Congratulates a merchant when their FinderB listing goes live.
 * Returns false when mail is not configured or Resend fails.
 */
export async function sendListingLiveEmail(
  params: ListingLiveEmailParams,
): Promise<boolean> {
  const key = process.env.RESEND_API_KEY?.trim();
  const from =
    process.env.EMAIL_FROM?.trim() || 'FinderB <support@finderb.com>';

  if (!key) {
    console.warn('[listing-live] RESEND_API_KEY is not set; email not sent');
    return false;
  }

  const name = params.businessName.trim() || 'your business';
  const subject = params.subject.trim() || 'Your business is now live on FinderB';
  const paragraphs = params.paragraphs.map((line) => line.trim()).filter(Boolean);

  const text = [
    ...paragraphs,
    '',
    'The FinderB app',
    'Download it from Google Play to update your page and reply when a customer writes.',
    params.appUrl,
    '',
    'Choosing a plan',
    'A paid plan puts you further forward in search. Open the link in your browser. The app cannot take this payment.',
    params.payUrl,
    '',
    `${params.primaryLabel}: ${params.primaryUrl}`,
    `View your live listing: ${params.profileUrl}`,
    '',
    '— Team FinderB',
  ].join('\n');

  const paragraphHtml = paragraphs
    .map(
      (line, index) =>
        `<p style="margin:0 0 ${index === paragraphs.length - 1 ? 20 : 12}px;font-size:${index === 0 ? 16 : 14}px;line-height:1.55;color:${index === 0 ? '#153551' : '#5f564a'};">${escapeHtml(line)}</p>`,
    )
    .join('\n');

  const html = `
<!DOCTYPE html>
<html>
<body style="margin:0;padding:0;background:#f6f3ee;font-family:Segoe UI,Roboto,Helvetica,Arial,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6f3ee;padding:28px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" style="max-width:560px;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e2d8cb;">
          <tr>
            <td style="padding:22px 24px;background:#153551;color:#fff;">
              <p style="margin:0;font-size:12px;letter-spacing:0.16em;text-transform:uppercase;opacity:0.8;">FinderB</p>
              <h1 style="margin:8px 0 0;font-size:22px;line-height:1.25;">You’re live 🎉</h1>
            </td>
          </tr>
          <tr>
            <td style="padding:24px;">
              ${paragraphHtml}
              <p style="margin:0 0 6px;font-size:13px;letter-spacing:0.08em;text-transform:uppercase;color:#8a7b68;">The FinderB app</p>
              <p style="margin:0 0 12px;font-size:14px;line-height:1.55;color:#5f564a;">Download it from Google Play to update your page and reply when a customer writes.</p>
              <a href="${escapeHtml(params.appUrl)}"
                 style="display:inline-block;background:#153551;color:#fff;text-decoration:none;font-size:13px;font-weight:700;padding:11px 18px;border-radius:999px;">
                Get the app
              </a>
              <p style="margin:18px 0 6px;font-size:13px;letter-spacing:0.08em;text-transform:uppercase;color:#8a7b68;">Choosing a plan</p>
              <p style="margin:0 0 12px;font-size:14px;line-height:1.55;color:#5f564a;">A paid plan puts you further forward in search. Open this in your browser. The app cannot take the payment.</p>
              <a href="${escapeHtml(params.payUrl)}"
                 style="display:inline-block;background:#ffffff;color:#153551;border:1px solid #153551;text-decoration:none;font-size:13px;font-weight:700;padding:10px 18px;border-radius:999px;">
                Pay for a plan
              </a>
              <p style="margin:18px 0 0;font-size:13px;line-height:1.6;color:#6b6155;">
                <a href="${escapeHtml(params.primaryUrl)}" style="color:#153551;font-weight:600;">${escapeHtml(params.primaryLabel)}</a>
                ·
                <a href="${escapeHtml(params.profileUrl)}" style="color:#153551;font-weight:600;">View ${escapeHtml(name)}</a>
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:0 24px 22px;font-size:12px;line-height:1.5;color:#8a7b68;">
              Welcome to FinderB — we’re glad you’re here.<br/>— Team FinderB
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
`.trim();

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [params.to],
        subject,
        text,
        html,
      }),
    });

    if (!res.ok) {
      const body = await res.text().catch(() => '');
      console.error('[listing-live] Resend failed', res.status, body.slice(0, 400));
      return false;
    }
    return true;
  } catch (error) {
    console.error('[listing-live] Email send error', error);
    return false;
  }
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
