'use client';

import { useMemo, useState } from 'react';
import { StatusBadge } from '@/components/ecommerce/shared/StatusBadge';
import { getAllProducts, getSellers } from '@/lib/ecommerce/catalog';
import { formatInr } from '@/lib/ecommerce/format';
import type { EcommerceSeller } from '@/lib/ecommerce/types';

export default function AdminSellersPage() {
  const [sellers, setSellers] = useState(getSellers());
  const [tab, setTab] = useState<'all' | 'finderb' | 'third' | 'pending'>('all');
  const [open, setOpen] = useState<string | null>(sellers[0]?.id ?? null);
  const visible = useMemo(() => {
    return sellers.filter((seller) => {
      if (tab === 'finderb') return seller.type === 'finderb';
      if (tab === 'third') return seller.type === 'third_party';
      if (tab === 'pending') return seller.accountStatus === 'pending' || seller.kycStatus === 'pending';
      return true;
    });
  }, [sellers, tab]);

  const update = (id: string, patch: Partial<EcommerceSeller>) => {
    setSellers((current) => current.map((seller) => (seller.id === id ? { ...seller, ...patch } : seller)));
  };

  return (
    <div>
      <div className="fb-ops-head">
        <div>
          <h1 className="fb-display">Seller control</h1>
          <p>FinderB-owned brands and other business sellers, with KYC, catalogue size and account status.</p>
        </div>
      </div>
      <div className="fb-ops-kpis">
        <div className="fb-metric">
          <span>Owned brands</span>
          <strong>{sellers.filter((seller) => seller.type === 'finderb').length}</strong>
        </div>
        <div className="fb-metric">
          <span>Partner sellers</span>
          <strong>{sellers.filter((seller) => seller.type === 'third_party').length}</strong>
        </div>
        <div className="fb-metric">
          <span>KYC pending</span>
          <strong>{sellers.filter((seller) => seller.kycStatus === 'pending').length}</strong>
        </div>
        <div className="fb-metric">
          <span>Suspended</span>
          <strong>{sellers.filter((seller) => seller.accountStatus === 'suspended').length}</strong>
        </div>
      </div>
      <div className="fb-tabs">
        {[
          ['all', 'All accounts'],
          ['finderb', 'FinderB-owned'],
          ['third', 'Partner sellers'],
          ['pending', 'Needs review'],
        ].map(([id, label]) => (
          <button key={id} type="button" className="fb-btn fb-btn-ghost" aria-pressed={tab === id} onClick={() => setTab(id as typeof tab)}>
            {label}
          </button>
        ))}
      </div>
      <div className="fb-seller-grid mt-4">
        {visible.map((seller) => (
          <button key={seller.id} type="button" className={`fb-seller-tile ${open === seller.id ? 'is-on' : ''}`} onClick={() => setOpen(seller.id)}>
            <div className="flex items-start justify-between gap-2">
              <strong>{seller.name}</strong>
              <span className={seller.type === 'finderb' ? 'fb-chip-owned' : 'fb-chip-partner'}>{seller.type === 'finderb' ? 'Owned' : 'Partner'}</span>
            </div>
            <p>{seller.businessName}</p>
            <div className="mt-3 flex flex-wrap gap-2 text-xs">
              <StatusBadge value={seller.kycStatus} />
              <StatusBadge value={seller.accountStatus} />
            </div>
            <div className="mt-3 flex justify-between text-sm text-[#6d675f]">
              <span>{getAllProducts().filter((product) => product.sellerId === seller.id).length} listings</span>
              <span>{seller.rating || '—'} rating</span>
            </div>
          </button>
        ))}
      </div>
      {sellers
        .filter((seller) => seller.id === open)
        .map((seller) => (
          <section key={seller.id} className="fb-panel mt-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="fb-display text-lg">{seller.businessName}</h2>
                <p className="mt-2 text-sm">
                  {seller.email} · {seller.phone} · {seller.city}
                </p>
                <p className="text-sm text-[#6d675f]">
                  Joined {seller.joinedOn} · GSTIN {seller.gstin || 'Pending'} · Rating {seller.rating || '—'}
                </p>
              </div>
              <span className={seller.type === 'finderb' ? 'fb-chip-owned' : 'fb-chip-partner'}>{seller.type === 'finderb' ? 'FinderB-owned' : 'Third-party business'}</span>
            </div>
            <p className="mt-2 text-sm">Demo sales snapshot: {formatInr(seller.reviewCount * 120)}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" className="fb-btn fb-btn-primary" onClick={() => update(seller.id, { accountStatus: 'active', kycStatus: 'verified', verified: true })}>
                Approve seller
              </button>
              <button type="button" className="fb-btn fb-btn-ghost" onClick={() => update(seller.id, { accountStatus: 'pending', kycStatus: 'rejected' })}>
                Reject seller
              </button>
              <button type="button" className="fb-btn fb-btn-ghost" onClick={() => update(seller.id, { accountStatus: 'suspended' })}>
                Suspend seller
              </button>
              <button type="button" className="fb-btn fb-btn-ghost" onClick={() => update(seller.id, { accountStatus: 'active' })}>
                Activate seller
              </button>
            </div>
          </section>
        ))}
    </div>
  );
}
