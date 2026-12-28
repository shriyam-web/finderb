'use client';

import { useState } from 'react';
import { StatusBadge } from '@/components/ecommerce/shared/StatusBadge';
import { adminSettlements } from '@/data/ecommerce/ops';
import { formatInr } from '@/lib/ecommerce/format';

export default function AdminSettlementsPage() {
  const [rows, setRows] = useState(adminSettlements);
  const pending = rows.filter((row) => row.status !== 'Paid').reduce((sum, row) => sum + row.amount, 0);

  return (
    <div>
      <div className="fb-ops-head">
        <div>
          <h1 className="fb-display">Settlements</h1>
          <p>Pay FinderB-owned brands and third-party sellers from one payout desk. Demo figures only.</p>
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="fb-metric">
          <span>Open payouts</span>
          <strong>{formatInr(pending)}</strong>
        </div>
        <div className="fb-metric">
          <span>Owned brand payouts</span>
          <strong>{formatInr(rows.filter((row) => row.type === 'Owned brand').reduce((sum, row) => sum + row.amount, 0))}</strong>
        </div>
        <div className="fb-metric">
          <span>Partner seller payouts</span>
          <strong>{formatInr(rows.filter((row) => row.type === 'Third party').reduce((sum, row) => sum + row.amount, 0))}</strong>
        </div>
      </div>
      <div className="fb-payout-bars mt-4">
        {rows.map((row) => (
          <div key={row.id}>
            <span>
              {row.seller} · {row.status}
            </span>
            <strong style={{ width: `${Math.max(12, Math.round((row.amount / Math.max(...rows.map((item) => item.amount))) * 100))}%` }} />
            <em>{formatInr(row.amount)}</em>
          </div>
        ))}
      </div>
      <div className="fb-table-wrap mt-4">
        <table className="fb-table">
          <thead>
            <tr>
              <th>Payout</th>
              <th>Seller</th>
              <th>Type</th>
              <th>Amount</th>
              <th>Due</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td>{row.id}</td>
                <td>{row.seller}</td>
                <td>{row.type}</td>
                <td>{formatInr(row.amount)}</td>
                <td>{row.due}</td>
                <td>
                  <StatusBadge value={row.status.toLowerCase()} />
                </td>
                <td>
                  {row.status !== 'Paid' ? (
                    <button
                      type="button"
                      className="text-xs font-semibold text-[#215481]"
                      onClick={() => setRows((current) => current.map((item) => (item.id === row.id ? { ...item, status: 'Paid' } : item)))}
                    >
                      Mark paid
                    </button>
                  ) : (
                    'Settled'
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
