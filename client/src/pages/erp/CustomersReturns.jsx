import React, { useEffect, useState } from 'react';
import {
  Users,
  RotateCcw,
  AlertTriangle,
  CheckCircle2,
  Plus,
  ShieldAlert,
  Banknote,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { apiRequest, formatDateTime, formatNaira } from '../../lib/api';

export default function CustomersReturns() {
  const { user, selectedBusiness } = useAuth();
  const [tab, setTab] = useState('customers');
  const [customers, setCustomers] = useState([]);
  const [payments, setPayments] = useState([]);
  const [returns, setReturns] = useState([]);
  const [sales, setSales] = useState([]);
  const [toast, setToast] = useState('');

  const [payModal, setPayModal] = useState(null);
  const [payForm, setPayForm] = useState({ amount: '', payment_method: 'Zenith Bank Corporate', reference: '' });

  const [returnModal, setReturnModal] = useState(false);
  const [retForm, setRetForm] = useState({ sale_id: '', product_id: '', qty: '1', deduction_amount: '15000', refund_method: 'Cash Drawer', reason: '' });

  const loadData = async () => {
    const [custRes, retRes, salesRes] = await Promise.all([
      apiRequest(`/api/customers?businessId=${selectedBusiness}`),
      apiRequest(`/api/returns?businessId=${selectedBusiness}`),
      apiRequest(`/api/sales?businessId=${selectedBusiness}`),
    ]);
    setCustomers(custRes.customers || []);
    setPayments(custRes.payments || []);
    setReturns(retRes || []);
    setSales(salesRes || []);
  };

  useEffect(() => {
    loadData().catch(console.error);
  }, [selectedBusiness]);

  const notify = (m) => {
    setToast(m);
    setTimeout(() => setToast(''), 4000);
  };

  const handlePayInstalment = async (e) => {
    e.preventDefault();
    try {
      await apiRequest(`/api/customers/${payModal.id}/payment`, { method: 'POST', body: payForm, actor: user });
      setPayModal(null);
      await loadData();
      notify('Customer instalment recorded! Balance reduced and Cash/Bank ledger updated.');
    } catch (err) {
      alert(err.message);
    }
  };

  const handleCreateReturn = async (e) => {
    e.preventDefault();
    try {
      const res = await apiRequest('/api/returns', { method: 'POST', body: retForm, actor: user });
      setReturnModal(false);
      await loadData();
      notify(`Return ${res.return_no} processed! Net refund ${formatNaira(res.net_refund)} — Item placed into QUARANTINE awaiting manager inspection.`);
    } catch (err) {
      alert(err.message);
    }
  };

  const handleQuarantineDecision = async (retId, decision) => {
    try {
      await apiRequest(`/api/returns/${retId}/quarantine-decision`, {
        method: 'POST',
        body: { decision },
        actor: user,
      });
      await loadData();
      notify(`Quarantine item marked as ${decision.toUpperCase()} and logged to Audit Trail.`);
    } catch (err) {
      alert(err.message);
    }
  };

  const selectedSaleObj = sales.find((s) => String(s.id) === String(retForm.sale_id));

  return (
    <div className="space-y-6">
      {toast && (
        <div className="bg-emerald-50 border border-emerald-300 text-emerald-900 px-4 py-3 rounded-xl text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" /> {toast}
        </div>
      )}

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-teal-600">Receivables & Quarantine Control</p>
          <h1 className="text-2xl font-extrabold text-[#10253B]">Customers, Credit Instalments & Returns Quarantine</h1>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex bg-slate-200/70 p-1 rounded-xl">
            <button
              onClick={() => setTab('customers')}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${tab === 'customers' ? 'bg-[#10253B] text-white' : 'text-slate-600'}`}
            >
              <Users className="w-3.5 h-3.5 inline mr-1" /> Customers & Credit ({customers.length})
            </button>
            <button
              onClick={() => setTab('returns')}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${tab === 'returns' ? 'bg-[#10253B] text-white' : 'text-slate-600'}`}
            >
              <RotateCcw className="w-3.5 h-3.5 inline mr-1" /> Returns & Quarantine ({returns.length})
            </button>
          </div>
        </div>
      </div>

      {tab === 'customers' ? (
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse min-w-[650px]">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase text-slate-500">
                  <th className="py-3 px-4">Customer & Division</th>
                  <th className="py-3 px-4 text-right">Credit Limit</th>
                  <th className="py-3 px-4 text-right">Outstanding Balance</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {customers.map((c) => {
                  const over = c.credit_limit > 0 && c.balance > c.credit_limit;
                  return (
                    <tr key={c.id} className={over ? 'bg-rose-50/40' : ''}>
                      <td className="py-3.5 px-4">
                        <p className="font-bold text-slate-900 flex items-center gap-2">
                          {c.name}
                          {over && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[10px] font-extrabold">
                              <AlertTriangle className="w-3 h-3" /> OVER LIMIT
                            </span>
                          )}
                        </p>
                        <p className="text-[11px] text-slate-500">{c.business_name} · {c.type} · {c.phone}</p>
                      </td>
                      <td className="py-3.5 px-4 text-right font-semibold text-slate-600">{formatNaira(c.credit_limit)}</td>
                      <td className={`py-3.5 px-4 text-right font-extrabold text-sm ${over ? 'text-rose-700' : 'text-[#10253B]'}`}>
                        {formatNaira(c.balance)}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={() => {
                            setPayModal(c);
                            setPayForm({ amount: String(Math.min(250000, c.balance)), payment_method: 'Zenith Bank Corporate', reference: 'TRF-INSTALMENT' });
                          }}
                          disabled={c.balance <= 0}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-teal-600 text-white font-bold hover:bg-teal-700 disabled:opacity-40 cursor-pointer"
                        >
                          <Banknote className="w-3.5 h-3.5" /> Record Instalment
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
            <h3 className="text-sm font-extrabold text-[#10253B]">Recent Instalment Receipts</h3>
            {payments.length === 0 ? (
              <p className="text-xs text-slate-500">Record a customer instalment on the left to watch it reduce the balance and post to the bank book live.</p>
            ) : (
              <div className="space-y-2">
                {payments.map((p) => (
                  <div key={p.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs flex justify-between">
                    <div>
                      <p className="font-bold text-slate-900">{p.customer_name}</p>
                      <p className="text-[11px] text-slate-500">{p.payment_method} · {formatDateTime(p.created_at)}</p>
                    </div>
                    <span className="font-extrabold text-emerald-700">+{formatNaira(p.amount)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              onClick={() => setReturnModal(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl snit-gradient text-white text-xs font-bold shadow cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Process Customer Return (With Manual Deduction)
            </button>
          </div>

          <div className="space-y-3">
            {returns.map((r) => (
              <div key={r.id} className={`bg-white rounded-2xl border-2 p-5 shadow-sm ${r.quarantine_status === 'quarantined' ? 'border-amber-300 bg-amber-50/20' : 'border-slate-200'}`}>
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-extrabold text-[#10253B]">{r.return_no}</span>
                      <span className="text-xs text-slate-500">Original Invoice: <strong>{r.invoice_no}</strong></span>
                      <span
                        className={`text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full ${
                          r.quarantine_status === 'quarantined'
                            ? 'bg-amber-500 text-white'
                            : r.quarantine_status === 'restocked'
                            ? 'bg-emerald-600 text-white'
                            : 'bg-rose-600 text-white'
                        }`}
                      >
                        {r.quarantine_status}
                      </span>
                    </div>
                    <h3 className="text-base font-extrabold text-slate-900">{r.qty}× {r.product_name}</h3>
                    <p className="text-xs text-slate-600">{r.reason}</p>
                    <p className="text-xs text-slate-700 pt-1">
                      Gross Value: <strong>{formatNaira(r.gross_value)}</strong> · Manual Deduction: <strong className="text-rose-700">-{formatNaira(r.deduction_amount)}</strong> · Net Refund ({r.refund_method}): <strong className="text-teal-700">{formatNaira(r.net_refund)}</strong>
                    </p>
                  </div>

                  {r.quarantine_status === 'quarantined' && (
                    <div className="space-y-1.5">
                      <p className="text-[10px] font-bold uppercase text-amber-800 flex items-center gap-1">
                        <ShieldAlert className="w-3.5 h-3.5" /> Manager Quarantine Decision
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <button onClick={() => handleQuarantineDecision(r.id, 'restocked')} className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 cursor-pointer">
                          Restock to Shelf
                        </button>
                        <button onClick={() => handleQuarantineDecision(r.id, 'damaged')} className="px-3 py-1.5 rounded-lg bg-amber-600 text-white text-xs font-bold hover:bg-amber-700 cursor-pointer">
                          Mark Damaged
                        </button>
                        <button onClick={() => handleQuarantineDecision(r.id, 'written_off')} className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 cursor-pointer">
                          Write Off
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Modal: Record Instalment */}
      {payModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <form onSubmit={handlePayInstalment} className="bg-white rounded-2xl max-w-sm w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[#10253B]">Record Credit Instalment</h3>
              <button type="button" onClick={() => setPayModal(null)}><X className="w-5 h-5" /></button>
            </div>
            <p className="text-xs text-slate-600"><strong>{payModal.name}</strong> · Current Balance: <strong>{formatNaira(payModal.balance)}</strong></p>
            <div>
              <label className="block text-xs font-bold mb-1">Amount Paid (₦) *</label>
              <input type="number" min="1" required value={payForm.amount} onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-bold" />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Account Received Into</label>
              <select value={payForm.payment_method} onChange={(e) => setPayForm({ ...payForm, payment_method: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs">
                <option>Zenith Bank Corporate</option>
                <option>GTBank Operations</option>
                <option>Cash Drawer</option>
              </select>
            </div>
            <button type="submit" className="w-full py-2.5 rounded-xl bg-teal-600 text-white font-bold text-xs cursor-pointer">
              Post Instalment & Reduce Balance
            </button>
          </form>
        </div>
      )}

      {/* Modal: Process Return */}
      {returnModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <form onSubmit={handleCreateReturn} className="bg-white rounded-2xl max-w-md w-full p-6 space-y-3.5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[#10253B]">Process Customer Return → Quarantine</h3>
              <button type="button" onClick={() => setReturnModal(false)}><X className="w-5 h-5" /></button>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Original Invoice *</label>
              <select required value={retForm.sale_id} onChange={(e) => setRetForm({ ...retForm, sale_id: e.target.value, product_id: '' })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs">
                <option value="">Select invoice...</option>
                {sales.map((s) => <option key={s.id} value={s.id}>{s.invoice_no} — {s.customer_name} ({formatNaira(s.total_amount)})</option>)}
              </select>
            </div>
            {selectedSaleObj && (
              <div>
                <label className="block text-xs font-bold mb-1">Item Returned *</label>
                <select required value={retForm.product_id} onChange={(e) => setRetForm({ ...retForm, product_id: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs">
                  <option value="">Select item from invoice...</option>
                  {selectedSaleObj.items.map((it) => (
                    <option key={it.id} value={it.product_id}>{it.product_name} (Bought {it.qty_entered} @ {formatNaira(it.unit_price)})</option>
                  ))}
                </select>
              </div>
            )}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1">Return Qty</label>
                <input type="number" min="1" required value={retForm.qty} onChange={(e) => setRetForm({ ...retForm, qty: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Manual Deduction (₦)</label>
                <input type="number" min="0" required value={retForm.deduction_amount} onChange={(e) => setRetForm({ ...retForm, deduction_amount: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Refund Method</label>
              <select value={retForm.refund_method} onChange={(e) => setRetForm({ ...retForm, refund_method: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs">
                <option>Cash Drawer</option>
                <option>Zenith Bank Corporate</option>
                <option>Store Credit</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Return Reason *</label>
              <input required placeholder="e.g. Wrong pipe size ordered; packaging opened" value={retForm.reason} onChange={(e) => setRetForm({ ...retForm, reason: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
            </div>
            <button type="submit" className="w-full py-2.5 rounded-xl bg-amber-600 text-white font-bold text-xs cursor-pointer">
              Calculate Net Refund & Send Goods to Quarantine
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
