'use client';

import { FormEvent, useMemo, useState } from 'react';
import Link from 'next/link';
import { getProductById, getSeller, getVariant } from '@/lib/ecommerce/catalog';
import { formatInr } from '@/lib/ecommerce/format';
import { ecomPath } from '@/lib/ecommerce/paths';
import { useEcommerce } from '@/lib/ecommerce/store';
import type { Address, ParentOrder } from '@/lib/ecommerce/types';

export function CheckoutView() {
  const { cart, addresses, addAddress, placeDemoOrder } = useEcommerce();
  const active = cart.filter((item) => !item.savedForLater);
  const [addressId, setAddressId] = useState(addresses.find((item) => item.isDefault)?.id || addresses[0]?.id);
  const [coupon, setCoupon] = useState('');
  const [applied, setApplied] = useState('');
  const [payment, setPayment] = useState<ParentOrder['payment']>('razorpay_demo');
  const [placed, setPlaced] = useState<ParentOrder | null>(null);
  const [showForm, setShowForm] = useState(false);

  const groups = useMemo(() => {
    const map = new Map<string, typeof active>();
    for (const item of active) {
      const product = getProductById(item.productId);
      if (!product) continue;
      const list = map.get(product.sellerId) ?? [];
      list.push(item);
      map.set(product.sellerId, list);
    }
    return map;
  }, [active]);

  const subtotal = active.reduce((sum, item) => {
    const product = getProductById(item.productId);
    if (!product) return sum;
    return sum + getVariant(product, item.variantId).price * item.quantity;
  }, 0);
  const discount = applied === 'FBSTORE100' ? 100 : 0;
  const shipping = subtotal >= 499 || subtotal === 0 ? 0 : 49;
  const total = Math.max(0, subtotal - discount + shipping);

  const onAddAddress = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const address: Address = {
      id: `addr-${Date.now()}`,
      name: String(data.get('name') || ''),
      phone: String(data.get('phone') || ''),
      line1: String(data.get('line1') || ''),
      city: String(data.get('city') || ''),
      state: String(data.get('state') || ''),
      pincode: String(data.get('pincode') || ''),
      type: 'home',
    };
    addAddress(address);
    setAddressId(address.id);
    setShowForm(false);
  };

  if (placed) {
    return (
      <div className="fb-wrap py-12">
        <div className="fb-panel max-w-2xl">
          <div className="text-xs font-semibold uppercase text-[#d4922a]">Demo confirmation</div>
          <h1 className="fb-display mt-2 text-3xl text-[#153551]">Order {placed.id} recorded</h1>
          <p className="mt-2 text-sm leading-6 text-[#3f3a34]">
            This is a simulated checkout. No Razorpay payment was started and no warehouse was notified. The parent order was split into {placed.suborders.length} seller {placed.suborders.length === 1 ? 'suborder' : 'suborders'}.
          </p>
          <ul className="mt-4 grid gap-2 text-sm">
            {placed.suborders.map((sub) => (
              <li key={sub.id} className="rounded-lg border border-[#eee8dc] p-3">
                {sub.id} · {getSeller(sub.sellerId)?.name}
              </li>
            ))}
          </ul>
          <div className="mt-5 flex gap-2">
            <Link href={ecomPath('/orders')} className="fb-btn fb-btn-primary">
              View orders
            </Link>
            <Link href={ecomPath()} className="fb-btn fb-btn-ghost">
              Continue shopping
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!active.length) {
    return (
      <div className="fb-wrap py-16">
        <h1 className="fb-display text-2xl">Nothing to check out</h1>
        <Link href={ecomPath('/cart')} className="fb-link mt-3 inline-block">
          Return to cart
        </Link>
      </div>
    );
  }

  return (
    <div className="fb-wrap py-6">
      <ol className="fb-steps">
        <li className="is-done">Cart</li>
        <li className="is-current">Address</li>
        <li>Payment</li>
      </ol>
      <div className="mt-5 grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="grid gap-4">
          <h1 className="fb-display text-[28px] text-[#153551]">Checkout</h1>
          <section className="fb-panel">
            <h2 className="text-sm font-semibold">Delivery address</h2>
            <div className="mt-3 grid gap-2">
              {addresses.map((address) => (
                <label key={address.id} className={`fb-choice ${addressId === address.id ? 'is-on' : ''}`}>
                  <input type="radio" name="address" checked={addressId === address.id} onChange={() => setAddressId(address.id)} />
                  <span>
                    <strong>{address.name}</strong> · {address.phone}
                    <br />
                    {address.line1}, {address.city} {address.pincode}
                  </span>
                </label>
              ))}
            </div>
            <button type="button" className="fb-btn fb-btn-ghost mt-3" onClick={() => setShowForm((value) => !value)}>
              Add new address
            </button>
            {showForm ? (
              <form className="mt-3 grid gap-2" onSubmit={onAddAddress}>
                <input required name="name" placeholder="Full name" className="fb-search" />
                <input required name="phone" placeholder="Phone" className="fb-search" />
                <input required name="line1" placeholder="Address" className="fb-search" />
                <input required name="city" placeholder="City" className="fb-search" />
                <input required name="state" placeholder="State" className="fb-search" />
                <input required name="pincode" placeholder="Pincode" className="fb-search" />
                <button className="fb-btn fb-btn-primary" type="submit">
                  Save address
                </button>
              </form>
            ) : null}
          </section>

          <section className="fb-panel">
            <h2 className="text-sm font-semibold">Seller-wise summary</h2>
            {Array.from(groups.entries()).map(([sellerId, items]) => (
              <div key={sellerId} className="mt-3 border-t border-[#eee8dc] pt-3 text-sm">
                <strong>{getSeller(sellerId)?.name}</strong>
                {items.map((item) => {
                  const product = getProductById(item.productId)!;
                  const variant = getVariant(product, item.variantId);
                  return (
                    <div key={`${item.productId}-${item.variantId}`} className="mt-1 flex justify-between gap-3">
                      <span>
                        {product.name} × {item.quantity}
                      </span>
                      <span>{formatInr(variant.price * item.quantity)}</span>
                    </div>
                  );
                })}
              </div>
            ))}
          </section>

          <section className="fb-panel">
            <h2 className="text-sm font-semibold">Payment · demo only</h2>
            <div className="mt-3 grid gap-2">
              <label className={`fb-choice ${payment === 'razorpay_demo' ? 'is-on' : ''}`}>
                <input type="radio" checked={payment === 'razorpay_demo'} onChange={() => setPayment('razorpay_demo')} />
                <span>
                  <strong>Razorpay</strong>
                  <br />
                  Visual demo. No transaction is started.
                </span>
              </label>
              <label className={`fb-choice ${payment === 'cod_demo' ? 'is-on' : ''}`}>
                <input type="radio" checked={payment === 'cod_demo'} onChange={() => setPayment('cod_demo')} />
                <span>
                  <strong>Cash on delivery</strong>
                  <br />
                  Available on eligible demo pincodes.
                </span>
              </label>
            </div>
          </section>
        </div>

        <aside className="fb-panel fb-summary h-fit">
          <h2 className="text-sm font-semibold">Price breakdown</h2>
          <div className="mt-3 flex gap-2">
            <input className="fb-search flex-1" value={coupon} onChange={(e) => setCoupon(e.target.value)} placeholder="Coupon FBSTORE100" />
            <button type="button" className="fb-btn fb-btn-ghost" onClick={() => setApplied(coupon.trim().toUpperCase())}>
              Apply
            </button>
          </div>
          {applied === 'FBSTORE100' ? <p className="mt-2 text-xs text-[#1f7a4d]">FBSTORE100 applied. ₹100 off.</p> : null}
          {applied && applied !== 'FBSTORE100' ? <p className="mt-2 text-xs text-[#9a3412]">That demo coupon is not valid.</p> : null}
          <dl className="mt-4 grid gap-2 text-sm">
            <div className="flex justify-between">
              <dt>Subtotal</dt>
              <dd>{formatInr(subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt>Coupon</dt>
              <dd>−{formatInr(discount)}</dd>
            </div>
            <div className="flex justify-between">
              <dt>Shipping</dt>
              <dd>{shipping ? formatInr(shipping) : 'Free'}</dd>
            </div>
            <div className="flex justify-between border-t border-[#eee8dc] pt-2 font-semibold">
              <dt>Final amount</dt>
              <dd>{formatInr(total)}</dd>
            </div>
          </dl>
          <button
            type="button"
            className="fb-btn fb-btn-primary mt-4 w-full"
            onClick={() => {
              const order = placeDemoOrder({ addressId, payment, coupon: applied });
              if (order) setPlaced(order);
            }}
          >
            Place demo order
          </button>
        </aside>
      </div>
    </div>
  );
}
