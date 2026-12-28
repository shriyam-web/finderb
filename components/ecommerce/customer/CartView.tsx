'use client';

import Image from 'next/image';
import Link from 'next/link';
import { getProductById, getSeller, getVariant } from '@/lib/ecommerce/catalog';
import { deliveryByLabel, formatInr } from '@/lib/ecommerce/format';
import { ecomPath } from '@/lib/ecommerce/paths';
import { useEcommerce } from '@/lib/ecommerce/store';

export function CartView() {
  const { cart, updateQty, removeFromCart, saveForLater } = useEcommerce();
  const active = cart.filter((item) => !item.savedForLater);
  const saved = cart.filter((item) => item.savedForLater);

  const groups = new Map<string, typeof active>();
  for (const item of active) {
    const product = getProductById(item.productId);
    if (!product) continue;
    const list = groups.get(product.sellerId) ?? [];
    list.push(item);
    groups.set(product.sellerId, list);
  }

  const subtotal = active.reduce((sum, item) => {
    const product = getProductById(item.productId);
    if (!product) return sum;
    return sum + getVariant(product, item.variantId).price * item.quantity;
  }, 0);
  const mrpTotal = active.reduce((sum, item) => {
    const product = getProductById(item.productId);
    if (!product) return sum;
    return sum + getVariant(product, item.variantId).mrp * item.quantity;
  }, 0);
  const shipping = subtotal >= 499 || subtotal === 0 ? 0 : 49;
  const savings = Math.max(0, mrpTotal - subtotal);
  const earliest = active.reduce((min, item) => {
    const product = getProductById(item.productId);
    if (!product) return min;
    return Math.min(min, product.deliveryDays[0]);
  }, 9);

  if (!cart.length) {
    return (
      <div className="fb-wrap py-16">
        <div className="fb-empty">
          <h1 className="fb-display text-3xl text-[#153551]">Your cart is empty</h1>
          <p>Add grocery, care or home picks and they will group by seller here.</p>
          <Link href={ecomPath()} className="fb-btn fb-btn-primary mt-4">
            Continue shopping
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="fb-wrap grid gap-6 py-6 lg:grid-cols-[1fr_340px]">
      <div>
        <div className="fb-page-head">
          <div>
            <h1 className="fb-display text-[34px] text-[#153551]">Cart</h1>
            <p>Items are grouped by seller. One checkout still creates a single parent order.</p>
          </div>
          <span className="fb-save-chip">{active.length} items · save {formatInr(savings)}</span>
        </div>
        {savings > 0 ? <div className="fb-save-banner">You are saving {formatInr(savings)} on this cart against MRP.</div> : null}
        {Array.from(groups.entries()).map(([sellerId, items]) => {
          const seller = getSeller(sellerId);
          return (
            <section key={sellerId} className="fb-panel mt-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="text-sm font-semibold">
                  {seller?.name} · {seller?.type === 'finderb' ? 'FinderB brand' : 'Verified seller'}
                </div>
                <span className={seller?.type === 'finderb' ? 'fb-chip-owned' : 'fb-chip-partner'}>{seller?.type === 'finderb' ? 'Owned' : 'Partner'}</span>
              </div>
              <div className="grid gap-4">
                {items.map((item) => {
                  const product = getProductById(item.productId)!;
                  const variant = getVariant(product, item.variantId);
                  return (
                    <div key={`${item.productId}-${item.variantId}`} className="fb-cart-row">
                      <Image src={product.images[0]} alt={product.name} width={96} height={96} className="h-24 w-24 rounded-xl object-cover" />
                      <div>
                        <Link href={ecomPath(`/product/${product.slug}`)} className="font-medium text-[#153551]">
                          {product.name}
                        </Link>
                        <div className="text-xs text-[#6d675f]">{variant.label}</div>
                        <div className="mt-1 flex flex-wrap items-baseline gap-2">
                          <strong>{formatInr(variant.price)}</strong>
                          {variant.mrp > variant.price ? <s className="text-xs text-[#6d675f]">{formatInr(variant.mrp)}</s> : null}
                        </div>
                        <p className="mt-1 text-xs text-[#1f7a4d]">Delivery by {deliveryByLabel(product.deliveryDays[0])}</p>
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          <div className="fb-qty">
                            <button type="button" onClick={() => updateQty(item.productId, item.variantId, item.quantity - 1)}>
                              −
                            </button>
                            <span>{item.quantity}</span>
                            <button type="button" onClick={() => updateQty(item.productId, item.variantId, item.quantity + 1)}>
                              +
                            </button>
                          </div>
                          <button type="button" className="text-xs font-semibold text-[#215481]" onClick={() => saveForLater(item.productId, item.variantId, true)}>
                            Save for later
                          </button>
                          <button type="button" className="text-xs font-semibold text-[#9f1239]" onClick={() => removeFromCart(item.productId, item.variantId)}>
                            Remove
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}

        {saved.length ? (
          <section className="fb-panel mt-4">
            <h2 className="text-sm font-semibold">Saved for later</h2>
            {saved.map((item) => {
              const product = getProductById(item.productId);
              if (!product) return null;
              return (
                <div key={`${item.productId}-${item.variantId}`} className="mt-3 flex items-center justify-between gap-3 text-sm">
                  <span>{product.name}</span>
                  <button type="button" className="fb-btn fb-btn-ghost" onClick={() => saveForLater(item.productId, item.variantId, false)}>
                    Move to cart
                  </button>
                </div>
              );
            })}
          </section>
        ) : null}
      </div>

      <aside className="fb-panel fb-summary h-fit">
        <h2 className="text-sm font-semibold">Price details</h2>
        <p className="mt-2 text-xs text-[#1f7a4d]">Earliest delivery by {deliveryByLabel(earliest === 9 ? 3 : earliest)}</p>
        <dl className="mt-3 grid gap-2 text-sm">
          <div className="flex justify-between">
            <dt>MRP</dt>
            <dd>{formatInr(mrpTotal)}</dd>
          </div>
          <div className="flex justify-between text-[#1f7a4d]">
            <dt>Discount</dt>
            <dd>−{formatInr(savings)}</dd>
          </div>
          <div className="flex justify-between">
            <dt>Shipping estimate</dt>
            <dd>{shipping ? formatInr(shipping) : 'Free'}</dd>
          </div>
          <div className="flex justify-between border-t border-[#eee8dc] pt-2 font-semibold">
            <dt>Total payable</dt>
            <dd>{formatInr(subtotal + shipping)}</dd>
          </div>
        </dl>
        <p className="mt-3 text-xs text-[#6d675f]">Apply FBSTORE100 on the next step for ₹100 off this demo checkout.</p>
        <Link href={ecomPath('/checkout')} className="fb-btn fb-btn-primary mt-4 w-full">
          Proceed to checkout
        </Link>
      </aside>
    </div>
  );
}
