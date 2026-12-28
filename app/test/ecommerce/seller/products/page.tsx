'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { StatusBadge } from '@/components/ecommerce/shared/StatusBadge';
import { getAllProducts, getDefaultVariant, productStock } from '@/lib/ecommerce/catalog';
import { formatInr } from '@/lib/ecommerce/format';
import { ecomPath } from '@/lib/ecommerce/paths';

export default function SellerProductsPage() {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('all');
  const [removed, setRemoved] = useState<string[]>([]);
  const all = getAllProducts().filter((product) => product.sellerId === 'seller-malabar' && !removed.includes(product.id));
  const products = useMemo(() => {
    return all
      .filter((product) => (status === 'all' ? true : product.status === status))
      .filter((product) => product.name.toLowerCase().includes(query.toLowerCase()) || product.brand.toLowerCase().includes(query.toLowerCase()));
  }, [all, query, status]);

  return (
    <div>
      <div className="fb-ops-head">
        <div>
          <h1 className="fb-display">Catalogue</h1>
          <p>Manage Malabar Spice Co. listings, pricing, stock health and approval status.</p>
        </div>
        <Link href={ecomPath('/seller/products/add')} className="fb-btn fb-btn-primary">
          Add product
        </Link>
      </div>
      <div className="fb-ops-kpis">
        <div className="fb-metric">
          <span>Live listings</span>
          <strong>{all.filter((product) => product.status === 'active').length}</strong>
        </div>
        <div className="fb-metric">
          <span>Waiting on admin</span>
          <strong>{all.filter((product) => product.status === 'pending').length}</strong>
        </div>
        <div className="fb-metric">
          <span>Low or out of stock</span>
          <strong>{all.filter((product) => productStock(product) !== 'in_stock').length}</strong>
        </div>
        <div className="fb-metric">
          <span>SKUs on file</span>
          <strong>{all.reduce((sum, product) => sum + product.variants.length, 0)}</strong>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <input className="fb-search min-w-[220px]" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search products or brand" />
        <select className="rounded-lg border border-[#ddd6c8] bg-white px-3 py-2 text-sm" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="all">All statuses</option>
          <option value="active">Active</option>
          <option value="pending">Pending</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>
      <div className="fb-table-wrap mt-4">
        <table className="fb-table">
          <thead>
            <tr>
              <th>Product</th>
              <th>SKU</th>
              <th>Price</th>
              <th>Stock</th>
              <th>Health</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {products.map((product) => {
              const variant = getDefaultVariant(product);
              const stock = product.variants.reduce((sum, item) => sum + item.stock, 0);
              return (
                <tr key={product.id}>
                  <td>
                    <div className="flex items-center gap-2">
                      <Image src={product.images[0]} alt="" width={40} height={40} className="h-10 w-10 rounded object-cover" />
                      <div>
                        <div className="font-medium">{product.name}</div>
                        <div className="text-xs text-[#6d675f]">
                          {product.brand} · {product.variants.length} variants
                        </div>
                      </div>
                    </div>
                  </td>
                  <td>{variant.sku}</td>
                  <td>{formatInr(variant.price)}</td>
                  <td>{stock}</td>
                  <td>
                    <StatusBadge value={productStock(product)} />
                  </td>
                  <td>
                    <StatusBadge value={product.status} />
                  </td>
                  <td>
                    <div className="flex gap-2">
                      <Link href={`${ecomPath('/seller/products/add')}?edit=${product.id}`} className="text-xs font-semibold text-[#215481]">
                        Edit
                      </Link>
                      <button type="button" className="text-xs font-semibold text-[#9f1239]" onClick={() => setRemoved((ids) => [...ids, product.id])}>
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
