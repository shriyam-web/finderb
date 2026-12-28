'use client';

import Link from 'next/link';
import { ProductCard } from '@/components/ecommerce/customer/ProductCard';
import { getProductById } from '@/lib/ecommerce/catalog';
import { ecomPath } from '@/lib/ecommerce/paths';
import { useEcommerce } from '@/lib/ecommerce/store';

export default function WishlistPage() {
  const { wishlist, toggleWishlist } = useEcommerce();
  const products = wishlist.map(getProductById).filter(Boolean);

  return (
    <div className="fb-wrap py-6">
      <div className="fb-page-head">
        <div>
          <h1 className="fb-display text-[28px] text-[#153551]">Wishlist</h1>
          <p>Saved products stay in this browser until you move them to cart.</p>
        </div>
        <span className="fb-save-chip">{products.length} saved</span>
      </div>
      {!products.length ? (
        <div className="fb-empty mt-4">
          <p>No saved products yet.</p>
          <Link href={ecomPath()} className="fb-btn fb-btn-primary mt-3">
            Browse the store
          </Link>
        </div>
      ) : null}
      <div className="fb-grid mt-4">
        {products.map((product) =>
          product ? (
            <div key={product.id}>
              <ProductCard product={product} />
              <button type="button" className="fb-btn fb-btn-ghost mt-2 w-full" onClick={() => toggleWishlist(product.id)}>
                Remove from wishlist
              </button>
            </div>
          ) : null
        )}
      </div>
    </div>
  );
}
