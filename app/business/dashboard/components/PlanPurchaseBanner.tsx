'use client';

import Link from 'next/link';
import { HiOutlineCreditCard, HiOutlineRocketLaunch } from 'react-icons/hi2';
import MerchantRechargeButton from '@/components/business/MerchantRechargeButton';
import { getPaidPlansLabel } from '@/lib/subscription/merchantSubscription';
import DashboardNoticeCard, {
  noticePrimaryBtn,
  noticeSecondaryBtn,
} from './DashboardNoticeCard';

type PlanPurchaseBannerProps = {
  businessId: string;
  businessName: string;
  fullName?: string;
  email?: string;
  mobile?: string;
};

export default function PlanPurchaseBanner({
  businessId,
  businessName,
  fullName,
  email,
  mobile,
}: PlanPurchaseBannerProps) {
  return (
    <DashboardNoticeCard
      tone="teal"
      icon={<HiOutlineRocketLaunch size={18} />}
      title="Get more customers with a FinderB plan"
      description={
        <>
          You are on the free Starter plan. Upgrade to {getPaidPlansLabel()} to see who enquired
          and call them back.
        </>
      }
      action={
        <>
          <MerchantRechargeButton
            businessId={businessId}
            businessName={businessName}
            fullName={fullName}
            email={email}
            mobile={mobile}
            label="Choose plan"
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
