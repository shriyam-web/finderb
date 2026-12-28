'use client';

import Image from 'next/image';
import { useMemo, useState } from 'react';
import { StatusBadge } from '@/components/ecommerce/shared/StatusBadge';
import { sellerDashboard } from '@/data/ecommerce/ops';
import { getAllProducts } from '@/lib/ecommerce/catalog';
import { stockLabel } from '@/lib/ecommerce/format';

export default function SellerInventoryPage() {
  const products = getAllProducts().filter((product) => product.sellerId === sellerDashboard.sellerId);
  const [stockMap, setStockMap] = useState<Record<string, number>>({});
  const [filter, setFilter] = useState<'all' | 'low_stock' | 'out_of_stock'>('all');

  const rows = useMemo(() => {
    return products.flatMap((product) =>
      product.variants.map((variant) => {
        const stock = stockMap[variant.id] ?? variant.stock;
        return { product, variant, stock, health: stockLabel(stock) };
      })
    );
  }, [products, stockMap]);

  const visible = rows.filter((row) => (filter === 'all' ? true : row.health.status === filter));

  return (
    <div>
      <div className="fb-ops-head">
        <div>
          <h1 className="fb-display">Inventory</h1>
          <p>Watch every SKU. Low stock is 8 units or fewer. Demo edits stay on this page.</p>
        </div>
      </div>
      <div className="fb-ops-kpis">
        <div className="fb-metric">
          <span>SKUs</span>
          <strong>{rows.length}</strong>
        </div>
        <div className="fb-metric">
          <span>Units on hand</span>
          <strong>{rows.reduce((sum, row) => sum + row.stock, 0)}</strong>
        </div>
        <div className="fb-metric">
          <span>Low stock</span>
          <strong>{rows.filter((row) => row.health.status === 'low_stock').length}</strong>
        </div>
        <div className="fb-metric">
          <span>Out of stock</span>
          <strong>{rows.filter((row) => row.health.status === 'out_of_stock').length}</strong>
        </div>
      </div>
      <div className="fb-tabs mb-4">
        {[
          ['all', 'All SKUs'],
          ['low_stock', 'Low stock'],
          ['out_of_stock', 'Out of stock'],
        ].map(([id, label]) => (
          <button key={id} type="button" className="fb-btn fb-btn-ghost" aria-pressed={filter === id} onClick={() => setFilter(id as typeof filter)}>
            {label}
          </button>
        ))}
      </div>
      <div className="fb-table-wrap">
        <table className="fb-table">
          <thead>
            <tr>
              <th>Product</th>
              <th>SKU</th>
              <th>Variant</th>
              <th>Stock</th>
              <th>Health</th>
              <th>Adjust</th>
            </tr>
          </thead>
          <tbody>
            {visible.map(({ product, variant, stock, health }) => (
              <tr key={variant.id}>
                <td>
                  <div className="flex items-center gap-2">
                    <Image src={product.images[0]} alt="" width={36} height={36} className="h-9 w-9 rounded object-cover" />
                    <span>{product.name}</span>
                  </div>
                </td>
                <td>{variant.sku}</td>
                <td>{variant.label}</td>
                <td>{stock}</td>
                <td>
                  <StatusBadge value={health.status} />
                </td>
                <td>
                  <div className="flex gap-2">
                    <button type="button" className="fb-btn fb-btn-ghost" onClick={() => setStockMap((current) => ({ ...current, [variant.id]: Math.max(0, stock - 1) }))}>
                      −
                    </button>
                    <button type="button" className="fb-btn fb-btn-ghost" onClick={() => setStockMap((current) => ({ ...current, [variant.id]: stock + 1 }))}>
                      +
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
