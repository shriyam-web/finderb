import { discountPercent, formatInr } from '@/lib/ecommerce/format';

export function Price({ mrp, price, size = 'md' }: { mrp: number; price: number; size?: 'sm' | 'md' | 'lg' }) {
  const off = discountPercent(mrp, price);
  return (
    <div className="fb-price">
      <strong style={{ fontSize: size === 'lg' ? 32 : size === 'sm' ? 15 : 18 }}>{formatInr(price)}</strong>
      {mrp > price ? <s>{formatInr(mrp)}</s> : null}
      {off > 0 ? <span className="fb-off">{off}% off</span> : null}
    </div>
  );
}
