import type { Metadata } from 'next';
import LegalPageLayout, {
  LegalContactBox,
  LegalList,
  LegalSection,
} from '@/components/legal/LegalPageLayout';
import { LEGAL_COMPANY } from '@/lib/legalContent';
import { getSiteConfig } from '@/lib/siteConfig';

export const revalidate = 900;

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description:
    'Learn how FinderB collects, uses, stores, and protects your personal information, including payment data processed via Razorpay.',
  alternates: { canonical: '/privacy' },
};

export default async function PrivacyPage() {
  const contact = (await getSiteConfig()).contact;
  return (
    <LegalPageLayout
      title="Privacy Policy"
      description="How we handle your data when you use FinderB — as a visitor, user, or registered business."
    >
      <LegalSection title="1. Introduction">
        <p>
          {contact.companyName} (&quot;{contact.brand}&quot;, &quot;we&quot;, &quot;us&quot;, or
          &quot;our&quot;) operates {LEGAL_COMPANY.website}, a local business discovery and merchant
          services platform in India. This Privacy Policy describes how we handle personal information
          when you browse listings, create an account, register a business, or purchase paid plans.
        </p>
      </LegalSection>

      <LegalSection title="2. Information We Collect">
        <p>We may collect the following categories of information:</p>
        <LegalList
          items={[
            'Identity & contact details: name, email address, phone number, business name, and address',
            'Account & profile data: login credentials, business category, photos, descriptions, and verification documents submitted for KYC, including a live camera photo of a certificate and a selfie when a business asks to be verified',
            'Transaction data: plan selected, billing cycle, payment status, order IDs, and invoices for merchant subscriptions',
            'Payment information: payments are processed by Razorpay. We do not store full card, UPI PIN, or net-banking credentials on our servers',
            'Usage data: pages visited, searches, clicks, device type, browser, IP address, and approximate location for local discovery',
            'Communications: messages you send through contact forms, support requests, and lead enquiries',
          ]}
        />
      </LegalSection>

      <LegalSection title="3. How We Use Your Information">
        <p>We use collected information to:</p>
        <LegalList
          items={[
            'Provide, operate, and improve the FinderB platform',
            'Create and manage user and merchant accounts',
            'Process subscription payments and deliver paid features such as lead access and premium visibility',
            'Verify businesses, prevent fraud, and maintain platform safety',
            'Respond to support requests and communicate service updates',
            'Send transactional messages related to payments, renewals, and account activity',
            'Analyze usage to improve search, recommendations, and product experience',
            'Comply with applicable laws, regulations, and lawful requests',
          ]}
        />
      </LegalSection>

      <LegalSection title="4. Payment Processing">
        <p>
          Online payments for FinderB plans and promotions are made on the FinderB website, not
          inside the Android app. They are facilitated through
          Razorpay Software Private Limited. When a business buys a plan, Razorpay collects and
          processes payment information under its own privacy policy and RBI guidelines. FinderB
          receives only confirmation details such as transaction ID, amount, status, and billing
          metadata needed to activate the plan. We do not store full card numbers, UPI PINs, or
          net-banking passwords.
        </p>
      </LegalSection>

      <LegalSection title="5. Information Sharing">
        <p>
          We do not sell your personal information. We may share information only with trusted
          service providers who help us operate the platform, including payment processors,
          hosting providers, analytics tools, and customer support systems — under appropriate
          confidentiality and data protection obligations.
        </p>
        <p>We may also disclose information when required by law or to protect our rights, users, and platform integrity.</p>
      </LegalSection>

      <LegalSection title="6. Data Retention">
        <p>
          We retain personal information for as long as necessary to provide services, comply with
          legal obligations, resolve disputes, and enforce agreements. Payment and invoice records may
          be retained as required under applicable tax and accounting laws in India.
        </p>
      </LegalSection>

      <LegalSection title="7. Data Security">
        <p>
          We implement reasonable technical and organizational safeguards, including encrypted
          connections (HTTPS), access controls, and secure infrastructure. However, no method of
          transmission or storage is completely secure, and we cannot guarantee absolute security.
        </p>
      </LegalSection>

      <LegalSection title="8. Your Rights">
        <p>Subject to applicable law, you may request to:</p>
        <LegalList
          items={[
            'Access the personal information we hold about you',
            'Correct inaccurate or incomplete information',
            'Delete your account and associated data, where permitted',
            'Withdraw consent for optional communications',
            'Raise a grievance regarding data handling',
          ]}
        />
        <p>
          To delete a FinderB user account, use{' '}
          <a className="underline" href="/account-deletion">
            finderb.com/account-deletion
          </a>{' '}
          or Account → Delete account in the Android app. Google Play users can also reach that URL
          from the store listing.
        </p>
      </LegalSection>

      <LegalSection title="9. FinderB mobile app">
        <p>
          The FinderB Android app (
          <span className="font-medium text-neutral-900">com.finderb.app</span>) uses the same
          accounts and privacy rules as this website. In addition, the app may collect:
        </p>
        <LegalList
          items={[
            'Precise or approximate location, only after you allow it, to show nearby businesses and, for a business being verified, to confirm the person is at the shop',
            'A push-notification token, delivered through Google Firebase Cloud Messaging, so we can send announcements and account alerts. FinderB does not collect the Android advertising ID',
            'Google account name, email, and profile photo if you sign in with Google',
            'Phone number and name if you sign in with Truecaller or WhatsApp',
            'Microphone use only while voice search is running. Speech is turned into search text by the phone. FinderB does not upload or store the audio',
            'Camera photos of a business certificate and a selfie, only when a merchant starts verification. A saved gallery photo is not used for that step',
            'A profile photo, only if you choose one from your gallery',
            'A short promotion video, only if a merchant uploads one for an advertisement',
            'Purchase history when a business buys a plan or promotion on the website. The Android app shows the plan that is already active and does not open a payment screen. Card, UPI, and net-banking details are entered on Razorpay and are not stored by FinderB',
            'Reviews you post, which are shown publicly with your name on the business listing',
          ]}
        />
        <p>
          A Play Console summary is published at{' '}
          <a className="underline" href="/data-safety">
            /data-safety
          </a>
          .
        </p>
      </LegalSection>

      <LegalSection title="10. Cookies">
        <p>
          We use cookies and similar technologies to keep you signed in, remember preferences, and
          understand how the platform is used. You can manage cookies through your browser settings,
          though some features may not function properly if cookies are disabled.
        </p>
      </LegalSection>

      <LegalSection title="11. Grievance Officer">
        <p>
          In accordance with the Information Technology Act, 2000 and applicable rules, the grievance
          officer for {contact.brand} is {contact.grievanceName}:
        </p>
        <LegalContactBox
          email={contact.grievanceEmail}
          note={`We aim to respond to privacy-related grievances ${contact.grievanceResponse}.`}
        />
      </LegalSection>

      <LegalSection title="12. Contact Us">
        <p>For privacy-related questions, contact us at:</p>
        <LegalContactBox email={contact.email} />
      </LegalSection>
    </LegalPageLayout>
  );
}
