import React, { useEffect, useState } from 'react';
import {
  Plus,
  Warehouse,
  Search,
  Layers,
  Barcode,
  Edit3,
  SlidersHorizontal,
  X,
  CheckCircle2,
  MapPin,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { apiRequest, formatNaira } from '../../lib/api';

export default function Inventory() {
  const { user, selectedBusiness } = useAuth();
  const [products, setProducts] = useState([]);
  const [locations, setLocations] = useState([]);
  const [search, setSearch] = useState('');
  const [selectedProduct, setSelectedProduct] = useState(null);

  // Modals
  const [showAddWarehouse, setShowAddWarehouse] = useState(false);
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [priceEditProd, setPriceEditProd] = useState(null);
  const [adjustProd, setAdjustProd] = useState(null);
  const [toast, setToast] = useState('');

  const [whForm, setWhForm] = useState({ business_id: '1', code: '', name: '', type: 'warehouse', address: '', manager_name: '' });
  const [prodForm, setProdForm] = useState({
    business_id: '1', sku: '', name: '', category: 'Pipes & Fittings', brand: '', spec: '',
    base_unit: 'piece', pack_unit: 'bag', pack_conversion: '50',
    cost_price: '', retail_price: '', wholesale_price: '', reorder_level: '20',
    opening_location_id: '', opening_qty: '100',
  });
  const [priceForm, setPriceForm] = useState({ retail_price: '', wholesale_price: '' });
  const [adjustForm, setAdjustForm] = useState({ location_id: '', delta_qty: '', reason: '' });

  const loadData = async () => {
    const [p, l] = await Promise.all([
      apiRequest(`/api/products?businessId=${selectedBusiness}`),
      apiRequest(`/api/locations?businessId=${selectedBusiness}`),
    ]);
    setProducts(p);
    setLocations(l);
  };

  useEffect(() => {
    loadData().catch(console.error);
  }, [selectedBusiness]);

  const showNotice = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  const filtered = products.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.sku.toLowerCase().includes(search.toLowerCase()) ||
      p.barcode.includes(search) ||
      p.category.toLowerCase().includes(search.toLowerCase())
  );

  const handleAddWarehouse = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/api/locations', { method: 'POST', body: whForm, actor: user });
      setShowAddWarehouse(false);
      setWhForm({ business_id: '1', code: '', name: '', type: 'warehouse', address: '', manager_name: '' });
      await loadData();
      showNotice('New location registered live with zero code changes! Logged to Audit Trail.');
    } catch (err) {
      alert(err.message);
    }
  };

  const handleAddProduct = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/api/products', { method: 'POST', body: prodForm, actor: user });
      setShowAddProduct(false);
      await loadData();
      showNotice('Product created with auto-generated barcode & FIFO opening batch!');
    } catch (err) {
      alert(err.message);
    }
  };

  const handlePriceSave = async (e) => {
    e.preventDefault();
    try {
      await apiRequest(`/api/products/${priceEditProd.id}/price`, {
        method: 'PATCH',
        body: priceForm,
        actor: user,
      });
      setPriceEditProd(null);
      await loadData();
      showNotice('Price updated and old → new values recorded permanently in the Audit Trail!');
    } catch (err) {
      alert(err.message);
    }
  };

  const handleAdjustSave = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/api/stock/adjust', {
        method: 'POST',
        body: { product_id: adjustProd.id, ...adjustForm },
        actor: user,
      });
      setAdjustProd(null);
      await loadData();
      showNotice('Stock adjustment saved with reason & valuation in Audit Trail.');
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div className="space-y-6">
      {toast && (
        <div className="bg-emerald-50 border border-emerald-300 text-emerald-900 px-4 py-3 rounded-xl text-xs font-bold flex items-center gap-2 shadow-sm">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" /> {toast}
        </div>
      )}

      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-teal-600">Multi-Location Stock & FIFO Engine</p>
          <h1 className="text-2xl font-extrabold text-[#10253B] mt-0.5">Products, Barcodes & Warehouses</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setShowAddWarehouse(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-slate-300 text-slate-800 text-xs font-bold hover:bg-slate-50 cursor-pointer"
          >
            <Warehouse className="w-4 h-4 text-blue-600" /> + Add Warehouse / Outlet
          </button>
          <button
            onClick={() => setShowAddProduct(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl snit-gradient text-white text-xs font-bold shadow hover:brightness-105 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add New Product
          </button>
        </div>
      </div>

      {/* Active Locations Strip (Shows all Outlets & Warehouses dynamically!) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
        <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
          Active Locations ({locations.length}) — Add unlimited outlets & warehouses without developer changes
        </p>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {locations.map((loc) => (
            <div key={loc.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className={`text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded ${loc.type === 'warehouse' ? 'bg-blue-100 text-blue-800' : 'bg-teal-100 text-teal-800'}`}>
                    {loc.type}
                  </span>
                  <span className="text-[10px] font-mono text-slate-500">{loc.code}</span>
                </div>
                <p className="text-xs font-bold text-slate-900 truncate mt-1">{loc.name}</p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {Number(loc.total_units).toLocaleString()} units {user.canSeeCosts ? `· ${formatNaira(loc.stock_value)}` : ''}
                </p>
              </div>
              <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-1" />
            </div>
          ))}
        </div>
      </div>

      {/* Search Bar */}
      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search product name, SKU, barcode, or category..."
          className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-slate-300 text-sm focus:ring-2 focus:ring-teal-500 outline-none"
        />
      </div>

      {/* Products Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[920px]">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
              <th className="py-3 px-4">Product & Barcode</th>
              <th className="py-3 px-4">Division & Unit Rule</th>
              <th className="py-3 px-4 text-right">Pricing (Retail / Wholesale)</th>
              <th className="py-3 px-4 text-right">Live Stock Breakdown</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-xs">
            {filtered.map((p) => (
              <tr key={p.id} className="hover:bg-slate-50/70 transition">
                <td className="py-3.5 px-4">
                  <div className="flex items-center gap-3">
                    <img src={p.image_url || '/images/prod-pipes.jpg'} alt={p.name} className="w-12 h-12 rounded-xl object-cover border border-slate-200 shrink-0" />
                    <div>
                      <p className="font-bold text-slate-900">{p.name}</p>
                      <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-0.5">
                        <span className="font-mono font-semibold text-slate-700">{p.sku}</span>
                        <span className="inline-flex items-center gap-1 font-mono bg-slate-100 px-1.5 py-0.5 rounded">
                          <Barcode className="w-3 h-3" /> {p.barcode}
                        </span>
                      </div>
                    </div>
                  </div>
                </td>
                <td className="py-3.5 px-4">
                  <span className={`inline-block text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full ${p.business_code === 'GPTANK' ? 'bg-teal-100 text-teal-800' : 'bg-blue-100 text-blue-800'}`}>
                    {p.business_name}
                  </span>
                  <p className="text-slate-600 mt-1">{p.category}</p>
                  {p.pack_unit ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded mt-1">
                      <Layers className="w-3 h-3" /> 1 {p.pack_unit} = {p.pack_conversion} {p.base_unit}s
                    </span>
                  ) : (
                    <span className="text-[10px] text-slate-400">Unit: {p.base_unit}</span>
                  )}
                </td>
                <td className="py-3.5 px-4 text-right">
                  <p className="font-extrabold text-[#10253B]">{formatNaira(p.retail_price)}</p>
                  <p className="text-teal-700 font-semibold">Whl: {formatNaira(p.wholesale_price)}</p>
                  {user.canSeeCosts && (
                    <p className="text-[10px] text-slate-400">Ref Cost: {formatNaira(p.cost_price)}</p>
                  )}
                </td>
                <td className="py-3.5 px-4 text-right">
                  <p className="font-extrabold text-sm text-emerald-700">
                    {Number(p.total_available).toLocaleString()} {p.base_unit}s
                  </p>
                  <div className="flex items-center justify-end gap-2 mt-0.5 text-[10px]">
                    {p.total_in_transit > 0 && (
                      <span className="bg-indigo-100 text-indigo-800 font-bold px-1.5 py-0.5 rounded">
                        {p.total_in_transit} In-Transit
                      </span>
                    )}
                    {p.total_quarantine > 0 && (
                      <span className="bg-amber-100 text-amber-800 font-bold px-1.5 py-0.5 rounded">
                        {p.total_quarantine} Quarantine
                      </span>
                    )}
                  </div>
                </td>
                <td className="py-3.5 px-4 text-right">
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      onClick={() => setSelectedProduct(p)}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold cursor-pointer"
                    >
                      Warehouses / FIFO
                    </button>
                    {user.canSeeCosts && (
                      <button
                        onClick={() => {
                          setPriceEditProd(p);
                          setPriceForm({ retail_price: p.retail_price, wholesale_price: p.wholesale_price });
                        }}
                        title="Edit Price (Audited)"
                        className="p-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      onClick={() => {
                        setAdjustProd(p);
                        setAdjustForm({ location_id: p.locations[0]?.location_id || locations[0]?.id || '', delta_qty: '-2', reason: 'Damaged during warehouse count' });
                      }}
                      title="Stock Adjustment"
                      className="p-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-700 cursor-pointer"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Product Locations & FIFO Batch Drawer */}
      {selectedProduct && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex justify-end">
          <div className="bg-white w-full max-w-lg h-full overflow-y-auto p-6 shadow-2xl space-y-6">
            <div className="flex items-start justify-between border-b border-slate-200 pb-4">
              <div>
                <span className="text-[10px] font-bold uppercase text-teal-600">{selectedProduct.sku} · Barcode {selectedProduct.barcode}</span>
                <h3 className="text-lg font-extrabold text-[#10253B] mt-0.5">{selectedProduct.name}</h3>
              </div>
              <button onClick={() => setSelectedProduct(null)} className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">Live Stock by Outlet & Warehouse</h4>
              <div className="space-y-2">
                {selectedProduct.locations.map((loc) => (
                  <div key={loc.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs">
                    <div>
                      <p className="font-bold text-slate-900">{loc.location_name}</p>
                      <p className="text-[11px] text-slate-500 uppercase">{loc.location_code} · {loc.location_type}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-extrabold text-emerald-700">{loc.available_qty} avail</p>
                      {(loc.in_transit_qty > 0 || loc.quarantine_qty > 0) && (
                        <p className="text-[10px] text-amber-700">
                          {loc.in_transit_qty > 0 ? `In-Transit: ${loc.in_transit_qty} ` : ''}
                          {loc.quarantine_qty > 0 ? `Quarantine: ${loc.quarantine_qty}` : ''}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {user.canSeeCosts && (
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
                  Active FIFO Cost Layers (Oldest Stock Sold First)
                </h4>
                <div className="space-y-2">
                  {selectedProduct.fifo_batches.map((fb) => (
                    <div key={fb.id} className="p-3 rounded-xl border border-teal-200 bg-teal-50/50 text-xs flex items-center justify-between">
                      <div>
                        <p className="font-bold text-[#10253B]">{fb.batch_code} · {fb.location_name}</p>
                        <p className="text-[11px] text-slate-600">Received: {new Date(fb.received_date).toLocaleDateString('en-NG')}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-extrabold text-teal-800">{formatNaira(fb.unit_cost)} / {selectedProduct.base_unit}</p>
                        <p className="text-[11px] text-slate-600">{fb.remaining_qty} of {fb.initial_qty} left</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal: Add New Warehouse / Outlet */}
      {showAddWarehouse && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <form onSubmit={handleAddWarehouse} className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-[#10253B]">Register New Warehouse / Outlet</h3>
              <button type="button" onClick={() => setShowAddWarehouse(false)}><X className="w-5 h-5" /></button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Business Division</label>
                <select value={whForm.business_id} onChange={(e) => setWhForm({ ...whForm, business_id: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs">
                  <option value="1">Plumbing & Sanitaryware</option>
                  <option value="2">GP Tanks</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Location Type</label>
                <select value={whForm.type} onChange={(e) => setWhForm({ ...whForm, type: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs">
                  <option value="warehouse">Warehouse</option>
                  <option value="outlet">Sales Outlet</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Code *</label>
                <input required placeholder="WH-MKT-6" value={whForm.code} onChange={(e) => setWhForm({ ...whForm, code: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
              </div>
              <div className="col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1">Name *</label>
                <input required placeholder="Market Warehouse 6 (Annex)" value={whForm.name} onChange={(e) => setWhForm({ ...whForm, name: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Address</label>
              <input placeholder="Warehouse Lane C, Major Market" value={whForm.address} onChange={(e) => setWhForm({ ...whForm, address: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
            </div>
            <button type="submit" className="w-full py-2.5 rounded-xl snit-gradient text-white font-bold text-xs cursor-pointer">
              Save Location Live
            </button>
          </form>
        </div>
      )}

      {/* Modal: Add New Product */}
      {showAddProduct && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <form onSubmit={handleAddProduct} className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-3.5 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-[#10253B]">Create New Product + Opening Stock</h3>
              <button type="button" onClick={() => setShowAddProduct(false)}><X className="w-5 h-5" /></button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1">Business</label>
                <select value={prodForm.business_id} onChange={(e) => setProdForm({ ...prodForm, business_id: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs">
                  <option value="1">Plumbing & Sanitaryware</option>
                  <option value="2">GP Tanks</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">SKU *</label>
                <input required placeholder="SNT-VAL-099" value={prodForm.sku} onChange={(e) => setProdForm({ ...prodForm, sku: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Product Name *</label>
              <input required placeholder='Brass Gate Valve 1" Heavy Duty' value={prodForm.name} onChange={(e) => setProdForm({ ...prodForm, name: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1">Base Unit</label>
                <input value={prodForm.base_unit} onChange={(e) => setProdForm({ ...prodForm, base_unit: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Pack Unit</label>
                <input placeholder="bag / carton" value={prodForm.pack_unit} onChange={(e) => setProdForm({ ...prodForm, pack_unit: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Units / Pack</label>
                <input type="number" value={prodForm.pack_conversion} onChange={(e) => setProdForm({ ...prodForm, pack_conversion: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1">Cost (₦) *</label>
                <input required type="number" value={prodForm.cost_price} onChange={(e) => setProdForm({ ...prodForm, cost_price: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Retail (₦) *</label>
                <input required type="number" value={prodForm.retail_price} onChange={(e) => setProdForm({ ...prodForm, retail_price: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Wholesale (₦) *</label>
                <input required type="number" value={prodForm.wholesale_price} onChange={(e) => setProdForm({ ...prodForm, wholesale_price: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1">Opening Warehouse/Outlet</label>
                <select value={prodForm.opening_location_id} onChange={(e) => setProdForm({ ...prodForm, opening_location_id: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs">
                  <option value="">Select location...</option>
                  {locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Opening Qty</label>
                <input type="number" value={prodForm.opening_qty} onChange={(e) => setProdForm({ ...prodForm, opening_qty: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
              </div>
            </div>
            <button type="submit" className="w-full py-2.5 rounded-xl snit-gradient text-white font-bold text-xs cursor-pointer">
              Create Product & Auto-Generate Barcode
            </button>
          </form>
        </div>
      )}

      {/* Modal: Edit Price (Audited) */}
      {priceEditProd && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <form onSubmit={handlePriceSave} className="bg-white rounded-2xl max-w-sm w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[#10253B]">Edit Price (Audit Logged)</h3>
              <button type="button" onClick={() => setPriceEditProd(null)}><X className="w-5 h-5" /></button>
            </div>
            <p className="text-xs text-slate-600">{priceEditProd.name}</p>
            <div>
              <label className="block text-xs font-bold mb-1">Retail Price (₦)</label>
              <input type="number" required value={priceForm.retail_price} onChange={(e) => setPriceForm({ ...priceForm, retail_price: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Wholesale Price (₦)</label>
              <input type="number" required value={priceForm.wholesale_price} onChange={(e) => setPriceForm({ ...priceForm, wholesale_price: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
            </div>
            <button type="submit" className="w-full py-2.5 rounded-xl bg-[#10253B] text-white font-bold text-xs cursor-pointer">
              Save Price & Log Old → New Value
            </button>
          </form>
        </div>
      )}

      {/* Modal: Stock Adjustment */}
      {adjustProd && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <form onSubmit={handleAdjustSave} className="bg-white rounded-2xl max-w-sm w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[#10253B]">Stock Adjustment</h3>
              <button type="button" onClick={() => setAdjustProd(null)}><X className="w-5 h-5" /></button>
            </div>
            <p className="text-xs text-slate-600">{adjustProd.name}</p>
            <div>
              <label className="block text-xs font-bold mb-1">Location</label>
              <select required value={adjustForm.location_id} onChange={(e) => setAdjustForm({ ...adjustForm, location_id: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs">
                {locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Quantity Difference (e.g. -3 or +5)</label>
              <input type="number" required value={adjustForm.delta_qty} onChange={(e) => setAdjustForm({ ...adjustForm, delta_qty: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Mandatory Reason</label>
              <input required value={adjustForm.reason} onChange={(e) => setAdjustForm({ ...adjustForm, reason: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
            </div>
            <button type="submit" className="w-full py-2.5 rounded-xl bg-amber-600 text-white font-bold text-xs cursor-pointer">
              Record Audited Adjustment
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
