'use client';

import Link from 'next/link';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { StatusBadge } from '@/components/ecommerce/shared/StatusBadge';
import { adminApprovals, adminDashboard, adminSettlements } from '@/data/ecommerce/ops';
import { getAllProducts, getSeller, getSellers } from '@/lib/ecommerce/catalog';
import { formatInr } from '@/lib/ecommerce/format';
import { ecomPath } from '@/lib/ecommerce/paths';
import { useEcommerce } from '@/lib/ecommerce/store';

export default function AdminDashboardPage() {
  const { orders } = useEcommerce();
  const d = adminDashboard;
  const products = getAllProducts();
  const sellers = getSellers();
  const owned = products.filter((product) => product.ownedByFinderB);
  const third = products.filter((product) => !product.ownedByFinderB);
  const pendingSellers = sellers.filter((seller) => seller.accountStatus === 'pending');
  const pendingProducts = products.filter((product) => product.status === 'pending');
  const liveSubs = orders.flatMap((order) => order.suborders.map((sub) => ({ ...sub, parentId: order.id, total: order.total })));
  const openFulfilment = liveSubs.filter((sub) => !['delivered', 'cancelled'].includes(sub.status));
  const returns = liveSubs.filter((sub) => sub.status === 'return_requested');
  const cards = [
    ['Marketplace GMV', formatInr(d.gmv)],
    ['Parent orders', String(d.orders)],
    ['Live preview orders', String(orders.length)],
    ['Commission earned', formatInr(d.commission)],
    ['Owned listings', String(owned.length)],
    ['Third-party listings', String(third.length)],
    ['Active sellers', String(sellers.filter((seller) => seller.accountStatus === 'active').length)],
    ['Payouts on hold', formatInr(adminSettlements.filter((row) => row.status !== 'Paid').reduce((sum, row) => sum + row.amount, 0))],
  ];

  return (
    <div>
      <div className="fb-ops-head">
        <div>
          <h1 className="fb-display">Marketplace control tower</h1>
          <p>One desk for FinderB-owned brands and every third-party seller on the store.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={ecomPath('/admin/approvals')} className="fb-btn fb-btn-primary">
            Open approval queue
          </Link>
          <Link href={ecomPath('/admin/settlements')} className="fb-btn fb-btn-ghost">
            Release payouts
          </Link>
        </div>
      </div>

      <div className="fb-ops-ticker">
        <span>Live preview orders {orders.length}</span>
        <span>Open packs {openFulfilment.length}</span>
        <span>KYC waiting {pendingSellers.length}</span>
        <span>Listings waiting {pendingProducts.length}</span>
        <span>Returns {returns.length}</span>
      </div>

      <div className="fb-health">
        <article>
          <span className="text-xs text-[#6d675f]">Owned brand GMV</span>
          <strong>₹48.2L · FinderB Pure leads</strong>
          <p className="mt-1 text-sm text-[#6d675f]">In-house brands skip partner KYC but still follow catalogue rules.</p>
        </article>
        <article>
          <span className="text-xs text-[#6d675f]">Partner marketplace</span>
          <strong>{sellers.filter((seller) => seller.type === 'third_party').length} businesses on the store</strong>
          <p className="mt-1 text-sm text-[#6d675f]">Approvals, suspensions and payouts for every third-party seller sit here.</p>
        </article>
        <article>
          <span className="text-xs text-[#6d675f]">Risk watch</span>
          <strong>{pendingSellers.length} KYC · {pendingProducts.length} listings · {openFulfilment.length} open packs</strong>
          <p className="mt-1 text-sm text-[#6d675f]">Clear these before featuring products on the customer home.</p>
        </article>
      </div>

      <div className="fb-split mb-4">
        <article>
          <div className="text-xs font-semibold text-[#6d675f]">FinderB-owned brands</div>
          <strong className="fb-display mt-2 block text-2xl text-[#153551]">Pure · Home · Care</strong>
          <p className="mt-2 text-sm text-[#6d675f]">{owned.length} catalogue items packed and listed in-house. Admin can edit, suspend or feature these without a seller KYC step.</p>
        </article>
        <article>
          <div className="text-xs font-semibold text-[#6d675f]">Other business sellers</div>
          <strong className="fb-display mt-2 block text-2xl text-[#153551]">{sellers.filter((seller) => seller.type === 'third_party').length} partner accounts</strong>
          <p className="mt-2 text-sm text-[#6d675f]">
            {pendingSellers.length} seller waiting on KYC · {pendingProducts.length} listings waiting on catalogue approval.
          </p>
        </article>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(([label, value]) => (
          <div key={label} className="fb-metric">
            <span>{label}</span>
            <strong>{value}</strong>
          </div>
        ))}
      </div>

      <div className="mt-5 grid gap-4 xl:grid-cols-[1.2fr_0.8fr]">
        <section className="fb-panel">
          <h2 className="text-sm font-semibold">GMV by month (₹ lakh)</h2>
          <div className="mt-3 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={d.salesSeries}>
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="gmv" fill="#215481" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
        <section className="fb-panel">
          <h2 className="text-sm font-semibold">Work waiting on admin</h2>
          <div className="fb-queue mt-3">
            <Link href={ecomPath('/admin/approvals')}>
              <span>Seller KYC · {adminApprovals.sellers[0]?.name}</span>
              <strong>{pendingSellers.length}</strong>
            </Link>
            <Link href={ecomPath('/admin/approvals')}>
              <span>Product approvals</span>
              <strong>{pendingProducts.length}</strong>
            </Link>
            <Link href={ecomPath('/admin/orders')}>
              <span>Open fulfilment suborders</span>
              <strong>{openFulfilment.length}</strong>
            </Link>
            <Link href={ecomPath('/admin/orders')}>
              <span>Return requests</span>
              <strong>{returns.length}</strong>
            </Link>
            <Link href={ecomPath('/admin/settlements')}>
              <span>Settlements not yet paid</span>
              <strong>{adminSettlements.filter((row) => row.status !== 'Paid').length}</strong>
            </Link>
          </div>
        </section>
      </div>

      <section className="fb-panel mt-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold">Live fulfilment board</h2>
          <Link href={ecomPath('/admin/orders')} className="fb-link">
            Open order control
          </Link>
        </div>
        <div className="fb-board">
          {liveSubs.map((sub) => {
            const seller = getSeller(sub.sellerId);
            return (
              <article key={sub.id}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <strong>{sub.id}</strong>
                  <StatusBadge value={sub.status} />
                </div>
                <div className="flex flex-wrap items-center gap-2 text-sm text-[#6d675f]">
                  <span>Parent {sub.parentId}</span>
                  <span>{seller?.name}</span>
                  <span className={seller?.type === 'finderb' ? 'fb-chip-owned' : 'fb-chip-partner'}>{seller?.type === 'finderb' ? 'Owned brand' : 'Partner seller'}</span>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <section className="fb-panel">
          <h2 className="text-sm font-semibold">Category mix</h2>
          <ul className="mt-3 grid gap-3 text-sm">
            {d.categoryPerformance.map((item) => (
              <li key={item.name}>
                <div className="mb-1 flex justify-between">
                  <span>{item.name}</span>
                  <span>{item.gmv}%</span>
                </div>
                <div className="fb-bar">
                  <span style={{ width: `${item.gmv}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </section>
        <section className="fb-panel">
          <h2 className="text-sm font-semibold">Seller performance</h2>
          <ul className="mt-3 grid gap-2 text-sm">
            {d.sellerPerformance.map((item) => (
              <li key={item.name} className="flex justify-between gap-3">
                <span>{item.name}</span>
                <span>
                  ₹{item.gmv}L · {item.orders} orders
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="fb-panel mt-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold">Recent parent orders</h2>
          <Link href={ecomPath('/admin/orders')} className="fb-link">
            Open order control
          </Link>
        </div>
        <div className="fb-table-wrap">
          <table className="fb-table">
            <thead>
              <tr>
                <th>Parent order</th>
                <th>Seller suborders</th>
                <th>Payment</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id}>
                  <td>{order.id}</td>
                  <td>
                    {order.suborders.map((sub) => (
                      <div key={sub.id} className="mb-1 flex items-center gap-2">
                        <span>{sub.id}</span>
                        <StatusBadge value={sub.status} />
                      </div>
                    ))}
                  </td>
                  <td>{order.paymentStatus.replaceAll('_', ' ')}</td>
                  <td>{formatInr(order.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
