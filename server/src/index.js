import express from 'express';
import cors from 'cors';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { db, logAudit } from './db.js';
import { seedIfEmpty } from './seed.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

seedIfEmpty(false);

const app = express();
app.use(cors());
app.use(express.json({ limit: '5mb' }));

// Helper to read actor identity from headers
function getActor(req) {
  return {
    actorName: req.headers['x-actor-name'] || 'Chief Emeka (Owner)',
    actorRole: req.headers['x-actor-role'] || 'Business Owner',
  };
}

// Helper: consume FIFO batches for a product at a location and return exact COGS
function consumeFifo(productId, locationId, qtyNeeded, fallbackUnitCost) {
  let remaining = Number(qtyNeeded);
  let totalCogs = 0;

  const batches = db.prepare(`
    SELECT * FROM fifo_batches
    WHERE product_id = ? AND location_id = ? AND remaining_qty > 0
    ORDER BY received_date ASC, id ASC
  `).all(productId, locationId);

  const updateBatch = db.prepare('UPDATE fifo_batches SET remaining_qty = ? WHERE id = ?');

  for (const b of batches) {
    if (remaining <= 0) break;
    const take = Math.min(remaining, b.remaining_qty);
    totalCogs += take * b.unit_cost;
    updateBatch.run(b.remaining_qty - take, b.id);
    remaining -= take;
  }

  // Fallback if older batch layers were exhausted
  if (remaining > 0) {
    totalCogs += remaining * Number(fallbackUnitCost || 0);
  }
  return Math.round(totalCogs);
}

// Helper: ensure stock_balances row exists
function ensureBalance(productId, locationId) {
  db.prepare(`
    INSERT OR IGNORE INTO stock_balances (product_id, location_id, available_qty, reserved_qty, in_transit_qty, quarantine_qty)
    VALUES (?, ?, 0, 0, 0, 0)
  `).run(productId, locationId);
}

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'snitstores-erp', time: new Date().toISOString() });
});

// Reset demo data (handy during live owner demos!)
app.post('/api/demo/reset', (req, res) => {
  seedIfEmpty(true);
  const { actorName, actorRole } = getActor(req);
  logAudit({
    actorName,
    actorRole,
    action: 'DEMO_DATA_RESET',
    module: 'System',
    entityRef: 'Snitstores DB',
    oldValue: 'Modified state',
    newValue: 'Restored clean demo snapshot',
  });
  res.json({ ok: true, message: 'Demo database reset to clean initial snapshot.' });
});

// ==================== PUBLIC WEBSITE / BOOTSTRAP ====================
app.get('/api/bootstrap', (_req, res) => {
  const businesses = db.prepare('SELECT * FROM businesses ORDER BY id').all();
  const locations = db.prepare(`
    SELECT l.*, b.code as business_code, b.short_name as business_name
    FROM locations l
    JOIN businesses b ON b.id = l.business_id
    ORDER BY l.type DESC, l.id ASC
  `).all();
  const products = db.prepare(`
    SELECT p.*, b.code as business_code, b.short_name as business_name,
      COALESCE((SELECT SUM(available_qty) FROM stock_balances sb WHERE sb.product_id = p.id), 0) as total_available,
      COALESCE((SELECT SUM(in_transit_qty) FROM stock_balances sb WHERE sb.product_id = p.id), 0) as total_in_transit,
      COALESCE((SELECT SUM(quarantine_qty) FROM stock_balances sb WHERE sb.product_id = p.id), 0) as total_quarantine
    FROM products p
    JOIN businesses b ON b.id = p.business_id
    ORDER BY p.featured DESC, p.id ASC
  `).all();
  res.json({ businesses, locations, products });
});

// Public Website Quote / Enquiry submission
app.post('/api/enquiries', (req, res) => {
  const { name, phone, email, division, outlet_pref, message } = req.body;
  if (!name || !phone || !message) {
    return res.status(400).json({ error: 'Name, phone, and message are required.' });
  }
  const result = db.prepare(`
    INSERT INTO enquiries (name, phone, email, division, outlet_pref, message, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, 'new', ?)
  `).run(
    name,
    phone,
    email || '',
    division || 'Plumbing & Sanitaryware',
    outlet_pref || 'Plaza Showroom',
    message,
    new Date().toISOString()
  );
  res.status(201).json({ id: Number(result.lastInsertRowid), ok: true });
});

app.get('/api/enquiries', (_req, res) => {
  const rows = db.prepare('SELECT * FROM enquiries ORDER BY created_at DESC').all();
  res.json(rows);
});

// ==================== EXECUTIVE DASHBOARD ====================
app.get('/api/dashboard', (req, res) => {
  const businessId = req.query.businessId && req.query.businessId !== 'all' ? Number(req.query.businessId) : null;
  const bizWhere = businessId ? 'WHERE business_id = ?' : '';
  const bizParams = businessId ? [businessId] : [];

  const salesSummary = db.prepare(`
    SELECT
      COUNT(*) as total_orders,
      COALESCE(SUM(total_amount), 0) as total_revenue,
      COALESCE(SUM(cogs_amount), 0) as total_cogs,
      COALESCE(SUM(gross_profit), 0) as gross_profit,
      COALESCE(SUM(additional_charge), 0) as total_additional_charges
    FROM sales ${bizWhere}
  `).get(...bizParams);

  const expensesSummary = db.prepare(`
    SELECT COALESCE(SUM(amount), 0) as total_expenses
    FROM expenses
    WHERE status = 'active' ${businessId ? 'AND business_id = ?' : ''}
  `).get(...bizParams);

  const stockValueRow = db.prepare(`
    SELECT
      COALESCE(SUM(sb.available_qty * p.cost_price), 0) as stock_value,
      COALESCE(SUM(sb.in_transit_qty * p.cost_price), 0) as transit_value,
      COALESCE(SUM(sb.in_transit_qty), 0) as transit_units,
      COALESCE(SUM(sb.quarantine_qty), 0) as quarantine_units
    FROM stock_balances sb
    JOIN products p ON p.id = sb.product_id
    ${businessId ? 'WHERE p.business_id = ?' : ''}
  `).get(...bizParams);

  const receivables = db.prepare(`
    SELECT COALESCE(SUM(balance), 0) as total_receivable,
           COUNT(CASE WHEN balance > credit_limit AND credit_limit > 0 THEN 1 END) as over_limit_count
    FROM customers ${bizWhere}
  `).get(...bizParams);

  const payables = db.prepare(`
    SELECT COALESCE(SUM(balance), 0) as total_payable
    FROM suppliers ${bizWhere}
  `).get(...bizParams);

  const cashPosition = db.prepare(`
    SELECT account_name,
      COALESCE(SUM(CASE WHEN entry_type = 'inflow' THEN amount ELSE -amount END), 0) as net_balance
    FROM cash_bank_ledger
    ${bizWhere}
    GROUP BY account_name
  `).all(...bizParams);

  const outletPerformance = db.prepare(`
    SELECT
      l.id, l.code, l.name, b.short_name as business_name,
      COUNT(s.id) as orders,
      COALESCE(SUM(s.total_amount), 0) as revenue,
      COALESCE(SUM(s.gross_profit), 0) as gross_profit,
      COALESCE((SELECT SUM(e.amount) FROM expenses e WHERE e.location_id = l.id AND e.status = 'active'), 0) as expenses
    FROM locations l
    JOIN businesses b ON b.id = l.business_id
    LEFT JOIN sales s ON s.location_id = l.id
    WHERE l.type = 'outlet' ${businessId ? 'AND l.business_id = ?' : ''}
    GROUP BY l.id
    ORDER BY revenue DESC
  `).all(...bizParams);

  const divisionBreakdown = db.prepare(`
    SELECT
      b.id, b.code, b.short_name as name,
      COALESCE((SELECT SUM(total_amount) FROM sales s WHERE s.business_id = b.id), 0) as revenue,
      COALESCE((SELECT SUM(gross_profit) FROM sales s WHERE s.business_id = b.id), 0) as gross_profit,
      COALESCE((SELECT SUM(amount) FROM expenses e WHERE e.business_id = b.id AND e.status = 'active'), 0) as expenses,
      COALESCE((SELECT SUM(sb.available_qty * p.cost_price) FROM stock_balances sb JOIN products p ON p.id = sb.product_id WHERE p.business_id = b.id), 0) as stock_value
    FROM businesses b
    ORDER BY b.id
  `).all();

  const lowStock = db.prepare(`
    SELECT p.sku, p.name, p.reorder_level, p.base_unit, l.name as location_name, sb.available_qty, b.short_name as business_name
    FROM stock_balances sb
    JOIN products p ON p.id = sb.product_id
    JOIN locations l ON l.id = sb.location_id
    JOIN businesses b ON b.id = p.business_id
    WHERE sb.available_qty <= p.reorder_level AND l.type = 'outlet'
    ${businessId ? 'AND p.business_id = ?' : ''}
    ORDER BY sb.available_qty ASC
    LIMIT 8
  `).all(...bizParams);

  const pendingAlerts = db.prepare(`
    SELECT st.id, st.transfer_no, st.status, st.requested_qty, st.sent_qty, st.received_qty, st.discrepancy_qty,
           p.name as product_name, lf.name as from_name, lt.name as to_name, st.is_inter_business
    FROM stock_transfers st
    JOIN products p ON p.id = st.product_id
    JOIN locations lf ON lf.id = st.from_location_id
    JOIN locations lt ON lt.id = st.to_location_id
    WHERE st.status IN ('requested', 'dispatched', 'discrepancy')
    ${businessId ? 'AND (lf.business_id = ? OR lt.business_id = ?)' : ''}
    ORDER BY st.updated_at DESC
    LIMIT 6
  `).all(...(businessId ? [businessId, businessId] : []));

  const recentAudit = db.prepare('SELECT * FROM audit_logs ORDER BY id DESC LIMIT 8').all();
  const recentEnquiries = db.prepare('SELECT * FROM enquiries ORDER BY id DESC LIMIT 4').all();

  const netProfit = salesSummary.gross_profit - expensesSummary.total_expenses;

  res.json({
    kpis: {
      totalRevenue: salesSummary.total_revenue,
      totalCogs: salesSummary.total_cogs,
      grossProfit: salesSummary.gross_profit,
      totalExpenses: expensesSummary.total_expenses,
      netProfit,
      grossMarginPct: salesSummary.total_revenue > 0 ? Number(((salesSummary.gross_profit / salesSummary.total_revenue) * 100).toFixed(1)) : 0,
      totalOrders: salesSummary.total_orders,
      stockValue: stockValueRow.stock_value,
      transitValue: stockValueRow.transit_value,
      transitUnits: stockValueRow.transit_units,
      quarantineUnits: stockValueRow.quarantine_units,
      receivables: receivables.total_receivable,
      overLimitCustomers: receivables.over_limit_count,
      payables: payables.total_payable,
      totalCashBank: cashPosition.reduce((a, c) => a + c.net_balance, 0),
    },
    cashPosition,
    outletPerformance,
    divisionBreakdown,
    lowStock,
    pendingAlerts,
    recentAudit,
    recentEnquiries,
  });
});

// ==================== LOCATIONS (ADD WAREHOUSE / OUTLET DYNAMICALLY) ====================
app.get('/api/locations', (req, res) => {
  const businessId = req.query.businessId && req.query.businessId !== 'all' ? Number(req.query.businessId) : null;
  const rows = db.prepare(`
    SELECT l.*, b.code as business_code, b.short_name as business_name,
      COALESCE((SELECT SUM(sb.available_qty * p.cost_price) FROM stock_balances sb JOIN products p ON p.id = sb.product_id WHERE sb.location_id = l.id), 0) as stock_value,
      COALESCE((SELECT SUM(sb.available_qty) FROM stock_balances sb WHERE sb.location_id = l.id), 0) as total_units
    FROM locations l
    JOIN businesses b ON b.id = l.business_id
    ${businessId ? 'WHERE l.business_id = ?' : ''}
    ORDER BY l.type DESC, l.id ASC
  `).all(...(businessId ? [businessId] : []));
  res.json(rows);
});

app.post('/api/locations', (req, res) => {
  const { business_id, code, name, type, address, phone, manager_name } = req.body;
  if (!business_id || !code || !name || !type) {
    return res.status(400).json({ error: 'Business, code, name, and type are required.' });
  }
  try {
    const result = db.prepare(`
      INSERT INTO locations (business_id, code, name, type, address, phone, hours, manager_name, status)
      VALUES (?, ?, ?, ?, ?, ?, 'Mon–Sat: 7:30 AM – 6:00 PM', ?, 'active')
    `).run(Number(business_id), code.toUpperCase().trim(), name.trim(), type, address || '', phone || '', manager_name || 'Assigned Manager');

    const { actorName, actorRole } = getActor(req);
    logAudit({
      actorName,
      actorRole,
      action: 'LOCATION_CREATED',
      module: 'Locations & Warehouses',
      entityRef: code.toUpperCase(),
      oldValue: 'None',
      newValue: `${name} (${type})`,
    });
    res.status(201).json({ id: Number(result.lastInsertRowid), ok: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ==================== PRODUCTS & MULTI-LOCATION INVENTORY ====================
app.get('/api/products', (req, res) => {
  const businessId = req.query.businessId && req.query.businessId !== 'all' ? Number(req.query.businessId) : null;
  const locationId = req.query.locationId && req.query.locationId !== 'all' ? Number(req.query.locationId) : null;

  const products = db.prepare(`
    SELECT p.*, b.code as business_code, b.short_name as business_name
    FROM products p
    JOIN businesses b ON b.id = p.business_id
    ${businessId ? 'WHERE p.business_id = ?' : ''}
    ORDER BY p.id ASC
  `).all(...(businessId ? [businessId] : []));

  const balances = db.prepare(`
    SELECT sb.*, l.code as location_code, l.name as location_name, l.type as location_type
    FROM stock_balances sb
    JOIN locations l ON l.id = sb.location_id
    ${locationId ? 'WHERE sb.location_id = ?' : ''}
  `).all(...(locationId ? [locationId] : []));

  const batches = db.prepare(`
    SELECT fb.*, l.name as location_name
    FROM fifo_batches fb
    JOIN locations l ON l.id = fb.location_id
    WHERE fb.remaining_qty > 0
    ORDER BY fb.received_date ASC, fb.id ASC
  `).all();

  const balMap = new Map();
  for (const b of balances) {
    if (!balMap.has(b.product_id)) balMap.set(b.product_id, []);
    balMap.get(b.product_id).push(b);
  }
  const batchMap = new Map();
  for (const fb of batches) {
    if (!batchMap.has(fb.product_id)) batchMap.set(fb.product_id, []);
    batchMap.get(fb.product_id).push(fb);
  }

  const enriched = products.map((p) => {
    const locs = balMap.get(p.id) || [];
    const totalAvailable = locs.reduce((a, l) => a + l.available_qty, 0);
    const totalInTransit = locs.reduce((a, l) => a + l.in_transit_qty, 0);
    const totalQuarantine = locs.reduce((a, l) => a + l.quarantine_qty, 0);
    return {
      ...p,
      locations: locs,
      fifo_batches: batchMap.get(p.id) || [],
      total_available: totalAvailable,
      total_in_transit: totalInTransit,
      total_quarantine: totalQuarantine,
      stock_value: totalAvailable * p.cost_price,
    };
  });

  res.json(enriched);
});

app.post('/api/products', (req, res) => {
  const {
    business_id, sku, name, category, brand, spec,
    base_unit, pack_unit, pack_conversion,
    cost_price, retail_price, wholesale_price, reorder_level,
    opening_location_id, opening_qty, image_url
  } = req.body;

  if (!business_id || !sku || !name || !category) {
    return res.status(400).json({ error: 'Business, SKU, name, and category are required.' });
  }
  const barcode = `615${Date.now().toString().slice(-10)}`;
  try {
    const resProd = db.prepare(`
      INSERT INTO products (
        business_id, sku, barcode, name, category, brand, spec,
        base_unit, pack_unit, pack_conversion,
        cost_price, retail_price, wholesale_price, reorder_level, image_url, featured
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)
    `).run(
      Number(business_id), sku.toUpperCase().trim(), barcode, name.trim(), category.trim(),
      brand || 'Snitstores Import', spec || '',
      base_unit || 'piece', pack_unit || null, Number(pack_conversion || 1),
      Number(cost_price || 0), Number(retail_price || 0), Number(wholesale_price || 0),
      Number(reorder_level || 10), image_url || '/images/prod-pipes.jpg'
    );
    const pid = Number(resProd.lastInsertRowid);

    if (opening_location_id && Number(opening_qty) > 0) {
      const qty = Number(opening_qty);
      ensureBalance(pid, Number(opening_location_id));
      db.prepare('UPDATE stock_balances SET available_qty = available_qty + ? WHERE product_id = ? AND location_id = ?')
        .run(qty, pid, Number(opening_location_id));
      db.prepare(`
        INSERT INTO fifo_batches (product_id, location_id, batch_code, received_date, unit_cost, initial_qty, remaining_qty)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(pid, Number(opening_location_id), `OPEN-${pid}`, new Date().toISOString(), Number(cost_price || 0), qty, qty);
    }

    const { actorName, actorRole } = getActor(req);
    logAudit({
      actorName, actorRole, action: 'PRODUCT_CREATED', module: 'Inventory',
      entityRef: sku.toUpperCase(), oldValue: 'None',
      newValue: `${name} | Retail ₦${Number(retail_price).toLocaleString()} | Opening: ${opening_qty || 0}`,
    });

    res.status(201).json({ id: pid, barcode, ok: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Edit product price (logged to audit trail with old -> new values — Acceptance Test #13!)
app.patch('/api/products/:id/price', (req, res) => {
  const id = Number(req.params.id);
  const { retail_price, wholesale_price } = req.body;
  const old = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
  if (!old) return res.status(404).json({ error: 'Product not found' });

  const newRetail = retail_price !== undefined ? Number(retail_price) : old.retail_price;
  const newWholesale = wholesale_price !== undefined ? Number(wholesale_price) : old.wholesale_price;

  db.prepare('UPDATE products SET retail_price = ?, wholesale_price = ? WHERE id = ?')
    .run(newRetail, newWholesale, id);

  const { actorName, actorRole } = getActor(req);
  logAudit({
    actorName, actorRole, action: 'PRICE_UPDATE', module: 'Inventory', entityRef: old.sku,
    oldValue: `Retail ₦${old.retail_price.toLocaleString()} / Wholesale ₦${old.wholesale_price.toLocaleString()}`,
    newValue: `Retail ₦${newRetail.toLocaleString()} / Wholesale ₦${newWholesale.toLocaleString()}`,
  });

  res.json({ ok: true });
});

// Stock Adjustment (with reason & audit trail — Acceptance Test #13)
app.post('/api/stock/adjust', (req, res) => {
  const { product_id, location_id, delta_qty, reason } = req.body;
  if (!product_id || !location_id || !delta_qty || !reason) {
    return res.status(400).json({ error: 'Product, location, quantity change, and reason are required.' });
  }
  const pid = Number(product_id);
  const lid = Number(location_id);
  const delta = Number(delta_qty);

  ensureBalance(pid, lid);
  const bal = db.prepare('SELECT * FROM stock_balances WHERE product_id = ? AND location_id = ?').get(pid, lid);
  const prod = db.prepare('SELECT * FROM products WHERE id = ?').get(pid);
  const loc = db.prepare('SELECT * FROM locations WHERE id = ?').get(lid);
  const nextQty = Math.max(0, bal.available_qty + delta);

  db.prepare('UPDATE stock_balances SET available_qty = ? WHERE product_id = ? AND location_id = ?')
    .run(nextQty, pid, lid);

  const { actorName, actorRole } = getActor(req);
  logAudit({
    actorName, actorRole, action: 'STOCK_ADJUSTMENT', module: 'Inventory',
    entityRef: `${prod.sku} @ ${loc.code}`,
    oldValue: `${bal.available_qty} ${prod.base_unit}`,
    newValue: `${nextQty} ${prod.base_unit} (${delta > 0 ? '+' : ''}${delta} · Value ₦${Math.abs(delta * prod.cost_price).toLocaleString()} · Reason: ${reason})`,
  });

  res.json({ ok: true, new_qty: nextQty });
});

// ==================== CONTROLLED STOCK TRANSFERS (5-STAGE WORKFLOW) ====================
app.get('/api/transfers', (req, res) => {
  const businessId = req.query.businessId && req.query.businessId !== 'all' ? Number(req.query.businessId) : null;
  const rows = db.prepare(`
    SELECT st.*,
      p.sku, p.name as product_name, p.base_unit, p.pack_unit, p.pack_conversion,
      lf.code as from_code, lf.name as from_name, lf.business_id as from_biz_id,
      lt.code as to_code, lt.name as to_name, lt.business_id as to_biz_id
    FROM stock_transfers st
    JOIN products p ON p.id = st.product_id
    JOIN locations lf ON lf.id = st.from_location_id
    JOIN locations lt ON lt.id = st.to_location_id
    ${businessId ? 'WHERE lf.business_id = ? OR lt.business_id = ?' : ''}
    ORDER BY st.id DESC
  `).all(...(businessId ? [businessId, businessId] : []));
  res.json(rows);
});

app.post('/api/transfers', (req, res) => {
  const { from_location_id, to_location_id, product_id, requested_qty, notes } = req.body;
  if (!from_location_id || !to_location_id || !product_id || !requested_qty) {
    return res.status(400).json({ error: 'All transfer fields are required.' });
  }
  if (Number(from_location_id) === Number(to_location_id)) {
    return res.status(400).json({ error: 'Source and destination locations must be different.' });
  }
  const fromLoc = db.prepare('SELECT * FROM locations WHERE id = ?').get(Number(from_location_id));
  const toLoc = db.prepare('SELECT * FROM locations WHERE id = ?').get(Number(to_location_id));
  const prod = db.prepare('SELECT * FROM products WHERE id = ?').get(Number(product_id));
  if (!fromLoc || !toLoc || !prod) return res.status(404).json({ error: 'Invalid location or product.' });

  const isInterBiz = fromLoc.business_id !== toLoc.business_id ? 1 : 0;
  const transferNo = `TRF-2026-${String(Math.floor(1000 + Math.random() * 9000))}`;
  const now = new Date().toISOString();
  const { actorName, actorRole } = getActor(req);

  const result = db.prepare(`
    INSERT INTO stock_transfers (
      transfer_no, from_location_id, to_location_id, product_id,
      requested_qty, unit_cost, is_inter_business, status, requested_by, notes, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, 'requested', ?, ?, ?, ?)
  `).run(
    transferNo, fromLoc.id, toLoc.id, prod.id,
    Number(requested_qty), prod.cost_price, isInterBiz, actorName, notes || '', now, now
  );

  logAudit({
    actorName, actorRole, action: isInterBiz ? 'INTER_BIZ_TRANSFER_REQUEST' : 'TRANSFER_REQUESTED',
    module: 'Stock Transfers', entityRef: transferNo,
    oldValue: `${fromLoc.code} -> ${toLoc.code}`,
    newValue: `${requested_qty} ${prod.base_unit} of ${prod.sku}`,
  });

  res.status(201).json({ id: Number(result.lastInsertRowid), transfer_no: transferNo, ok: true });
});

app.post('/api/transfers/:id/action', (req, res) => {
  const id = Number(req.params.id);
  const { action, qty, resolution_note } = req.body;
  const trf = db.prepare('SELECT * FROM stock_transfers WHERE id = ?').get(id);
  if (!trf) return res.status(404).json({ error: 'Transfer not found.' });

  const { actorName, actorRole } = getActor(req);
  const now = new Date().toISOString();

  if (action === 'approve') {
    const approvedQty = Number(qty || trf.requested_qty);
    db.prepare(`UPDATE stock_transfers SET status = 'approved', approved_qty = ?, approved_by = ?, updated_at = ? WHERE id = ?`)
      .run(approvedQty, actorName, now, id);
    logAudit({ actorName, actorRole, action: 'TRANSFER_APPROVED', module: 'Stock Transfers', entityRef: trf.transfer_no, oldValue: 'requested', newValue: `approved (${approvedQty})` });
    return res.json({ ok: true });
  }

  if (action === 'reject') {
    db.prepare(`UPDATE stock_transfers SET status = 'rejected', approved_by = ?, resolution_note = ?, updated_at = ? WHERE id = ?`)
      .run(actorName, resolution_note || 'Rejected by manager', now, id);
    logAudit({ actorName, actorRole, action: 'TRANSFER_REJECTED', module: 'Stock Transfers', entityRef: trf.transfer_no, oldValue: trf.status, newValue: 'rejected' });
    return res.json({ ok: true });
  }

  if (action === 'dispatch') {
    const sentQty = Number(qty || trf.approved_qty || trf.requested_qty);
    ensureBalance(trf.product_id, trf.from_location_id);
    ensureBalance(trf.product_id, trf.to_location_id);

    const fromBal = db.prepare('SELECT available_qty FROM stock_balances WHERE product_id = ? AND location_id = ?').get(trf.product_id, trf.from_location_id);
    if (fromBal.available_qty < sentQty) {
      return res.status(400).json({ error: `Insufficient stock at sending location (available: ${fromBal.available_qty}).` });
    }

    // Deduct from source, add to destination's IN-TRANSIT (never counted twice!)
    db.prepare('UPDATE stock_balances SET available_qty = available_qty - ? WHERE product_id = ? AND location_id = ?')
      .run(sentQty, trf.product_id, trf.from_location_id);
    db.prepare('UPDATE stock_balances SET in_transit_qty = in_transit_qty + ? WHERE product_id = ? AND location_id = ?')
      .run(sentQty, trf.product_id, trf.to_location_id);

    db.prepare(`UPDATE stock_transfers SET status = 'dispatched', sent_qty = ?, updated_at = ? WHERE id = ?`)
      .run(sentQty, now, id);

    logAudit({ actorName, actorRole, action: 'TRANSFER_DISPATCHED', module: 'Stock Transfers', entityRef: trf.transfer_no, oldValue: 'approved', newValue: `dispatched ${sentQty} (now in-transit)` });
    return res.json({ ok: true });
  }

  if (action === 'receive') {
    const receivedQty = Number(qty ?? trf.sent_qty);
    const discrepancy = trf.sent_qty - receivedQty;
    const nextStatus = discrepancy !== 0 ? 'discrepancy' : 'reconciled';

    ensureBalance(trf.product_id, trf.to_location_id);
    // Clear in-transit and add ONLY actually received units!
    db.prepare('UPDATE stock_balances SET in_transit_qty = MAX(0, in_transit_qty - ?), available_qty = available_qty + ? WHERE product_id = ? AND location_id = ?')
      .run(trf.sent_qty, receivedQty, trf.product_id, trf.to_location_id);

    // Add FIFO batch for received goods at destination
    if (receivedQty > 0) {
      db.prepare(`
        INSERT INTO fifo_batches (product_id, location_id, batch_code, received_date, unit_cost, initial_qty, remaining_qty)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(trf.product_id, trf.to_location_id, trf.transfer_no, now, trf.unit_cost, receivedQty, receivedQty);
    }

    db.prepare(`
      UPDATE stock_transfers
      SET status = ?, received_qty = ?, discrepancy_qty = ?, resolution_note = ?, updated_at = ?
      WHERE id = ?
    `).run(
      nextStatus,
      receivedQty,
      discrepancy,
      discrepancy !== 0 ? (resolution_note || `Shortage/excess of ${discrepancy} flagged upon receiving.`) : 'Matched cleanly on arrival.',
      now,
      id
    );

    logAudit({
      actorName, actorRole,
      action: discrepancy !== 0 ? 'TRANSFER_DISCREPANCY' : 'TRANSFER_RECEIVED',
      module: 'Stock Transfers', entityRef: trf.transfer_no,
      oldValue: `Sent: ${trf.sent_qty}`,
      newValue: discrepancy !== 0 ? `Received: ${receivedQty} (Discrepancy: ${discrepancy} FLAGGED)` : `Received: ${receivedQty} (Matched)`,
    });
    return res.json({ ok: true, status: nextStatus, discrepancy_qty: discrepancy });
  }

  if (action === 'reconcile') {
    db.prepare(`UPDATE stock_transfers SET status = 'reconciled', resolution_note = ?, updated_at = ? WHERE id = ?`)
      .run(resolution_note || 'Investigated and reconciled by management', now, id);
    logAudit({
      actorName, actorRole, action: 'DISCREPANCY_RECONCILED', module: 'Stock Transfers',
      entityRef: trf.transfer_no, oldValue: `Discrepancy: ${trf.discrepancy_qty}`,
      newValue: `Resolved: ${resolution_note || 'Reconciled by management'}`,
    });
    return res.json({ ok: true });
  }

  return res.status(400).json({ error: 'Unknown transfer action.' });
});

// ==================== POINT OF SALE (POS) & SALES ====================
app.get('/api/sales', (req, res) => {
  const businessId = req.query.businessId && req.query.businessId !== 'all' ? Number(req.query.businessId) : null;
  const locationId = req.query.locationId && req.query.locationId !== 'all' ? Number(req.query.locationId) : null;

  const clauses = [];
  const params = [];
  if (businessId) { clauses.push('s.business_id = ?'); params.push(businessId); }
  if (locationId) { clauses.push('s.location_id = ?'); params.push(locationId); }
  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';

  const sales = db.prepare(`
    SELECT s.*, l.name as location_name, l.code as location_code, b.short_name as business_name
    FROM sales s
    JOIN locations l ON l.id = s.location_id
    JOIN businesses b ON b.id = s.business_id
    ${where}
    ORDER BY s.id DESC
    LIMIT 60
  `).all(...params);

  const itemsStmt = db.prepare('SELECT * FROM sale_items WHERE sale_id = ?');
  const withItems = sales.map((s) => ({ ...s, items: itemsStmt.all(s.id) }));
  res.json(withItems);
});

app.post('/api/sales', (req, res) => {
  const {
    location_id, customer_id, customer_name, price_tier,
    items, discount_amount, additional_charge, additional_charge_label,
    payment_cash, payment_transfer, payment_card, payment_credit
  } = req.body;

  if (!location_id || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Outlet location and at least one cart item are required.' });
  }

  const loc = db.prepare('SELECT * FROM locations WHERE id = ?').get(Number(location_id));
  if (!loc) return res.status(404).json({ error: 'Outlet not found.' });

  const { actorName, actorRole } = getActor(req);
  const now = new Date().toISOString();

  // Validate stock availability first (protects against overselling last item!)
  const preparedItems = [];
  let subtotal = 0;

  for (const it of items) {
    const prod = db.prepare('SELECT * FROM products WHERE id = ?').get(Number(it.product_id));
    if (!prod) return res.status(404).json({ error: `Product #${it.product_id} not found.` });

    const usePack = Boolean(it.use_pack && prod.pack_unit && prod.pack_conversion > 1);
    const qtyEntered = Number(it.qty);
    const baseQtyDeducted = usePack ? qtyEntered * prod.pack_conversion : qtyEntered;
    const baseUnitPrice = price_tier === 'wholesale' ? prod.wholesale_price : prod.retail_price;
    const unitPrice = usePack ? baseUnitPrice * prod.pack_conversion : baseUnitPrice;
    const lineTotal = Math.round(qtyEntered * unitPrice);

    ensureBalance(prod.id, loc.id);
    const bal = db.prepare('SELECT available_qty FROM stock_balances WHERE product_id = ? AND location_id = ?').get(prod.id, loc.id);
    if (bal.available_qty < baseQtyDeducted) {
      return res.status(400).json({
        error: `Insufficient stock for ${prod.name} at ${loc.name}. Needed ${baseQtyDeducted} ${prod.base_unit}, available: ${bal.available_qty}.`,
      });
    }

    subtotal += lineTotal;
    preparedItems.push({
      prod,
      unit_label: usePack ? `${prod.pack_unit} (${prod.pack_conversion} ${prod.base_unit})` : prod.base_unit,
      qty_entered: qtyEntered,
      base_qty_deducted: baseQtyDeducted,
      unit_price: unitPrice,
      line_total: lineTotal,
    });
  }

  const disc = Number(discount_amount || 0);
  const addChg = Number(additional_charge || 0);
  const totalAmount = Math.max(0, subtotal - disc + addChg);

  const pCash = Number(payment_cash || 0);
  const pTransfer = Number(payment_transfer || 0);
  const pCard = Number(payment_card || 0);
  const pCredit = Number(payment_credit || 0);

  if (Math.abs((pCash + pTransfer + pCard + pCredit) - totalAmount) > 1) {
    return res.status(400).json({
      error: `Split payments (₦${(pCash + pTransfer + pCard + pCredit).toLocaleString()}) must equal final invoice total (₦${totalAmount.toLocaleString()}).`,
    });
  }

  // Deduct stock + calculate REAL FIFO COGS
  let totalCogs = 0;
  for (const pi of preparedItems) {
    db.prepare('UPDATE stock_balances SET available_qty = available_qty - ? WHERE product_id = ? AND location_id = ?')
      .run(pi.base_qty_deducted, pi.prod.id, loc.id);
    pi.fifo_cogs = consumeFifo(pi.prod.id, loc.id, pi.base_qty_deducted, pi.prod.cost_price);
    totalCogs += pi.fifo_cogs;
  }

  const grossProfit = totalAmount - totalCogs;
  const invoiceNo = `INV-${loc.code.replace('OUT-', '')}-${Date.now().toString().slice(-4)}`;

  const saleRes = db.prepare(`
    INSERT INTO sales (
      invoice_no, business_id, location_id, customer_id, customer_name, price_tier,
      subtotal, discount_amount, additional_charge, additional_charge_label, total_amount,
      cogs_amount, gross_profit, payment_cash, payment_transfer, payment_card, payment_credit,
      cashier_name, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    invoiceNo, loc.business_id, loc.id, customer_id ? Number(customer_id) : null,
    customer_name || 'Walk-in Customer', price_tier || 'retail',
    subtotal, disc, addChg, additional_charge_label || 'Logistics & Handling', totalAmount,
    totalCogs, grossProfit, pCash, pTransfer, pCard, pCredit, actorName, now
  );
  const saleId = Number(saleRes.lastInsertRowid);

  const insertItem = db.prepare(`
    INSERT INTO sale_items (sale_id, product_id, product_name, unit_label, qty_entered, base_qty_deducted, unit_price, line_total, fifo_cogs)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const pi of preparedItems) {
    insertItem.run(saleId, pi.prod.id, pi.prod.name, pi.unit_label, pi.qty_entered, pi.base_qty_deducted, pi.unit_price, pi.line_total, pi.fifo_cogs);
  }

  // Record Cash & Bank inflows
  const insertLedger = db.prepare(`
    INSERT INTO cash_bank_ledger (business_id, location_id, account_name, entry_type, category, reference, amount, recorded_by, created_at)
    VALUES (?, ?, ?, 'inflow', ?, ?, ?, ?, ?)
  `);
  if (pCash > 0) insertLedger.run(loc.business_id, loc.id, 'Cash Drawer', 'POS Sale', invoiceNo, pCash, actorName, now);
  if (pTransfer > 0) insertLedger.run(loc.business_id, loc.id, 'Zenith Bank Corporate', 'POS Bank Transfer', invoiceNo, pTransfer, actorName, now);
  if (pCard > 0) insertLedger.run(loc.business_id, loc.id, 'GTBank Operations', 'POS Card Settlement', invoiceNo, pCard, actorName, now);

  // Handle Credit Balance + Credit Limit Warning (warns without blocking — Acceptance Test #7!)
  let creditWarning = null;
  if (pCredit > 0 && customer_id) {
    const cust = db.prepare('SELECT * FROM customers WHERE id = ?').get(Number(customer_id));
    if (cust) {
      const newBal = cust.balance + pCredit;
      db.prepare('UPDATE customers SET balance = ? WHERE id = ?').run(newBal, cust.id);
      if (cust.credit_limit > 0 && newBal > cust.credit_limit) {
        creditWarning = `Credit limit exceeded for ${cust.name} (Limit: ₦${cust.credit_limit.toLocaleString()}, New Balance: ₦${newBal.toLocaleString()}). Sale completed and flagged for management.`;
        logAudit({
          actorName, actorRole, action: 'CREDIT_LIMIT_WARNING', module: 'Sales & Credit', entityRef: invoiceNo,
          oldValue: `Balance ₦${cust.balance.toLocaleString()} (Limit ₦${cust.credit_limit.toLocaleString()})`,
          newValue: `New Balance ₦${newBal.toLocaleString()} — Warning Logged`,
        });
      }
    }
  }

  logAudit({
    actorName, actorRole, action: 'POS_SALE_COMPLETED', module: 'Point of Sale', entityRef: invoiceNo,
    oldValue: `${loc.name} (${price_tier})`,
    newValue: `Total ₦${totalAmount.toLocaleString()} | FIFO COGS ₦${totalCogs.toLocaleString()} | Profit ₦${grossProfit.toLocaleString()}`,
  });

  const createdSale = db.prepare(`
    SELECT s.*, l.name as location_name, l.address as location_address, l.phone as location_phone, b.short_name as business_name
    FROM sales s
    JOIN locations l ON l.id = s.location_id
    JOIN businesses b ON b.id = s.business_id
    WHERE s.id = ?
  `).get(saleId);
  createdSale.items = db.prepare('SELECT * FROM sale_items WHERE sale_id = ?').all(saleId);

  res.status(201).json({ ok: true, sale: createdSale, creditWarning });
});

// ==================== CUSTOMERS, CREDIT & RETURNS QUARANTINE ====================
app.get('/api/customers', (req, res) => {
  const businessId = req.query.businessId && req.query.businessId !== 'all' ? Number(req.query.businessId) : null;
  const customers = db.prepare(`
    SELECT c.*, b.short_name as business_name
    FROM customers c
    JOIN businesses b ON b.id = c.business_id
    ${businessId ? 'WHERE c.business_id = ?' : ''}
    ORDER BY c.balance DESC, c.name ASC
  `).all(...(businessId ? [businessId] : []));
  const payments = db.prepare(`
    SELECT cp.*, c.name as customer_name
    FROM customer_payments cp
    JOIN customers c ON c.id = cp.customer_id
    ${businessId ? 'WHERE cp.business_id = ?' : ''}
    ORDER BY cp.id DESC LIMIT 30
  `).all(...(businessId ? [businessId] : []));
  res.json({ customers, payments });
});

app.post('/api/customers', (req, res) => {
  const { business_id, name, phone, email, type, credit_limit } = req.body;
  if (!business_id || !name) return res.status(400).json({ error: 'Business and customer name required.' });
  const result = db.prepare(`
    INSERT INTO customers (business_id, name, phone, email, type, credit_limit, balance, created_at)
    VALUES (?, ?, ?, ?, ?, ?, 0, ?)
  `).run(Number(business_id), name.trim(), phone || '', email || '', type || 'Wholesale', Number(credit_limit || 0), new Date().toISOString());
  res.status(201).json({ id: Number(result.lastInsertRowid), ok: true });
});

app.post('/api/customers/:id/payment', (req, res) => {
  const id = Number(req.params.id);
  const { amount, payment_method, reference } = req.body;
  const cust = db.prepare('SELECT * FROM customers WHERE id = ?').get(id);
  if (!cust) return res.status(404).json({ error: 'Customer not found.' });

  const payAmt = Number(amount);
  if (!payAmt || payAmt <= 0) return res.status(400).json({ error: 'Enter a valid payment amount.' });

  const newBal = Math.max(0, cust.balance - payAmt);
  const now = new Date().toISOString();
  const { actorName, actorRole } = getActor(req);

  // Pick first outlet for the customer's business
  const loc = db.prepare("SELECT id FROM locations WHERE business_id = ? AND type = 'outlet' LIMIT 1").get(cust.business_id);

  db.prepare('UPDATE customers SET balance = ? WHERE id = ?').run(newBal, id);
  db.prepare(`
    INSERT INTO customer_payments (customer_id, business_id, location_id, amount, payment_method, reference, recorded_by, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, cust.business_id, loc.id, payAmt, payment_method || 'Zenith Bank Corporate', reference || `PAY-${Date.now().toString().slice(-4)}`, actorName, now);

  db.prepare(`
    INSERT INTO cash_bank_ledger (business_id, location_id, account_name, entry_type, category, reference, amount, recorded_by, created_at)
    VALUES (?, ?, ?, 'inflow', 'Customer Credit Instalment', ?, ?, ?, ?)
  `).run(cust.business_id, loc.id, payment_method || 'Zenith Bank Corporate', `${cust.name} (${reference || 'Instalment'})`, payAmt, actorName, now);

  logAudit({
    actorName, actorRole, action: 'CUSTOMER_INSTALMENT', module: 'Customers & Credit', entityRef: cust.name,
    oldValue: `Balance ₦${cust.balance.toLocaleString()}`,
    newValue: `Paid ₦${payAmt.toLocaleString()} -> Balance ₦${newBal.toLocaleString()}`,
  });

  res.json({ ok: true, new_balance: newBal });
});

// Returns & Quarantine (Acceptance Test #8!)
app.get('/api/returns', (req, res) => {
  const businessId = req.query.businessId && req.query.businessId !== 'all' ? Number(req.query.businessId) : null;
  const rows = db.prepare(`
    SELECT r.*, l.name as location_name, b.short_name as business_name
    FROM returns r
    JOIN locations l ON l.id = r.location_id
    JOIN businesses b ON b.id = r.business_id
    ${businessId ? 'WHERE r.business_id = ?' : ''}
    ORDER BY r.id DESC
  `).all(...(businessId ? [businessId] : []));
  res.json(rows);
});

app.post('/api/returns', (req, res) => {
  const { sale_id, product_id, qty, deduction_amount, refund_method, reason } = req.body;
  const sale = db.prepare('SELECT * FROM sales WHERE id = ?').get(Number(sale_id));
  if (!sale) return res.status(404).json({ error: 'Original invoice not found.' });

  const item = db.prepare('SELECT * FROM sale_items WHERE sale_id = ? AND product_id = ?').get(sale.id, Number(product_id));
  if (!item) return res.status(400).json({ error: 'Selected product was not on that invoice.' });

  const retQty = Number(qty || 1);
  const grossVal = Math.round((item.line_total / item.qty_entered) * retQty);
  const deduction = Number(deduction_amount || 0);
  const netRefund = Math.max(0, grossVal - deduction);
  const retNo = `RET-2026-${Date.now().toString().slice(-4)}`;
  const now = new Date().toISOString();
  const { actorName, actorRole } = getActor(req);

  db.prepare(`
    INSERT INTO returns (
      return_no, sale_id, invoice_no, business_id, location_id, product_id, product_name,
      qty, gross_value, deduction_amount, net_refund, refund_method, quarantine_status, reason, handled_by, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'quarantined', ?, ?, ?)
  `).run(
    retNo, sale.id, sale.invoice_no, sale.business_id, sale.location_id,
    item.product_id, item.product_name, retQty, grossVal, deduction, netRefund,
    refund_method || 'Cash Drawer', reason || 'Customer return', actorName, now
  );

  // Returned goods ALWAYS go to QUARANTINE first!
  ensureBalance(item.product_id, sale.location_id);
  db.prepare('UPDATE stock_balances SET quarantine_qty = quarantine_qty + ? WHERE product_id = ? AND location_id = ?')
    .run(retQty, item.product_id, sale.location_id);

  if (refund_method && refund_method !== 'Store Credit' && netRefund > 0) {
    db.prepare(`
      INSERT INTO cash_bank_ledger (business_id, location_id, account_name, entry_type, category, reference, amount, recorded_by, created_at)
      VALUES (?, ?, ?, 'outflow', 'Customer Return Refund', ?, ?, ?, ?)
    `).run(sale.business_id, sale.location_id, refund_method, retNo, netRefund, actorName, now);
  }

  logAudit({
    actorName, actorRole, action: 'RETURN_QUARANTINED', module: 'Returns & Quarantine', entityRef: retNo,
    oldValue: `${sale.invoice_no} (${retQty}x ${item.product_name})`,
    newValue: `Quarantined · Deduction ₦${deduction.toLocaleString()} · Net Refund ₦${netRefund.toLocaleString()}`,
  });

  res.status(201).json({ ok: true, return_no: retNo, net_refund: netRefund });
});

app.post('/api/returns/:id/quarantine-decision', (req, res) => {
  const id = Number(req.params.id);
  const { decision } = req.body; // 'restocked' | 'damaged' | 'written_off'
  const ret = db.prepare('SELECT * FROM returns WHERE id = ?').get(id);
  if (!ret) return res.status(404).json({ error: 'Return record not found.' });
  if (ret.quarantine_status !== 'quarantined') {
    return res.status(400).json({ error: 'Return has already been processed out of quarantine.' });
  }

  db.prepare('UPDATE stock_balances SET quarantine_qty = MAX(0, quarantine_qty - ?) WHERE product_id = ? AND location_id = ?')
    .run(ret.qty, ret.product_id, ret.location_id);

  if (decision === 'restocked') {
    db.prepare('UPDATE stock_balances SET available_qty = available_qty + ? WHERE product_id = ? AND location_id = ?')
      .run(ret.qty, ret.product_id, ret.location_id);
  }

  db.prepare('UPDATE returns SET quarantine_status = ? WHERE id = ?').run(decision, id);
  const { actorName, actorRole } = getActor(req);
  logAudit({
    actorName, actorRole, action: 'QUARANTINE_DECISION', module: 'Returns & Quarantine', entityRef: ret.return_no,
    oldValue: 'quarantined', newValue: `${decision.toUpperCase()} (${ret.qty}x ${ret.product_name})`,
  });

  res.json({ ok: true });
});

// ==================== PURCHASING, SUPPLIERS & EXPENSES ====================
app.get('/api/purchasing', (req, res) => {
  const businessId = req.query.businessId && req.query.businessId !== 'all' ? Number(req.query.businessId) : null;
  const suppliers = db.prepare(`
    SELECT s.*, b.short_name as business_name
    FROM suppliers s JOIN businesses b ON b.id = s.business_id
    ${businessId ? 'WHERE s.business_id = ?' : ''}
    ORDER BY s.balance DESC
  `).all(...(businessId ? [businessId] : []));

  const orders = db.prepare(`
    SELECT po.*, s.name as supplier_name, p.name as product_name, p.base_unit, l.name as location_name, b.short_name as business_name
    FROM purchase_orders po
    JOIN suppliers s ON s.id = po.supplier_id
    JOIN products p ON p.id = po.product_id
    JOIN locations l ON l.id = po.location_id
    JOIN businesses b ON b.id = po.business_id
    ${businessId ? 'WHERE po.business_id = ?' : ''}
    ORDER BY po.id DESC
  `).all(...(businessId ? [businessId] : []));

  res.json({ suppliers, orders });
});

app.post('/api/purchasing/receive', (req, res) => {
  const { supplier_id, location_id, product_id, qty, unit_cost, amount_paid, payment_method } = req.body;
  const sup = db.prepare('SELECT * FROM suppliers WHERE id = ?').get(Number(supplier_id));
  const loc = db.prepare('SELECT * FROM locations WHERE id = ?').get(Number(location_id));
  const prod = db.prepare('SELECT * FROM products WHERE id = ?').get(Number(product_id));
  if (!sup || !loc || !prod) return res.status(400).json({ error: 'Valid supplier, warehouse, and product are required.' });

  const q = Number(qty);
  const uc = Number(unit_cost);
  const totalCost = Math.round(q * uc);
  const paid = Number(amount_paid || 0);
  const unpaid = Math.max(0, totalCost - paid);
  const poNo = `PO-2026-${Date.now().toString().slice(-4)}`;
  const now = new Date().toISOString();
  const { actorName, actorRole } = getActor(req);

  db.prepare(`
    INSERT INTO purchase_orders (po_no, business_id, supplier_id, location_id, product_id, qty, unit_cost, total_cost, amount_paid, status, created_by, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'received', ?, ?)
  `).run(poNo, sup.business_id, sup.id, loc.id, prod.id, q, uc, totalCost, paid, actorName, now);

  // Stock increases ONLY when received + new FIFO cost batch added!
  ensureBalance(prod.id, loc.id);
  db.prepare('UPDATE stock_balances SET available_qty = available_qty + ? WHERE product_id = ? AND location_id = ?')
    .run(q, prod.id, loc.id);
  db.prepare(`
    INSERT INTO fifo_batches (product_id, location_id, batch_code, received_date, unit_cost, initial_qty, remaining_qty)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(prod.id, loc.id, poNo, now, uc, q, q);

  // Update supplier payable & latest reference cost
  if (unpaid > 0) {
    db.prepare('UPDATE suppliers SET balance = balance + ? WHERE id = ?').run(unpaid, sup.id);
  }
  db.prepare('UPDATE products SET cost_price = ? WHERE id = ?').run(uc, prod.id);

  if (paid > 0) {
    db.prepare(`
      INSERT INTO cash_bank_ledger (business_id, location_id, account_name, entry_type, category, reference, amount, recorded_by, created_at)
      VALUES (?, ?, ?, 'outflow', 'Supplier PO Payment', ?, ?, ?, ?)
    `).run(sup.business_id, loc.id, payment_method || 'Zenith Bank Corporate', `${poNo} · ${sup.name}`, paid, actorName, now);
  }

  logAudit({
    actorName, actorRole, action: 'GOODS_RECEIVED_PO', module: 'Purchasing', entityRef: poNo,
    oldValue: `${sup.name}`,
    newValue: `+${q} ${prod.base_unit} @ ₦${uc.toLocaleString()} (FIFO Layer Added) · Paid ₦${paid.toLocaleString()} / Bal +₦${unpaid.toLocaleString()}`,
  });

  res.status(201).json({ ok: true, po_no: poNo });
});

app.post('/api/suppliers/:id/payment', (req, res) => {
  const id = Number(req.params.id);
  const { amount, payment_method } = req.body;
  const sup = db.prepare('SELECT * FROM suppliers WHERE id = ?').get(id);
  if (!sup) return res.status(404).json({ error: 'Supplier not found.' });

  const pay = Number(amount);
  const nextBal = Math.max(0, sup.balance - pay);
  const now = new Date().toISOString();
  const { actorName, actorRole } = getActor(req);
  const loc = db.prepare('SELECT id FROM locations WHERE business_id = ? LIMIT 1').get(sup.business_id);

  db.prepare('UPDATE suppliers SET balance = ? WHERE id = ?').run(nextBal, id);
  db.prepare(`
    INSERT INTO cash_bank_ledger (business_id, location_id, account_name, entry_type, category, reference, amount, recorded_by, created_at)
    VALUES (?, ?, ?, 'outflow', 'Supplier Balance Payment', ?, ?, ?, ?)
  `).run(sup.business_id, loc.id, payment_method || 'Zenith Bank Corporate', sup.name, pay, actorName, now);

  logAudit({
    actorName, actorRole, action: 'SUPPLIER_PAYMENT', module: 'Purchasing', entityRef: sup.name,
    oldValue: `Payable ₦${sup.balance.toLocaleString()}`, newValue: `Paid ₦${pay.toLocaleString()} -> ₦${nextBal.toLocaleString()}`,
  });
  res.json({ ok: true, new_balance: nextBal });
});

// Expenses
app.get('/api/expenses', (req, res) => {
  const businessId = req.query.businessId && req.query.businessId !== 'all' ? Number(req.query.businessId) : null;
  const rows = db.prepare(`
    SELECT e.*, l.name as location_name, b.short_name as business_name
    FROM expenses e
    JOIN locations l ON l.id = e.location_id
    JOIN businesses b ON b.id = e.business_id
    ${businessId ? 'WHERE e.business_id = ?' : ''}
    ORDER BY e.id DESC
  `).all(...(businessId ? [businessId] : []));
  res.json(rows);
});

app.post('/api/expenses', (req, res) => {
  const { location_id, category, description, amount, payment_method } = req.body;
  const loc = db.prepare('SELECT * FROM locations WHERE id = ?').get(Number(location_id));
  if (!loc || !category || !description || !amount) {
    return res.status(400).json({ error: 'Location, category, description, and amount are required.' });
  }
  const amt = Number(amount);
  const now = new Date().toISOString();
  const { actorName, actorRole } = getActor(req);

  const result = db.prepare(`
    INSERT INTO expenses (business_id, location_id, category, description, amount, payment_method, recorded_by, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, 'active', ?)
  `).run(loc.business_id, loc.id, category, description, amt, payment_method || 'Cash Drawer', actorName, now);

  db.prepare(`
    INSERT INTO cash_bank_ledger (business_id, location_id, account_name, entry_type, category, reference, amount, recorded_by, created_at)
    VALUES (?, ?, ?, 'outflow', ?, ?, ?, ?, ?)
  `).run(loc.business_id, loc.id, payment_method || 'Cash Drawer', `Expense: ${category}`, description.slice(0, 40), amt, actorName, now);

  logAudit({
    actorName, actorRole, action: 'EXPENSE_RECORDED', module: 'Expenses', entityRef: `${loc.code} · ${category}`,
    oldValue: 'None', newValue: `₦${amt.toLocaleString()} — ${description}`,
  });

  res.status(201).json({ id: Number(result.lastInsertRowid), ok: true });
});

// ==================== FINANCE, P&L & AUDIT TRAIL ====================
app.get('/api/finance', (req, res) => {
  const businessId = req.query.businessId && req.query.businessId !== 'all' ? Number(req.query.businessId) : null;
  const bizParams = businessId ? [businessId] : [];

  const pnl = db.prepare(`
    SELECT
      b.id, b.code, b.name, b.short_name,
      COALESCE((SELECT SUM(total_amount) FROM sales s WHERE s.business_id = b.id), 0) as revenue,
      COALESCE((SELECT SUM(cogs_amount) FROM sales s WHERE s.business_id = b.id), 0) as fifo_cogs,
      COALESCE((SELECT SUM(gross_profit) FROM sales s WHERE s.business_id = b.id), 0) as gross_profit,
      COALESCE((SELECT SUM(amount) FROM expenses e WHERE e.business_id = b.id AND e.status = 'active'), 0) as operating_expenses,
      COALESCE((SELECT SUM(net_refund) FROM returns r WHERE r.business_id = b.id), 0) as refunds
    FROM businesses b
    ${businessId ? 'WHERE b.id = ?' : ''}
    ORDER BY b.id
  `).all(...bizParams).map((row) => ({
    ...row,
    net_profit: row.gross_profit - row.operating_expenses - row.refunds,
  }));

  const interBusinessTransfers = db.prepare(`
    SELECT COUNT(*) as count, COALESCE(SUM(received_qty * unit_cost), 0) as internal_value
    FROM stock_transfers WHERE is_inter_business = 1
  `).get();

  const ledger = db.prepare(`
    SELECT cl.*, b.short_name as business_name, l.name as location_name
    FROM cash_bank_ledger cl
    JOIN businesses b ON b.id = cl.business_id
    JOIN locations l ON l.id = cl.location_id
    ${businessId ? 'WHERE cl.business_id = ?' : ''}
    ORDER BY cl.id DESC LIMIT 50
  `).all(...bizParams);

  const outletContribution = db.prepare(`
    SELECT
      l.id, l.code, l.name, b.short_name as business_name,
      COALESCE((SELECT SUM(total_amount) FROM sales s WHERE s.location_id = l.id), 0) as revenue,
      COALESCE((SELECT SUM(cogs_amount) FROM sales s WHERE s.location_id = l.id), 0) as cogs,
      COALESCE((SELECT SUM(gross_profit) FROM sales s WHERE s.location_id = l.id), 0) as gross_profit,
      COALESCE((SELECT SUM(amount) FROM expenses e WHERE e.location_id = l.id AND e.status = 'active'), 0) as expenses
    FROM locations l
    JOIN businesses b ON b.id = l.business_id
    WHERE l.type = 'outlet' ${businessId ? 'AND l.business_id = ?' : ''}
    ORDER BY revenue DESC
  `).all(...bizParams).map((o) => ({
    ...o,
    net_contribution: o.gross_profit - o.expenses,
  }));

  res.json({ pnl, interBusinessTransfers, ledger, outletContribution });
});

app.get('/api/audit', (_req, res) => {
  const rows = db.prepare('SELECT * FROM audit_logs ORDER BY id DESC LIMIT 100').all();
  res.json(rows);
});

// ==================== SERVE PRODUCTION REACT BUILD ====================
const clientDist = path.resolve(__dirname, '../../client/dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('/{*splat}', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

const PORT = Number(process.env.PORT || 4000);
app.listen(PORT, () => {
  console.log(`Snitstores ERP & Website Server running on http://localhost:${PORT}`);
});
