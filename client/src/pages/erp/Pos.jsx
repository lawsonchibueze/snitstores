import React, { useEffect, useMemo, useState } from 'react';
import {
  ShoppingCart,
  Search,
  Trash2,
  Plus,
  Minus,
  Printer,
  CheckCircle2,
  AlertTriangle,
  Eye,
  EyeOff,
  Layers,
  X,
  Lock,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { apiRequest, formatDateTime, formatNaira } from '../../lib/api';
import BrandLogo from '../../components/BrandLogo';

export default function Pos() {
  const { user, selectedBusiness } = useAuth();
  const [locations, setLocations] = useState([]);
  const [products, setProducts] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [recentSales, setRecentSales] = useState([]);

  const [outletId, setOutletId] = useState('');
  const [priceTier, setPriceTier] = useState('retail');
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState([]);
  const [customerId, setCustomerId] = useState('');
  const [discount, setDiscount] = useState(0);
  const [additionalCharge, setAdditionalCharge] = useState(0);
  const [additionalLabel, setAdditionalLabel] = useState('Delivery & Handling');

  const [payCash, setPayCash] = useState(0);
  const [payTransfer, setPayTransfer] = useState(0);
  const [payCard, setPayCard] = useState(0);
  const [payCredit, setPayCredit] = useState(0);

  const [submitting, setSubmitting] = useState(false);
  const [invoiceModal, setInvoiceModal] = useState(null);
  const [showInternalBreakdown, setShowInternalBreakdown] = useState(false);
  const [warningBanner, setWarningBanner] = useState('');

  const loadData = async () => {
    const [locs, prods, custRes, sales] = await Promise.all([
      apiRequest('/api/locations'),
      apiRequest('/api/products'),
      apiRequest('/api/customers'),
      apiRequest(`/api/sales?businessId=${selectedBusiness}`),
    ]);
    const outlets = locs.filter((l) => l.type === 'outlet');
    setLocations(outlets);
    setProducts(prods);
    setCustomers(custRes.customers || []);
    setRecentSales(sales);

    // Lock Cashier strictly to Plaza Showroom!
    if (user.lockedLocationCode) {
      const locked = outlets.find((o) => o.code === user.lockedLocationCode);
      if (locked) setOutletId(String(locked.id));
    } else if (!outletId && outlets.length) {
      setOutletId(String(outlets[0].id));
    }
  };

  useEffect(() => {
    loadData().catch(console.error);
  }, [selectedBusiness, user.lockedLocationCode]);

  const activeOutlet = locations.find((l) => String(l.id) === String(outletId));

  // Products available at selected outlet (strictly scoped to outlet's business & stock!)
  const outletProducts = useMemo(() => {
    if (!activeOutlet) return [];
    return products
      .filter((p) => p.business_id === activeOutlet.business_id)
      .map((p) => {
        const bal = p.locations.find((l) => l.location_id === activeOutlet.id);
        return { ...p, outlet_stock: bal ? bal.available_qty : 0 };
      })
      .filter(
        (p) =>
          p.name.toLowerCase().includes(search.toLowerCase()) ||
          p.sku.toLowerCase().includes(search.toLowerCase()) ||
          p.barcode.includes(search)
      );
  }, [products, activeOutlet, search]);

  const addToCart = (prod, usePack = false) => {
    const key = `${prod.id}-${usePack ? 'pack' : 'base'}`;
    setCart((prev) => {
      const existing = prev.find((c) => c.key === key);
      if (existing) {
        return prev.map((c) => (c.key === key ? { ...c, qty: c.qty + 1 } : c));
      }
      return [...prev, { key, prod, use_pack: usePack, qty: 1 }];
    });
  };

  const updateCartQty = (key, delta) => {
    setCart((prev) =>
      prev
        .map((c) => (c.key === key ? { ...c, qty: Math.max(0, c.qty + delta) } : c))
        .filter((c) => c.qty > 0)
    );
  };

  const subtotal = useMemo(() => {
    return cart.reduce((sum, item) => {
      const basePrice = priceTier === 'wholesale' ? item.prod.wholesale_price : item.prod.retail_price;
      const unitPrice = item.use_pack ? basePrice * item.prod.pack_conversion : basePrice;
      return sum + unitPrice * item.qty;
    }, 0);
  }, [cart, priceTier]);

  const grandTotal = Math.max(0, subtotal - Number(discount || 0) + Number(additionalCharge || 0));

  // Auto-fill Transfer or Cash when total changes for smooth checkout UX
  useEffect(() => {
    setPayCash(grandTotal);
    setPayTransfer(0);
    setPayCard(0);
    setPayCredit(0);
  }, [grandTotal]);

  const paidSum = Number(payCash || 0) + Number(payTransfer || 0) + Number(payCard || 0) + Number(payCredit || 0);
  const paymentMismatch = Math.abs(paidSum - grandTotal) > 1;

  const selectedCustomer = customers.find((c) => String(c.id) === String(customerId));
  const willExceedLimit =
    selectedCustomer &&
    Number(payCredit) > 0 &&
    selectedCustomer.credit_limit > 0 &&
    selectedCustomer.balance + Number(payCredit) > selectedCustomer.credit_limit;

  const handleCheckout = async () => {
    if (!cart.length || !activeOutlet) return;
    if (Number(payCredit) > 0 && !customerId) {
      return alert('Please select a registered customer to record a Credit sale.');
    }
    setSubmitting(true);
    setWarningBanner('');
    try {
      const res = await apiRequest('/api/sales', {
        method: 'POST',
        actor: user,
        body: {
          location_id: activeOutlet.id,
          customer_id: customerId || null,
          customer_name: selectedCustomer ? selectedCustomer.name : 'Walk-in Customer',
          price_tier: priceTier,
          items: cart.map((c) => ({ product_id: c.prod.id, qty: c.qty, use_pack: c.use_pack })),
          discount_amount: Number(discount || 0),
          additional_charge: Number(additionalCharge || 0),
          additional_charge_label: additionalLabel,
          payment_cash: Number(payCash || 0),
          payment_transfer: Number(payTransfer || 0),
          payment_card: Number(payCard || 0),
          payment_credit: Number(payCredit || 0),
        },
      });
      setCart([]);
      setDiscount(0);
      setAdditionalCharge(0);
      setInvoiceModal(res.sale);
      setShowInternalBreakdown(false);
      if (res.creditWarning) setWarningBanner(res.creditWarning);
      await loadData();
    } catch (err) {
      alert(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {warningBanner && (
        <div className="bg-amber-50 border border-amber-300 text-amber-900 px-4 py-3 rounded-xl text-xs font-bold flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" /> {warningBanner}
        </div>
      )}

      {/* Header + Outlet & Price Tier Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-teal-600">Fast Multi-Unit Outlet POS</p>
          <h1 className="text-2xl font-extrabold text-[#10253B]">Point of Sale & Smart Invoicing</h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {user.lockedLocationCode ? (
            <div className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-bold">
              <Lock className="w-3.5 h-3.5" /> Locked to: {activeOutlet?.name}
            </div>
          ) : (
            <select
              value={outletId}
              onChange={(e) => { setOutletId(e.target.value); setCart([]); }}
              className="px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-xs font-bold text-[#10253B]"
            >
              {locations.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name} ({l.business_name})
                </option>
              ))}
            </select>
          )}

          <div className="flex bg-slate-200/70 p-1 rounded-xl">
            {['retail', 'wholesale'].map((tier) => (
              <button
                key={tier}
                onClick={() => setPriceTier(tier)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize cursor-pointer transition ${
                  priceTier === tier ? 'bg-[#10253B] text-white shadow-sm' : 'text-slate-600'
                }`}
              >
                {tier} Price
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main POS Grid */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Left: Product Grid */}
        <div className="lg:col-span-7 space-y-4">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Scan barcode or search products at this outlet..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-slate-300 text-sm focus:ring-2 focus:ring-teal-500 outline-none"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            {outletProducts.map((p) => {
              const unitPrice = priceTier === 'wholesale' ? p.wholesale_price : p.retail_price;
              return (
                <div key={p.id} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col justify-between gap-3">
                  <div className="flex gap-3">
                    <img src={p.image_url || '/images/prod-pipes.jpg'} alt={p.name} className="w-16 h-16 rounded-xl object-cover border border-slate-200 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-[10px] font-mono text-slate-500">{p.sku}</p>
                      <h3 className="text-xs font-extrabold text-slate-900 leading-snug">{p.name}</h3>
                      <p className="text-sm font-extrabold text-teal-700 mt-1">
                        {formatNaira(unitPrice)} <span className="text-[10px] text-slate-500 font-semibold">/ {p.base_unit}</span>
                      </p>
                      <p className={`text-[11px] font-bold mt-0.5 ${p.outlet_stock > 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
                        Outlet Stock: {p.outlet_stock} {p.base_unit}s
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button
                      disabled={p.outlet_stock <= 0}
                      onClick={() => addToCart(p, false)}
                      className="flex-1 py-2 rounded-xl bg-[#10253B] text-white text-xs font-bold hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
                    >
                      + 1 {p.base_unit}
                    </button>
                    {p.pack_unit && p.pack_conversion > 1 && (
                      <button
                        disabled={p.outlet_stock < p.pack_conversion}
                        onClick={() => addToCart(p, true)}
                        className="flex-1 py-2 rounded-xl bg-teal-50 border border-teal-300 text-teal-900 text-xs font-bold hover:bg-teal-100 disabled:opacity-40 cursor-pointer flex items-center justify-center gap-1"
                      >
                        <Layers className="w-3.5 h-3.5" /> + 1 {p.pack_unit} ({p.pack_conversion})
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Cart, Split Payment & Hidden Additional Charge */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4 sticky top-20">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <h2 className="text-base font-extrabold text-[#10253B] flex items-center gap-2">
              <ShoppingCart className="w-4 h-4 text-teal-600" /> Current Sale Cart ({cart.length})
            </h2>
            {cart.length > 0 && (
              <button onClick={() => setCart([])} className="text-xs font-bold text-rose-600 hover:underline cursor-pointer">
                Clear
              </button>
            )}
          </div>

          {/* Customer Selector */}
          <div>
            <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">Customer (Walk-in Needs No Registration)</label>
            <select
              value={customerId}
              onChange={(e) => setCustomerId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
            >
              <option value="">Walk-in Customer (Cash / Transfer / POS)</option>
              {customers
                .filter((c) => !activeOutlet || c.business_id === activeOutlet.business_id)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} — Bal: {formatNaira(c.balance)} (Limit: {formatNaira(c.credit_limit)})
                  </option>
                ))}
            </select>
          </div>

          {/* Cart Items */}
          {cart.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl">
              Tap products on the left to add pieces, bags, cartons, or tanks.
            </div>
          ) : (
            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {cart.map((item) => {
                const basePrice = priceTier === 'wholesale' ? item.prod.wholesale_price : item.prod.retail_price;
                const unitPrice = item.use_pack ? basePrice * item.prod.pack_conversion : basePrice;
                const deduct = item.use_pack ? item.qty * item.prod.pack_conversion : item.qty;
                return (
                  <div key={item.key} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 truncate">{item.prod.name}</p>
                      <p className="text-[11px] text-slate-500">
                        {item.use_pack ? `${item.prod.pack_unit} (${item.prod.pack_conversion} ${item.prod.base_unit}s)` : item.prod.base_unit} · Deducts <strong>{deduct}</strong> {item.prod.base_unit}s
                      </p>
                    </div>
                    <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
                      <div className="flex items-center gap-1.5">
                        <button onClick={() => updateCartQty(item.key, -1)} className="p-1.5 rounded bg-white border border-slate-300 cursor-pointer"><Minus className="w-3 h-3" /></button>
                        <span className="font-extrabold w-6 text-center">{item.qty}</span>
                        <button onClick={() => updateCartQty(item.key, 1)} className="p-1.5 rounded bg-white border border-slate-300 cursor-pointer"><Plus className="w-3 h-3" /></button>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-[#10253B] text-right">{formatNaira(unitPrice * item.qty)}</span>
                        <button onClick={() => updateCartQty(item.key, -item.qty)} className="text-rose-500 p-1 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Discount & Hidden Additional Charge */}
          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-200 items-end">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Discount (₦)</label>
              <input
                type="number"
                min="0"
                value={discount}
                onChange={(e) => setDiscount(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-bold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-teal-700 mb-1">Extra Charge (Internal)</label>
              <input
                type="number"
                min="0"
                value={additionalCharge}
                onChange={(e) => setAdditionalCharge(e.target.value)}
                placeholder="Delivery / Loading"
                className="w-full px-3 py-1.5 rounded-lg border border-teal-300 bg-teal-50/40 text-xs font-bold"
              />
            </div>
          </div>

          {/* Totals Box */}
          <div className="bg-[#10253B] text-white rounded-xl p-4 flex items-center justify-between">
            <div>
              <p className="text-[11px] text-slate-300">Final Invoice Total</p>
              <p className="text-[10px] text-teal-300">
                {Number(additionalCharge) > 0 ? 'Includes internal extra charge (merged on customer invoice)' : 'Ready for split payment'}
              </p>
            </div>
            <p className="text-2xl font-extrabold">{formatNaira(grandTotal)}</p>
          </div>

          {/* Split Payments */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-bold uppercase text-slate-500">Split Payments (Cash / Transfer / Card / Credit)</label>
              <button
                type="button"
                onClick={() => {
                  const half = Math.round(grandTotal / 2);
                  setPayCash(half);
                  setPayTransfer(grandTotal - half);
                  setPayCard(0);
                  setPayCredit(0);
                }}
                className="text-[11px] font-bold text-blue-700 hover:underline cursor-pointer whitespace-nowrap shrink-0"
              >
                50/50 Cash+Transfer
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div>
                <span className="text-[10px] font-bold text-slate-500">Cash (₦)</span>
                <input type="number" min="0" value={payCash} onChange={(e) => setPayCash(e.target.value)} className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 font-bold" />
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-500">Bank Transfer (₦)</span>
                <input type="number" min="0" value={payTransfer} onChange={(e) => setPayTransfer(e.target.value)} className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 font-bold" />
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-500">POS Card (₦)</span>
                <input type="number" min="0" value={payCard} onChange={(e) => setPayCard(e.target.value)} className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 font-bold" />
              </div>
              <div>
                <span className="text-[10px] font-bold text-amber-700">Customer Credit (₦)</span>
                <input type="number" min="0" value={payCredit} onChange={(e) => setPayCredit(e.target.value)} className="w-full px-2.5 py-1.5 rounded-lg border border-amber-300 bg-amber-50/40 font-bold" />
              </div>
            </div>

            {willExceedLimit && (
              <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 p-2 rounded-lg font-semibold">
                ⚠ Warning: This exceeds {selectedCustomer.name}'s credit limit ({formatNaira(selectedCustomer.credit_limit)}). Sale is allowed & logged for management.
              </p>
            )}
          </div>

          <button
            disabled={submitting || cart.length === 0 || paymentMismatch}
            onClick={handleCheckout}
            className="w-full py-3.5 rounded-xl snit-gradient text-white font-extrabold text-sm shadow-lg disabled:opacity-40 cursor-pointer hover:brightness-105 transition"
          >
            {submitting
              ? 'Processing FIFO Sale...'
              : paymentMismatch
              ? `Payments (${formatNaira(paidSum)}) must equal ${formatNaira(grandTotal)}`
              : `Complete Sale & Issue Invoice (${formatNaira(grandTotal)})`}
          </button>
        </div>
      </div>

      {/* Recent Invoices Table */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
        <h3 className="text-sm font-extrabold text-[#10253B] mb-3">Recent Outlet Invoices (Click to View Customer vs Internal Receipt)</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse min-w-[700px]">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] uppercase text-slate-500">
                <th className="py-2">Invoice</th>
                <th className="py-2">Outlet & Customer</th>
                <th className="py-2">Payment Split</th>
                <th className="py-2 text-right">Total</th>
                {user.canSeeCosts && <th className="py-2 text-right">FIFO Profit</th>}
                <th className="py-2 text-right">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recentSales.slice(0, 10).map((s) => (
                <tr key={s.id} className="hover:bg-slate-50">
                  <td className="py-2.5 font-mono font-bold text-[#10253B]">{s.invoice_no}</td>
                  <td className="py-2.5">
                    <span className="font-bold text-slate-800">{s.customer_name}</span>
                    <span className="text-slate-500 ml-1.5">· {s.location_name}</span>
                  </td>
                  <td className="py-2.5 text-[11px] text-slate-600">
                    {[
                      s.payment_cash > 0 && `Cash ${formatNaira(s.payment_cash)}`,
                      s.payment_transfer > 0 && `Trf ${formatNaira(s.payment_transfer)}`,
                      s.payment_card > 0 && `Card ${formatNaira(s.payment_card)}`,
                      s.payment_credit > 0 && `Credit ${formatNaira(s.payment_credit)}`,
                    ]
                      .filter(Boolean)
                      .join(' + ')}
                  </td>
                  <td className="py-2.5 text-right font-extrabold">{formatNaira(s.total_amount)}</td>
                  {user.canSeeCosts && (
                    <td className="py-2.5 text-right font-bold text-teal-700">{formatNaira(s.gross_profit)}</td>
                  )}
                  <td className="py-2.5 text-right">
                    <button
                      onClick={() => { setInvoiceModal(s); setShowInternalBreakdown(false); }}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 font-bold text-slate-800 cursor-pointer"
                    >
                      View Invoice
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Branded Invoice Modal (Demonstrates Customer Clean Invoice vs Management Internal Breakdown!) */}
      {invoiceModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl overflow-hidden border border-slate-200">
            <div className="no-print bg-slate-50 border-b border-slate-200 px-5 py-3 flex items-center justify-between gap-2">
              <button
                onClick={() => setShowInternalBreakdown((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg bg-teal-50 border border-teal-200 text-teal-800 cursor-pointer"
              >
                {showInternalBreakdown ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                {showInternalBreakdown ? 'Showing Management Breakdown' : 'Switch to Internal Breakdown'}
              </button>
              <div className="flex items-center gap-2">
                <button onClick={() => window.print()} className="inline-flex items-center gap-1 text-xs font-bold px-3 py-1.5 rounded-lg bg-[#10253B] text-white cursor-pointer">
                  <Printer className="w-3.5 h-3.5" /> Print
                </button>
                <button onClick={() => setInvoiceModal(null)} className="p-1 rounded-lg hover:bg-slate-200 cursor-pointer"><X className="w-5 h-5" /></button>
              </div>
            </div>

            <div className="p-6 space-y-5">
              <div className="flex items-start justify-between border-b border-slate-200 pb-4">
                <BrandLogo size="sm" />
                <div className="text-right text-xs">
                  <p className="font-mono font-extrabold text-sm text-[#10253B]">{invoiceModal.invoice_no}</p>
                  <p className="text-slate-500">{formatDateTime(invoiceModal.created_at)}</p>
                  <p className="font-semibold text-slate-700">{invoiceModal.location_name}</p>
                </div>
              </div>

              <div className="flex justify-between text-xs">
                <div>
                  <p className="text-slate-400 uppercase font-bold text-[10px]">Billed To</p>
                  <p className="font-bold text-slate-900">{invoiceModal.customer_name}</p>
                </div>
                <div className="text-right">
                  <p className="text-slate-400 uppercase font-bold text-[10px]">Served By</p>
                  <p className="font-bold text-slate-900">{invoiceModal.cashier_name}</p>
                </div>
              </div>

              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="border-y border-slate-200 text-[10px] uppercase text-slate-500">
                    <th className="py-2 text-left">Item</th>
                    <th className="py-2 text-center">Qty</th>
                    <th className="py-2 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(invoiceModal.items || []).map((it) => (
                    <tr key={it.id}>
                      <td className="py-2 font-semibold text-slate-800">{it.product_name}</td>
                      <td className="py-2 text-center">{it.qty_entered} {it.unit_label}</td>
                      <td className="py-2 text-right font-bold">{formatNaira(it.line_total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="border-t border-slate-200 pt-3 space-y-1.5 text-xs">
                {showInternalBreakdown ? (
                  <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 space-y-1">
                    <p className="text-[10px] font-extrabold uppercase text-amber-800">Internal Management Breakdown (Not Shown on Customer Copy)</p>
                    <div className="flex justify-between"><span>Goods Subtotal:</span><strong>{formatNaira(invoiceModal.subtotal)}</strong></div>
                    <div className="flex justify-between"><span>Discount:</span><strong>-{formatNaira(invoiceModal.discount_amount)}</strong></div>
                    <div className="flex justify-between text-teal-800"><span>Additional Charge ({invoiceModal.additional_charge_label || 'Delivery'}):</span><strong>+{formatNaira(invoiceModal.additional_charge)}</strong></div>
                    {user.canSeeCosts && (
                      <>
                        <div className="flex justify-between text-slate-600 pt-1 border-t border-amber-200"><span>FIFO Cost of Goods:</span><strong>{formatNaira(invoiceModal.cogs_amount)}</strong></div>
                        <div className="flex justify-between text-emerald-800"><span>Real Gross Profit:</span><strong>{formatNaira(invoiceModal.gross_profit)}</strong></div>
                      </>
                    )}
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-500 italic">
                    Customer Invoice Copy — displays one clean final payable total (no internal fee split exposed).
                  </p>
                )}

                <div className="flex items-center justify-between text-base font-extrabold text-[#10253B] pt-2">
                  <span>TOTAL PAYABLE</span>
                  <span>{formatNaira(invoiceModal.total_amount)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
