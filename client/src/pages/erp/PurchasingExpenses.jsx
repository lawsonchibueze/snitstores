import React, { useEffect, useState } from 'react';
import { Truck, Receipt, Plus, CheckCircle2, X, Banknote } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { apiRequest, formatDateTime, formatNaira } from '../../lib/api';

export default function PurchasingExpenses() {
  const { user, selectedBusiness } = useAuth();
  const [tab, setTab] = useState('purchasing');
  const [suppliers, setSuppliers] = useState([]);
  const [orders, setOrders] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [locations, setLocations] = useState([]);
  const [products, setProducts] = useState([]);
  const [toast, setToast] = useState('');

  const [poModal, setPoModal] = useState(false);
  const [expModal, setExpModal] = useState(false);

  const [poForm, setPoForm] = useState({
    supplier_id: '', location_id: '', product_id: '', qty: '50', unit_cost: '', amount_paid: '0', payment_method: 'Zenith Bank Corporate',
  });
  const [expForm, setExpForm] = useState({
    location_id: '', category: 'Logistics & Haulage', description: '', amount: '', payment_method: 'Cash Drawer',
  });

  const loadData = async () => {
    const [pRes, eRes, lRes, prRes] = await Promise.all([
      apiRequest(`/api/purchasing?businessId=${selectedBusiness}`),
      apiRequest(`/api/expenses?businessId=${selectedBusiness}`),
      apiRequest(`/api/locations?businessId=${selectedBusiness}`),
      apiRequest(`/api/products?businessId=${selectedBusiness}`),
    ]);
    setSuppliers(pRes.suppliers || []);
    setOrders(pRes.orders || []);
    setExpenses(eRes || []);
    setLocations(lRes || []);
    setProducts(prRes || []);
  };

  useEffect(() => {
    loadData().catch(console.error);
  }, [selectedBusiness]);

  const notify = (m) => {
    setToast(m);
    setTimeout(() => setToast(''), 4000);
  };

  const handleReceivePo = async (e) => {
    e.preventDefault();
    try {
      const res = await apiRequest('/api/purchasing/receive', { method: 'POST', body: poForm, actor: user });
      setPoModal(false);
      await loadData();
      notify(`Purchase ${res.po_no} received! Warehouse stock increased, new FIFO cost batch added, and supplier balance updated.`);
    } catch (err) {
      alert(err.message);
    }
  };

  const handlePaySupplier = async (sup) => {
    const amt = prompt(`Enter payment amount (₦) to ${sup.name} (Current payable: ${formatNaira(sup.balance)}):`, String(Math.min(500000, sup.balance)));
    if (!amt || Number(amt) <= 0) return;
    try {
      await apiRequest(`/api/suppliers/${sup.id}/payment`, {
        method: 'POST',
        body: { amount: Number(amt), payment_method: 'Zenith Bank Corporate' },
        actor: user,
      });
      await loadData();
      notify(`Supplier payment of ${formatNaira(amt)} recorded and deducted from Zenith Bank ledger.`);
    } catch (err) {
      alert(err.message);
    }
  };

  const handleCreateExpense = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/api/expenses', { method: 'POST', body: expForm, actor: user });
      setExpModal(false);
      setExpForm({ location_id: '', category: 'Logistics & Haulage', description: '', amount: '', payment_method: 'Cash Drawer' });
      await loadData();
      notify('Outlet/Warehouse expense saved! It now reflects live in Outlet Contribution & P&L.');
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div className="space-y-6">
      {toast && (
        <div className="bg-emerald-50 border border-emerald-300 text-emerald-900 px-4 py-3 rounded-xl text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" /> {toast}
        </div>
      )}

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-teal-600">Imports, Payables & Operating Costs</p>
          <h1 className="text-2xl font-extrabold text-[#10253B]">Suppliers, Goods Receiving & Outlet Expenses</h1>
        </div>
        <div className="flex bg-slate-200/70 p-1 rounded-xl">
          <button onClick={() => setTab('purchasing')} className={`px-4 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${tab === 'purchasing' ? 'bg-[#10253B] text-white' : 'text-slate-600'}`}>
            <Truck className="w-3.5 h-3.5 inline mr-1" /> Suppliers & POs ({suppliers.length})
          </button>
          <button onClick={() => setTab('expenses')} className={`px-4 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${tab === 'expenses' ? 'bg-[#10253B] text-white' : 'text-slate-600'}`}>
            <Receipt className="w-3.5 h-3.5 inline mr-1" /> Outlet Expenses ({expenses.length})
          </button>
        </div>
      </div>

      {tab === 'purchasing' ? (
        <div className="space-y-6">
          <div className="flex justify-end">
            <button onClick={() => setPoModal(true)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl snit-gradient text-white text-xs font-bold shadow cursor-pointer">
              <Plus className="w-4 h-4" /> Receive Supplier Purchase (Updates FIFO & Stock)
            </button>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {suppliers.map((s) => (
              <div key={s.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between gap-3">
                <div>
                  <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                    {s.business_name} · {s.country}
                  </span>
                  <h3 className="text-sm font-extrabold text-[#10253B] mt-2">{s.name}</h3>
                  <p className="text-xs text-slate-500">{s.contact_person} · {s.phone}</p>
                </div>
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                  <div>
                    <p className="text-[10px] uppercase font-bold text-slate-400">Payable Balance</p>
                    <p className="text-base font-extrabold text-rose-700">{formatNaira(s.balance)}</p>
                  </div>
                  <button
                    onClick={() => handlePaySupplier(s)}
                    disabled={s.balance <= 0}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#10253B] text-white text-xs font-bold hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
                  >
                    <Banknote className="w-3.5 h-3.5" /> Pay
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm overflow-x-auto">
            <h3 className="text-sm font-extrabold text-[#10253B] mb-3">Recent Goods Received Notes (GRN) & Purchase Orders</h3>
            <table className="w-full text-left text-xs border-collapse min-w-[700px]">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] uppercase text-slate-500">
                  <th className="py-2">PO Number</th>
                  <th className="py-2">Supplier & Receiving Warehouse</th>
                  <th className="py-2">Product & Qty</th>
                  <th className="py-2 text-right">Total Cost</th>
                  <th className="py-2 text-right">Part-Paid</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.map((o) => (
                  <tr key={o.id}>
                    <td className="py-2.5 font-mono font-bold text-[#10253B]">{o.po_no}</td>
                    <td className="py-2.5">
                      <p className="font-bold text-slate-800">{o.supplier_name}</p>
                      <p className="text-[11px] text-slate-500">{o.location_name}</p>
                    </td>
                    <td className="py-2.5">
                      <p className="font-semibold text-slate-800">{o.product_name}</p>
                      <p className="text-[11px] text-teal-700 font-bold">+{o.qty} {o.base_unit}s @ {formatNaira(o.unit_cost)}</p>
                    </td>
                    <td className="py-2.5 text-right font-extrabold">{formatNaira(o.total_cost)}</td>
                    <td className="py-2.5 text-right font-bold text-emerald-700">{formatNaira(o.amount_paid)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button onClick={() => setExpModal(true)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl snit-gradient text-white text-xs font-bold shadow cursor-pointer">
              <Plus className="w-4 h-4" /> Record Outlet / Warehouse Expense
            </button>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse min-w-[680px]">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase text-slate-500">
                  <th className="py-3 px-4">Date & Business</th>
                  <th className="py-3 px-4">Outlet / Warehouse</th>
                  <th className="py-3 px-4">Category & Description</th>
                  <th className="py-3 px-4">Paid From</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {expenses.map((ex) => (
                  <tr key={ex.id}>
                    <td className="py-3 px-4">
                      <p className="font-bold text-slate-800">{ex.business_name}</p>
                      <p className="text-[11px] text-slate-500">{formatDateTime(ex.created_at)}</p>
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-700">{ex.location_name}</td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-800 font-bold text-[10px]">{ex.category}</span>
                      <p className="text-slate-600 mt-0.5">{ex.description}</p>
                    </td>
                    <td className="py-3 px-4 text-slate-600">{ex.payment_method}</td>
                    <td className="py-3 px-4 text-right font-extrabold text-rose-700">{formatNaira(ex.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal: Receive PO */}
      {poModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <form onSubmit={handleReceivePo} className="bg-white rounded-2xl max-w-md w-full p-6 space-y-3.5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[#10253B]">Receive Supplier Goods (GRN)</h3>
              <button type="button" onClick={() => setPoModal(false)}><X className="w-5 h-5" /></button>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Supplier *</label>
              <select required value={poForm.supplier_id} onChange={(e) => setPoForm({ ...poForm, supplier_id: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs">
                <option value="">Select supplier...</option>
                {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.business_name})</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Receiving Warehouse / Outlet *</label>
              <select required value={poForm.location_id} onChange={(e) => setPoForm({ ...poForm, location_id: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs">
                <option value="">Select receiving location...</option>
                {locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Product *</label>
              <select
                required
                value={poForm.product_id}
                onChange={(e) => {
                  const p = products.find((x) => String(x.id) === e.target.value);
                  setPoForm({ ...poForm, product_id: e.target.value, unit_cost: p ? String(p.cost_price) : '' });
                }}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
              >
                <option value="">Select product...</option>
                {products.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1">Qty Received *</label>
                <input type="number" min="1" required value={poForm.qty} onChange={(e) => setPoForm({ ...poForm, qty: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">New Batch Unit Cost (₦) *</label>
                <input type="number" min="1" required value={poForm.unit_cost} onChange={(e) => setPoForm({ ...poForm, unit_cost: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Part-Payment Made Now (₦ — Remainder Added to Supplier Balance)</label>
              <input type="number" min="0" value={poForm.amount_paid} onChange={(e) => setPoForm({ ...poForm, amount_paid: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold" />
            </div>
            <button type="submit" className="w-full py-2.5 rounded-xl snit-gradient text-white font-bold text-xs cursor-pointer">
              Confirm Goods Received & Add FIFO Layer
            </button>
          </form>
        </div>
      )}

      {/* Modal: Record Expense */}
      {expModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <form onSubmit={handleCreateExpense} className="bg-white rounded-2xl max-w-md w-full p-6 space-y-3.5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[#10253B]">Record Outlet / Warehouse Expense</h3>
              <button type="button" onClick={() => setExpModal(false)}><X className="w-5 h-5" /></button>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Outlet / Warehouse *</label>
              <select required value={expForm.location_id} onChange={(e) => setExpForm({ ...expForm, location_id: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs">
                <option value="">Select location...</option>
                {locations.map((l) => <option key={l.id} value={l.id}>{l.name} ({l.business_name})</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1">Category *</label>
                <select value={expForm.category} onChange={(e) => setExpForm({ ...expForm, category: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs">
                  <option>Logistics & Haulage</option>
                  <option>Power & Generator Diesel</option>
                  <option>Market Security & Levy</option>
                  <option>Staff Allowances</option>
                  <option>Shop Maintenance</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Amount (₦) *</label>
                <input type="number" min="1" required value={expForm.amount} onChange={(e) => setExpForm({ ...expForm, amount: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Description *</label>
              <input required placeholder="e.g. Diesel refill for Main Shop generator" value={expForm.description} onChange={(e) => setExpForm({ ...expForm, description: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Paid From</label>
              <select value={expForm.payment_method} onChange={(e) => setExpForm({ ...expForm, payment_method: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs">
                <option>Cash Drawer</option>
                <option>Zenith Bank Corporate</option>
                <option>GTBank Operations</option>
              </select>
            </div>
            <button type="submit" className="w-full py-2.5 rounded-xl bg-rose-600 text-white font-bold text-xs cursor-pointer">
              Save Expense & Update P&L
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
