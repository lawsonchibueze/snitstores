# Snitstores — Multi-Business ERP, Company Website & Interactive Proposal Deck

Prepared by **Appnovia Solutions** for **Snitstores** (*Plumbing Materials & Bathroom Equipment* + *GP Tank Business*).

## What Is Included in One Unified App

1. **Company Showcase Website (`/`)**
   - Branded with the official Snitstores logo and custom plumbing, sanitaryware, water pump & GP Tank photography.
   - Live inventory-synced catalog pulling directly from the ERP backend across both business divisions.
   - Interactive Outlets & 6 Warehouses directory + Live Quotation Request form (saves directly to the ERP Dashboard).

2. **Interactive 10-Slide Executive Proposal Deck (`/pitch`)**
   - Keyboard & click navigable slide presentation summarizing the Appnovia proposal visually: unified multi-warehouse architecture, 7 challenges solved, 6 ERP modules, 5-stage transfer discrepancy workflow, interactive 10-role RBAC explorer, dual-business separation, 8-week delivery roadmap, 14 acceptance tests, and exact ₦3.5M (+7.5% VAT = ₦3.7625M) investment, ₦400k/year annual renewal, and 60/40 milestones (with price visibility toggle hidden by default).

3. **Functional Full-Stack ERP Demo (`/login` → `/erp/*`)**
   - **Real SQLite Database (`node:sqlite`) + Express 5 REST API**: Every sale, transfer, price edit, new warehouse, customer instalment, return quarantine, purchase order, and expense persists in `server/data/snitstores.db`.
   - **Role-Based Access Control (RBAC)**: Instant role preview switcher across *Business Owner*, *Accountant*, *Warehouse Manager*, and *Cashier (locked strictly to Plaza Showroom)*.
   - **Dual-Business Control**: Switch live between *Combined View*, *Plumbing & Sanitaryware*, and *GP Tanks* with inter-business transfers excluded from external sales.
   - **All 14 Proposal Acceptance Tests Supported Live**: FIFO costing, bags ↔ pieces unit conversion, 100-sent vs 95-received shortage alerts, split payments + hidden internal delivery charges, over-limit credit warnings, returns quarantine, dynamic warehouse creation, and immutable audit trail.

## Quick Local Run

```bash
npm run install:all
npm run build
npm start
```

Open **http://localhost:4000** (Website), **http://localhost:4000/pitch** (Proposal Deck), or **http://localhost:4000/login** (Live ERP Demo).

## 2-Minute Deployment to Railway (For Sharing a Live Link)

This repository includes `railway.json` and `nixpacks.toml` configured for zero-config Railway deployment:

1. Push this folder to a GitHub repository.
2. Go to [railway.app](https://railway.app) → **New Project** → **Deploy from GitHub repo** → select `snitstores`.
3. Railway automatically installs dependencies, builds the React frontend, and starts `node server/src/index.js` on the assigned `PORT`.
4. *(Optional for permanent data across redeploys)*: Add a Railway Volume mounted at `/data` and set environment variable `DB_PATH=/data/snitstores.db`.
5. Click **Generate Domain** in Railway Networking settings to get your shareable HTTPS link!
