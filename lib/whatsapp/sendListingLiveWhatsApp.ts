import 'server-only';

import { extractIndianMobileDigits, isValidIndianMobileDigits } from '@/lib/indianPhone';
import { merchantPayButtonSuffix } from '@/lib/merchantOutboundLinks';
import {
  getWhatsAppCloudConfig,
  WHATSAPP_LISTING_LIVE_TEMPLATE,
  WHATSAPP_LISTING_LIVE_TEMPLATE_V3,
  WHATSAPP_LISTING_LIVE_TEMPLATE_V4,
} from '@/lib/whatsapp/cloudConfig';

export type ListingLiveWhatsAppParams = {
  mobile: string;
  ownerName: string;
  businessName: string;
  nextStep: string;
  businessId: string;
};

/** Template parameters may not contain newlines, tabs or runs of spaces. */
function templateText(value: string, fallback: string, max = 400) {
  const clean = value.replace(/\s+/g, ' ').trim().slice(0, max);
  return clean || fallback;
}

async function postTemplate(input: {
  to: string;
  name: string;
  body: string[];
  paySuffix?: string;
}) {
  const config = getWhatsAppCloudConfig();
  const components: Record<string, unknown>[] = [
    {
      type: 'body',
      parameters: input.body.map((text) => ({ type: 'text', text })),
    },
  ];
  if (input.paySuffix) {
    components.push({
      type: 'button',
      sub_type: 'url',
      index: '1',
      parameters: [{ type: 'text', text: input.paySuffix }],
    });
  }

  const res = await fetch(
    `https://graph.facebook.com/${config.version}/${config.phoneNumberId}/messages`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: input.to,
        type: 'template',
        template: {
          name: input.name,
          language: { code: 'en' },
          components,
        },
      }),
    },
  );
  if (res.ok) return true;
  const body = await res.text().catch(() => '');
  console.error('[listing-live-whatsapp] Graph failed', input.name, res.status, body.slice(0, 400));
  return false;
}

/**
 * Tells the owner their listing is live.
 * Prefers the spaced v3 template. Falls back to the older approved template
 * with a single next-step sentence, never a run of links.
 */
export async function sendListingLiveWhatsApp(
  params: ListingLiveWhatsAppParams,
): Promise<boolean> {
  const config = getWhatsAppCloudConfig();
  if (!config.token || !config.phoneNumberId) {
    console.warn('[listing-live-whatsapp] WhatsApp Cloud API is not configured; note not sent');
    return false;
  }

  const phone = extractIndianMobileDigits(params.mobile);
  if (!isValidIndianMobileDigits(phone)) return false;

  const owner = templateText(params.ownerName, 'there', 80);
  const business = templateText(params.businessName, 'Your business', 120);
  const nextStep = templateText(
    params.nextStep,
    'Open the FinderB app and have a look at your live page.',
  );
  const to = `91${phone}`;
  const paySuffix = merchantPayButtonSuffix(params.businessId);

  const sent = await postTemplate({
    to,
    name: WHATSAPP_LISTING_LIVE_TEMPLATE_V4,
    body: [owner, business, nextStep],
    paySuffix,
  });
  if (sent) return true;

  const previous = await postTemplate({
    to,
    name: WHATSAPP_LISTING_LIVE_TEMPLATE_V3,
    body: [owner, business, nextStep],
    paySuffix,
  });
  if (previous) return true;

  return postTemplate({
    to,
    name: WHATSAPP_LISTING_LIVE_TEMPLATE,
    body: [owner, business, nextStep],
  });
}
