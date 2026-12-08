import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbPath = process.env.DB_PATH
  ? path.resolve(process.env.DB_PATH)
  : path.resolve(__dirname, '../data/snitstores.db');

fs.mkdirSync(path.dirname(dbPath), { recursive: true });

export const db = new DatabaseSync(dbPath);
db.exec('PRAGMA foreign_keys = ON;');
db.exec('PRAGMA journal_mode = WAL;');

export function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS businesses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      short_name TEXT NOT NULL,
      tagline TEXT,
      status TEXT DEFAULT 'active'
    );

    CREATE TABLE IF NOT EXISTS locations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      business_id INTEGER NOT NULL REFERENCES businesses(id),
      code TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('outlet', 'warehouse')),
      address TEXT,
      phone TEXT,
      hours TEXT,
      manager_name TEXT,
      status TEXT DEFAULT 'active'
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      business_id INTEGER NOT NULL REFERENCES businesses(id),
      sku TEXT UNIQUE NOT NULL,
      barcode TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      brand TEXT,
      spec TEXT,
      base_unit TEXT NOT NULL DEFAULT 'piece',
      pack_unit TEXT,
      pack_conversion REAL DEFAULT 1,
      cost_price REAL NOT NULL,
      retail_price REAL NOT NULL,
      wholesale_price REAL NOT NULL,
      reorder_level REAL DEFAULT 15,
      image_url TEXT,
      featured INTEGER DEFAULT 0,
      status TEXT DEFAULT 'active'
    );

    CREATE TABLE IF NOT EXISTS stock_balances (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL REFERENCES products(id),
      location_id INTEGER NOT NULL REFERENCES locations(id),
      available_qty REAL NOT NULL DEFAULT 0,
      reserved_qty REAL NOT NULL DEFAULT 0,
      in_transit_qty REAL NOT NULL DEFAULT 0,
      quarantine_qty REAL NOT NULL DEFAULT 0,
      UNIQUE(product_id, location_id)
    );

    CREATE TABLE IF NOT EXISTS fifo_batches (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL REFERENCES products(id),
      location_id INTEGER NOT NULL REFERENCES locations(id),
      batch_code TEXT NOT NULL,
      received_date TEXT NOT NULL,
      unit_cost REAL NOT NULL,
      initial_qty REAL NOT NULL,
      remaining_qty REAL NOT NULL
    );

    CREATE TABLE IF NOT EXISTS stock_transfers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      transfer_no TEXT UNIQUE NOT NULL,
      from_location_id INTEGER NOT NULL REFERENCES locations(id),
      to_location_id INTEGER NOT NULL REFERENCES locations(id),
      product_id INTEGER NOT NULL REFERENCES products(id),
      requested_qty REAL NOT NULL,
      approved_qty REAL DEFAULT 0,
      sent_qty REAL DEFAULT 0,
      received_qty REAL DEFAULT 0,
      discrepancy_qty REAL DEFAULT 0,
      unit_cost REAL NOT NULL,
      is_inter_business INTEGER DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'requested',
      requested_by TEXT NOT NULL,
      approved_by TEXT,
      notes TEXT,
      resolution_note TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      business_id INTEGER NOT NULL REFERENCES businesses(id),
      name TEXT NOT NULL,
      phone TEXT,
      email TEXT,
      type TEXT DEFAULT 'Retail',
      credit_limit REAL DEFAULT 0,
      balance REAL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sales (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      invoice_no TEXT UNIQUE NOT NULL,
      business_id INTEGER NOT NULL REFERENCES businesses(id),
      location_id INTEGER NOT NULL REFERENCES locations(id),
      customer_id INTEGER REFERENCES customers(id),
      customer_name TEXT NOT NULL,
      price_tier TEXT NOT NULL DEFAULT 'retail',
      subtotal REAL NOT NULL,
      discount_amount REAL DEFAULT 0,
      additional_charge REAL DEFAULT 0,
      additional_charge_label TEXT DEFAULT 'Logistics & Handling',
      total_amount REAL NOT NULL,
      cogs_amount REAL NOT NULL,
      gross_profit REAL NOT NULL,
      payment_cash REAL DEFAULT 0,
      payment_transfer REAL DEFAULT 0,
      payment_card REAL DEFAULT 0,
      payment_credit REAL DEFAULT 0,
      cashier_name TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sale_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sale_id INTEGER NOT NULL REFERENCES sales(id),
      product_id INTEGER NOT NULL REFERENCES products(id),
      product_name TEXT NOT NULL,
      unit_label TEXT NOT NULL,
      qty_entered REAL NOT NULL,
      base_qty_deducted REAL NOT NULL,
      unit_price REAL NOT NULL,
      line_total REAL NOT NULL,
      fifo_cogs REAL NOT NULL
    );

    CREATE TABLE IF NOT EXISTS customer_payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER NOT NULL REFERENCES customers(id),
      business_id INTEGER NOT NULL REFERENCES businesses(id),
      location_id INTEGER NOT NULL REFERENCES locations(id),
      amount REAL NOT NULL,
      payment_method TEXT NOT NULL,
      reference TEXT,
      recorded_by TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS returns (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      return_no TEXT UNIQUE NOT NULL,
      sale_id INTEGER REFERENCES sales(id),
      invoice_no TEXT NOT NULL,
      business_id INTEGER NOT NULL REFERENCES businesses(id),
      location_id INTEGER NOT NULL REFERENCES locations(id),
      product_id INTEGER NOT NULL REFERENCES products(id),
      product_name TEXT NOT NULL,
      qty REAL NOT NULL,
      gross_value REAL NOT NULL,
      deduction_amount REAL NOT NULL DEFAULT 0,
      net_refund REAL NOT NULL,
      refund_method TEXT NOT NULL,
      quarantine_status TEXT NOT NULL DEFAULT 'quarantined',
      reason TEXT,
      handled_by TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS suppliers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      business_id INTEGER NOT NULL REFERENCES businesses(id),
      name TEXT NOT NULL,
      contact_person TEXT,
      phone TEXT,
      country TEXT,
      balance REAL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS purchase_orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      po_no TEXT UNIQUE NOT NULL,
      business_id INTEGER NOT NULL REFERENCES businesses(id),
      supplier_id INTEGER NOT NULL REFERENCES suppliers(id),
      location_id INTEGER NOT NULL REFERENCES locations(id),
      product_id INTEGER NOT NULL REFERENCES products(id),
      qty REAL NOT NULL,
      unit_cost REAL NOT NULL,
      total_cost REAL NOT NULL,
      amount_paid REAL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'received',
      created_by TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      business_id INTEGER NOT NULL REFERENCES businesses(id),
      location_id INTEGER NOT NULL REFERENCES locations(id),
      category TEXT NOT NULL,
      description TEXT NOT NULL,
      amount REAL NOT NULL,
      payment_method TEXT NOT NULL,
      recorded_by TEXT NOT NULL,
      status TEXT DEFAULT 'active',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS cash_bank_ledger (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      business_id INTEGER NOT NULL REFERENCES businesses(id),
      location_id INTEGER NOT NULL REFERENCES locations(id),
      account_name TEXT NOT NULL,
      entry_type TEXT NOT NULL CHECK(entry_type IN ('inflow', 'outflow')),
      category TEXT NOT NULL,
      reference TEXT,
      amount REAL NOT NULL,
      recorded_by TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      actor_name TEXT NOT NULL,
      actor_role TEXT NOT NULL,
      action TEXT NOT NULL,
      module TEXT NOT NULL,
      entity_ref TEXT,
      old_value TEXT,
      new_value TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS enquiries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      phone TEXT NOT NULL,
      email TEXT,
      division TEXT NOT NULL,
      outlet_pref TEXT,
      message TEXT NOT NULL,
      status TEXT DEFAULT 'new',
      created_at TEXT NOT NULL
    );
  `);
}

export function logAudit({ actorName, actorRole, action, module, entityRef, oldValue, newValue }) {
  db.prepare(`
    INSERT INTO audit_logs (actor_name, actor_role, action, module, entity_ref, old_value, new_value, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    actorName || 'Chief Emeka (Owner)',
    actorRole || 'Business Owner',
    action,
    module,
    entityRef || '',
    oldValue !== undefined && oldValue !== null ? String(oldValue) : '',
    newValue !== undefined && newValue !== null ? String(newValue) : '',
    new Date().toISOString()
  );
}
