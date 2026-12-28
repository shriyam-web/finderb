'use client';

import Image from 'next/image';
import { useMemo, useState } from 'react';
import { StatusBadge } from '@/components/ecommerce/shared/StatusBadge';
import { sellerDashboard, sellerOrders } from '@/data/ecommerce/ops';
import { demoCustomer } from '@/data/ecommerce/account';
import { getProductById } from '@/lib/ecommerce/catalog';
import { formatInr } from '@/lib/ecommerce/format';
import { useEcommerce } from '@/lib/ecommerce/store';

type SellerOrderRow = {
  id: string;
  parentId: string;
  customer: string;
  city: string;
  product: string;
  productId?: string;
  qty: number;
  amount: number;
  status: string;
  payment: string;
};

const tabs = [
  ['all', 'All'],
  ['placed', 'New'],
  ['confirmed', 'Accepted'],
  ['packed', 'Packed'],
  ['shipped', 'Dispatched'],
  ['cancelled', 'Cancelled'],
] as const;

export default function SellerOrdersPage() {
  const { orders } = useEcommerce();
  const liveRows = useMemo<SellerOrderRow[]>(() => {
    const rows: SellerOrderRow[] = [];
    for (const order of orders) {
      for (const sub of order.suborders) {
        if (sub.sellerId !== sellerDashboard.sellerId) continue;
        const first = sub.items[0];
        const product = first ? getProductById(first.productId) : null;
        rows.push({
          id: sub.id,
          parentId: order.id,
          customer: demoCustomer.name,
          city: 'Bengaluru',
          product: product?.name || 'Seller item',
          productId: product?.id,
          qty: sub.items.reduce((sum, item) => sum + item.quantity, 0),
          amount: sub.items.reduce((sum, item) => sum + item.price * item.quantity, 0),
          status: sub.status,
          payment: order.paymentStatus === 'pending_demo' ? 'COD (demo)' : 'Paid (demo)',
        });
      }
    }
    return rows;
  }, [orders]);

  const seedIds = new Set(liveRows.map((row) => row.id));
  const merged = [...liveRows, ...sellerOrders.filter((row) => !seedIds.has(row.id))];
  const [statusMap, setStatusMap] = useState<Record<string, string>>({});
  const [tab, setTab] = useState<(typeof tabs)[number][0]>('all');
  const [open, setOpen] = useState(merged[0]?.id);
  const rows = merged
    .map((row) => ({ ...row, status: statusMap[row.id] ?? row.status }))
    .filter((row) => (tab === 'all' ? true : row.status === tab));

  const update = (id: string, status: string) => {
    setStatusMap((current) => ({ ...current, [id]: status }));
  };

  const counts = {
    neu: merged.filter((row) => (statusMap[row.id] ?? row.status) === 'placed').length,
    pack: merged.filter((row) => ['confirmed', 'packed'].includes(statusMap[row.id] ?? row.status)).length,
    ship: merged.filter((row) => (statusMap[row.id] ?? row.status) === 'shipped').length,
  };

  return (
    <div>
      <div className="fb-ops-head">
        <div>
          <h1 className="fb-display">Order desk</h1>
          <p>Accept, pack and dispatch only the suborders that belong to this seller.</p>
        </div>
      </div>
      <div className="fb-ops-kpis">
        <div className="fb-metric">
          <span>New to accept</span>
          <strong>{counts.neu}</strong>
        </div>
        <div className="fb-metric">
          <span>To pack</span>
          <strong>{counts.pack}</strong>
        </div>
        <div className="fb-metric">
          <span>In transit</span>
          <strong>{counts.ship}</strong>
        </div>
        <div className="fb-metric">
          <span>On this desk</span>
          <strong>{merged.length}</strong>
        </div>
      </div>
      <div className="fb-tabs">
        {tabs.map(([id, label]) => (
          <button key={id} type="button" className="fb-btn fb-btn-ghost" aria-pressed={tab === id} onClick={() => setTab(id)}>
            {label}
          </button>
        ))}
      </div>
      <div className="mt-4 grid gap-3">
        {rows.map((order) => {
          const product = order.productId ? getProductById(order.productId) : null;
          return (
            <article key={order.id} className="fb-panel">
              <button type="button" className="flex w-full items-center justify-between gap-3 text-left" onClick={() => setOpen(order.id)}>
                <div className="flex items-center gap-3">
                  {product ? <Image src={product.images[0]} alt="" width={52} height={52} className="h-[52px] w-[52px] rounded-lg object-cover" /> : null}
                  <div>
                    <div className="font-semibold">{order.id}</div>
                    <div className="text-xs text-[#6d675f]">
                      Parent {order.parentId} · {order.customer}, {order.city}
                    </div>
                  </div>
                </div>
                <StatusBadge value={order.status} />
              </button>
              {open === order.id ? (
                <div className="mt-3 text-sm">
                  <p>
                    {order.product} × {order.qty}
                  </p>
                  <p className="mt-1">
                    {formatInr(order.amount)} · {order.payment}
                  </p>
                  <p className="mt-1 text-xs text-[#6d675f]">Pack within 24 hours of accept. Demo actions stay on this page.</p>
                  <ol className="fb-sla mt-3">
                    <li className={['placed', 'confirmed', 'packed', 'shipped'].includes(order.status) ? 'is-done' : ''}>New</li>
                    <li className={['confirmed', 'packed', 'shipped'].includes(order.status) ? 'is-done' : ''}>Accepted</li>
                    <li className={['packed', 'shipped'].includes(order.status) ? 'is-done' : ''}>Packed</li>
                    <li className={order.status === 'shipped' ? 'is-done' : ''}>Dispatched</li>
                  </ol>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button type="button" className="fb-btn fb-btn-primary" onClick={() => update(order.id, 'confirmed')}>
                      Accept
                    </button>
                    <button type="button" className="fb-btn fb-btn-ghost" onClick={() => update(order.id, 'cancelled')}>
                      Reject
                    </button>
                    <button type="button" className="fb-btn fb-btn-ghost" onClick={() => update(order.id, 'packed')}>
                      Mark packed
                    </button>
                    <button type="button" className="fb-btn fb-btn-ghost" onClick={() => update(order.id, 'shipped')}>
                      Mark dispatched
                    </button>
                  </div>
                </div>
              ) : null}
            </article>
          );
        })}
        {rows.length === 0 ? <p className="text-sm text-[#6d675f]">No suborders in this filter.</p> : null}
      </div>
    </div>
  );
}
