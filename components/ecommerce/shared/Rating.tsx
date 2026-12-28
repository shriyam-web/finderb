import { Star } from 'lucide-react';
import { formatCount } from '@/lib/ecommerce/format';

export function Rating({ value, count, pill = false }: { value: number; count?: number; pill?: boolean }) {
  if (pill) {
    return (
      <span className="fb-rating-pill">
        {value.toFixed(1)}
        <Star size={11} className="fill-white text-white" />
        {typeof count === 'number' ? <em>{formatCount(count)}</em> : null}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 text-[12px] text-[#6d675f]">
      <Star size={13} className="fill-[#d4922a] text-[#d4922a]" />
      <span className="font-semibold text-[#153551]">{value.toFixed(1)}</span>
      {typeof count === 'number' ? <span>({formatCount(count)})</span> : null}
    </span>
  );
}
