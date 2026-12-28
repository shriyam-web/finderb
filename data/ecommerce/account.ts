import type { Address, ParentOrder } from '@/lib/ecommerce/types';

export const demoCustomer = {
  name: 'Aisha Rahman',
  email: 'aisha.rahman@finderb.demo',
  phone: '9876543210',
  city: 'Bengaluru',
};

export const demoAddresses: Address[] = [
  {
    id: 'addr-home',
    name: 'Aisha Rahman',
    phone: '9876543210',
    line1: '14, 3rd Cross, Indiranagar',
    line2: 'Near 100 Feet Road',
    city: 'Bengaluru',
    state: 'Karnataka',
    pincode: '560038',
    type: 'home',
    isDefault: true,
  },
  {
    id: 'addr-work',
    name: 'Aisha Rahman',
    phone: '9876543210',
    line1: 'FinderB Studio, 8th Floor, Prestige Tech Park',
    city: 'Bengaluru',
    state: 'Karnataka',
    pincode: '560103',
    type: 'work',
  },
];

export const seedOrders: ParentOrder[] = [
  {
    id: 'FB-241228-1842',
    placedAt: '2026-12-28T11:20:00+05:30',
    addressId: 'addr-home',
    payment: 'razorpay_demo',
    paymentStatus: 'paid_demo',
    coupon: 'FBSTORE100',
    subtotal: 3187,
    discount: 100,
    shipping: 0,
    total: 3087,
    suborders: [
      {
        id: 'FB-241228-1842-A',
        sellerId: 'seller-finderb-pure',
        status: 'out_for_delivery',
        shipping: 0,
        items: [
          { productId: 'p-atta', variantId: 'atta-5', quantity: 1, price: 289 },
          { productId: 'p-ghee', variantId: 'ghee-500', quantity: 1, price: 1099 },
        ],
        tracking: [
          { label: 'Order placed', at: '28 Dec, 11:20', done: true },
          { label: 'Packed at FinderB Pure, Bengaluru', at: '28 Dec, 16:05', done: true },
          { label: 'Shipped', at: '29 Dec, 08:10', done: true },
          { label: 'Out for delivery', at: '29 Dec, 09:40', done: true },
          { label: 'Delivered', at: '', done: false },
        ],
      },
      {
        id: 'FB-241228-1842-B',
        sellerId: 'seller-urbankart',
        status: 'shipped',
        shipping: 0,
        items: [{ productId: 'p-buds', variantId: 'buds-black', quantity: 1, price: 1799 }],
        tracking: [
          { label: 'Order placed', at: '28 Dec, 11:20', done: true },
          { label: 'Seller confirmed', at: '28 Dec, 13:02', done: true },
          { label: 'Shipped from Noida', at: '29 Dec, 07:15', done: true },
          { label: 'Out for delivery', at: '', done: false },
          { label: 'Delivered', at: '', done: false },
        ],
      },
    ],
  },
  {
    id: 'FB-241214-0904',
    placedAt: '2026-12-14T18:42:00+05:30',
    addressId: 'addr-work',
    payment: 'cod_demo',
    paymentStatus: 'paid_demo',
    subtotal: 1499,
    discount: 0,
    shipping: 49,
    total: 1548,
    suborders: [
      {
        id: 'FB-241214-0904-A',
        sellerId: 'seller-loom',
        status: 'delivered',
        shipping: 49,
        items: [{ productId: 'p-kurta', variantId: 'kurta-l-indigo', quantity: 1, price: 1499 }],
        tracking: [
          { label: 'Order placed', at: '14 Dec, 18:42', done: true },
          { label: 'Seller confirmed', at: '15 Dec, 10:11', done: true },
          { label: 'Shipped from Jaipur', at: '16 Dec, 09:00', done: true },
          { label: 'Delivered', at: '19 Dec, 14:26', done: true },
        ],
      },
    ],
  },
];

export const pincodeDirectory: Record<string, { city: string; eta: string; cod: boolean }> = {
  '560038': { city: 'Bengaluru', eta: 'Tomorrow, by 9 pm', cod: true },
  '560001': { city: 'Bengaluru', eta: 'Tomorrow, by 9 pm', cod: true },
  '110001': { city: 'New Delhi', eta: '2 days', cod: true },
  '400001': { city: 'Mumbai', eta: '2 days', cod: true },
  '600001': { city: 'Chennai', eta: '3 days', cod: false },
  '700001': { city: 'Kolkata', eta: '3 days', cod: true },
  '500001': { city: 'Hyderabad', eta: '2 days', cod: true },
  '411001': { city: 'Pune', eta: 'Tomorrow, by 9 pm', cod: true },
};
