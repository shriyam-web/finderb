'use client';

import Image from 'next/image';
import { useMemo, useState } from 'react';
import { StatusBadge } from '@/components/ecommerce/shared/StatusBadge';
import { getAllProducts, getDefaultVariant, getSeller } from '@/lib/ecommerce/catalog';
import { formatInr } from '@/lib/ecommerce/format';
import type { ProductStatus } from '@/lib/ecommerce/types';

export default function AdminProductsPage() {
  const [tab, setTab] = useState<'all' | 'finderb' | 'third' | 'pending' | 'active' | 'rejected'>('all');
  const [query, setQuery] = useState('');
  const [statusMap, setStatusMap] = useState<Record<string, ProductStatus>>({});
  const catalog = getAllProducts().map((product) => ({ ...product, status: statusMap[product.id] ?? product.status }));
  const products = useMemo(() => {
    return catalog
      .filter((product) => {
        if (tab === 'finderb') return product.ownedByFinderB;
        if (tab === 'third') return !product.ownedByFinderB;
        if (tab === 'pending') return product.status === 'pending';
        if (tab === 'active') return product.status === 'active';
        if (tab === 'rejected') return product.status === 'rejected';
        return true;
      })
      .filter((product) => product.name.toLowerCase().includes(query.toLowerCase()) || product.brand.toLowerCase().includes(query.toLowerCase()));
  }, [catalog, query, tab]);

  const setStatus = (id: string, status: ProductStatus) => setStatusMap((current) => ({ ...current, [id]: status }));

  return (
    <div>
      <div className="fb-ops-head">
        <div>
          <h1 className="fb-display">Catalogue control</h1>
          <p>Approve, reject or suspend FinderB-owned listings and every third-party product.</p>
        </div>
      </div>
      <div className="fb-ops-kpis">
        <div className="fb-metric">
          <span>All listings</span>
          <strong>{catalog.length}</strong>
        </div>
        <div className="fb-metric">
          <span>FinderB-owned</span>
          <strong>{catalog.filter((product) => product.ownedByFinderB).length}</strong>
        </div>
        <div className="fb-metric">
          <span>Third-party</span>
          <strong>{catalog.filter((product) => !product.ownedByFinderB).length}</strong>
        </div>
        <div className="fb-metric">
          <span>Pending review</span>
          <strong>{catalog.filter((product) => product.status === 'pending').length}</strong>
        </div>
      </div>
      <div className="fb-tabs">
        {[
          ['all', 'All products'],
          ['finderb', 'FinderB-owned'],
          ['third', 'Third-party'],
          ['pending', 'Pending'],
          ['active', 'Approved'],
          ['rejected', 'Rejected'],
        ].map(([id, label]) => (
          <button key={id} type="button" className="fb-btn fb-btn-ghost" aria-pressed={tab === id} onClick={() => setTab(id as typeof tab)}>
            {label}
          </button>
        ))}
      </div>
      <input className="fb-search mt-3 max-w-md" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search product or brand" />
      <div className="fb-table-wrap mt-4">
        <table className="fb-table">
          <thead>
            <tr>
              <th>Product</th>
              <th>Seller</th>
              <th>Owner</th>
              <th>Price</th>
              <th>Stock</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {products.map((product) => (
              <tr key={product.id}>
                <td>
                  <div className="flex items-center gap-2">
                    <Image src={product.images[0]} alt="" width={40} height={40} className="h-10 w-10 rounded object-cover" />
                    <div>
                      <div className="font-medium">{product.name}</div>
                      <div className="text-xs text-[#6d675f]">{product.brand}</div>
                    </div>
                  </div>
                </td>
                <td>{getSeller(product.sellerId)?.name}</td>
                <td>
                  <span className={product.ownedByFinderB ? 'fb-chip-owned' : 'fb-chip-partner'}>{product.ownedByFinderB ? 'Owned' : 'Partner'}</span>
                </td>
                <td>{formatInr(getDefaultVariant(product).price)}</td>
                <td>{product.variants.reduce((sum, variant) => sum + variant.stock, 0)}</td>
                <td>
                  <StatusBadge value={product.status} />
                </td>
                <td>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" className="text-xs font-semibold text-emerald-700" onClick={() => setStatus(product.id, 'active')}>
                      Approve
                    </button>
                    <button type="button" className="text-xs font-semibold text-rose-700" onClick={() => setStatus(product.id, 'rejected')}>
                      Reject
                    </button>
                    <button type="button" className="text-xs font-semibold text-amber-800" onClick={() => setStatus(product.id, 'suspended')}>
                      Suspend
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
