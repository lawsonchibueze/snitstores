import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  TrendingUp,
  Wallet,
  Package,
  AlertTriangle,
  Truck,
  ArrowUpRight,
  Users,
  Building2,
  ShieldAlert,
  MessageSquare,
  Activity,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useAuth } from '../../context/AuthContext';
import { apiRequest, formatCompactNaira, formatDateTime, formatNaira } from '../../lib/api';

export default function Dashboard() {
  const { user, selectedBusiness } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiRequest(`/api/dashboard?businessId=${selectedBusiness}`)
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [selectedBusiness]);

  if (loading || !data) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 animate-pulse">
        {[1, 2, 3, 4].map((n) => (
          <div key={n} className="h-32 bg-white rounded-2xl border border-slate-200" />
        ))}
      </div>
    );
  }

  const { kpis, cashPosition, outletPerformance, divisionBreakdown, lowStock, pendingAlerts, recentAudit, recentEnquiries } = data;
  const divisionTitle =
    selectedBusiness === '1'
      ? 'Plumbing Materials & Bathroom Equipment'
      : selectedBusiness === '2'
      ? 'GP Tank Business'
      : 'Combined Group View (Plumbing + GP Tanks)';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-teal-600">Live Command Center</p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#10253B] mt-0.5">{divisionTitle}</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          {user.allowedModules.includes('pos') && (
            <Link to="/erp/pos" className="px-4 py-2 rounded-xl snit-gradient text-white text-xs font-bold shadow hover:brightness-105">
              + Open POS Terminal
            </Link>
          )}
          {user.allowedModules.includes('transfers') && (
            <Link to="/erp/transfers" className="px-4 py-2 rounded-xl bg-white border border-slate-300 text-slate-800 text-xs font-bold hover:bg-slate-50">
              Manage Stock Transfers
            </Link>
          )}
        </div>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {user.canSeeCosts ? (
          <>
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-slate-500">Total Sales Revenue</span>
                <div className="p-2 rounded-xl bg-blue-50 text-blue-600"><TrendingUp className="w-4 h-4" /></div>
              </div>
              <p className="text-2xl font-extrabold text-[#10253B] mt-2">{formatNaira(kpis.totalRevenue)}</p>
              <p className="text-xs text-slate-500 mt-1">{kpis.totalOrders} verified invoices · FIFO Costing Active</p>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm border-l-4 border-l-teal-500">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-slate-500">Real FIFO Gross Profit</span>
                <div className="p-2 rounded-xl bg-teal-50 text-teal-700"><Wallet className="w-4 h-4" /></div>
              </div>
              <p className="text-2xl font-extrabold text-teal-800 mt-2">{formatNaira(kpis.grossProfit)}</p>
              <p className="text-xs text-emerald-700 font-semibold mt-1">
                {kpis.grossMarginPct}% Margin · Net after Expenses: {formatCompactNaira(kpis.netProfit)}
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-slate-500">Live Stock Value</span>
                <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600"><Package className="w-4 h-4" /></div>
              </div>
              <p className="text-2xl font-extrabold text-[#10253B] mt-2">{formatCompactNaira(kpis.stockValue)}</p>
              <p className="text-xs text-slate-500 mt-1">
                In-Transit: {kpis.transitUnits} units ({formatCompactNaira(kpis.transitValue)}) · Quarantine: {kpis.quarantineUnits}
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-slate-500">Customer Credit / Payables</span>
                <div className="p-2 rounded-xl bg-amber-50 text-amber-600"><Users className="w-4 h-4" /></div>
              </div>
              <p className="text-2xl font-extrabold text-[#10253B] mt-2">{formatCompactNaira(kpis.receivables)}</p>
              <p className="text-xs text-slate-500 mt-1">
                <span className="text-rose-600 font-semibold">{kpis.overLimitCustomers} over credit limit</span> · Suppliers Owed: {formatCompactNaira(kpis.payables)}
              </p>
            </div>
          </>
        ) : (
          <>
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <span className="text-xs font-bold uppercase text-slate-500">Goods In-Transit</span>
              <p className="text-2xl font-extrabold text-indigo-700 mt-2">{kpis.transitUnits} units</p>
              <p className="text-xs text-slate-500 mt-1">Tracked separately so stock is never double-counted</p>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <span className="text-xs font-bold uppercase text-slate-500">Quarantined Returns</span>
              <p className="text-2xl font-extrabold text-amber-700 mt-2">{kpis.quarantineUnits} units</p>
              <p className="text-xs text-slate-500 mt-1">Awaiting warehouse inspection decision</p>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <span className="text-xs font-bold uppercase text-slate-500">Low Stock Outlets</span>
              <p className="text-2xl font-extrabold text-rose-700 mt-2">{lowStock.length} items</p>
              <p className="text-xs text-slate-500 mt-1">Below reorder threshold</p>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <span className="text-xs font-bold uppercase text-slate-500">Open Transfer Alerts</span>
              <p className="text-2xl font-extrabold text-[#10253B] mt-2">{pendingAlerts.length} active</p>
              <p className="text-xs text-slate-500 mt-1">Financial figures hidden for Warehouse role</p>
            </div>
          </>
        )}
      </div>

      {/* Division Split Cards (Combined View Only + Authorized Roles) */}
      {selectedBusiness === 'all' && user.canSeeCosts && (
        <div className="grid md:grid-cols-2 gap-4">
          {divisionBreakdown.map((div) => (
            <div key={div.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <span className={`text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full ${div.code === 'GPTANK' ? 'bg-teal-100 text-teal-800' : 'bg-blue-100 text-blue-800'}`}>
                  {div.code === 'GPTANK' ? 'Division 02' : 'Division 01'}
                </span>
                <h3 className="text-base font-extrabold text-[#10253B] flex items-center gap-1.5">
                  <Building2 className="w-4 h-4 text-teal-600" /> {div.name}
                </h3>
                <p className="text-xs text-slate-500">Stock Valuation: <strong>{formatCompactNaira(div.stock_value)}</strong></p>
              </div>
              <div className="grid grid-cols-3 gap-4 text-right">
                <div>
                  <p className="text-[10px] uppercase font-bold text-slate-400">Revenue</p>
                  <p className="text-sm font-extrabold text-slate-900">{formatCompactNaira(div.revenue)}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase font-bold text-slate-400">FIFO Profit</p>
                  <p className="text-sm font-extrabold text-teal-700">{formatCompactNaira(div.gross_profit)}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase font-bold text-slate-400">Expenses</p>
                  <p className="text-sm font-extrabold text-rose-600">{formatCompactNaira(div.expenses)}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Charts + Alerts Row */}
      <div className="grid lg:grid-cols-12 gap-6">
        {/* Outlet Performance Bar Chart */}
        {user.canSeeCosts && (
          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-extrabold text-[#10253B]">Outlet Revenue & FIFO Profit Contribution</h2>
                <p className="text-xs text-slate-500">Live comparison across Plaza Showroom, Main Shop, Wholesale, Bags & GP Tanks</p>
              </div>
              <Link to="/erp/finance" className="text-xs font-bold text-teal-700 hover:underline inline-flex items-center gap-1">
                Full P&L <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={outletPerformance} margin={{ top: 8, right: 8, left: 0, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="code" tick={{ fontSize: 11, fill: '#475569' }} />
                  <YAxis tickFormatter={(v) => `₦${(v / 1000000).toFixed(1)}M`} tick={{ fontSize: 11, fill: '#475569' }} />
                  <Tooltip formatter={(val) => formatNaira(val)} />
                  <Bar dataKey="revenue" name="Revenue" fill="#10253B" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="gross_profit" name="FIFO Gross Profit" fill="#00A878" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* Action Alerts: Discrepancies, Pending Approvals, Low Stock */}
        <div className={`${user.canSeeCosts ? 'lg:col-span-5' : 'lg:col-span-12'} bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4`}>
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-[#10253B] flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-rose-600" /> Transfers & Stock Control Alerts
            </h2>
            {user.allowedModules.includes('transfers') && (
              <Link to="/erp/transfers" className="text-xs font-bold text-teal-700 hover:underline">
                Resolve →
              </Link>
            )}
          </div>

          <div className="space-y-2.5">
            {pendingAlerts.map((al) => (
              <div
                key={al.id}
                className={`p-3 rounded-xl border text-xs ${
                  al.status === 'discrepancy'
                    ? 'bg-rose-50 border-rose-200'
                    : al.status === 'dispatched'
                    ? 'bg-indigo-50 border-indigo-200'
                    : 'bg-amber-50 border-amber-200'
                }`}
              >
                <div className="flex items-center justify-between font-bold">
                  <span className="text-slate-900">{al.transfer_no} · {al.product_name}</span>
                  <span
                    className={`uppercase text-[10px] px-2 py-0.5 rounded-full ${
                      al.status === 'discrepancy'
                        ? 'bg-rose-600 text-white'
                        : al.status === 'dispatched'
                        ? 'bg-indigo-600 text-white'
                        : 'bg-amber-500 text-white'
                    }`}
                  >
                    {al.status === 'discrepancy' ? `${al.discrepancy_qty} SHORTAGE` : al.status}
                  </span>
                </div>
                <p className="text-slate-600 mt-1">
                  {al.from_name} → {al.to_name} ({al.status === 'discrepancy' ? `Sent ${al.sent_qty}, Arrived ${al.received_qty}` : `Qty: ${al.requested_qty}`})
                </p>
              </div>
            ))}

            {lowStock.slice(0, 3).map((ls, idx) => (
              <div key={idx} className="p-3 rounded-xl border border-amber-200 bg-amber-50/50 text-xs flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  <div>
                    <p className="font-bold text-slate-900">{ls.name}</p>
                    <p className="text-slate-600">{ls.location_name} — Reorder level: {ls.reorder_level}</p>
                  </div>
                </div>
                <span className="font-extrabold text-amber-800 bg-amber-100 px-2.5 py-1 rounded-lg">
                  {ls.available_qty} left
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Row: Cash & Bank + Website Enquiries + Live Audit */}
      <div className="grid lg:grid-cols-12 gap-6">
        {user.canSeeCosts && (
          <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
            <h3 className="text-sm font-extrabold text-[#10253B] flex items-center gap-2">
              <Wallet className="w-4 h-4 text-teal-600" /> Shared Cash & Bank Position
            </h3>
            <div className="space-y-2.5">
              {cashPosition.map((c) => (
                <div key={c.account_name} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                  <span className="text-xs font-bold text-slate-700">{c.account_name}</span>
                  <span className="text-sm font-extrabold text-[#10253B]">{formatNaira(c.net_balance)}</span>
                </div>
              ))}
              <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-xs font-extrabold">
                <span className="text-slate-500 uppercase">Total Cash & Bank</span>
                <span className="text-base text-teal-700">{formatNaira(kpis.totalCashBank)}</span>
              </div>
            </div>
          </div>
        )}

        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
          <h3 className="text-sm font-extrabold text-[#10253B] flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-blue-600" /> Website Quotation Enquiries
          </h3>
          <div className="space-y-2.5">
            {recentEnquiries.map((eq) => (
              <div key={eq.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900">{eq.name}</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-800">{eq.division}</span>
                </div>
                <p className="text-slate-600 line-clamp-2">{eq.message}</p>
                <p className="text-[10px] text-slate-400">{eq.phone} · {eq.outlet_pref}</p>
              </div>
            ))}
          </div>
        </div>

        <div className={`${user.canSeeCosts ? 'lg:col-span-4' : 'lg:col-span-8'} bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3`}>
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-[#10253B] flex items-center gap-2">
              <Activity className="w-4 h-4 text-teal-600" /> Immutable Audit Activity
            </h3>
            {user.allowedModules.includes('roles') && (
              <Link to="/erp/roles" className="text-xs font-bold text-teal-700 hover:underline">Full Log →</Link>
            )}
          </div>
          <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
            {recentAudit.map((a) => (
              <div key={a.id} className="text-xs p-2.5 rounded-xl bg-slate-50 border border-slate-200/70">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-[#10253B]">{a.action}</span>
                  <span className="text-[10px] text-slate-400">{formatDateTime(a.created_at)}</span>
                </div>
                <p className="text-slate-600 mt-0.5">
                  <strong>{a.actor_name}</strong> · {a.entity_ref}: {a.new_value}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
