import { Award, Crown, MapPinned, TrendingUp } from 'lucide-react';
import type { PlanTone } from '@/components/pricing/PricingPlanCard';
import type { PaidPlanId } from '@/lib/pricing/catalog';

const ICON_SIZE = 22;
const ICON_STROKE = 1.75;

export function PricingPlanIcon({
  tone,
  planId,
}: {
  tone: PlanTone;
  planId?: PaidPlanId;
}) {
  if (tone === 'free') {
    return (
      <MapPinned size={ICON_SIZE} strokeWidth={ICON_STROKE} className="text-[#153551]" aria-hidden />
    );
  }

  const onDark = tone === 'annual';
  const color = onDark ? 'text-[#f9b864]' : 'text-[#153551]';

  if (planId === 'priority_plus' || onDark) {
    return <Crown size={ICON_SIZE} strokeWidth={ICON_STROKE} className={color} aria-hidden />;
  }

  if (planId === 'pro') {
    return <Award size={ICON_SIZE} strokeWidth={ICON_STROKE} className={color} aria-hidden />;
  }

  return <TrendingUp size={ICON_SIZE} strokeWidth={ICON_STROKE} className={color} aria-hidden />;
}
