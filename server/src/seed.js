import { db, initSchema } from './db.js';

export function seedIfEmpty(force = false) {
  initSchema();
  const count = db.prepare('SELECT COUNT(*) as c FROM businesses').get().c;
  if (count > 0 && !force) return false;

  if (force) {
    db.exec(`
      PRAGMA foreign_keys = OFF;
      DELETE FROM enquiries;
      DELETE FROM audit_logs;
      DELETE FROM cash_bank_ledger;
      DELETE FROM expenses;
      DELETE FROM purchase_orders;
      DELETE FROM suppliers;
      DELETE FROM returns;
      DELETE FROM customer_payments;
      DELETE FROM sale_items;
      DELETE FROM sales;
      DELETE FROM customers;
      DELETE FROM stock_transfers;
      DELETE FROM fifo_batches;
      DELETE FROM stock_balances;
      DELETE FROM products;
      DELETE FROM locations;
      DELETE FROM businesses;
      DELETE FROM sqlite_sequence;
      PRAGMA foreign_keys = ON;
    `);
  }

  // 1. Two Businesses (Plumbing & Bathroom Equipment + GP Tank Business)
  const insertBiz = db.prepare(
    'INSERT INTO businesses (code, name, short_name, tagline, status) VALUES (?, ?, ?, ?, ?)'
  );
  const plumbBizId = Number(
    insertBiz.run(
      'PLUMB',
      'Plumbing Materials & Bathroom Equipment',
      'Plumbing & Sanitaryware',
      'Imported luxury sanitaryware, pipes, fittings, taps, showers & water pumps — retail & wholesale',
      'active'
    ).lastInsertRowid
  );
  const gpBizId = Number(
    insertBiz.run(
      'GPTANK',
      'GP Tank Business',
      'GP Tanks',
      'Heavy-duty UV-stabilized residential, commercial & industrial polyethylene water storage tanks',
      'active'
    ).lastInsertRowid
  );

  // 2. Outlets & Warehouses (4 Sales Outlets + 5 Market Warehouses + GP Tank Depot/Counter)
  const insertLoc = db.prepare(`
    INSERT INTO locations (business_id, code, name, type, address, phone, hours, manager_name, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'active')
  `);

  const locPlaza = Number(insertLoc.run(plumbBizId, 'OUT-PLZ', 'Plaza Showroom', 'outlet', 'Plot 14 Admiralty Plaza, Victoria Island', '+234 803 412 8801', 'Mon–Sat: 8:00 AM – 6:30 PM', 'Adaeze Okafor').lastInsertRowid);
  const locMain = Number(insertLoc.run(plumbBizId, 'OUT-MAIN', 'Main Shop (Major Market)', 'outlet', 'Block C, International Building Materials Market', '+234 803 412 8802', 'Mon–Sat: 7:30 AM – 6:00 PM', 'Ifeanyi Eze').lastInsertRowid);
  const locWholesale = Number(insertLoc.run(plumbBizId, 'OUT-WHL', 'Wholesale Branch', 'outlet', 'Km 18 Lekki-Epe Express Commercial Hub', '+234 803 412 8803', 'Mon–Sat: 7:30 AM – 6:00 PM', 'Tunde Bakare').lastInsertRowid);
  const locBags = Number(insertLoc.run(plumbBizId, 'OUT-BAG', 'Bags Shop', 'outlet', 'Line 4 Bulk Fittings Arcade, Major Market', '+234 803 412 8804', 'Mon–Sat: 7:30 AM – 5:30 PM', 'Chukwuma Obi').lastInsertRowid);

  const whMkt1 = Number(insertLoc.run(plumbBizId, 'WH-MKT-1', 'Market Warehouse 1 (Pipes & Fittings)', 'warehouse', 'Warehouse Lane A1, Major Market', '+234 803 412 8810', 'Mon–Sat: 7:00 AM – 6:00 PM', 'Chinedu Nwachukwu').lastInsertRowid);
  const whMkt2 = Number(insertLoc.run(plumbBizId, 'WH-MKT-2', 'Market Warehouse 2 (Sanitaryware)', 'warehouse', 'Warehouse Lane A2, Major Market', '+234 803 412 8811', 'Mon–Sat: 7:00 AM – 6:00 PM', 'Chinedu Nwachukwu').lastInsertRowid);
  const whMkt3 = Number(insertLoc.run(plumbBizId, 'WH-MKT-3', 'Market Warehouse 3 (Pumps & Brass)', 'warehouse', 'Warehouse Lane B1, Major Market', '+234 803 412 8812', 'Mon–Sat: 7:00 AM – 6:00 PM', 'Musa Abdullahi').lastInsertRowid);
  const whMkt4 = Number(insertLoc.run(plumbBizId, 'WH-MKT-4', 'Market Warehouse 4 (Bulk Bags)', 'warehouse', 'Warehouse Lane B4, Major Market', '+234 803 412 8813', 'Mon–Sat: 7:00 AM – 6:00 PM', 'Musa Abdullahi').lastInsertRowid);
  const whMkt5 = Number(insertLoc.run(plumbBizId, 'WH-MKT-5', 'Market Warehouse 5 (Import Container Bay)', 'warehouse', 'Container Receiving Yard, Major Market', '+234 803 412 8814', 'Mon–Sat: 7:00 AM – 6:00 PM', 'Chinedu Nwachukwu').lastInsertRowid);

  const locGpCounter = Number(insertLoc.run(gpBizId, 'OUT-GP-1', 'GP Tank Sales Counter', 'outlet', 'Block C Frontage & Plaza Annex', '+234 803 412 8820', 'Mon–Sat: 7:30 AM – 6:00 PM', 'Sola Adeyemi').lastInsertRowid);
  const whGpYard = Number(insertLoc.run(gpBizId, 'WH-GP-1', 'GP Tank Central Depot Yard', 'warehouse', 'Industrial Tank Yard, Express Hub', '+234 803 412 8821', 'Mon–Sat: 7:00 AM – 6:00 PM', 'Sola Adeyemi').lastInsertRowid);

  // 3. Products (Plumbing Materials, Bathroom Equipment, Water Pumps, Pipes & GP Tanks)
  const insertProd = db.prepare(`
    INSERT INTO products (
      business_id, sku, barcode, name, category, brand, spec,
      base_unit, pack_unit, pack_conversion,
      cost_price, retail_price, wholesale_price, reorder_level, image_url, featured
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const products = [
    // Plumbing & Sanitaryware
    {
      biz: plumbBizId, sku: 'SNT-SHW-001', barcode: '6150001000011',
      name: 'Thermostatic Rainfall Shower Tower (Chrome)', category: 'Showers & Mixers', brand: 'AquaLuxe Italy',
      spec: '304 Stainless, Brass Diverter, 3-Way Jet', base_unit: 'set', pack_unit: 'carton', pack_conversion: 4,
      cost: 118000, retail: 165000, wholesale: 145000, reorder: 8, img: '/images/prod-shower.jpg', featured: 1,
      stock: [[locPlaza, 18], [locMain, 12], [locWholesale, 10], [whMkt2, 42]]
    },
    {
      biz: plumbBizId, sku: 'SNT-TUB-002', barcode: '6150001000028',
      name: 'Sculptural Freestanding Oval Bathtub + Filler', category: 'Bathtubs & Jacuzzis', brand: 'Bellagio Bath',
      spec: '1700x800mm Reinforced Acrylic, Matte White', base_unit: 'unit', pack_unit: null, pack_conversion: 1,
      cost: 420000, retail: 585000, wholesale: 515000, reorder: 4, img: '/images/prod-bathtub.jpg', featured: 1,
      stock: [[locPlaza, 7], [locWholesale, 4], [whMkt2, 14]]
    },
    {
      biz: plumbBizId, sku: 'SNT-WCV-003', barcode: '6150001000035',
      name: 'Rimless One-Piece Ceramic WC Toilet & Vanity Set', category: 'Toilets & Basins', brand: 'VitraPro',
      spec: 'Dual-Flush Geberit Mechanism, Soft-Close Seat', base_unit: 'set', pack_unit: null, pack_conversion: 1,
      cost: 165000, retail: 235000, wholesale: 205000, reorder: 10, img: '/images/prod-toilet.jpg', featured: 1,
      stock: [[locPlaza, 22], [locMain, 16], [locWholesale, 14], [whMkt2, 55]]
    },
    {
      biz: plumbBizId, sku: 'SNT-PIP-004', barcode: '6150001000042',
      name: 'uPVC 1" Heavy-Duty Elbow Fitting', category: 'Pipes & Fittings', brand: 'TigerFlow',
      spec: 'PN16 High Pressure — Sold in Pieces or Bags of 50', base_unit: 'piece', pack_unit: 'bag', pack_conversion: 50,
      cost: 420, retail: 650, wholesale: 550, reorder: 150, img: '/images/prod-pipes.jpg', featured: 1,
      stock: [[locMain, 640], [locWholesale, 1200], [locBags, 1500], [whMkt1, 3500], [whMkt4, 4200]]
    },
    {
      biz: plumbBizId, sku: 'SNT-PIP-005', barcode: '6150001000059',
      name: 'PPR 25mm Green Hot/Cold Pressure Pipe (4m)', category: 'Pipes & Fittings', brand: 'Wavin Euro',
      spec: 'PN20 Thermal Fusion, 4-Metre Length, Bundle of 10', base_unit: 'length', pack_unit: 'bundle', pack_conversion: 10,
      cost: 3400, retail: 4800, wholesale: 4100, reorder: 60, img: '/images/prod-pipes.jpg', featured: 0,
      stock: [[locMain, 190], [locWholesale, 320], [whMkt1, 880], [whMkt5, 600]]
    },
    {
      biz: plumbBizId, sku: 'SNT-PMP-006', barcode: '6150001000066',
      name: '1.5HP Centrifugal Booster Water Pump', category: 'Water Pumps', brand: 'Pedrollo Pro',
      spec: 'Copper Winding, Brass Impeller, 220V/50Hz', base_unit: 'unit', pack_unit: 'carton', pack_conversion: 2,
      cost: 128000, retail: 175000, wholesale: 155000, reorder: 8, img: '/images/prod-pump.jpg', featured: 1,
      stock: [[locPlaza, 9], [locMain, 15], [locWholesale, 18], [whMkt3, 46]]
    },
    {
      biz: plumbBizId, sku: 'SNT-TAP-007', barcode: '6150001000073',
      name: 'Solid Brass 1/2" Chrome Bib Tap & Angle Valve', category: 'Taps & Valves', brand: 'GroheLine',
      spec: 'Ceramic Cartridge — Sold in Pieces or Cartons of 20', base_unit: 'piece', pack_unit: 'carton', pack_conversion: 20,
      cost: 4800, retail: 7200, wholesale: 6000, reorder: 40, img: '/images/prod-pipes.jpg', featured: 0,
      stock: [[locPlaza, 65], [locMain, 120], [locBags, 280], [whMkt3, 520]]
    },
    {
      biz: plumbBizId, sku: 'SNT-PIP-008', barcode: '6150001000080',
      name: '4" uPVC Soil & Drainage Pipe (4m)', category: 'Pipes & Fittings', brand: 'TigerFlow',
      spec: '110mm Heavy Wall Drainage Grade', base_unit: 'length', pack_unit: 'bundle', pack_conversion: 5,
      cost: 8900, retail: 12500, wholesale: 10800, reorder: 40, img: '/images/prod-pipes.jpg', featured: 0,
      stock: [[locMain, 85], [locWholesale, 210], [whMkt1, 450]]
    },

    // GP Tank Business
    {
      biz: gpBizId, sku: 'GPT-TNK-1000', barcode: '6150002001000',
      name: 'GP Water Tank — 1,000 Litres (Triple Layer)', category: 'Overhead Tanks', brand: 'GP Tank',
      spec: 'Food-Grade UV Stabilized Polyethylene, Blue/Black', base_unit: 'tank', pack_unit: null, pack_conversion: 1,
      cost: 68000, retail: 92000, wholesale: 82000, reorder: 12, img: '/images/gp-tanks.jpg', featured: 1,
      stock: [[locGpCounter, 24], [whGpYard, 86]]
    },
    {
      biz: gpBizId, sku: 'GPT-TNK-2500', barcode: '6150002002500',
      name: 'GP Water Tank — 2,500 Litres (Heavy Ribbed)', category: 'Overhead Tanks', brand: 'GP Tank',
      spec: 'Anti-Algae Inner Liner, 10-Year Structural Warranty', base_unit: 'tank', pack_unit: null, pack_conversion: 1,
      cost: 145000, retail: 195000, wholesale: 175000, reorder: 8, img: '/images/gp-tanks.jpg', featured: 1,
      stock: [[locGpCounter, 14], [whGpYard, 52]]
    },
    {
      biz: gpBizId, sku: 'GPT-TNK-5000', barcode: '6150002005000',
      name: 'GP Water Tank — 5,000 Litres (Commercial)', category: 'Commercial Tanks', brand: 'GP Tank',
      spec: 'Estate & Commercial Grade, Brass Outlet Ready', base_unit: 'tank', pack_unit: null, pack_conversion: 1,
      cost: 285000, retail: 380000, wholesale: 345000, reorder: 6, img: '/images/gp-tanks.jpg', featured: 1,
      stock: [[locGpCounter, 8], [whGpYard, 31]]
    },
    {
      biz: gpBizId, sku: 'GPT-TNK-10000', barcode: '6150002010000',
      name: 'GP Water Tank — 10,000 Litres (Industrial)', category: 'Industrial Tanks', brand: 'GP Tank',
      spec: 'Reinforced Corrugated Industrial Storage Tank', base_unit: 'tank', pack_unit: null, pack_conversion: 1,
      cost: 590000, retail: 760000, wholesale: 695000, reorder: 3, img: '/images/gp-tanks.jpg', featured: 0,
      stock: [[locGpCounter, 3], [whGpYard, 14]]
    }
  ];

  const insertBalance = db.prepare(`
    INSERT INTO stock_balances (product_id, location_id, available_qty, reserved_qty, in_transit_qty, quarantine_qty)
    VALUES (?, ?, ?, 0, 0, 0)
  `);
  const insertBatch = db.prepare(`
    INSERT INTO fifo_batches (product_id, location_id, batch_code, received_date, unit_cost, initial_qty, remaining_qty)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const prodIds = {};
  products.forEach((p, idx) => {
    const pid = Number(
      insertProd.run(
        p.biz, p.sku, p.barcode, p.name, p.category, p.brand, p.spec,
        p.base_unit, p.pack_unit, p.pack_conversion,
        p.cost, p.retail, p.wholesale, p.reorder, p.img, p.featured
      ).lastInsertRowid
    );
    prodIds[p.sku] = pid;

    p.stock.forEach(([locId, qty]) => {
      insertBalance.run(pid, locId, qty);
      // Seed 2 FIFO cost layers per location so FIFO costing is demonstrably real!
      const olderQty = Math.floor(qty * 0.4);
      const newerQty = qty - olderQty;
      const olderCost = Math.round(p.cost * 0.94);
      if (olderQty > 0) {
        insertBatch.run(pid, locId, `BCH-2609-${idx + 1}`, '2026-09-18T09:00:00Z', olderCost, olderQty, olderQty);
      }
      insertBatch.run(pid, locId, `BCH-2611-${idx + 1}`, '2026-11-12T11:30:00Z', p.cost, newerQty, newerQty);
    });
  });

  // Low stock alert example on Plaza Showroom for 1.5HP Pump (drop to 5 vs reorder 8)
  db.prepare('UPDATE stock_balances SET available_qty = 5 WHERE product_id = ? AND location_id = ?')
    .run(prodIds['SNT-PMP-006'], locPlaza);
  // Quarantine item example at Plaza Showroom (1 returned shower tower awaiting inspection)
  db.prepare('UPDATE stock_balances SET quarantine_qty = 1 WHERE product_id = ? AND location_id = ?')
    .run(prodIds['SNT-SHW-001'], locPlaza);

  // 4. Stock Transfers (Including Acceptance Test #4: 100 sent -> 95 received = 5 shortage! + Inter-Business Transfer!)
  const insertTransfer = db.prepare(`
    INSERT INTO stock_transfers (
      transfer_no, from_location_id, to_location_id, product_id,
      requested_qty, approved_qty, sent_qty, received_qty, discrepancy_qty,
      unit_cost, is_inter_business, status, requested_by, approved_by, notes, resolution_note, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  // Discrepancy case (100 sent, 95 arrived -> 5 pcs missing!)
  insertTransfer.run(
    'TRF-2026-0104', whMkt1, locMain, prodIds['SNT-PIP-004'],
    100, 100, 100, 95, 5,
    420, 0, 'discrepancy', 'Ifeanyi Eze (Main Shop)', 'Chinedu Nwachukwu (Warehouse Mgr)',
    'Replenishment of 1" uPVC elbows for weekend contractors',
    'Driver reported 1 torn polybag — 5 pieces unaccounted for. Awaiting manager resolution.',
    '2026-12-06T09:15:00Z', '2026-12-06T14:20:00Z'
  );
  // Currently In-Transit transfer (shows Goods in Transit on Dashboard!)
  insertTransfer.run(
    'TRF-2026-0105', whMkt2, locPlaza, prodIds['SNT-SHW-001'],
    10, 10, 10, 0, 0,
    118000, 0, 'dispatched', 'Adaeze Okafor (Plaza)', 'Chief Emeka (Owner)',
    'Showroom display & customer order replenishment', '',
    '2026-12-07T10:30:00Z', '2026-12-07T11:45:00Z'
  );
  db.prepare('UPDATE stock_balances SET in_transit_qty = 10 WHERE product_id = ? AND location_id = ?')
    .run(prodIds['SNT-SHW-001'], locPlaza);

  // Pending Manager Approval transfer
  insertTransfer.run(
    'TRF-2026-0106', whGpYard, locGpCounter, prodIds['GPT-TNK-2500'],
    6, 0, 0, 0, 0,
    145000, 0, 'requested', 'Sola Adeyemi (GP Tanks)', null,
    'Estate bulk order scheduled for pickup tomorrow morning', '',
    '2026-12-07T15:10:00Z', '2026-12-07T15:10:00Z'
  );

  // Inter-Business Transfer (Plumbing -> GP Tanks: 40 pcs Brass Bib Taps & Fittings for Tank Installation Kits)
  insertTransfer.run(
    'TRF-2026-0103', whMkt3, locGpCounter, prodIds['SNT-TAP-007'],
    40, 40, 40, 40, 0,
    4800, 1, 'reconciled', 'Sola Adeyemi (GP Tanks)', 'Chief Emeka (Owner)',
    'Inter-business transfer: Brass outlet valves bundled with GP Tank orders (Internal — Not counted as outside sale)',
    'Matched 40/40 received cleanly',
    '2026-12-04T08:40:00Z', '2026-12-04T12:15:00Z'
  );

  // 5. Customers (with realistic Nigerian construction / developer / retail accounts & credit limits)
  const insertCust = db.prepare(`
    INSERT INTO customers (business_id, name, phone, email, type, credit_limit, balance, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const cust1 = Number(insertCust.run(plumbBizId, 'Apex Build & Estates Ltd', '+234 809 551 2210', 'procurement@apexestates.ng', 'Contractor', 2500000, 1850000, '2026-08-10T09:00:00Z').lastInsertRowid);
  const cust2 = Number(insertCust.run(plumbBizId, 'Engr. Babatunde Construction', '+234 802 334 9087', 'babatunde.eng@gmail.com', 'Wholesale', 1200000, 1340000, '2026-09-02T10:00:00Z').lastInsertRowid); // Exceeds credit limit -> shows warning!
  const cust3 = Number(insertCust.run(plumbBizId, 'Royal Crest Hotels & Suites', '+234 803 778 4412', 'purchasing@royalcrest.ng', 'Retail', 3000000, 620000, '2026-10-14T12:00:00Z').lastInsertRowid);
  const cust4 = Number(insertCust.run(gpBizId, 'PrimeWater Borehole Contractors', '+234 805 612 9901', 'orders@primewater.ng', 'Contractor', 2000000, 940000, '2026-09-20T08:30:00Z').lastInsertRowid);
  const cust5 = Number(insertCust.run(gpBizId, 'Lekki Gardens Facility Mgmt', '+234 809 220 7788', 'facilities@lekkigardens.ng', 'Wholesale', 4000000, 1150000, '2026-10-01T11:00:00Z').lastInsertRowid);

  // 6. Historical Sales (Across all 4 Plumbing outlets + GP Tank Counter for rich Dashboard & P&L!)
  const insertSale = db.prepare(`
    INSERT INTO sales (
      invoice_no, business_id, location_id, customer_id, customer_name, price_tier,
      subtotal, discount_amount, additional_charge, additional_charge_label, total_amount,
      cogs_amount, gross_profit, payment_cash, payment_transfer, payment_card, payment_credit,
      cashier_name, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertSaleItem = db.prepare(`
    INSERT INTO sale_items (sale_id, product_id, product_name, unit_label, qty_entered, base_qty_deducted, unit_price, line_total, fifo_cogs)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertLedger = db.prepare(`
    INSERT INTO cash_bank_ledger (business_id, location_id, account_name, entry_type, category, reference, amount, recorded_by, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const seedSales = [
    {
      inv: 'INV-PLZ-2601', biz: plumbBizId, loc: locPlaza, custId: cust3, custName: 'Royal Crest Hotels & Suites', tier: 'retail',
      sub: 1730000, disc: 40000, addChg: 25000, addLbl: 'Showroom Express Delivery',
      cash: 200000, trf: 1515000, card: 0, cred: 0, cashier: 'Adaeze Okafor', date: '2026-12-03T11:20:00Z',
      items: [
        { pid: prodIds['SNT-TUB-002'], name: 'Sculptural Freestanding Oval Bathtub + Filler', unit: 'unit', qty: 2, base: 2, price: 585000, cogs: 810000 },
        { pid: prodIds['SNT-SHW-001'], name: 'Thermostatic Rainfall Shower Tower (Chrome)', unit: 'set', qty: 2, base: 2, price: 165000, cogs: 226000 },
        { pid: prodIds['SNT-WCV-003'], name: 'Rimless One-Piece Ceramic WC Toilet & Vanity Set', unit: 'set', qty: 1, base: 1, price: 230000, cogs: 158000 },
      ]
    },
    {
      inv: 'INV-MAIN-2602', biz: plumbBizId, loc: locMain, custId: null, custName: 'Walk-in Customer', tier: 'retail',
      sub: 892000, disc: 12000, addChg: 15000, addLbl: 'Market Loading & Delivery',
      cash: 395000, trf: 500000, card: 0, cred: 0, cashier: 'Ifeanyi Eze', date: '2026-12-04T14:05:00Z',
      items: [
        { pid: prodIds['SNT-PMP-006'], name: '1.5HP Centrifugal Booster Water Pump', unit: 'unit', qty: 3, base: 3, price: 175000, cogs: 368000 },
        { pid: prodIds['SNT-PIP-005'], name: 'PPR 25mm Green Hot/Cold Pressure Pipe (4m)', unit: 'bundle (10)', qty: 6, base: 60, price: 48000, cogs: 196000 },
        { pid: prodIds['SNT-PIP-004'], name: 'uPVC 1" Heavy-Duty Elbow Fitting', unit: 'bag (50)', qty: 2, base: 100, price: 32500, cogs: 39500 },
        { pid: prodIds['SNT-PIP-004'], name: 'uPVC 1" Heavy-Duty Elbow Fitting', unit: 'piece', qty: 20, base: 20, price: 650, cogs: 7900 },
      ]
    },
    {
      inv: 'INV-WHL-2603', biz: plumbBizId, loc: locWholesale, custId: cust1, custName: 'Apex Build & Estates Ltd', tier: 'wholesale',
      sub: 2645000, disc: 45000, addChg: 40000, addLbl: 'Site Offloading & Dispatch',
      cash: 0, trf: 1800000, card: 0, cred: 840000, cashier: 'Tunde Bakare', date: '2026-12-05T10:40:00Z',
      items: [
        { pid: prodIds['SNT-WCV-003'], name: 'Rimless One-Piece Ceramic WC Toilet & Vanity Set', unit: 'set', qty: 8, base: 8, price: 205000, cogs: 1275000 },
        { pid: prodIds['SNT-PIP-008'], name: '4" uPVC Soil & Drainage Pipe (4m)', unit: 'bundle (5)', qty: 12, base: 60, price: 54000, cogs: 512000 },
        { pid: prodIds['SNT-PMP-006'], name: '1.5HP Centrifugal Booster Water Pump', unit: 'unit', qty: 2, base: 2, price: 155000, cogs: 248000 },
        { pid: prodIds['SNT-PIP-004'], name: 'uPVC 1" Heavy-Duty Elbow Fitting', unit: 'bag (50)', qty: 1, base: 50, price: 27500, cogs: 19800 },
      ]
    },
    {
      inv: 'INV-BAG-2604', biz: plumbBizId, loc: locBags, custId: cust2, custName: 'Engr. Babatunde Construction', tier: 'wholesale',
      sub: 910000, disc: 10000, addChg: 0, addLbl: '',
      cash: 300000, trf: 250000, card: 0, cred: 350000, cashier: 'Chukwuma Obi', date: '2026-12-06T13:15:00Z',
      items: [
        { pid: prodIds['SNT-PIP-004'], name: 'uPVC 1" Heavy-Duty Elbow Fitting', unit: 'bag (50)', qty: 12, base: 600, price: 27500, cogs: 242000 },
        { pid: prodIds['SNT-TAP-007'], name: 'Solid Brass 1/2" Chrome Bib Tap & Angle Valve', unit: 'carton (20)', qty: 5, base: 100, price: 116000, cogs: 460000 },
      ]
    },
    {
      inv: 'INV-GP-2605', biz: gpBizId, loc: locGpCounter, custId: cust4, custName: 'PrimeWater Borehole Contractors', tier: 'wholesale',
      sub: 2055000, disc: 30000, addChg: 35000, addLbl: 'Flatbed Truck Delivery',
      cash: 0, trf: 1560000, card: 0, cred: 500000, cashier: 'Sola Adeyemi', date: '2026-12-05T15:30:00Z',
      items: [
        { pid: prodIds['GPT-TNK-5000'], name: 'GP Water Tank — 5,000 Litres (Commercial)', unit: 'tank', qty: 3, base: 3, price: 345000, cogs: 825000 },
        { pid: prodIds['GPT-TNK-2500'], name: 'GP Water Tank — 2,500 Litres (Heavy Ribbed)', unit: 'tank', qty: 4, base: 4, price: 175000, cogs: 560000 },
        { pid: prodIds['GPT-TNK-1000'], name: 'GP Water Tank — 1,000 Litres (Triple Layer)', unit: 'tank', qty: 4, base: 4, price: 80000, cogs: 262000 },
      ]
    },
    {
      inv: 'INV-GP-2606', biz: gpBizId, loc: locGpCounter, custId: cust5, custName: 'Lekki Gardens Facility Mgmt', tier: 'retail',
      sub: 1520000, disc: 20000, addChg: 25000, addLbl: 'Crane Positioning Fee',
      cash: 125000, trf: 1400000, card: 0, cred: 0, cashier: 'Sola Adeyemi', date: '2026-12-07T10:10:00Z',
      items: [
        { pid: prodIds['GPT-TNK-10000'], name: 'GP Water Tank — 10,000 Litres (Industrial)', unit: 'tank', qty: 2, base: 2, price: 760000, cogs: 1140000 },
      ]
    },
    {
      inv: 'INV-PLZ-2607', biz: plumbBizId, loc: locPlaza, custId: null, custName: 'Dr. Mrs. Uche Okonkwo', tier: 'retail',
      sub: 750000, disc: 15000, addChg: 15000, addLbl: 'Home Delivery',
      cash: 150000, trf: 400000, card: 200000, cred: 0, cashier: 'Adaeze Okafor', date: '2026-12-07T16:05:00Z',
      items: [
        { pid: prodIds['SNT-TUB-002'], name: 'Sculptural Freestanding Oval Bathtub + Filler', unit: 'unit', qty: 1, base: 1, price: 585000, cogs: 405000 },
        { pid: prodIds['SNT-SHW-001'], name: 'Thermostatic Rainfall Shower Tower (Chrome)', unit: 'set', qty: 1, base: 1, price: 165000, cogs: 112000 },
      ]
    }
  ];

  const saleIds = {};
  seedSales.forEach((s) => {
    const total = s.sub - s.disc + s.addChg;
    const cogs = s.items.reduce((acc, it) => acc + it.cogs, 0);
    const profit = total - cogs;
    const sid = Number(
      insertSale.run(
        s.inv, s.biz, s.loc, s.custId, s.custName, s.tier,
        s.sub, s.disc, s.addChg, s.addLbl, total, cogs, profit,
        s.cash, s.trf, s.card, s.cred, s.cashier, s.date
      ).lastInsertRowid
    );
    saleIds[s.inv] = sid;
    s.items.forEach((it) => {
      insertSaleItem.run(sid, it.pid, it.name, it.unit, it.qty, it.base, it.price, it.qty * it.price, it.cogs);
    });
    if (s.cash > 0) insertLedger.run(s.biz, s.loc, 'Cash Drawer', 'inflow', 'POS Sale', s.inv, s.cash, s.cashier, s.date);
    if (s.trf > 0) insertLedger.run(s.biz, s.loc, 'Zenith Bank Corporate', 'inflow', 'POS Bank Transfer', s.inv, s.trf, s.cashier, s.date);
    if (s.card > 0) insertLedger.run(s.biz, s.loc, 'GTBank Operations', 'inflow', 'POS Card Settlement', s.inv, s.card, s.cashier, s.date);
  });

  // 7. Returns & Quarantine Example (Acceptance Test #8)
  db.prepare(`
    INSERT INTO returns (
      return_no, sale_id, invoice_no, business_id, location_id, product_id, product_name,
      qty, gross_value, deduction_amount, net_refund, refund_method, quarantine_status, reason, handled_by, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    'RET-2026-0019', saleIds['INV-PLZ-2601'], 'INV-PLZ-2601', plumbBizId, locPlaza,
    prodIds['SNT-SHW-001'], 'Thermostatic Rainfall Shower Tower (Chrome)',
    1, 165000, 15000, 150000, 'Store Credit', 'quarantined',
    'Customer changed bathroom finish to matte black; outer carton opened (₦15k restocking deduction)',
    'Adaeze Okafor', '2026-12-06T16:10:00Z'
  );

  // 8. Suppliers & Purchase Orders (Shared Supplier across both divisions with separate ledgers!)
  const insertSup = db.prepare(`
    INSERT INTO suppliers (business_id, name, contact_person, phone, country, balance)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  const sup1 = Number(insertSup.run(plumbBizId, 'Guangzhou AquaSanitary Imports Co.', 'Mr. Chen Wei', '+86 138 2290 4410', 'China (Import)', 4200000).lastInsertRowid);
  const sup2 = Number(insertSup.run(plumbBizId, 'Milano Ceramica & Bath Exports', 'Marco Rossi', '+39 02 8891 440', 'Italy (Import)', 2650000).lastInsertRowid);
  const sup3 = Number(insertSup.run(plumbBizId, 'WestAfrica Polymer & Fittings Ltd', 'Alhaji Danjuma', '+234 803 900 1122', 'Nigeria (Shared)', 980000).lastInsertRowid);
  const sup4 = Number(insertSup.run(gpBizId, 'WestAfrica Polymer & Fittings Ltd (GP Div)', 'Alhaji Danjuma', '+234 803 900 1122', 'Nigeria (Shared)', 1850000).lastInsertRowid);
  const sup5 = Number(insertSup.run(gpBizId, 'GP Tank Manufacturing Plant Lagos', 'Engr. Femi Ojo', '+234 809 441 7766', 'Nigeria', 3100000).lastInsertRowid);

  const insertPo = db.prepare(`
    INSERT INTO purchase_orders (po_no, business_id, supplier_id, location_id, product_id, qty, unit_cost, total_cost, amount_paid, status, created_by, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'received', ?, ?)
  `);
  insertPo.run('PO-2026-0881', plumbBizId, sup1, whMkt5, prodIds['SNT-PIP-004'], 4000, 420, 1680000, 1000000, 'Procurement Officer', '2026-12-01T10:00:00Z');
  insertPo.run('PO-2026-0882', plumbBizId, sup2, whMkt2, prodIds['SNT-SHW-001'], 25, 118000, 2950000, 1950000, 'Procurement Officer', '2026-12-02T14:30:00Z');
  insertPo.run('PO-2026-0883', gpBizId, sup5, whGpYard, prodIds['GPT-TNK-5000'], 15, 285000, 4275000, 2500000, 'Procurement Officer', '2026-12-03T09:45:00Z');

  // 9. Expenses (Tagged by Business & Outlet)
  const insertExp = db.prepare(`
    INSERT INTO expenses (business_id, location_id, category, description, amount, payment_method, recorded_by, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, 'active', ?)
  `);
  const seedExps = [
    [plumbBizId, locPlaza, 'Power & Generator Diesel', 'Plaza showroom generator diesel — Week 1 Dec', 145000, 'Cash Drawer', 'Mrs. Ngozi (Accountant)', '2026-12-04T09:00:00Z'],
    [plumbBizId, locMain, 'Market Security & Levy', 'Monthly Major Market security & sanitation dues', 85000, 'Cash Drawer', 'Ifeanyi Eze', '2026-12-05T10:15:00Z'],
    [plumbBizId, whMkt1, 'Warehouse Logistics', 'Container offloading casual labour (Warehouse 5 -> 1)', 120000, 'Zenith Bank Corporate', 'Chinedu Nwachukwu', '2026-12-05T16:40:00Z'],
    [plumbBizId, locWholesale, 'Delivery Truck Fuel', 'Wholesale branch dispatch van diesel & tolls', 95000, 'Cash Drawer', 'Tunde Bakare', '2026-12-06T11:00:00Z'],
    [gpBizId, whGpYard, 'Flatbed Haulage & Crane', 'GP Tank flatbed haulage from Lagos plant to Depot Yard', 210000, 'Zenith Bank Corporate', 'Sola Adeyemi', '2026-12-06T14:30:00Z'],
    [gpBizId, locGpCounter, 'Promotional Banners', 'GP Tank seasonal estate promo signage & flyers', 65000, 'GTBank Operations', 'Mrs. Ngozi (Accountant)', '2026-12-07T09:20:00Z'],
  ];
  seedExps.forEach((e) => {
    insertExp.run(...e);
    insertLedger.run(e[0], e[1], e[5], 'outflow', `Expense: ${e[2]}`, e[3].slice(0, 32), e[4], e[6], e[7]);
  });

  // 10. Audit Logs (Showing accountability & old/new values!)
  const insertAudit = db.prepare(`
    INSERT INTO audit_logs (actor_name, actor_role, action, module, entity_ref, old_value, new_value, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  insertAudit.run('Chief Emeka (Owner)', 'Business Owner', 'PRICE_UPDATE', 'Inventory', 'SNT-SHW-001', 'Retail: ₦158,000', 'Retail: ₦165,000', '2026-12-05T08:45:00Z');
  insertAudit.run('Chinedu Nwachukwu', 'Warehouse Manager', 'TRANSFER_DISCREPANCY', 'Stock Transfers', 'TRF-2026-0104', 'Sent: 100 pcs', 'Received: 95 pcs (5 Shortage Flagged)', '2026-12-06T14:20:00Z');
  insertAudit.run('Adaeze Okafor', 'Cashier', 'RETURN_QUARANTINED', 'Returns', 'RET-2026-0019', 'INV-PLZ-2601 (1 Set)', 'Quarantined · Deduction ₦15,000 · Net ₦150,000', '2026-12-06T16:10:00Z');
  insertAudit.run('Chief Emeka (Owner)', 'Business Owner', 'INTER_BIZ_TRANSFER', 'Stock Transfers', 'TRF-2026-0103', 'Plumbing WH-3 -> GP Tank Counter', '40 Brass Bib Taps (Internal Cost Valuation)', '2026-12-04T12:15:00Z');
  insertAudit.run('Mrs. Ngozi', 'Accountant', 'CREDIT_WARNING_OVERRIDE', 'Sales & Credit', 'INV-BAG-2604', 'Limit: ₦1,200,000', 'New Balance: ₦1,340,000 (Warning Logged)', '2026-12-06T13:15:00Z');

  // 11. Website Enquiries
  db.prepare(`
    INSERT INTO enquiries (name, phone, email, division, outlet_pref, message, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    'Arc. Funke Oladipo', '+234 809 882 1140', 'funke@studioforma.ng',
    'Plumbing & Sanitaryware', 'Plaza Showroom',
    'Requesting wholesale quotation for 18 freestanding tubs, 24 rainfall showers, and PPR pipes for a Lekki terrace project.',
    'new', '2026-12-07T13:20:00Z'
  );
  db.prepare(`
    INSERT INTO enquiries (name, phone, email, division, outlet_pref, message, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    'Engr. Musa Ibrahim', '+234 803 449 2011', 'musa@northernwater.ng',
    'GP Tanks', 'GP Tank Sales Counter',
    'Need pricing and nationwide delivery quote for 6 units of 10,000L GP Tanks to Abuja.',
    'new', '2026-12-07T16:45:00Z'
  );

  return true;
}

if (process.argv[1]?.endsWith('seed.js')) {
  seedIfEmpty(true);
  console.log('Snitstores database re-seeded cleanly.');
}
