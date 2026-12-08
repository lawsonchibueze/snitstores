import React, { useEffect, useState } from 'react';
import {
  Plus,
  ArrowRight,
  AlertTriangle,
  CheckCircle2,
  Truck,
  ShieldCheck,
  X,
  Building2,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { apiRequest, formatDateTime, formatNaira } from '../../lib/api';

export default function Transfers() {
  const { user, selectedBusiness } = useAuth();
  const [transfers, setTransfers] = useState([]);
  const [locations, setLocations] = useState([]);
  const [products, setProducts] = useState([]);
  const [showCreate, setShowCreate] = useState(false);
  const [receiveModal, setReceiveModal] = useState(null);
  const [receivedQty, setReceivedQty] = useState('');
  const [receiveNote, setReceiveNote] = useState('');
  const [toast, setToast] = useState('');

  const [form, setForm] = useState({
    from_location_id: '',
    to_location_id: '',
    product_id: '',
    requested_qty: '100',
    notes: '',
  });

  const loadData = async () => {
    const [t, l, p] = await Promise.all([
      apiRequest(`/api/transfers?businessId=${selectedBusiness}`),
      apiRequest('/api/locations'),
      apiRequest('/api/products'),
    ]);
    setTransfers(t);
    setLocations(l);
    setProducts(p);
  };

  useEffect(() => {
    loadData().catch(console.error);
  }, [selectedBusiness]);

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4500);
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/api/transfers', { method: 'POST', body: form, actor: user });
      setShowCreate(false);
      await loadData();
      notify('Transfer request created! Next step: Manager Approval → Warehouse Dispatch → Shop Receiving.');
    } catch (err) {
      alert(err.message);
    }
  };

  const doAction = async (id, action, payload = {}) => {
    try {
      const res = await apiRequest(`/api/transfers/${id}/action`, {
        method: 'POST',
        body: { action, ...payload },
        actor: user,
      });
      setReceiveModal(null);
      await loadData();
      if (action === 'receive' && res.discrepancy_qty !== 0) {
        notify(`Discrepancy detected (${res.discrepancy_qty} units)! Flagged in red until investigated & reconciled.`);
      } else {
        notify(`Transfer updated (${action.toUpperCase()}) and logged in the Audit Trail.`);
      }
    } catch (err) {
      alert(err.message);
    }
  };

  const statusBadge = (st, disc) => {
    if (st === 'discrepancy') return <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-rose-600 text-white">⚠ DISCREPANCY ({disc} SHORT)</span>;
    if (st === 'dispatched') return <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-indigo-600 text-white">IN-TRANSIT</span>;
    if (st === 'approved') return <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-blue-600 text-white">APPROVED · READY TO DISPATCH</span>;
    if (st === 'requested') return <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-amber-500 text-white">PENDING APPROVAL</span>;
    if (st === 'reconciled') return <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-emerald-600 text-white">RECONCILED</span>;
    return <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-slate-500 text-white">{st.toUpperCase()}</span>;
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
          <p className="text-xs font-bold uppercase tracking-wider text-teal-600">5-Stage Anti-Leakage Stock Movement</p>
          <h1 className="text-2xl font-extrabold text-[#10253B] mt-0.5">Controlled Stock Transfers & Reconciliation</h1>
          <p className="text-xs text-slate-600 mt-1">
            Request → Approve → Dispatch (In-Transit) → Receive → Reconcile. Try receiving fewer units than sent to see live shortage flagging!
          </p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl snit-gradient text-white text-xs font-bold shadow cursor-pointer"
        >
          <Plus className="w-4 h-4" /> New Stock Transfer Request
        </button>
      </div>

      {/* Transfers List */}
      <div className="space-y-4">
        {transfers.map((trf) => (
          <div
            key={trf.id}
            className={`bg-white rounded-2xl border-2 p-5 shadow-sm transition ${
              trf.status === 'discrepancy'
                ? 'border-rose-300 bg-rose-50/20'
                : trf.status === 'dispatched'
                ? 'border-indigo-200'
                : 'border-slate-200'
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-extrabold text-[#10253B]">{trf.transfer_no}</span>
                  {statusBadge(trf.status, trf.discrepancy_qty)}
                  {trf.is_inter_business === 1 && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-teal-100 text-teal-800 text-[10px] font-bold">
                      <Building2 className="w-3 h-3" /> Inter-Business Internal Movement (Excluded from Outside Sales)
                    </span>
                  )}
                </div>
                <h3 className="text-base font-extrabold text-slate-900">{trf.product_name}</h3>
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-700">
                  <span className="bg-slate-100 px-2.5 py-1 rounded-lg">{trf.from_name}</span>
                  <ArrowRight className="w-4 h-4 text-teal-600" />
                  <span className="bg-slate-100 px-2.5 py-1 rounded-lg">{trf.to_name}</span>
                </div>
              </div>

              {/* Action Buttons by Stage */}
              <div className="flex flex-wrap items-center gap-2">
                {trf.status === 'requested' && user.canApprove && (
                  <>
                    <button
                      onClick={() => doAction(trf.id, 'approve', { qty: trf.requested_qty })}
                      className="px-3.5 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 cursor-pointer"
                    >
                      Approve ({trf.requested_qty})
                    </button>
                    <button
                      onClick={() => doAction(trf.id, 'reject', { resolution_note: 'Rejected during review' })}
                      className="px-3 py-2 rounded-xl border border-rose-300 text-rose-700 text-xs font-bold hover:bg-rose-50 cursor-pointer"
                    >
                      Reject
                    </button>
                  </>
                )}

                {trf.status === 'approved' && (
                  <button
                    onClick={() => doAction(trf.id, 'dispatch', { qty: trf.approved_qty })}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 cursor-pointer"
                  >
                    <Truck className="w-3.5 h-3.5" /> Confirm Dispatch ({trf.approved_qty})
                  </button>
                )}

                {trf.status === 'dispatched' && (
                  <button
                    onClick={() => {
                      setReceiveModal(trf);
                      setReceivedQty(String(trf.sent_qty));
                      setReceiveNote('');
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 text-white text-xs font-bold hover:bg-teal-700 cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Confirm Arrival / Count Received
                  </button>
                )}

                {trf.status === 'discrepancy' && user.canApprove && (
                  <button
                    onClick={() => {
                      const note = prompt('Enter investigation resolution note (e.g., Driver surcharge logged / Found 5 pcs at WH-1):', 'Investigated with dispatch driver — 5-piece shortage logged to warehouse loss ledger.');
                      if (note) doAction(trf.id, 'reconcile', { resolution_note: note });
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 cursor-pointer"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" /> Investigate & Reconcile Shortage
                  </button>
                )}
              </div>
            </div>

            {/* 5-Column Quantity Comparison Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 mt-4 pt-4 border-t border-slate-200/80 text-xs">
              <div className="bg-slate-50 rounded-xl p-2.5">
                <p className="text-[10px] uppercase font-bold text-slate-400">Requested</p>
                <p className="font-extrabold text-slate-900 mt-0.5">{trf.requested_qty} {trf.base_unit}s</p>
              </div>
              <div className="bg-slate-50 rounded-xl p-2.5">
                <p className="text-[10px] uppercase font-bold text-slate-400">Approved</p>
                <p className="font-extrabold text-blue-700 mt-0.5">{trf.approved_qty} {trf.base_unit}s</p>
              </div>
              <div className="bg-slate-50 rounded-xl p-2.5">
                <p className="text-[10px] uppercase font-bold text-slate-400">Dispatched (Sent)</p>
                <p className="font-extrabold text-indigo-700 mt-0.5">{trf.sent_qty} {trf.base_unit}s</p>
              </div>
              <div className="bg-slate-50 rounded-xl p-2.5">
                <p className="text-[10px] uppercase font-bold text-slate-400">Received</p>
                <p className="font-extrabold text-emerald-700 mt-0.5">{trf.received_qty} {trf.base_unit}s</p>
              </div>
              <div className={`rounded-xl p-2.5 ${trf.discrepancy_qty !== 0 ? 'bg-rose-100 border border-rose-300' : 'bg-slate-50'}`}>
                <p className="text-[10px] uppercase font-bold text-slate-500">Discrepancy</p>
                <p className={`font-extrabold mt-0.5 ${trf.discrepancy_qty !== 0 ? 'text-rose-700' : 'text-slate-700'}`}>
                  {trf.discrepancy_qty === 0 ? '0 (Clean)' : `${trf.discrepancy_qty} missing (${formatNaira(Math.abs(trf.discrepancy_qty * trf.unit_cost))})`}
                </p>
              </div>
            </div>

            {(trf.notes || trf.resolution_note) && (
              <div className="mt-3 text-xs text-slate-600 flex flex-wrap items-center justify-between gap-2">
                <p>
                  {trf.notes && <span><strong>Note:</strong> {trf.notes}</span>}
                  {trf.resolution_note && (
                    <span className="ml-2 text-rose-800 font-semibold">
                      <AlertTriangle className="w-3.5 h-3.5 inline mr-1" />
                      {trf.resolution_note}
                    </span>
                  )}
                </p>
                <span className="text-[11px] text-slate-400">
                  Requested by {trf.requested_by} · {formatDateTime(trf.updated_at)}
                </span>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Modal: Create Transfer */}
      {showCreate && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <form onSubmit={handleCreate} className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-[#10253B]">Request Stock Transfer</h3>
              <button type="button" onClick={() => setShowCreate(false)}><X className="w-5 h-5" /></button>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Product *</label>
              <select required value={form.product_id} onChange={(e) => setForm({ ...form, product_id: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs">
                <option value="">Select product...</option>
                {products.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1">From Warehouse/Outlet *</label>
                <select required value={form.from_location_id} onChange={(e) => setForm({ ...form, from_location_id: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs">
                  <option value="">Source...</option>
                  {locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">To Outlet/Warehouse *</label>
                <select required value={form.to_location_id} onChange={(e) => setForm({ ...form, to_location_id: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs">
                  <option value="">Destination...</option>
                  {locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Requested Quantity *</label>
              <input type="number" min="1" required value={form.requested_qty} onChange={(e) => setForm({ ...form, requested_qty: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Transfer Notes</label>
              <input placeholder="e.g. Shop restock for weekend wholesale orders" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
            </div>
            <button type="submit" className="w-full py-2.5 rounded-xl snit-gradient text-white font-bold text-xs cursor-pointer">
              Submit Transfer Request
            </button>
          </form>
        </div>
      )}

      {/* Modal: Receive Transfer (Allows entering exact arrived quantity to test Discrepancy Detection!) */}
      {receiveModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-[#10253B]">Confirm Goods Received</h3>
              <button onClick={() => setReceiveModal(null)}><X className="w-5 h-5" /></button>
            </div>
            <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-200 text-xs">
              <p className="font-bold text-indigo-950">{receiveModal.transfer_no} · {receiveModal.product_name}</p>
              <p className="text-indigo-800 mt-0.5">Dispatched Quantity: <strong>{receiveModal.sent_qty} {receiveModal.base_unit}s</strong></p>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Actual Quantity Counted on Arrival (Enter less than {receiveModal.sent_qty} to test Shortage Alert!)
              </label>
              <input
                type="number"
                min="0"
                value={receivedQty}
                onChange={(e) => setReceivedQty(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-base font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Receiving Notes (Shortage / Damage details)</label>
              <input
                value={receiveNote}
                onChange={(e) => setReceiveNote(e.target.value)}
                placeholder="e.g. All arrived intact, or 2 pieces broken in transit"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
              />
            </div>
            <button
              onClick={() => doAction(receiveModal.id, 'receive', { qty: Number(receivedQty), resolution_note: receiveNote })}
              className="w-full py-3 rounded-xl bg-teal-600 text-white font-bold text-xs hover:bg-teal-700 cursor-pointer"
            >
              Confirm Receipt & Update Live Stock
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
