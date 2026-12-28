'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ProductCard } from '@/components/ecommerce/customer/ProductCard';
import { Price } from '@/components/ecommerce/shared/Price';
import { Rating } from '@/components/ecommerce/shared/Rating';
import { getCategory, getDefaultVariant, getProductBySlug, getSeller, lookupPincode, relatedProducts } from '@/lib/ecommerce/catalog';
import { stockLabel } from '@/lib/ecommerce/format';
import { ecomPath } from '@/lib/ecommerce/paths';
import { useEcommerce } from '@/lib/ecommerce/store';

export function ProductView({ slug }: { slug: string }) {
  const product = getProductBySlug(slug);
  const router = useRouter();
  const { addToCart, toggleWishlist, isWishlisted, markViewed, pincode } = useEcommerce();
  const [variantId, setVariantId] = useState(product ? getDefaultVariant(product).id : '');
  const [qty, setQty] = useState(1);
  const [image, setImage] = useState(0);
  const [pin, setPin] = useState(pincode);
  const [checkedPin, setCheckedPin] = useState(pincode);

  useEffect(() => {
    if (product) markViewed(product.id);
  }, [markViewed, product]);

  const variant = useMemo(() => product?.variants.find((item) => item.id === variantId) ?? (product ? getDefaultVariant(product) : null), [product, variantId]);
  if (!product || !variant) {
    return (
      <div className="fb-wrap py-16">
        <h1 className="fb-display text-2xl">Product not found</h1>
      </div>
    );
  }

  const seller = getSeller(product.sellerId);
  const stock = stockLabel(variant.stock);
  const estimate = lookupPincode(checkedPin);
  const related = relatedProducts(product);

  return (
    <div className="fb-wrap">
      <div className="pt-5 text-[12px] text-[#6d675f]">
        <Link href={ecomPath()}>Store</Link> / <Link href={ecomPath(`/category/${product.categorySlug}`)}>{getCategory(product.categorySlug)?.name || product.categorySlug}</Link> / {product.name}
      </div>
      <div className="fb-pdp">
        <div>
          <div className="fb-gallery-main">
            <Image src={product.images[image] || product.images[0]} alt={product.name} width={1000} height={1000} />
          </div>
          <div className="fb-thumbs">
            {product.images.map((src, index) => (
              <button key={src} type="button" aria-pressed={image === index} onClick={() => setImage(index)}>
                <Image src={src} alt="" width={64} height={64} />
              </button>
            ))}
          </div>
        </div>

        <div className="fb-buybox">
          <div className="fb-brand-line">{product.brand}</div>
          <h1 className="fb-display mt-1 text-[32px] leading-tight text-[#153551]">{product.name}</h1>
          <div className="mt-2">
            <Rating value={product.rating} count={product.reviewCount} pill />
          </div>
          <div className="fb-rating-bars">
            {[5, 4, 3, 2, 1].map((star) => {
              const count = product.reviews.filter((review) => review.rating === star).length;
              const width = product.reviews.length ? Math.round((count / product.reviews.length) * 100) : 0;
              return (
                <div key={star}>
                  <span>{star}★</span>
                  <i>
                    <b style={{ width: `${width}%` }} />
                  </i>
                  <em>{count}</em>
                </div>
              );
            })}
          </div>
          <div className="mt-4">
            <Price mrp={variant.mrp} price={variant.price} size="lg" />
          </div>
          <p className="mt-2 text-sm text-[#1f7a4d]">Inclusive of all taxes · {product.deliveryDays[0]}–{product.deliveryDays[1]} day delivery</p>
          <div className="fb-offer-box">
            <strong>Available offers</strong>
            <span>₹100 off with FBSTORE100 on demo checkout</span>
            <span>Free delivery on orders above ₹499</span>
            <span>{product.ownedByFinderB ? 'Packed by FinderB. Batch trace available.' : 'Sold by a KYC-verified partner.'}</span>
          </div>
          <p className="mt-3 text-sm leading-6 text-[#3f3a34]">{product.description}</p>

          <div className="mt-5">
            <div className="mb-2 text-xs font-semibold uppercase text-[#6d675f]">Choose option</div>
            <div className="flex flex-wrap gap-2">
              {product.variants.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="fb-chip"
                  aria-pressed={item.id === variant.id}
                  onClick={() => setVariantId(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <p className="mt-2 text-sm text-[#6d675f]">
              {stock.label} · SKU {variant.sku}
            </p>
          </div>

          <div className="fb-pdp-actions">
            <div className="fb-qty">
              <button type="button" onClick={() => setQty((value) => Math.max(1, value - 1))}>
                −
              </button>
              <span>{qty}</span>
              <button type="button" onClick={() => setQty((value) => Math.min(variant.stock || 1, value + 1))}>
                +
              </button>
            </div>
            <button type="button" className="fb-btn fb-btn-primary" disabled={variant.stock <= 0} onClick={() => addToCart(product.id, variant.id, qty)}>
              Add to cart
            </button>
            <button
              type="button"
              className="fb-btn fb-btn-amber"
              disabled={variant.stock <= 0}
              onClick={() => {
                addToCart(product.id, variant.id, qty);
                router.push(ecomPath('/checkout'));
              }}
            >
              Buy now
            </button>
            <button type="button" className="fb-btn fb-btn-ghost" onClick={() => toggleWishlist(product.id)}>
              {isWishlisted(product.id) ? 'Saved' : 'Wishlist'}
            </button>
          </div>

          <div className="fb-seller-card">
            <div>
              <div className="text-xs font-semibold text-[#6d675f]">Sold by</div>
              <strong>{seller?.name}</strong>
              <p>
                {seller?.type === 'finderb' ? 'FinderB owned brand' : 'Verified partner'} · {seller?.city} · {seller?.rating} rating
              </p>
            </div>
            <span className={product.ownedByFinderB ? 'fb-chip-owned' : 'fb-chip-partner'}>{product.ownedByFinderB ? 'Owned' : 'Partner'}</span>
          </div>

          <div className="fb-assure">
            <div>
              <strong>Returns</strong>
              <span>{product.returnPolicy}</span>
            </div>
            <div>
              <strong>Payment</strong>
              <span>Razorpay demo or COD on eligible pincodes. No real charge in this preview.</span>
            </div>
          </div>

          <div className="fb-panel mt-5">
            <div className="text-sm font-semibold text-[#153551]">Delivery</div>
            <form
              className="mt-2 flex gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                setCheckedPin(pin);
              }}
            >
              <input className="fb-search flex-1" value={pin} onChange={(e) => setPin(e.target.value)} />
              <button className="fb-btn fb-btn-ghost" type="submit">
                Check
              </button>
            </form>
            {estimate ? (
              <p className="mt-2 text-sm text-[#3f3a34]">
                {estimate.city}: {estimate.eta}. {estimate.cod ? 'COD available in this preview.' : 'Prepaid only for this pincode.'}
              </p>
            ) : (
              <p className="mt-2 text-sm text-[#9a3412]">Enter a 6-digit pincode.</p>
            )}
          </div>
        </div>
      </div>

      <section className="grid gap-4 pb-8 md:grid-cols-2">
        <div className="fb-panel">
          <h2 className="fb-display text-lg">Specifications</h2>
          <dl className="mt-3 grid gap-2 text-sm">
            {product.specs.map((spec) => (
              <div key={spec.label} className="flex justify-between gap-4 border-b border-[#eee8dc] py-2">
                <dt className="text-[#6d675f]">{spec.label}</dt>
                <dd>{spec.value}</dd>
              </div>
            ))}
          </dl>
        </div>
        {product.food ? (
          <div className="fb-panel">
            <h2 className="fb-display text-lg">Food details</h2>
            <p className="mt-2 text-sm leading-6">{product.food.ingredients}</p>
            <p className="mt-2 text-sm text-[#6d675f]">
              Batch {product.food.batch} · Packed {product.food.packedOn} · Best before {product.food.bestBefore}
            </p>
            <p className="text-sm text-[#6d675f]">FSSAI {product.food.fssai}</p>
            <ul className="mt-3 grid gap-1 text-sm">
              {product.food.nutrition.map((row) => (
                <li key={row.label}>
                  {row.label}: {row.value}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </section>

      {product.food?.labReports?.length ? (
        <section className="fb-panel mb-8">
          <h2 className="fb-display text-lg">Batch lab report · demo</h2>
          <p className="mt-1 text-sm text-[#6d675f]">Sample QR verification for FinderB Pure. These reports are demonstration content.</p>
          {product.food.labReports.map((report) => (
            <div key={report.batchId} className="mt-4">
              <div className="text-sm font-semibold">
                {report.batchId} · {report.lab} · {report.testedOn}
              </div>
              <div className="fb-table-wrap mt-2">
                <table className="fb-table">
                  <thead>
                    <tr>
                      <th>Parameter</th>
                      <th>Result</th>
                      <th>Limit</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.parameters.map((row) => (
                      <tr key={row.name}>
                        <td>{row.name}</td>
                        <td>{row.result}</td>
                        <td>{row.limit}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </section>
      ) : null}

      <section className="fb-panel mb-8">
        <h2 className="fb-display text-lg">Customer reviews</h2>
        <div className="mt-3 grid gap-3">
          {product.reviews.map((review) => (
            <article key={review.id} className="border-b border-[#eee8dc] pb-3">
              <div className="text-sm font-semibold">
                {review.title} · {review.rating}/5
              </div>
              <p className="mt-1 text-sm text-[#3f3a34]">{review.body}</p>
              <p className="mt-1 text-xs text-[#6d675f]">
                {review.name}, {review.city}
              </p>
            </article>
          ))}
        </div>
      </section>

      {related.length ? (
        <section className="pb-10">
          <h2 className="fb-display mb-3 text-xl">Related products</h2>
          <div className="fb-grid">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
