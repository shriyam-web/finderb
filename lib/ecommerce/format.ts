export function formatInr(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function discountPercent(mrp: number, price: number): number {
  if (mrp <= 0 || price >= mrp) return 0;
  return Math.round(((mrp - price) / mrp) * 100);
}

export function formatCount(value: number): string {
  if (value >= 100000) return `${(value / 100000).toFixed(1).replace(/\.0$/, '')}L`;
  if (value >= 1000) return `${(value / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  return String(value);
}

export function stockLabel(stock: number): { status: 'in_stock' | 'low_stock' | 'out_of_stock'; label: string } {
  if (stock <= 0) return { status: 'out_of_stock', label: 'Out of stock' };
  if (stock <= 8) return { status: 'low_stock', label: `Only ${stock} left` };
  return { status: 'in_stock', label: 'In stock' };
}

export function deliveryByLabel(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
}
