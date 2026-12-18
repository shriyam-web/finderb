'use client';

import Link from 'next/link';
import { HiOutlineClock, HiOutlineCreditCard, HiOutlineExclamationTriangle } from 'react-icons/hi2';
import MerchantRechargeButton from '@/components/business/MerchantRechargeButton';
import { formatIstLongDate } from '@/lib/formatDateTime';
import type { MerchantSubscriptionStatus } from '@/lib/subscription/merchantSubscription';
import DashboardNoticeCard, {
  noticePrimaryBtn,
  noticeSecondaryBtn,
} from './DashboardNoticeCard';

type SubscriptionExpiryBannerProps = {
  businessId: string;
  businessName: string;
  fullName?: string;
  email?: string;
  mobile?: string;
  subscription: MerchantSubscriptionStatus;
  onOpenSubscription?: () => void;
};

export default function SubscriptionExpiryBanner({
  businessId,
  businessName,
  fullName,
  email,
  mobile,
  subscription,
}: SubscriptionExpiryBannerProps) {
  if (subscription.alertLevel === 'none') return null;

  const isExpired = subscription.alertLevel === 'expired';
  const isUrgent = subscription.alertLevel === 'urgent';

  const title = isExpired
    ? `Your ${subscription.lastPlanName ?? subscription.planName} plan has expired`
    : isUrgent
      ? `Only ${subscription.daysRemaining} day${subscription.daysRemaining === 1 ? '' : 's'} left on your plan`
      : `Your plan expires in ${subscription.daysRemaining} days`;

  const description = isExpired
    ? 'Renew your plan to see who enquired and get lead alerts again.'
    : `Renew before ${formatIstLongDate(subscription.expiresAt)} to avoid interruption.`;

  const tone = isExpired ? 'rose' : isUrgent ? 'orange' : 'amber';

  return (
    <DashboardNoticeCard
      tone={tone}
      icon={
        isExpired ? (
          <HiOutlineExclamationTriangle size={18} />
        ) : (
          <HiOutlineClock size={18} />
        )
      }
      title={title}
      description={description}
      action={
        <>
          <MerchantRechargeButton
            businessId={businessId}
            businessName={businessName}
            fullName={fullName}
            email={email}
            mobile={mobile}
            label="Renew plan"
            className={noticePrimaryBtn}
          />
          <Link href="/pricing" className={noticeSecondaryBtn}>
            <HiOutlineCreditCard size={16} />
            Compare plans
          </Link>
        </>
      }
    />
  );
}
