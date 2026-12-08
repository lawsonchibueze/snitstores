import React, { useEffect, useState } from 'react';
import { ShieldCheck, Lock, Check, Minus, Activity } from 'lucide-react';
import { apiRequest, formatDateTime } from '../../lib/api';

const MATRIX = [
  { role: 'Super Administrator', dash: 'Full', inv: 'Full', trf: 'Full', pos: 'Full', credit: 'Full', po: 'Full', fin: 'Full', audit: 'Full' },
  { role: 'Business Owner', dash: 'Full', inv: 'Full', trf: 'Approve', pos: 'Override', credit: 'Full', po: 'Approve', fin: 'Full P&L', audit: 'Full' },
  { role: 'General Manager', dash: 'Full', inv: 'Edit', trf: 'Approve', pos: 'Manage', credit: 'Approve', po: 'Approve', fin: 'Outlet View', audit: 'View' },
  { role: 'Accountant', dash: 'Finance', inv: 'Valuation', trf: 'View', pos: 'View', credit: 'Full', po: 'Payments', fin: 'Full P&L', audit: 'View' },
  { role: 'Procurement Officer', dash: 'Stock', inv: 'View', trf: 'View', pos: null, credit: null, po: 'Create PO', fin: 'Payables', audit: null },
  { role: 'Warehouse Manager', dash: 'Stock', inv: 'Full', trf: 'Dispatch/Recv', pos: null, credit: null, po: 'Receive GRN', fin: null, audit: 'Own' },
  { role: 'Storekeeper', dash: 'Stock', inv: 'Count', trf: 'Request/Recv', pos: null, credit: null, po: 'Receive GRN', fin: null, audit: null },
  { role: 'Sales Representative', dash: null, inv: 'Outlet Stock', trf: 'Request', pos: 'Quotes/Sell', credit: 'View', po: null, fin: null, audit: null },
  { role: 'Cashier', dash: null, inv: 'Outlet Only', trf: null, pos: 'Sell Only', credit: 'Limited', po: null, fin: null, audit: null },
  { role: 'Auditor', dash: 'Read-Only', inv: 'Read-Only', trf: 'Read-Only', pos: 'Read-Only', credit: 'Read-Only', po: 'Read-Only', fin: 'Read-Only', audit: 'Full Export' },
];

export default function RolesAudit() {
  const [logs, setLogs] = useState([]);

  useEffect(() => {
    apiRequest('/api/audit').then(setLogs).catch(console.error);
  }, []);

  const renderCell = (val) => {
    if (!val) return <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-slate-100 text-slate-300"><Minus className="w-3.5 h-3.5" /></span>;
    const isStrong = val.includes('Full') || val.includes('Approve');
    return (
      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold ${isStrong ? 'bg-teal-100 text-teal-900' : 'bg-blue-50 text-blue-800'}`}>
        <Check className="w-3 h-3" /> {val}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-teal-600">Zero-Trust Staff Governance</p>
        <h1 className="text-2xl font-extrabold text-[#10253B]">Role-Based Access Control (10 Roles) & Immutable Audit Trail</h1>
        <p className="text-xs text-slate-600 mt-1">
          Use the "Preview As Role" dropdown in the top right header at any time to experience these exact restrictions live.
        </p>
      </div>

      {/* 10-Role Permissions Matrix */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-sm font-extrabold text-[#10253B] flex items-center gap-2">
            <Lock className="w-4 h-4 text-teal-600" /> Ready-Made Roles & Module Access Matrix (+ Unlimited Custom Roles)
          </h2>
        </div>
        <table className="w-full text-left text-xs border-collapse min-w-[900px]">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase text-slate-500">
              <th className="py-3 px-4">Role</th>
              <th className="py-3 px-2 text-center">Dashboard</th>
              <th className="py-3 px-2 text-center">Inventory</th>
              <th className="py-3 px-2 text-center">Transfers</th>
              <th className="py-3 px-2 text-center">POS</th>
              <th className="py-3 px-2 text-center">Credit</th>
              <th className="py-3 px-2 text-center">Purchasing</th>
              <th className="py-3 px-2 text-center">Finance</th>
              <th className="py-3 px-2 text-center">Audit</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {MATRIX.map((r) => (
              <tr key={r.role} className="hover:bg-slate-50/70">
                <td className="py-3 px-4 font-extrabold text-[#10253B]">{r.role}</td>
                <td className="py-3 px-2 text-center">{renderCell(r.dash)}</td>
                <td className="py-3 px-2 text-center">{renderCell(r.inv)}</td>
                <td className="py-3 px-2 text-center">{renderCell(r.trf)}</td>
                <td className="py-3 px-2 text-center">{renderCell(r.pos)}</td>
                <td className="py-3 px-2 text-center">{renderCell(r.credit)}</td>
                <td className="py-3 px-2 text-center">{renderCell(r.po)}</td>
                <td className="py-3 px-2 text-center">{renderCell(r.fin)}</td>
                <td className="py-3 px-2 text-center">{renderCell(r.audit)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Immutable Audit Trail */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-extrabold text-[#10253B] flex items-center gap-2">
              <Activity className="w-4 h-4 text-teal-600" /> Live Immutable Audit Trail ({logs.length} Events)
            </h2>
            <p className="text-[11px] text-slate-500">Every price update, stock adjustment, sale, transfer discrepancy, and quarantine decision is permanently stamped with WHO, OLD value, NEW value, and TIME.</p>
          </div>
          <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
            <ShieldCheck className="w-3.5 h-3.5" /> Deletions Disabled
          </span>
        </div>
        <table className="w-full text-left text-xs border-collapse min-w-[820px]">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase text-slate-500">
              <th className="py-3 px-4">Timestamp</th>
              <th className="py-3 px-4">User & Role</th>
              <th className="py-3 px-4">Action & Ref</th>
              <th className="py-3 px-4">Old Value</th>
              <th className="py-3 px-4">New Value</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {logs.map((l) => (
              <tr key={l.id} className="hover:bg-slate-50">
                <td className="py-3 px-4 text-slate-500 whitespace-nowrap">{formatDateTime(l.created_at)}</td>
                <td className="py-3 px-4">
                  <p className="font-bold text-slate-900">{l.actor_name}</p>
                  <p className="text-[10px] text-slate-500">{l.actor_role}</p>
                </td>
                <td className="py-3 px-4">
                  <span className="px-2 py-0.5 rounded bg-[#10253B] text-white font-mono text-[10px] font-bold">{l.action}</span>
                  <p className="text-[11px] font-semibold text-slate-700 mt-0.5">{l.module} · {l.entity_ref}</p>
                </td>
                <td className="py-3 px-4 text-slate-500">{l.old_value || '—'}</td>
                <td className="py-3 px-4 font-semibold text-teal-900">{l.new_value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
