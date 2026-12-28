'use client';

import Image from 'next/image';
import { useState } from 'react';
import { StatusBadge } from '@/components/ecommerce/shared/StatusBadge';
import { demoAddresses } from '@/data/ecommerce/account';
import { getProductById, getSeller, getVariant } from '@/lib/ecommerce/catalog';
import { formatInr } from '@/lib/ecommerce/format';
import { useEcommerce } from '@/lib/ecommerce/store';

export default function OrdersPage() {
  const { orders, cancelOrder, requestReturn } = useEcommerce();
  const [openId, setOpenId] = useState(orders[0]?.id);

  return (
    <div className="fb-wrap py-6">
      <div className="fb-page-head">
        <div>
          <h1 className="fb-display text-[28px] text-[#153551]">Orders</h1>
          <p>Each parent order can contain seller-wise suborders. Statuses here are demo data.</p>
        </div>
        <span className="fb-save-chip">{orders.length} parent orders</span>
      </div>
      <div className="mt-4 grid gap-3">
        {orders.map((order) => {
          const address = demoAddresses.find((item) => item.id === order.addressId);
          const open = openId === order.id;
          return (
            <article key={order.id} className="fb-panel">
              <button type="button" className="flex w-full items-start justify-between gap-3 text-left" onClick={() => setOpenId(open ? '' : order.id)}>
                <div>
                  <div className="font-semibold text-[#153551]">{order.id}</div>
                  <div className="text-xs text-[#6d675f]">
                    {new Date(order.placedAt).toLocaleString('en-IN')} · {order.suborders.length} seller {order.suborders.length === 1 ? 'shipment' : 'shipments'}
                  </div>
                </div>
                <div className="text-sm font-semibold">{formatInr(order.total)}</div>
              </button>
              {open ? (
                <div className="mt-4 grid gap-4">
                  <p className="text-sm text-[#6d675f]">
                    {address ? `${address.line1}, ${address.city}` : 'Saved address'} · Payment {order.paymentStatus.replace('_', ' ')}
                  </p>
                  {order.suborders.map((sub) => (
                    <section key={sub.id} className="rounded-xl border border-[#eee8dc] p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="text-sm font-semibold">{sub.id}</div>
                          <div className="text-xs text-[#6d675f]">{getSeller(sub.sellerId)?.name}</div>
                        </div>
                        <StatusBadge value={sub.status} />
                      </div>
                      <ul className="mt-3 grid gap-2">
                        {sub.items.map((item) => {
                          const product = getProductById(item.productId);
                          const variant = product ? getVariant(product, item.variantId) : null;
                          return (
                            <li key={`${item.productId}-${item.variantId}`} className="flex items-center gap-3 text-sm">
                              {product ? <Image src={product.images[0]} alt="" width={48} height={48} className="h-12 w-12 rounded-lg object-cover" /> : null}
                              <span>
                                {product?.name} · {variant?.label} × {item.quantity}
                              </span>
                            </li>
                          );
                        })}
                      </ul>
                      <ol className="fb-track mt-4">
                        {sub.tracking.map((step) => (
                          <li key={step.label} className={step.done ? 'is-done' : ''}>
                            <strong>{step.label}</strong>
                            <span>{step.at}</span>
                          </li>
                        ))}
                      </ol>
                      <div className="mt-3 flex gap-2">
                        {sub.status !== 'delivered' && sub.status !== 'cancelled' ? (
                          <button type="button" className="fb-btn fb-btn-ghost" onClick={() => cancelOrder(order.id)}>
                            Cancel order
                          </button>
                        ) : null}
                        {sub.status === 'delivered' ? (
                          <button type="button" className="fb-btn fb-btn-ghost" onClick={() => requestReturn(order.id, sub.id)}>
                            Request return
                          </button>
                        ) : null}
                      </div>
                    </section>
                  ))}
                </div>
              ) : null}
            </article>
          );
        })}
      </div>
    </div>
  );
}
