'use client';

import { useMemo, useState } from 'react';
import { StatusBadge } from '@/components/ecommerce/shared/StatusBadge';
import { demoAddresses, demoCustomer } from '@/data/ecommerce/account';
import { getProductById, getSeller } from '@/lib/ecommerce/catalog';
import { formatInr } from '@/lib/ecommerce/format';
import { useEcommerce } from '@/lib/ecommerce/store';

export default function AdminOrdersPage() {
  const { orders } = useEcommerce();
  const [open, setOpen] = useState<string>();
  const [filter, setFilter] = useState<'all' | 'owned' | 'partner' | 'open'>('all');
  const activeId = open ?? orders[0]?.id;

  const visible = useMemo(() => {
    return orders.filter((order) => {
      if (filter === 'owned') return order.suborders.some((sub) => getSeller(sub.sellerId)?.type === 'finderb');
      if (filter === 'partner') return order.suborders.some((sub) => getSeller(sub.sellerId)?.type === 'third_party');
      if (filter === 'open') return order.suborders.some((sub) => !['delivered', 'cancelled'].includes(sub.status));
      return true;
    });
  }, [filter, orders]);

  const subCount = orders.reduce((sum, order) => sum + order.suborders.length, 0);
  const openCount = orders.flatMap((order) => order.suborders).filter((sub) => !['delivered', 'cancelled'].includes(sub.status)).length;

  return (
    <div>
      <div className="fb-ops-head">
        <div>
          <h1 className="fb-display">Order control</h1>
          <p>Inspect the parent order and every seller-wise suborder, including owned brands and partner sellers.</p>
        </div>
      </div>
      <div className="fb-ops-kpis">
        <div className="fb-metric">
          <span>Parent orders</span>
          <strong>{orders.length}</strong>
        </div>
        <div className="fb-metric">
          <span>Seller suborders</span>
          <strong>{subCount}</strong>
        </div>
        <div className="fb-metric">
          <span>Still open</span>
          <strong>{openCount}</strong>
        </div>
        <div className="fb-metric">
          <span>Preview GMV</span>
          <strong>{formatInr(orders.reduce((sum, order) => sum + order.total, 0))}</strong>
        </div>
      </div>
      <div className="fb-tabs">
        {[
          ['all', 'All orders'],
          ['owned', 'Has owned brand'],
          ['partner', 'Has partner seller'],
          ['open', 'Still open'],
        ].map(([id, label]) => (
          <button key={id} type="button" className="fb-btn fb-btn-ghost" aria-pressed={filter === id} onClick={() => setFilter(id as typeof filter)}>
            {label}
          </button>
        ))}
      </div>
      <div className="mt-4 grid gap-3">
        {visible.map((order) => {
          const address = demoAddresses.find((item) => item.id === order.addressId);
          return (
            <article key={order.id} className="fb-panel">
              <button type="button" className="flex w-full justify-between text-left" onClick={() => setOpen(order.id)}>
                <div>
                  <div className="font-semibold">{order.id}</div>
                  <div className="text-xs text-[#6d675f]">
                    {demoCustomer.name} · {order.paymentStatus.replaceAll('_', ' ')} · {order.suborders.length} seller packs
                  </div>
                </div>
                <div className="text-sm font-semibold">{formatInr(order.total)}</div>
              </button>
              {activeId === order.id ? (
                <div className="mt-3 grid gap-3">
                  <p className="text-sm text-[#6d675f]">
                    Ship to {address ? `${address.line1}, ${address.city} ${address.pincode}` : 'saved address'} · {order.payment === 'cod_demo' ? 'COD demo' : 'Paid demo'}
                    {order.coupon ? ` · coupon ${order.coupon}` : ''}
                  </p>
                  {order.suborders.map((sub) => {
                    const seller = getSeller(sub.sellerId);
                    return (
                      <section key={sub.id} className="rounded-lg border border-[#eee8dc] p-3 text-sm">
                        <div className="flex justify-between gap-2">
                          <div>
                            <strong>{sub.id}</strong>
                            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#6d675f]">
                              <span>{seller?.name}</span>
                              <span className={seller?.type === 'finderb' ? 'fb-chip-owned' : 'fb-chip-partner'}>{seller?.type === 'finderb' ? 'Owned brand' : 'Partner seller'}</span>
                            </div>
                          </div>
                          <StatusBadge value={sub.status} />
                        </div>
                        <ul className="mt-2">
                          {sub.items.map((item) => (
                            <li key={`${item.productId}-${item.variantId}`}>
                              {getProductById(item.productId)?.name} × {item.quantity} · {formatInr(item.price * item.quantity)}
                            </li>
                          ))}
                        </ul>
                        <p className="mt-2 text-xs text-[#6d675f]">Shipping {sub.shipping ? formatInr(sub.shipping) : 'Free'} · Refund status: none (demo)</p>
                      </section>
                    );
                  })}
                </div>
              ) : null}
            </article>
          );
        })}
      </div>
    </div>
  );
}
