'use client';

import { HiOutlineShieldCheck } from 'react-icons/hi2';
import DashboardNoticeCard, { noticePrimaryBtn } from './DashboardNoticeCard';

type BusinessVerificationBannerProps = {
  onVerify: () => void;
};

/** Reminder for businesses that have not completed identity KYC. */
export default function BusinessVerificationBanner({ onVerify }: BusinessVerificationBannerProps) {
  return (
    <DashboardNoticeCard
      tone="slate"
      icon={<HiOutlineShieldCheck size={18} />}
      title="Verify your business"
      description="Verify your business to build trust and start getting more visibility on FinderB."
      action={
        <button type="button" onClick={onVerify} className={noticePrimaryBtn}>
          Verify now
        </button>
      }
    />
  );
}
