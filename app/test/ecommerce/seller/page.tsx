'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { StatusBadge } from '@/components/ecommerce/shared/StatusBadge';
import { sellerDashboard, sellerOrders } from '@/data/ecommerce/ops';
import { getAllProducts, getDefaultVariant, getSeller } from '@/lib/ecommerce/catalog';
import { formatInr } from '@/lib/ecommerce/format';
import { ecomPath } from '@/lib/ecommerce/paths';
import { useEcommerce } from '@/lib/ecommerce/store';

export default function SellerDashboardPage() {
  const { orders } = useEcommerce();
  const seller = getSeller(sellerDashboard.sellerId);
  const products = getAllProducts().filter((product) => product.sellerId === sellerDashboard.sellerId);
  const lowStock = products.filter((product) => product.variants.some((variant) => variant.stock > 0 && variant.stock <= 8));
  const livePending = orders.flatMap((order) => order.suborders.filter((sub) => sub.sellerId === sellerDashboard.sellerId && ['placed', 'confirmed'].includes(sub.status)));
  const m = sellerDashboard.metrics;
  const cards = [
    ['Open orders', String(m.pendingOrders + livePending.length)],
    ['Active listings', String(products.filter((product) => product.status === 'active').length)],
    ['Low stock SKUs', String(lowStock.length)],
    ['Pending payout', formatInr(m.pendingSettlements)],
    ['Week sales', formatInr(m.totalSales)],
    ['Net earnings', formatInr(m.earnings)],
  ];

  return (
    <div>
      <div className="fb-ops-head">
        <div>
          <h1 className="fb-display">{seller?.name} workspace</h1>
          <p>
            {seller?.businessName} · {seller?.city} · KYC {seller?.kycStatus} · rating {seller?.rating}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={ecomPath('/seller/orders')} className="fb-btn fb-btn-primary">
            Fulfil orders
          </Link>
          <Link href={ecomPath('/seller/products/add')} className="fb-btn fb-btn-ghost">
            Add listing
          </Link>
        </div>
      </div>

      <div className="fb-health">
        <article>
          <span className="text-xs text-[#6d675f]">Dispatch SLA</span>
          <strong>Pack within 24 hours</strong>
          <p className="mt-1 text-sm text-[#6d675f]">{m.pendingOrders} orders still inside the demo SLA window.</p>
        </article>
        <article>
          <span className="text-xs text-[#6d675f]">Catalogue health</span>
          <strong>{products.filter((product) => product.status === 'active').length} live · {lowStock.length} low stock</strong>
          <p className="mt-1 text-sm text-[#6d675f]">Coconut oil and 250 g cardamom need a restock before the weekend.</p>
        </article>
        <article>
          <span className="text-xs text-[#6d675f]">Next payout</span>
          <strong>{formatInr(m.pendingSettlements)}</strong>
          <p className="mt-1 text-sm text-[#6d675f]">Admin releases this from the marketplace settlement desk.</p>
        </article>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map(([label, value]) => (
          <div key={label} className="fb-metric">
            <span>{label}</span>
            <strong>{value}</strong>
          </div>
        ))}
      </div>

      <div className="mt-5 grid gap-4 xl:grid-cols-[1.4fr_0.8fr]">
        <section className="fb-panel">
          <h2 className="text-sm font-semibold">Sales this week</h2>
          <div className="mt-3 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={sellerDashboard.salesSeries}>
                <XAxis dataKey="day" />
                <YAxis />
                <Tooltip />
                <Area type="monotone" dataKey="sales" stroke="#215481" fill="#d9e7f3" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>
        <section className="fb-panel">
          <h2 className="text-sm font-semibold">Needs attention</h2>
          <div className="fb-queue mt-3">
            <Link href={ecomPath('/seller/orders')}>
              <span>Orders waiting to pack or dispatch</span>
              <strong>{m.pendingOrders}</strong>
            </Link>
            <Link href={ecomPath('/seller/inventory')}>
              <span>Listings with low stock</span>
              <strong>{lowStock.length}</strong>
            </Link>
            <Link href={ecomPath('/seller/products')}>
              <span>Listings waiting for admin approval</span>
              <strong>{m.pendingApproval}</strong>
            </Link>
          </div>
          <h2 className="mt-5 text-sm font-semibold">Top products</h2>
          <ul className="mt-3 grid gap-2 text-sm">
            {sellerDashboard.productPerformance.map((item) => (
              <li key={item.name} className="flex justify-between gap-3">
                <span>{item.name}</span>
                <span>
                  {item.units} · {formatInr(item.revenue)}
                </span>
              </li>
            ))}
          </ul>
          <h2 className="mt-5 text-sm font-semibold">Live catalogue</h2>
          <ul className="mt-3 grid gap-2">
            {products.map((product) => (
              <li key={product.id} className="flex items-center gap-2 text-sm">
                <Image src={product.images[0]} alt="" width={36} height={36} className="h-9 w-9 rounded object-cover" />
                <span className="flex-1">{product.name}</span>
                <span>{formatInr(getDefaultVariant(product).price)}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="fb-panel mt-4">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-sm font-semibold">Recent suborders</h2>
          <Link href={ecomPath('/seller/orders')} className="fb-link">
            Open order desk
          </Link>
        </div>
        <div className="fb-table-wrap">
          <table className="fb-table">
            <thead>
              <tr>
                <th>Suborder</th>
                <th>Customer</th>
                <th>Item</th>
                <th>Amount</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {sellerOrders.map((order) => (
                <tr key={order.id}>
                  <td>{order.id}</td>
                  <td>
                    {order.customer}
                    <div className="text-xs text-[#6d675f]">{order.city}</div>
                  </td>
                  <td>
                    {order.product} × {order.qty}
                  </td>
                  <td>{formatInr(order.amount)}</td>
                  <td>
                    <StatusBadge value={order.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-[#6d675f]">You only see suborders that belong to this seller. Demo checkout orders appear here after a customer purchase.</p>
      </section>
    </div>
  );
}
