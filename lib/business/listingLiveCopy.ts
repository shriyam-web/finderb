export type ListingLiveFacts = {
  ownerName: string;
  businessName: string;
  emailVerified: boolean;
  phoneVerified: boolean;
  planActive: boolean;
};

export type ListingLiveCopy = {
  title: string;
  subject: string;
  paragraphs: string[];
  inAppBody: string;
  pushBody: string;
  whatsappNext: string;
  needsEmail: boolean;
  needsPhone: boolean;
  needsPlan: boolean;
};

const TITLE = 'Your business is now live on FinderB';

function firstName(owner: string) {
  const token = owner.trim().split(/\s+/)[0] || '';
  if (!token || token.includes('@') || token.length > 40) return 'there';
  return token;
}

function whatsappLine(needs: { needsEmail: boolean; needsPhone: boolean; needsPlan: boolean }) {
  const verify =
    needs.needsEmail && needs.needsPhone
      ? 'Please confirm your email and phone in the app. A verified page is the one customers trust.'
      : needs.needsEmail
        ? 'Please confirm your email in the app. A verified page is the one customers trust.'
        : needs.needsPhone
          ? 'Please confirm your phone in the app. A verified page is the one customers trust.'
          : '';
  if (verify && needs.needsPlan) {
    return `${verify} A paid plan is optional, and it puts you further forward in search.`;
  }
  if (verify) return verify;
  if (needs.needsPlan) {
    return 'Your contact details are verified. A paid plan is the step that puts you further forward in search.';
  }
  return 'Your email, phone, and plan are already set. Share the live page with a few regulars.';
}

function pushExtra(needs: { needsEmail: boolean; needsPhone: boolean; needsPlan: boolean }) {
  if (needs.needsEmail && needs.needsPhone && needs.needsPlan) {
    return 'Please verify your email and phone. Choose a plan on the website when you want more visibility.';
  }
  if (needs.needsEmail && needs.needsPhone) return 'Please verify your email and phone in the app.';
  if (needs.needsEmail && needs.needsPlan) {
    return 'Please verify your email, and choose a plan on the website when you want more visibility.';
  }
  if (needs.needsPhone && needs.needsPlan) {
    return 'Please verify your phone, and choose a plan on the website when you want more visibility.';
  }
  if (needs.needsEmail) return 'Please verify your email in the app.';
  if (needs.needsPhone) return 'Please verify your phone in the app.';
  if (needs.needsPlan) return 'Choose a plan on the website when you want more people to see you.';
  return 'Your email, phone, and plan are already set.';
}

/** Conversational “you are live” copy shared by email, WhatsApp, and the in-app alert. */
export function buildListingLiveCopy(facts: ListingLiveFacts): ListingLiveCopy {
  const business = facts.businessName.trim() || 'Your business';
  const first = firstName(facts.ownerName);
  const needsEmail = !facts.emailVerified;
  const needsPhone = !facts.phoneVerified;
  const needsPlan = !facts.planActive;
  const needs = { needsEmail, needsPhone, needsPlan };

  const paragraphs = [
    `Hi ${first}, this is FinderB.`,
    `${business} is now live. We finished the review and switched the listing on, so people nearby can find you, see what you offer, and get in touch.`,
  ];

  if (needsEmail && needsPhone) {
    paragraphs.push(
      'Your email and phone are not verified yet. Open the FinderB app and confirm both. It takes a minute, and a verified listing is the one customers trust.',
    );
  } else if (needsEmail) {
    paragraphs.push(
      'Your email is not verified yet. Open the FinderB app and confirm it. It takes a minute, and a verified listing is the one customers trust.',
    );
  } else if (needsPhone) {
    paragraphs.push(
      'Your phone number is not verified yet. Open the FinderB app and confirm it. It takes a minute, and a verified listing is the one customers trust.',
    );
  }

  if (needsPlan) {
    paragraphs.push(
      `You are still on the free listing, which is a perfectly good start. When you want more people to see ${business}, choose a plan on the FinderB website. Payment stays in the browser, because the app cannot take it.`,
    );
  }

  if (!needsEmail && !needsPhone && !needsPlan) {
    paragraphs.push(
      'Your email and phone are verified, and your plan is already on. You are in good shape. Share the live page with a few regulars and welcome the first customers.',
    );
  } else if (!needsEmail && !needsPhone) {
    paragraphs.push(
      'Your email and phone are already verified, so the page looks trustworthy. The plan is the only piece still waiting on you.',
    );
  } else {
    paragraphs.push(
      'We are glad you are with FinderB. Open the app when you have a minute, and reply to people quickly. That is what turns a live listing into regular work.',
    );
  }

  const pushBody = `Hi ${first}, ${business} is now live on FinderB. ${pushExtra(needs)}`;

  return {
    title: TITLE,
    subject: TITLE,
    paragraphs,
    inAppBody: paragraphs.join('\n\n'),
    pushBody: pushBody.length > 180 ? `${pushBody.slice(0, 177)}...` : pushBody,
    whatsappNext: whatsappLine(needs),
    needsEmail,
    needsPhone,
    needsPlan,
  };
}
