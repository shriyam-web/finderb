import 'server-only';

import { merchantPayButtonSuffix } from '@/lib/merchantOutboundLinks';
import { extractIndianMobileDigits, isValidIndianMobileDigits } from '@/lib/indianPhone';
import {
  getWhatsAppCloudConfig,
  WHATSAPP_BUSINESS_WELCOME_TEMPLATE,
  WHATSAPP_BUSINESS_WELCOME_TEMPLATE_V2,
  WHATSAPP_BUSINESS_WELCOME_TEMPLATE_V3,
} from '@/lib/whatsapp/cloudConfig';

export type BusinessWelcomeWhatsAppParams = {
  mobile: string;
  ownerName: string;
  businessName: string;
  registrationNumber: string;
  businessId: string;
};

/** Template parameters may not contain newlines, tabs or runs of spaces. */
function templateText(value: string, fallback: string, max = 200) {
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
        recipient_type: 'individual',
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
  console.error('[welcome-whatsapp] Cloud API failed', input.name, res.status, body.slice(0, 400));
  return false;
}

/**
 * Congratulations note on the owner's WhatsApp after a business registers.
 * Prefers the spaced v2 template. Falls back to the older approved template
 * with the registration number only, so a pending review never sends a jammed line.
 * A failed send must not undo the registration.
 */
export async function sendBusinessWelcomeWhatsApp(
  params: BusinessWelcomeWhatsAppParams,
): Promise<boolean> {
  const config = getWhatsAppCloudConfig();
  if (!config.token || !config.phoneNumberId) {
    console.warn('[welcome-whatsapp] WhatsApp Cloud API is not configured; note not sent');
    return false;
  }

  const phone = extractIndianMobileDigits(params.mobile);
  if (!isValidIndianMobileDigits(phone)) return false;

  const owner = templateText(params.ownerName, 'there', 80);
  const business = templateText(params.businessName, 'your business', 120);
  const registration = templateText(params.registrationNumber, 'on your dashboard', 40);
  const to = `91${phone}`;
  const paySuffix = merchantPayButtonSuffix(params.businessId);

  const sent = await postTemplate({
    to,
    name: WHATSAPP_BUSINESS_WELCOME_TEMPLATE_V3,
    body: [owner, business, registration],
    paySuffix,
  });
  if (sent) return true;

  const previous = await postTemplate({
    to,
    name: WHATSAPP_BUSINESS_WELCOME_TEMPLATE_V2,
    body: [owner, business, registration],
    paySuffix,
  });
  if (previous) return true;

  return postTemplate({
    to,
    name: WHATSAPP_BUSINESS_WELCOME_TEMPLATE,
    body: [owner, business, registration],
  });
}
