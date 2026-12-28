'use client';

import Image from 'next/image';
import { useState } from 'react';
import { StatusBadge } from '@/components/ecommerce/shared/StatusBadge';
import { adminApprovals } from '@/data/ecommerce/ops';
import { getAllProducts, getDefaultVariant, getSeller } from '@/lib/ecommerce/catalog';
import { formatInr } from '@/lib/ecommerce/format';

export default function AdminApprovalsPage() {
  const pendingProducts = getAllProducts().filter((product) => product.status === 'pending');
  const [sellerState, setSellerState] = useState<Record<string, string>>({});
  const [productState, setProductState] = useState<Record<string, string>>({});
  const [focus, setFocus] = useState(pendingProducts[0]?.id || adminApprovals.sellers[0]?.id);
  const focusedProduct = pendingProducts.find((product) => product.id === focus);
  const focusedSeller = adminApprovals.sellers.find((row) => row.id === focus);

  return (
    <div>
      <div className="fb-ops-head">
        <div>
          <h1 className="fb-display">Approval queue</h1>
          <p>Review new business sellers and every listing before it can appear on the store.</p>
        </div>
      </div>
      <div className="fb-ops-kpis">
        <div className="fb-metric">
          <span>Seller KYC waiting</span>
          <strong>{adminApprovals.sellers.filter((row) => (sellerState[row.id] || 'pending') === 'pending').length}</strong>
        </div>
        <div className="fb-metric">
          <span>Listings waiting</span>
          <strong>{pendingProducts.filter((product) => (productState[product.id] || product.status) === 'pending').length}</strong>
        </div>
        <div className="fb-metric">
          <span>Owned brands in queue</span>
          <strong>{pendingProducts.filter((product) => product.ownedByFinderB && (productState[product.id] || product.status) === 'pending').length}</strong>
        </div>
        <div className="fb-metric">
          <span>Partner listings in queue</span>
          <strong>{pendingProducts.filter((product) => !product.ownedByFinderB && (productState[product.id] || product.status) === 'pending').length}</strong>
        </div>
      </div>

      <div className="fb-review-desk">
        <aside className="fb-panel">
          <h2 className="text-sm font-semibold">Queue</h2>
          <div className="mt-3 grid gap-2">
            {adminApprovals.sellers.map((row) => (
              <button key={row.id} type="button" className={`fb-queue-item ${focus === row.id ? 'is-on' : ''}`} onClick={() => setFocus(row.id)}>
                <strong>{row.name}</strong>
                <span>Seller KYC · {sellerState[row.id] || 'pending'}</span>
              </button>
            ))}
            {pendingProducts.map((product) => (
              <button key={product.id} type="button" className={`fb-queue-item ${focus === product.id ? 'is-on' : ''}`} onClick={() => setFocus(product.id)}>
                <strong>{product.name}</strong>
                <span>
                  {product.ownedByFinderB ? 'Owned listing' : 'Partner listing'} · {productState[product.id] || product.status}
                </span>
              </button>
            ))}
          </div>
        </aside>

        <section className="fb-panel">
          {focusedSeller ? (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="fb-display text-xl">{focusedSeller.name}</h2>
                  <p className="mt-1 text-sm text-[#6d675f]">
                    {focusedSeller.city} · submitted {focusedSeller.submitted}
                  </p>
                  <p className="mt-2 text-sm">{focusedSeller.docs}</p>
                </div>
                <StatusBadge value={sellerState[focusedSeller.id] || 'pending'} />
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <button type="button" className="fb-btn fb-btn-primary" onClick={() => setSellerState((current) => ({ ...current, [focusedSeller.id]: 'verified' }))}>
                  Approve seller
                </button>
                <button type="button" className="fb-btn fb-btn-ghost" onClick={() => setSellerState((current) => ({ ...current, [focusedSeller.id]: 'rejected' }))}>
                  Reject KYC
                </button>
              </div>
            </>
          ) : null}

          {focusedProduct ? (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex gap-3">
                  <Image src={focusedProduct.images[0]} alt="" width={88} height={88} className="h-[88px] w-[88px] rounded-xl object-cover" />
                  <div>
                    <h2 className="fb-display text-xl">{focusedProduct.name}</h2>
                    <p className="mt-1 text-sm text-[#6d675f]">
                      {getSeller(focusedProduct.sellerId)?.name} · {focusedProduct.brand} · {formatInr(getDefaultVariant(focusedProduct).price)}
                    </p>
                    <p className="mt-2 text-sm">{focusedProduct.shortDescription}</p>
                    <span className={`mt-2 inline-flex ${focusedProduct.ownedByFinderB ? 'fb-chip-owned' : 'fb-chip-partner'}`}>
                      {focusedProduct.ownedByFinderB ? 'Owned brand' : 'Partner listing'}
                    </span>
                  </div>
                </div>
                <StatusBadge value={productState[focusedProduct.id] || focusedProduct.status} />
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <button type="button" className="fb-btn fb-btn-primary" onClick={() => setProductState((current) => ({ ...current, [focusedProduct.id]: 'active' }))}>
                  Approve listing
                </button>
                <button type="button" className="fb-btn fb-btn-ghost" onClick={() => setProductState((current) => ({ ...current, [focusedProduct.id]: 'rejected' }))}>
                  Reject listing
                </button>
              </div>
            </>
          ) : null}
        </section>
      </div>
    </div>
  );
}
