'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Heart } from 'lucide-react';
import { Price } from '@/components/ecommerce/shared/Price';
import { Rating } from '@/components/ecommerce/shared/Rating';
import { getDefaultVariant, getSeller, productStock } from '@/lib/ecommerce/catalog';
import { deliveryByLabel, discountPercent } from '@/lib/ecommerce/format';
import { ecomPath } from '@/lib/ecommerce/paths';
import { useEcommerce } from '@/lib/ecommerce/store';
import type { EcommerceProduct } from '@/lib/ecommerce/types';

export function ProductCard({ product }: { product: EcommerceProduct }) {
  const { addToCart, toggleWishlist, isWishlisted } = useEcommerce();
  const variant = getDefaultVariant(product);
  const seller = getSeller(product.sellerId);
  const stock = productStock(product);
  const wished = isWishlisted(product.id);
  const off = discountPercent(variant.mrp, variant.price);

  return (
    <article className="fb-card">
      <div className="fb-card-media">
        <Link href={ecomPath(`/product/${product.slug}`)}>
          <Image src={product.images[0]} alt={product.name} width={640} height={680} />
        </Link>
        {off > 0 ? <span className="fb-badge fb-badge-deal">{off}% off</span> : product.ownedByFinderB ? <span className="fb-badge">Owned</span> : <span className="fb-badge">Verified</span>}
        <button
          type="button"
          className="fb-wish"
          aria-label={wished ? 'Remove from wishlist' : 'Save to wishlist'}
          onClick={() => toggleWishlist(product.id)}
        >
          <Heart size={15} className={wished ? 'fill-[#9f1239] text-[#9f1239]' : ''} />
        </button>
      </div>
      <div className="fb-card-body">
        <div className="fb-brand-line">{product.brand}</div>
        <h3>
          <Link href={ecomPath(`/product/${product.slug}`)}>{product.name}</Link>
        </h3>
        <Rating value={product.rating} count={product.reviewCount} pill />
        <Price mrp={variant.mrp} price={variant.price} />
        <div className="fb-meta">
          <span>{product.ownedByFinderB ? 'FinderB assured' : seller?.name}</span>
          <span>Get it by {deliveryByLabel(product.deliveryDays[0])}</span>
        </div>
        <button
          type="button"
          className="fb-btn fb-btn-primary mt-auto"
          disabled={stock === 'out_of_stock'}
          onClick={() => addToCart(product.id, variant.id)}
        >
          {stock === 'out_of_stock' ? 'Out of stock' : 'Add to cart'}
        </button>
      </div>
    </article>
  );
}
