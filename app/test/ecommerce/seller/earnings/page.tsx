import { StatusBadge } from '@/components/ecommerce/shared/StatusBadge';
import { sellerDashboard, sellerLedger } from '@/data/ecommerce/ops';
import { formatInr } from '@/lib/ecommerce/format';

export default function SellerEarningsPage() {
  const gross = sellerLedger.reduce((sum, row) => sum + row.gross, 0);
  const commission = sellerLedger.reduce((sum, row) => sum + row.commission, 0);
  const deductions = sellerLedger.reduce((sum, row) => sum + row.deductions, 0);
  const net = sellerLedger.reduce((sum, row) => sum + row.net, 0);
  const nextPayout = sellerLedger.find((row) => row.status === 'Pending');

  return (
    <div>
      <div className="fb-ops-head">
        <div>
          <h1 className="fb-display">Earnings and payouts</h1>
          <p>Gross sales, commission, deductions and the next settlement. Demonstration figures only.</p>
        </div>
      </div>
      <div className="fb-split mb-4">
        <article>
          <div className="text-xs font-semibold text-[#6d675f]">Next payout</div>
          <strong className="fb-display mt-2 block text-2xl text-[#153551]">{formatInr(nextPayout?.net ?? sellerDashboard.metrics.pendingSettlements)}</strong>
          <p className="mt-2 text-sm text-[#6d675f]">
            {nextPayout ? `${nextPayout.id} · due ${nextPayout.date}` : 'No open settlement'} · commission is deducted before transfer.
          </p>
        </article>
        <article>
          <div className="text-xs font-semibold text-[#6d675f]">How a payout is built</div>
          <p className="mt-2 text-sm text-[#6d675f]">Gross sales minus marketplace commission and shipping or return deductions. FinderB admin releases the net amount from the settlement desk.</p>
        </article>
      </div>
      <div className="fb-payout-bars mb-4">
        <div>
          <span>Gross</span>
          <strong style={{ width: '100%' }} />
          <em>{formatInr(gross)}</em>
        </div>
        <div>
          <span>Commission</span>
          <strong style={{ width: `${Math.round((commission / Math.max(gross, 1)) * 100)}%` }} />
          <em>{formatInr(commission)}</em>
        </div>
        <div>
          <span>Net</span>
          <strong style={{ width: `${Math.round((net / Math.max(gross, 1)) * 100)}%` }} />
          <em>{formatInr(net)}</em>
        </div>
      </div>
      <div className="fb-ops-kpis">
        {[
          ['Total sales', formatInr(sellerDashboard.metrics.totalSales)],
          ['Gross earnings', formatInr(gross)],
          ['Commission deduction', formatInr(commission)],
          ['Net earnings', formatInr(net)],
        ].map(([label, value]) => (
          <div key={label} className="fb-metric">
            <span>{label}</span>
            <strong>{value}</strong>
          </div>
        ))}
      </div>
      <section className="fb-panel">
        <h2 className="mb-3 text-sm font-semibold">Settlement ledger</h2>
        <div className="fb-table-wrap">
          <table className="fb-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Date</th>
                <th>Gross</th>
                <th>Commission</th>
                <th>Deductions</th>
                <th>Net</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {sellerLedger.map((row) => (
                <tr key={row.id}>
                  <td>{row.id}</td>
                  <td>{row.date}</td>
                  <td>{formatInr(row.gross)}</td>
                  <td>{formatInr(row.commission)}</td>
                  <td>{formatInr(row.deductions)}</td>
                  <td>{formatInr(row.net)}</td>
                  <td>
                    <StatusBadge value={row.status.toLowerCase()} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-[#6d675f]">Other deductions this cycle: {formatInr(deductions)}.</p>
      </section>
    </div>
  );
}
