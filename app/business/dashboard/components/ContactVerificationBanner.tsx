'use client';

import { HiOutlineShieldExclamation } from 'react-icons/hi2';
import DashboardNoticeCard, { noticePrimaryBtn } from './DashboardNoticeCard';

type ContactVerificationBannerProps = {
  emailVerified: boolean;
  mobileVerified: boolean;
  onVerify: () => void;
};

export default function ContactVerificationBanner({
  emailVerified,
  mobileVerified,
  onVerify,
}: ContactVerificationBannerProps) {
  const pending = [!emailVerified && 'email', !mobileVerified && 'mobile number'].filter(
    Boolean,
  ) as string[];
  if (pending.length === 0) return null;

  return (
    <DashboardNoticeCard
      tone="amber"
      icon={<HiOutlineShieldExclamation size={18} />}
      title={`Verify your ${pending.join(' and ')}`}
      description={
        <>
          Unverified listings rank lower and get fewer calls. Confirm with a one-time code — it takes
          under a minute, and you can correct a wrong {pending.length > 1 ? 'detail' : pending[0]}{' '}
          while verifying.
        </>
      }
      action={
        <button type="button" onClick={onVerify} className={noticePrimaryBtn}>
          Verify now
        </button>
      }
    />
  );
}
