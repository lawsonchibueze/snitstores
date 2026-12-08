import React, { useEffect, useState } from 'react';
import { Download, Printer, ShieldCheck, ArrowUpRight, ArrowDownLeft } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { apiRequest, formatDateTime, formatNaira } from '../../lib/api';

export default function FinanceReports() {
  const { selectedBusiness } = useAuth();
  const [data, setData] = useState(null);

  useEffect(() => {
    apiRequest(`/api/finance?businessId=${selectedBusiness}`)
      .then(setData)
      .catch(console.error);
  }, [selectedBusiness]);

  if (!data) return <div className="p-8 text-sm text-slate-500">Loading financial reports...</div>;

  const { pnl, interBusinessTransfers, ledger, outletContribution } = data;

  const combined = pnl.reduce(
    (acc, r) => ({
      revenue: acc.revenue + r.revenue,
      fifo_cogs: acc.fifo_cogs + r.fifo_cogs,
      gross_profit: acc.gross_profit + r.gross_profit,
      operating_expenses: acc.operating_expenses + r.operating_expenses,
      refunds: acc.refunds + r.refunds,
      net_profit: acc.net_profit + r.net_profit,
    }),
    { revenue: 0, fifo_cogs: 0, gross_profit: 0, operating_expenses: 0, refunds: 0, net_profit: 0 }
  );

  const exportCsv = () => {
    const rows = [
      ['Outlet', 'Business', 'Revenue (NGN)', 'FIFO COGS (NGN)', 'Gross Profit (NGN)', 'Expenses (NGN)', 'Net Contribution (NGN)'],
      ...outletContribution.map((o) => [o.name, o.business_name, o.revenue, o.cogs, o.gross_profit, o.expenses, o.net_contribution]),
    ];
    const csv = rows.map((r) => r.map((c) => `"${c}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `snitstores-outlet-contribution-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-teal-600">FIFO Costing & Consolidated Accounting</p>
          <h1 className="text-2xl font-extrabold text-[#10253B]">Finance, Profit & Loss and Outlet Contribution</h1>
        </div>
        <div className="no-print flex gap-2">
          <button onClick={exportCsv} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-slate-300 text-xs font-bold text-slate-800 hover:bg-slate-50 cursor-pointer">
            <Download className="w-4 h-4 text-teal-600" /> Export Excel / CSV
          </button>
          <button onClick={() => window.print()} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#10253B] text-white text-xs font-bold hover:bg-slate-800 cursor-pointer">
            <Printer className="w-4 h-4" /> Print PDF Report
          </button>
        </div>
      </div>

      {/* Inter-Business Elimination Notice (Acceptance Test #14!) */}
      <div className="bg-teal-50 border border-teal-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs text-teal-950">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="w-5 h-5 text-teal-600 shrink-0" />
          <span>
            <strong>Inter-Business Elimination Active:</strong> {interBusinessTransfers.count} internal transfer(s) valued at{' '}
            <strong>{formatNaira(interBusinessTransfers.internal_value)}</strong> between Plumbing & GP Tanks are tracked internally and{' '}
            <strong>strictly excluded from external sales revenue</strong>.
          </span>
        </div>
      </div>

      {/* Profit & Loss Statement by Business Division */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
        <div className="px-5 py-4 border-b border-slate-200">
          <h2 className="text-base font-extrabold text-[#10253B]">Real FIFO Profit & Loss Statement</h2>
        </div>
        <table className="w-full text-left text-xs border-collapse min-w-[720px]">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase text-slate-500">
              <th className="py-3 px-4">Business Division</th>
              <th className="py-3 px-4 text-right">Sales Revenue</th>
              <th className="py-3 px-4 text-right">FIFO Cost of Goods</th>
              <th className="py-3 px-4 text-right">Gross Profit</th>
              <th className="py-3 px-4 text-right">Expenses & Refunds</th>
              <th className="py-3 px-4 text-right">Net Profit</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {pnl.map((row) => (
              <tr key={row.id}>
                <td className="py-3.5 px-4 font-extrabold text-[#10253B]">{row.name}</td>
                <td className="py-3.5 px-4 text-right font-bold">{formatNaira(row.revenue)}</td>
                <td className="py-3.5 px-4 text-right text-slate-600">({formatNaira(row.fifo_cogs)})</td>
                <td className="py-3.5 px-4 text-right font-extrabold text-teal-700">{formatNaira(row.gross_profit)}</td>
                <td className="py-3.5 px-4 text-right text-rose-600">({formatNaira(row.operating_expenses + row.refunds)})</td>
                <td className="py-3.5 px-4 text-right font-extrabold text-sm text-emerald-700">{formatNaira(row.net_profit)}</td>
              </tr>
            ))}
            {pnl.length > 1 && (
              <tr className="bg-[#10253B] text-white font-extrabold">
                <td className="py-3.5 px-4">COMBINED GROUP TOTAL</td>
                <td className="py-3.5 px-4 text-right">{formatNaira(combined.revenue)}</td>
                <td className="py-3.5 px-4 text-right text-slate-300">({formatNaira(combined.fifo_cogs)})</td>
                <td className="py-3.5 px-4 text-right text-teal-300">{formatNaira(combined.gross_profit)}</td>
                <td className="py-3.5 px-4 text-right text-rose-300">({formatNaira(combined.operating_expenses + combined.refunds)})</td>
                <td className="py-3.5 px-4 text-right text-base text-emerald-300">{formatNaira(combined.net_profit)}</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Outlet Contribution Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
        <div className="px-5 py-4 border-b border-slate-200">
          <h2 className="text-base font-extrabold text-[#10253B]">Outlet Contribution Report</h2>
          <p className="text-xs text-slate-500">Exact profitability of Plaza Showroom, Main Shop, Wholesale Branch, Bags Shop & GP Tank Counter</p>
        </div>
        <table className="w-full text-left text-xs border-collapse min-w-[700px]">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase text-slate-500">
              <th className="py-3 px-4">Outlet</th>
              <th className="py-3 px-4 text-right">Revenue</th>
              <th className="py-3 px-4 text-right">FIFO COGS</th>
              <th className="py-3 px-4 text-right">Gross Profit</th>
              <th className="py-3 px-4 text-right">Outlet Expenses</th>
              <th className="py-3 px-4 text-right">Net Contribution</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {outletContribution.map((o) => (
              <tr key={o.id}>
                <td className="py-3 px-4">
                  <p className="font-bold text-slate-900">{o.name}</p>
                  <p className="text-[11px] text-slate-500">{o.code} · {o.business_name}</p>
                </td>
                <td className="py-3 px-4 text-right font-bold">{formatNaira(o.revenue)}</td>
                <td className="py-3 px-4 text-right text-slate-600">{formatNaira(o.cogs)}</td>
                <td className="py-3 px-4 text-right font-bold text-teal-700">{formatNaira(o.gross_profit)}</td>
                <td className="py-3 px-4 text-right text-rose-600">{formatNaira(o.expenses)}</td>
                <td className="py-3 px-4 text-right font-extrabold text-[#10253B]">{formatNaira(o.net_contribution)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Shared Cash & Bank Ledger */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
        <div className="px-5 py-4 border-b border-slate-200">
          <h2 className="text-base font-extrabold text-[#10253B]">Shared Cash & Bank Accounts Ledger (Tagged by Business & Outlet)</h2>
        </div>
        <table className="w-full text-left text-xs border-collapse min-w-[700px]">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase text-slate-500">
              <th className="py-3 px-4">Date</th>
              <th className="py-3 px-4">Account</th>
              <th className="py-3 px-4">Business & Outlet</th>
              <th className="py-3 px-4">Category & Ref</th>
              <th className="py-3 px-4 text-right">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {ledger.slice(0, 20).map((entry) => (
              <tr key={entry.id}>
                <td className="py-2.5 px-4 text-slate-500">{formatDateTime(entry.created_at)}</td>
                <td className="py-2.5 px-4 font-bold text-slate-800">{entry.account_name}</td>
                <td className="py-2.5 px-4 text-slate-600">{entry.business_name} · {entry.location_name}</td>
                <td className="py-2.5 px-4">
                  <span className="font-semibold text-slate-800">{entry.category}</span>
                  <span className="text-slate-400 ml-1.5 font-mono text-[11px]">{entry.reference}</span>
                </td>
                <td className={`py-2.5 px-4 text-right font-extrabold ${entry.entry_type === 'inflow' ? 'text-emerald-700' : 'text-rose-700'}`}>
                  {entry.entry_type === 'inflow' ? (
                    <span className="inline-flex items-center gap-0.5"><ArrowDownLeft className="w-3.5 h-3.5" /> +{formatNaira(entry.amount)}</span>
                  ) : (
                    <span className="inline-flex items-center gap-0.5"><ArrowUpRight className="w-3.5 h-3.5" /> -{formatNaira(entry.amount)}</span>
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
