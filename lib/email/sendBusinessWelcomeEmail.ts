import 'server-only';

import { getSiteConfig } from '@/lib/siteConfig';
import { merchantWebPayUrl, PLAY_STORE_URL } from '@/lib/merchantOutboundLinks';

export type BusinessWelcomeEmailParams = {
  to: string;
  ownerName: string;
  businessName: string;
  city?: string;
  businessId: string;
};

/**
 * Welcome letter after a business finishes registration.
 * A failed send must not undo the registration.
 */
export async function sendBusinessWelcomeEmail(
  params: BusinessWelcomeEmailParams,
): Promise<boolean> {
  const key = process.env.RESEND_API_KEY?.trim();
  const from =
    process.env.EMAIL_FROM?.trim() || 'FinderB <support@finderb.com>';
  if (!key) {
    console.warn('[welcome] RESEND_API_KEY is not set; email not sent');
    return false;
  }

  const owner = params.ownerName.trim() || 'there';
  const business = params.businessName.trim() || 'your business';
  const city = params.city?.trim();
  const place = city ? `${business} in ${city}` : business;
  const font = 'Arial, Helvetica, sans-serif';
  const payUrl = merchantWebPayUrl(params.businessId);
  const appUrl = PLAY_STORE_URL;
  const pricing = (await getSiteConfig()).pricing;
  const offer = pricing.growthMonthly;
  const retail = pricing.growthMonthlyRetail;

  const subject = `Welcome to FinderB, ${business}`;
  const text = [
    `Dear ${owner},`,
    '',
    `Congratulations. ${place} has joined FinderB, and we are glad you are here.`,
    '',
    'Your listing is registered. Our team will review it, and once it is approved, people nearby can find you.',
    '',
    'Download the FinderB app',
    'The app is on Google Play. Use it to add photos, update your page, and reply when a customer reaches out.',
    appUrl,
    '',
    'How to choose a plan',
    `Starter is free: your name, address, phone, up to 3 photos, and a place in search. When you want customers to notice you first, Growth is ₹${offer}/month during the Founder's Launch Wave, instead of ₹${retail}.`,
    'Open the link below in your browser to pay. The FinderB app cannot take plan payments, so keep this step on the website.',
    payUrl,
    '',
    'With care,',
    'The FinderB team',
    'https://finderb.com',
  ].join('\n');

  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Welcome to FinderB</title>
</head>
<body style="margin:0;padding:0;background:#eef2f6;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">
    ${escapeHtml(business)} has joined FinderB. Here is the app, and how to choose a plan.
  </div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef2f6;padding:28px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;">
          <tr>
            <td align="center" style="padding:32px 32px 4px;">
              <img src="https://finderb.com/brands/fb-mark-240.png" width="72" alt="FinderB" style="display:block;width:72px;max-width:72px;height:auto;border:0;" />
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:18px 32px 0;font-family:${font};font-size:22px;line-height:1.3;font-weight:700;color:#153551;">
              Welcome to FinderB
            </td>
          </tr>
          <tr>
            <td style="padding:16px 32px 0;font-family:${font};font-size:15px;line-height:1.65;color:#374151;">
              Dear ${escapeHtml(owner)},<br /><br />
              Congratulations. <strong>${escapeHtml(place)}</strong> has joined FinderB, and we are glad you are here.
            </td>
          </tr>
          <tr>
            <td style="padding:14px 32px 0;font-family:${font};font-size:15px;line-height:1.65;color:#374151;">
              Your listing is registered. Our team will review it, and once it is approved, people nearby can find you. We will write again when that happens.
            </td>
          </tr>
          <tr>
            <td style="padding:22px 32px 0;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f7fb;border:1px solid #d7e2ee;border-radius:12px;">
                <tr>
                  <td style="padding:16px 18px;font-family:${font};">
                    <p style="margin:0;font-size:12px;letter-spacing:0.08em;text-transform:uppercase;color:#64748b;">The FinderB app</p>
                    <p style="margin:6px 0 0;font-size:15px;line-height:1.55;color:#153551;">It is on Google Play. Add photos, update your page, and reply when a customer reaches out. That is the easiest way to look after the listing from your phone.</p>
                    <p style="margin:14px 0 0;">
                      <a href="${escapeHtml(appUrl)}" style="display:inline-block;padding:11px 18px;background:#153551;color:#ffffff;font-family:${font};font-size:14px;font-weight:700;text-decoration:none;border-radius:10px;">Get the app</a>
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:14px 32px 0;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fffaf3;border:1px solid #f3e2c4;border-radius:12px;">
                <tr>
                  <td style="padding:16px 18px;font-family:${font};">
                    <p style="margin:0;font-size:12px;letter-spacing:0.08em;text-transform:uppercase;color:#64748b;">How to choose a plan</p>
                    <p style="margin:6px 0 0;font-size:15px;line-height:1.55;color:#153551;">Starter is free: your name, address, phone, up to 3 photos, and a place in search. When you want customers to notice you first, Growth is <strong>₹${offer}/month</strong> during the Founder's Launch Wave, instead of ₹${retail}.</p>
                    <p style="margin:10px 0 0;font-size:14px;line-height:1.55;color:#4b5563;">Open the button below in your browser. The FinderB app cannot take plan payments, so this step stays on the website.</p>
                    <p style="margin:14px 0 0;">
                      <a href="${escapeHtml(payUrl)}" style="display:inline-block;padding:11px 18px;background:#ffffff;color:#153551;border:1px solid #153551;font-family:${font};font-size:14px;font-weight:700;text-decoration:none;border-radius:10px;">Pay for a plan</a>
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:22px 32px 28px;font-family:${font};font-size:14px;line-height:1.6;color:#153551;">
              With care,<br />The FinderB team<br />
              <a href="https://finderb.com" style="color:#215481;text-decoration:none;">finderb.com</a>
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
      console.error('[welcome] Resend failed', res.status, body.slice(0, 400));
      return false;
    }
    return true;
  } catch (error) {
    console.error('[welcome] Email send error', error);
    return false;
  }
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
