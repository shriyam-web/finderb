import Link from 'next/link';
import { StoreLogo } from '@/components/ecommerce/shared/StoreLogo';
import { ecomPath } from '@/lib/ecommerce/paths';

export function StoreFooter() {
  return (
    <footer className="fb-footer">
      <div className="fb-wrap fb-footer-grid">
        <div>
          <Link href={ecomPath()} className="fb-brand fb-brand-footer" aria-label="Store home">
            <StoreLogo size={34} />
            <span className="fb-brand-name">Store</span>
          </Link>
          <p className="mt-2 max-w-sm text-sm leading-6">
            FinderB’s marketplace preview. Shop FinderB-owned brands and verified sellers in one cart.
            Checkout, payments and deliveries on this preview are demonstrations only.
          </p>
        </div>
        <div>
          <h3>Shop</h3>
          <div className="grid gap-2 text-sm">
            <Link href={ecomPath('/category/grocery-food')}>Grocery & Food</Link>
            <Link href={ecomPath('/category/electronics')}>Electronics</Link>
            <Link href={ecomPath('/wishlist')}>Wishlist</Link>
            <Link href={ecomPath('/orders')}>Orders</Link>
          </div>
        </div>
        <div>
          <h3>Selling</h3>
          <div className="grid gap-2 text-sm">
            <Link href={ecomPath('/seller')}>Seller portal</Link>
            <Link href={ecomPath('/admin')}>Commerce admin</Link>
            <span>Preview links for stakeholders</span>
          </div>
        </div>
        <div>
          <h3>Help</h3>
          <div className="grid gap-2 text-sm">
            <span>Demo support: store@finderb.demo</span>
            <span>Returns shown as UI only</span>
            <Link href="/">Back to FinderB</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
