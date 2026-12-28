'use client';

import { useState } from 'react';
import { adminSettings } from '@/data/ecommerce/ops';

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState(adminSettings);
  const [saved, setSaved] = useState(false);

  return (
    <div>
      <div className="fb-ops-head">
        <div>
          <h1 className="fb-display">Marketplace settings</h1>
          <p>Commission, approvals, COD and returns for owned brands and partner sellers. Preview only.</p>
        </div>
      </div>
      {saved ? <p className="mb-3 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">Demo settings saved in this browser session.</p> : null}
      <div className="grid gap-4 xl:grid-cols-2">
        <section className="fb-panel grid gap-3">
          <h2 className="text-sm font-semibold">Commission</h2>
          <p className="text-sm text-[#6d675f]">Owned brands can use the same rates or a lower in-house rate. Partner sellers follow the category table.</p>
          <label className="text-sm">
            Default seller commission (%)
            <input
              className="fb-search mt-1"
              type="number"
              value={settings.defaultCommission}
              onChange={(e) => setSettings({ ...settings, defaultCommission: Number(e.target.value) })}
            />
          </label>
          {settings.categoryCommission.map((row, index) => (
            <label key={row.category} className="text-sm">
              {row.category} commission (%)
              <input
                className="fb-search mt-1"
                type="number"
                value={row.rate}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    categoryCommission: settings.categoryCommission.map((item, i) => (i === index ? { ...item, rate: Number(e.target.value) } : item)),
                  })
                }
              />
            </label>
          ))}
        </section>
        <div className="grid gap-4">
          <section className="fb-panel grid gap-3">
            <h2 className="text-sm font-semibold">Trust and listing rules</h2>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={settings.productApproval} onChange={(e) => setSettings({ ...settings, productApproval: e.target.checked })} />
              Require product approval before a listing goes live
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={settings.sellerApproval} onChange={(e) => setSettings({ ...settings, sellerApproval: e.target.checked })} />
              Require seller KYC before a partner can sell
            </label>
            <p className="text-sm text-[#6d675f]">FinderB-owned brands skip partner KYC, but their listings still follow catalogue rules.</p>
          </section>
          <section className="fb-panel grid gap-3">
            <h2 className="text-sm font-semibold">Checkout and returns</h2>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={settings.codEnabled} onChange={(e) => setSettings({ ...settings, codEnabled: e.target.checked })} />
              COD available on eligible pincodes
            </label>
            <label className="text-sm">
              Return window (days)
              <input
                className="fb-search mt-1"
                type="number"
                value={settings.returnWindowDays}
                onChange={(e) => setSettings({ ...settings, returnWindowDays: Number(e.target.value) })}
              />
            </label>
            <button type="button" className="fb-btn fb-btn-primary w-fit" onClick={() => setSaved(true)}>
              Save demo settings
            </button>
          </section>
        </div>
      </div>
    </div>
  );
}
