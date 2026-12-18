'use client';

import { HiOutlineQrCode, HiOutlineStar } from 'react-icons/hi2';
import DashboardNoticeCard, { noticePrimaryBtn } from './DashboardNoticeCard';

export default function ReviewsVisibilityBanner({
  reviewCount,
  onOpenStudio,
}: {
  reviewCount: number;
  onOpenStudio: () => void;
}) {
  const remaining = Math.max(0, 10 - reviewCount);

  return (
    <DashboardNoticeCard
      tone="orange"
      icon={<HiOutlineStar size={18} />}
      title={
        remaining > 0
          ? `${remaining} more review${remaining === 1 ? '' : 's'} for stronger ranking`
          : 'You crossed 10 reviews — keep the momentum'
      }
      description="Share your QR review card with customers after each visit to grow trust and visibility."
      action={
        <button type="button" onClick={onOpenStudio} className={noticePrimaryBtn}>
          <HiOutlineQrCode size={16} />
          QR card
        </button>
      }
    />
  );
}
