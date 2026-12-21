/** Public catalog for Promote your business online. Matches SQL seed / mobile launch packages. */
export type PublicPromotionPackage = {
  id: string;
  name: string;
  durationDays: number;
  coverage: string;
  priceInr: number;
  referenceInr: number;
  discountPercent: number;
  reach: string;
  views: string;
  visits: string;
  popular: boolean;
};

export const PUBLIC_PROMOTION_PACKAGES: PublicPromotionPackage[] = [
  {
    id: 'starter',
    name: 'Starter Boost',
    durationDays: 5,
    coverage: '5–8 KM',
    priceInr: 999,
    referenceInr: 5999,
    discountPercent: 83,
    reach: '6,000–10,000 people',
    views: '10,000+ views',
    visits: '300+ profile visits',
    popular: false,
  },
  {
    id: 'growth',
    name: 'Growth Booster',
    durationDays: 10,
    coverage: '15–20 KM / City',
    priceInr: 1999,
    referenceInr: 9999,
    discountPercent: 80,
    reach: '18,000–28,000 people',
    views: '25,000+ views',
    visits: '1,000+ profile visits',
    popular: true,
  },
  {
    id: 'mega',
    name: 'Mega Booster',
    durationDays: 15,
    coverage: 'District / Regional',
    priceInr: 2999,
    referenceInr: 17999,
    discountPercent: 83,
    reach: '45,000–70,000 people',
    views: '60,000+ views',
    visits: '2,500+ profile visits',
    popular: false,
  },
];
