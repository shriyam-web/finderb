'use client';

import Link from 'next/link';
import { Heart, MapPin, Package, ShoppingBag } from 'lucide-react';
import { demoCustomer } from '@/data/ecommerce/account';
import { ecomPath } from '@/lib/ecommerce/paths';
import { useEcommerce } from '@/lib/ecommerce/store';

export default function AccountPage() {
  const { addresses, orders, wishlist, cartCount } = useEcommerce();
  return (
    <div className="fb-wrap py-6">
      <div className="fb-account-hero">
        <div>
          <div className="fb-kicker">Store account</div>
          <h1 className="fb-display mt-3 text-[32px] text-[#153551]">{demoCustomer.name}</h1>
          <p className="mt-2 text-sm text-[#6d675f]">
            {demoCustomer.email} · {demoCustomer.phone}
          </p>
        </div>
        <div className="fb-account-stats">
          <div>
            <strong>{orders.length}</strong>
            <span>Orders</span>
          </div>
          <div>
            <strong>{wishlist.length}</strong>
            <span>Wishlist</span>
          </div>
          <div>
            <strong>{addresses.length}</strong>
            <span>Addresses</span>
          </div>
        </div>
      </div>
      <div className="fb-account-links mt-4">
        <Link href={ecomPath('/orders')}>
          <Package size={18} />
          <strong>Orders</strong>
          <span>Track parent orders and seller packs</span>
        </Link>
        <Link href={ecomPath('/wishlist')}>
          <Heart size={18} />
          <strong>Wishlist</strong>
          <span>{wishlist.length} saved products</span>
        </Link>
        <Link href={ecomPath('/cart')}>
          <ShoppingBag size={18} />
          <strong>Cart</strong>
          <span>{cartCount} items waiting</span>
        </Link>
        <Link href={ecomPath('/account')}>
          <MapPin size={18} />
          <strong>Addresses</strong>
          <span>{addresses.length} saved places</span>
        </Link>
      </div>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <section className="fb-panel">
          <h2 className="text-sm font-semibold">Saved addresses</h2>
          <div className="mt-3 grid gap-2 text-sm">
            {addresses.map((address) => (
              <div key={address.id} className="rounded-lg border border-[#eee8dc] p-3">
                {address.name} · {address.pincode}
                <div className="text-[#6d675f]">
                  {address.line1}, {address.city}
                </div>
              </div>
            ))}
          </div>
        </section>
        <section className="fb-panel">
          <h2 className="text-sm font-semibold">Order history</h2>
          <p className="mt-2 text-sm">{orders.length} parent orders</p>
          <Link href={ecomPath('/orders')} className="fb-link mt-2 inline-block">
            Open orders
          </Link>
        </section>
      </div>
    </div>
  );
}
