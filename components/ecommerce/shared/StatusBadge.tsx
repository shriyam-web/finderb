const tones: Record<string, string> = {
  active: 'bg-emerald-50 text-emerald-800',
  approved: 'bg-emerald-50 text-emerald-800',
  verified: 'bg-emerald-50 text-emerald-800',
  delivered: 'bg-emerald-50 text-emerald-800',
  pending: 'bg-amber-50 text-amber-800',
  placed: 'bg-amber-50 text-amber-800',
  confirmed: 'bg-sky-50 text-sky-800',
  packed: 'bg-sky-50 text-sky-800',
  shipped: 'bg-indigo-50 text-indigo-800',
  out_for_delivery: 'bg-indigo-50 text-indigo-800',
  rejected: 'bg-rose-50 text-rose-800',
  suspended: 'bg-rose-50 text-rose-800',
  cancelled: 'bg-rose-50 text-rose-800',
  return_requested: 'bg-orange-50 text-orange-800',
  draft: 'bg-stone-100 text-stone-700',
  in_stock: 'bg-emerald-50 text-emerald-800',
  low_stock: 'bg-amber-50 text-amber-800',
  out_of_stock: 'bg-rose-50 text-rose-800',
  paid: 'bg-emerald-50 text-emerald-800',
  ready: 'bg-sky-50 text-sky-800',
  hold: 'bg-amber-50 text-amber-800',
};

export function StatusBadge({ value }: { value: string }) {
  return (
    <span className={`inline-flex rounded-md px-2 py-0.5 text-[11px] font-semibold capitalize ${tones[value] || 'bg-stone-100 text-stone-700'}`}>
      {value.replaceAll('_', ' ')}
    </span>
  );
}
