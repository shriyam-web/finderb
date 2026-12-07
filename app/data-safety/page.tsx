import type { Metadata } from 'next';
import LegalPageLayout, {
  LegalContactBox,
  LegalList,
  LegalSection,
} from '@/components/legal/LegalPageLayout';
import { getSiteConfig } from '@/lib/siteConfig';

export const revalidate = 900;

export const metadata: Metadata = {
  title: 'Data safety — FinderB app',
  description:
    'How the FinderB Android app collects, uses, and shares data. Use this page when filling Google Play Data safety.',
  alternates: { canonical: '/data-safety' },
};

export default async function DataSafetyPage() {
  const contact = (await getSiteConfig()).contact;
  return (
    <LegalPageLayout
      title="Data safety — FinderB app"
      description="Plain-language answers for Google Play Data safety, plus what we collect in the FinderB Android app."
    >
      <LegalSection title="Play Console — overview">
        <p>
          Package name: <span className="font-medium text-neutral-900">com.finderb.app</span>. App
          type: local business discovery. Privacy policy:{' '}
          <a className="underline" href="https://finderb.com/privacy">
            https://finderb.com/privacy
          </a>
          . Account deletion:{' '}
          <a className="underline" href="https://finderb.com/account-deletion">
            https://finderb.com/account-deletion
          </a>
          .
        </p>
      </LegalSection>

      <LegalSection title="Data collected (user-facing)">
        <LegalList
          items={[
            'Name and email — account, support, and to show you as the author of reviews',
            'Name, email, and phone number — account, Truecaller or WhatsApp sign-in, support, reviews, and enquiry forms',
            'Approximate and precise location — only after permission, for nearby businesses and to confirm a merchant is at the shop during verification',
            'App activity — searches, saved places, and enquiries you send to merchants',
            'Photos and videos — optional gallery profile photo; live camera photos of a business certificate and a selfie for verification; merchant listing photos; an optional promotion video',
            'Purchase history — when a business buys a plan or promotion on the website. The Android app does not take payment. Card and UPI details stay with Razorpay',
            'Device identifiers — a push token (Firebase Cloud Messaging). The Android advertising ID is not collected',
            'User content — reviews you post are shown publicly with your name',
          ]}
        />
      </LegalSection>

      <LegalSection title="Play Data safety form — suggested answers">
        <p>When Google asks whether data is collected, use:</p>
        <LegalList
          items={[
            'Personal info: Name, Email address, Phone number — collected, required for account, not sold',
            'Location: Approximate location, Precise location — collected, optional (permission), for nearby search and shop verification, not sold',
            'App activity: App interactions / in-app search history — collected, for discovery and saved places, not sold',
            'App info and performance: Crash logs / diagnostics if the store or Expo reports them — not used for advertising',
            'Device or other IDs: Device or other IDs (push token) — collected for notifications, not sold. Advertising ID — not collected',
            'Photos and videos: Photos and Videos — collected, optional, for app functionality (profile photo, listing photos, verification camera photos, promotion video), not sold',
            'Messages / user content: Other user-generated content (reviews and enquiries) — collected, optional, reviews are public, not sold',
            'Audio: Not collected. The microphone permission is used only for voice search. Audio is not uploaded or stored; only the resulting search text is sent',
            'Financial info: Purchase history — collected when a business buys a plan on the website, shared with Razorpay for payment processing, not sold. The Android app does not collect card or UPI details. Card, UPI PIN, and net-banking credentials are not stored by FinderB',
            'Device or other IDs: Advertising ID — not collected',
            'Encryption in transit: Yes',
            'Users can request data deletion: Yes — in-app Delete account and https://finderb.com/account-deletion',
            'Account required: Optional to browse; required to save places, review, or reveal some contact details',
          ]}
        />
      </LegalSection>

      <LegalSection title="Why we collect it">
        <LegalList
          items={[
            'App functionality — sign-in, nearby listings, enquiries, favourites, notifications',
            'Account management — create and delete your user profile',
            'Analytics — improve search and listing quality (aggregated usage, not ads resale)',
          ]}
        />
        <p>
          FinderB is not directed at children under 13, and we do not knowingly collect their personal
          information. We do not show third-party ads, and we do not sell personal information.
        </p>
      </LegalSection>

      <LegalSection title="Sharing">
        <p>
          We share data only with processors that run FinderB: hosting (Vercel), database (Supabase),
          email (Resend, when configured), maps (Google), sign-in (Google, Truecaller, or WhatsApp), and push
          delivery (Google Firebase Cloud Messaging). Merchant plan and promotion payments are made on the website and processed by Razorpay. The Android app does not open a checkout.
        </p>
      </LegalSection>

      <LegalSection title="Contact">
        <LegalContactBox email={contact.email} />
      </LegalSection>
    </LegalPageLayout>
  );
}
