'use client';

import Link from 'next/link';
import { Heart, House, ShoppingBag, User } from 'lucide-react';
import { ecomPath } from '@/lib/ecommerce/paths';
import { useEcommerce } from '@/lib/ecommerce/store';

export function StoreMobileBar() {
  const { cartCount } = useEcommerce();
  return (
    <nav className="fb-mobile-bar" aria-label="Store">
      <Link href={ecomPath()}>
        <House size={18} />
        Home
      </Link>
      <Link href={ecomPath('/wishlist')}>
        <Heart size={18} />
        Wishlist
      </Link>
      <Link href={ecomPath('/cart')}>
        <ShoppingBag size={18} />
        Cart{cartCount ? ` (${cartCount})` : ''}
      </Link>
      <Link href={ecomPath('/account')}>
        <User size={18} />
        Account
      </Link>
    </nav>
  );
}
