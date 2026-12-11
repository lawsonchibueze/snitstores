import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Building2,
  Warehouse,
  Store,
  ShieldCheck,
  TrendingUp,
  ArrowRightLeft,
  Layers,
  CheckCircle2,
  Clock,
  Globe,
  Megaphone,
  Database,
  Play,
  Maximize2,
  Minimize2,
  AlertTriangle,
  Receipt,
  CreditCard,
  Users,
  Lock,
  Sparkles,
  Home,
  FileCheck2,
  Banknote,
  Eye,
  EyeOff,
} from 'lucide-react';
import BrandLogo from '../components/BrandLogo';

const RBAC_ROLES = [
  {
    name: 'Business Owner',
    scope: 'All Businesses & Locations',
    desc: 'Sees live profit (FIFO), cash/bank position, outlet contribution, audit trail, and approves critical controls.',
    perms: { Dashboard: 'Full', Inventory: 'Full', Transfers: 'Approve', POS: 'View/Override', Credit: 'Full', Purchasing: 'Approve', Finance: 'Full P&L', Audit: 'Full' },
  },
  {
    name: 'General Manager',
    scope: 'Assigned Businesses & Outlets',
    desc: 'Oversees day-to-day operations, transfer approvals, staff performance, and quarantine decisions.',
    perms: { Dashboard: 'Full', Inventory: 'Edit', Transfers: 'Approve', POS: 'Manage', Credit: 'Approve', Purchasing: 'Approve', Finance: 'Outlet View', Audit: 'View' },
  },
  {
    name: 'Accountant',
    scope: 'Financials Across Divisions',
    desc: 'Controls cash & bank books, FIFO P&L, customer credit statements, supplier payables, and expenses.',
    perms: { Dashboard: 'Finance', Inventory: 'Valuation', Transfers: 'View', POS: 'View', Credit: 'Full', Purchasing: 'Payments', Finance: 'Full P&L', Audit: 'View' },
  },
  {
    name: 'Warehouse Manager',
    scope: '5 Market Warehouses + GP Yard',
    desc: 'Manages container receiving, warehouse stock levels, transfer dispatch/receiving, and shortage investigation.',
    perms: { Dashboard: 'Stock', Inventory: 'Full', Transfers: 'Dispatch/Recv', POS: 'None', Credit: 'None', Purchasing: 'Receive GRN', Finance: 'None', Audit: 'Own' },
  },
  {
    name: 'Storekeeper',
    scope: 'Assigned Warehouse Only',
    desc: 'Counts stock, receives goods, prepares transfer dispatches, and logs damaged/quarantined items.',
    perms: { Dashboard: 'Stock', Inventory: 'Count', Transfers: 'Request/Recv', POS: 'None', Credit: 'None', Purchasing: 'Receive GRN', Finance: 'None', Audit: 'None' },
  },
  {
    name: 'Cashier',
    scope: 'Single Assigned Outlet Only',
    desc: 'Ultra-fast POS checkout, split payments, and receipts. Cannot see cost prices, other outlets, or profit.',
    perms: { Dashboard: 'None', Inventory: 'Outlet Stock', Transfers: 'None', POS: 'Sell Only', Credit: 'Limited', Purchasing: 'None', Finance: 'None', Audit: 'None' },
  },
  {
    name: 'Procurement Officer',
    scope: 'Suppliers & Import POs',
    desc: 'Raises purchase orders, manages supplier records across divisions, and tracks import deliveries.',
    perms: { Dashboard: 'Stock', Inventory: 'View', Transfers: 'View', POS: 'None', Credit: 'None', Purchasing: 'Full POs', Finance: 'Payables', Audit: 'None' },
  },
  {
    name: 'Auditor',
    scope: 'Read-Only Across Everything',
    desc: 'Independent verification of every edit, price change, transfer discrepancy, and financial entry.',
    perms: { Dashboard: 'Read-Only', Inventory: 'Read-Only', Transfers: 'Read-Only', POS: 'Read-Only', Credit: 'Read-Only', Purchasing: 'Read-Only', Finance: 'Read-Only', Audit: 'Full Export' },
  },
];

const ACCEPTANCE_TESTS = [
  'Plumbing & GP Tank businesses stay separate, with one combined Owner view',
  'New warehouses or outlets added anytime with zero code changes',
  'Unit conversion: receive 10 bags of 50, sell 1 bag + 10 pcs → 440 pcs left',
  'Transfer of 100 pcs where 95 arrive clearly flags the 5-piece shortage',
  'POS split payment (Cash + Transfer) + delivery fee hidden on customer invoice but tracked internally',
  'Retail, wholesale & outlet-specific price lists enforced accurately',
  'Credit sales warn when over limit without blocking; instalments reduce balance',
  'Customer return with manual deduction calculates net refund & sends item to Quarantine',
  'Supplier purchase receiving & part-payment updates stock, FIFO batch & payables',
  'FIFO costing consumes oldest stock batch first for real gross profit',
  'Outlet expenses appear immediately in outlet contribution & P&L reports',
  'Each role (Owner, Accountant, Warehouse Mgr, Cashier) sees strictly what is allowed',
  'Every price edit & stock adjustment logs WHO, OLD value, NEW value & timestamp',
  'Inter-business transfer (Plumbing ↔ GP Tanks) is never counted as an outside sale',
];

export default function PitchDeck() {
  const [slide, setSlide] = useState(0);
  const [selectedRoleIdx, setSelectedRoleIdx] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showPricing, setShowPricing] = useState(false);
  const [touchStartX, setTouchStartX] = useState(null);

  const totalSlides = 10;

  const next = useCallback(() => setSlide((s) => Math.min(totalSlides - 1, s + 1)), []);
  const prev = useCallback(() => setSlide((s) => Math.max(0, s - 1)), []);

  const handleTouchStart = (e) => setTouchStartX(e.touches[0].clientX);
  const handleTouchEnd = (e) => {
    if (touchStartX === null) return;
    const diff = touchStartX - e.changedTouches[0].clientX;
    if (diff > 50) next();
    else if (diff < -50) prev();
    setTouchStartX(null);
  };

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault();
        next();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        prev();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [next, prev]);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen?.();
      setIsFullscreen(false);
    }
  };

  const slideTitles = [
    'Cover',
    'Unified Vision',
    'Challenges Solved',
    '6 Core ERP Pillars',
    'Transfer Control',
    'User Access & RBAC',
    'Dual Business Control',
    'Website, SEO & Data',
    '8-Week Roadmap',
    'Investment & Go-Live',
  ];

  const activeRole = RBAC_ROLES[selectedRoleIdx];

  return (
    <div className="min-h-screen bg-[#0B1929] text-white flex flex-col">
      {/* Top Presentation Bar */}
      <header className="no-print border-b border-white/10 bg-[#0E2034]/90 backdrop-blur px-4 sm:px-6 py-3 flex items-center justify-between gap-4 sticky top-0 z-30">
        <div className="flex items-center gap-4">
          <Link to="/" className="hover:opacity-90 transition">
            <BrandLogo variant="dark" size="sm" subtitle="Executive Proposal Deck" />
          </Link>
        </div>

        <div className="hidden xl:flex items-center gap-1 bg-white/5 px-2 py-1 rounded-full border border-white/10 overflow-x-auto">
          {slideTitles.map((t, i) => (
            <button
              key={t}
              onClick={() => setSlide(i)}
              className={`px-2.5 py-1 rounded-full text-[11px] font-medium whitespace-nowrap transition cursor-pointer ${
                slide === i
                  ? 'bg-teal-500 text-slate-950 font-semibold shadow'
                  : 'text-slate-300 hover:text-white hover:bg-white/10'
              }`}
            >
              {i + 1}. {t}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowPricing((v) => !v)}
            aria-pressed={showPricing}
            title="Toggle proposal pricing visibility"
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
              showPricing
                ? 'bg-teal-500/20 text-teal-200 border-teal-400/40'
                : 'bg-white/5 text-slate-300 hover:bg-white/10 border-white/15'
            }`}
          >
            {showPricing ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{showPricing ? 'Hide Prices' : 'Show Prices'}</span>
          </button>
          <Link
            to="/"
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-200 hover:bg-white/10 border border-white/10 transition"
          >
            <Home className="w-3.5 h-3.5" /> Website
          </Link>
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-gradient-to-r from-teal-400 to-blue-500 text-slate-950 hover:brightness-110 transition shadow-lg shadow-teal-500/20"
          >
            <Play className="w-3.5 h-3.5 fill-current" /> Live ERP Demo
          </Link>
          <button
            onClick={toggleFullscreen}
            title="Toggle Fullscreen"
            className="p-1.5 rounded-lg text-slate-300 hover:bg-white/10 border border-white/10 cursor-pointer"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Mobile Horizontal Slide Jump Strip */}
      <div className="no-print xl:hidden bg-[#0E2034] border-b border-white/10 px-3 py-2 flex items-center gap-1.5 overflow-x-auto">
        {slideTitles.map((t, i) => (
          <button
            key={t}
            onClick={() => setSlide(i)}
            className={`px-3 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap shrink-0 transition cursor-pointer ${
              slide === i
                ? 'bg-teal-500 text-slate-950 shadow'
                : 'bg-white/5 text-slate-300 hover:bg-white/10'
            }`}
          >
            {i + 1}. {t}
          </button>
        ))}
      </div>

      {/* Main Slide Stage */}
      <main
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="flex-1 flex items-center justify-center p-3 sm:p-6 lg:p-8"
      >
        <div className="w-full max-w-6xl min-h-[540px] sm:min-h-[600px] bg-white text-slate-900 rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden border border-white/15 flex flex-col relative">
          {/* Top Accent Ribbon */}
          <div className="h-1.5 w-full snit-gradient" />

          {/* SLIDE CONTENT */}
          <div className="flex-1 p-5 sm:p-10 lg:p-12 flex flex-col justify-between">
            {/* SLIDE 0: COVER */}
            {slide === 0 && (
              <div className="flex-1 grid lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-7 space-y-6">
                  <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-teal-50 border border-teal-200 text-teal-800 text-xs font-bold uppercase tracking-wider">
                    <Sparkles className="w-3.5 h-3.5" /> Prepared by Appnovia Solutions for Snitstores
                  </div>

                  <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#10253B] leading-[1.12]">
                    Total Control Over Every{' '}
                    <span className="snit-text-gradient">Warehouse, Outlet & Naira.</span>
                  </h1>

                  <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                    A custom multi-business ERP, modern company website, and nationwide SEO launch package uniting{' '}
                    <strong className="text-slate-900">Plumbing & Sanitaryware</strong> and{' '}
                    <strong className="text-slate-900">GP Tanks</strong> in one real-time command center.
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowPricing((v) => !v)}
                      className="text-left bg-slate-50 hover:bg-slate-100/80 border border-slate-200 rounded-2xl p-3.5 sm:p-4 border-l-4 border-l-teal-500 flex sm:block items-center justify-between transition cursor-pointer"
                    >
                      <p className="text-xl sm:text-2xl font-extrabold text-[#10253B]">
                        {showPricing ? '₦3.5M' : 'Hidden'}
                      </p>
                      <p className="text-xs text-slate-500 sm:mt-0.5">
                        {showPricing ? 'One-off before 7.5% VAT' : 'Click to show price'}
                      </p>
                    </button>
                    <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 sm:p-4 border-l-4 border-l-blue-600 flex sm:block items-center justify-between">
                      <p className="text-xl sm:text-2xl font-extrabold text-[#10253B]">8 Weeks</p>
                      <p className="text-xs text-slate-500 sm:mt-0.5">Maximum to full go-live</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowPricing((v) => !v)}
                      className="text-left bg-slate-50 hover:bg-slate-100/80 border border-slate-200 rounded-2xl p-3.5 sm:p-4 border-l-4 border-l-indigo-600 flex sm:block items-center justify-between transition cursor-pointer"
                    >
                      <p className="text-xl sm:text-2xl font-extrabold text-[#10253B]">
                        {showPricing ? '₦400k/yr' : 'Hidden'}
                      </p>
                      <p className="text-xs text-slate-500 sm:mt-0.5">
                        {showPricing ? 'Annual hosting & support (Yr 2+)' : 'Click to show renewal'}
                      </p>
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    <button
                      onClick={next}
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#10253B] text-white font-semibold text-sm hover:bg-slate-800 transition shadow-lg cursor-pointer"
                    >
                      Start Presentation <ChevronRight className="w-4 h-4" />
                    </button>
                    <Link
                      to="/login"
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border-2 border-teal-600 text-teal-700 font-semibold text-sm hover:bg-teal-50 transition"
                    >
                      <Play className="w-4 h-4 fill-current" /> Try Interactive ERP Demo
                    </Link>
                  </div>
                </div>

                <div className="lg:col-span-5 flex flex-col gap-4">
                  <div className="relative rounded-2xl overflow-hidden shadow-xl border border-slate-200 aspect-[16/10]">
                    <img
                      src="/images/hero-showroom.jpg"
                      alt="Snitstores Luxury Sanitaryware Showroom"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#10253B]/80 via-transparent to-transparent flex items-end p-4">
                      <div className="bg-white/95 backdrop-blur rounded-xl px-3.5 py-2 shadow-lg flex items-center gap-3">
                        <img src="/images/snitstores-logo.jpg" alt="Snitstores" className="h-9 object-contain" />
                        <div className="border-l border-slate-200 pl-3">
                          <p className="text-xs font-bold text-slate-900">2 Divisions · 4+ Outlets · 5+ Warehouses</p>
                          <p className="text-[11px] text-teal-700 font-medium">Real-Time Cloud Control · 6 Dec 2026</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="relative rounded-xl overflow-hidden border border-slate-200 h-28">
                      <img src="/images/gp-tanks.jpg" alt="GP Tanks" className="w-full h-full object-cover" />
                      <div className="absolute bottom-2 left-2 bg-slate-900/80 text-white text-[11px] font-semibold px-2.5 py-1 rounded-md">
                        GP Tank Division
                      </div>
                    </div>
                    <div className="relative rounded-xl overflow-hidden border border-slate-200 h-28">
                      <img src="/images/prod-pipes.jpg" alt="Pipes & Fittings" className="w-full h-full object-cover" />
                      <div className="absolute bottom-2 left-2 bg-slate-900/80 text-white text-[11px] font-semibold px-2.5 py-1 rounded-md">
                        Plumbing Wholesale & Retail
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* SLIDE 1: UNIFIED ARCHITECTURE */}
            {slide === 1 && (
              <div className="flex-1 flex flex-col justify-between gap-6">
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-teal-600">01 · Your Empire, Unified</p>
                  <h2 className="text-3xl font-extrabold text-[#10253B] mt-1">
                    One Live Cloud Command Center for Every Location
                  </h2>
                  <p className="text-slate-600 mt-1">
                    Replacing paper ledgers across your Showroom, Major Market hub, Wholesale branch, and GP Tank operations.
                  </p>
                </div>

                <div className="grid lg:grid-cols-3 gap-5 items-stretch">
                  {/* Left: Warehouses */}
                  <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center gap-2.5 text-blue-700 font-bold text-sm mb-3">
                        <div className="p-2 bg-blue-100 rounded-lg"><Warehouse className="w-5 h-5" /></div>
                        IMPORT & WAREHOUSE HUBS
                      </div>
                      <ul className="space-y-2 text-sm text-slate-700">
                        {[
                          'Market Warehouse 1 — Pipes & Fittings',
                          'Market Warehouse 2 — Sanitaryware',
                          'Market Warehouse 3 — Pumps & Brass',
                          'Market Warehouse 4 — Bulk Bags',
                          'Market Warehouse 5 — Container Bay',
                          'GP Tank Central Depot Yard',
                        ].map((w) => (
                          <li key={w} className="flex items-center gap-2 bg-white px-3 py-2 rounded-lg border border-slate-200/80 text-xs font-medium">
                            <span className="w-2 h-2 rounded-full bg-blue-600 shrink-0" /> {w}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-3 italic">
                      Warehouses serve any outlet freely — add more anytime with zero developer cost.
                    </p>
                  </div>

                  {/* Center: Snitstores Cloud Brain */}
                  <div className="snit-navy text-white rounded-2xl p-6 flex flex-col justify-between relative overflow-hidden shadow-xl">
                    <div className="absolute -top-12 -right-12 w-40 h-40 rounded-full bg-teal-400/15 blur-2xl" />
                    <div className="space-y-4 relative z-10">
                      <div className="bg-white rounded-xl p-2.5 inline-block">
                        <img src="/images/snitstores-logo.jpg" alt="Snitstores" className="h-9 object-contain" />
                      </div>
                      <h3 className="text-xl font-bold leading-snug">
                        Snitstores Central Cloud ERP
                      </h3>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        Powerful behind the scenes, dead simple for staff. Every phone, tablet, or desktop updates the exact same live stock & cash records in milliseconds.
                      </p>

                      <div className="space-y-2 pt-2">
                        {[
                          'Live Stock: Available, In-Transit & Quarantine',
                          'FIFO Real Profit Engine (Not Estimates)',
                          '10 Role-Based Access Levels & Audit Trail',
                          'Separate Books for Plumbing & GP Tanks',
                        ].map((item) => (
                          <div key={item} className="flex items-center gap-2 text-xs text-teal-200 font-medium">
                            <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" /> {item}
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-white/15 flex items-center justify-between text-xs">
                      <span className="text-slate-300">Owner Mobile / Laptop View</span>
                      <span className="px-2 py-0.5 rounded bg-teal-500/20 text-teal-300 font-semibold">24/7 Live</span>
                    </div>
                  </div>

                  {/* Right: Sales Outlets */}
                  <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center gap-2.5 text-teal-700 font-bold text-sm mb-3">
                        <div className="p-2 bg-teal-100 rounded-lg"><Store className="w-5 h-5" /></div>
                        4+ SALES OUTLETS & SHOWROOM
                      </div>
                      <div className="space-y-2.5">
                        {[
                          { name: 'Plaza Showroom', desc: 'Luxury bathroom equipment & retail sanitaryware' },
                          { name: 'Main Shop (Major Market)', desc: 'Flagship high-volume retail plumbing outlet' },
                          { name: 'Wholesale Branch', desc: 'Bulk trade & contractor distribution pricing' },
                          { name: 'Bags Shop', desc: 'Bagged fittings sold by bags or loose pieces' },
                          { name: 'GP Tank Sales Counter', desc: 'Dedicated GP Tank sales (1,000L – 10,000L)' },
                        ].map((o) => (
                          <div key={o.name} className="bg-white px-3 py-2.5 rounded-lg border border-slate-200/80">
                            <p className="text-xs font-bold text-slate-900">{o.name}</p>
                            <p className="text-[11px] text-slate-500">{o.desc}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* SLIDE 2: 7 CHALLENGES SOLVED */}
            {slide === 2 && (
              <div className="flex-1 flex flex-col justify-between gap-5">
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-teal-600">02 · Business Impact</p>
                  <h2 className="text-3xl font-extrabold text-[#10253B] mt-1">
                    7 Costly Blind Spots Eliminated from Day One
                  </h2>
                </div>

                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {[
                    { icon: Warehouse, color: 'text-blue-600 bg-blue-50', title: 'Exact Stock Everywhere', desc: 'Know instantly how many pipes, pumps, showers, or GP Tanks sit in every outlet and warehouse — from your phone.' },
                    { icon: ArrowRightLeft, color: 'text-amber-600 bg-amber-50', title: 'Zero Silent Transfer Losses', desc: 'Goods moving from warehouse to shop are tracked in-transit. Any shortage (e.g., 100 sent, 95 arrived) stays flagged.' },
                    { icon: Layers, color: 'text-teal-600 bg-teal-50', title: 'Bags ↔ Pieces Without Math Errors', desc: 'Receive 10 bags of 50, sell 1 bag + 10 loose pieces — the system automatically tracks 440 pieces left.' },
                    { icon: TrendingUp, color: 'text-emerald-600 bg-emerald-50', title: 'Real FIFO Profit, Not Guesses', desc: 'Import prices fluctuate. FIFO uses the oldest batch cost first so you know your true Naira profit on every sale.' },
                    { icon: CreditCard, color: 'text-indigo-600 bg-indigo-50', title: 'Customer Credit & Supplier Debt', desc: 'Track contractor instalments, warn on credit limits without losing sales, and monitor import supplier balances.' },
                    { icon: ShieldCheck, color: 'text-rose-600 bg-rose-50', title: 'Total Staff Accountability', desc: 'Completed sales can never be deleted. Every price change or stock edit permanently logs WHO, WHAT changed, and WHEN.' },
                  ].map((c) => (
                    <div key={c.title} className="bg-slate-50 hover:bg-white border border-slate-200 rounded-2xl p-5 transition hover:shadow-md">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${c.color} mb-3`}>
                        <c.icon className="w-5 h-5" />
                      </div>
                      <h3 className="font-bold text-slate-900 text-base">{c.title}</h3>
                      <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{c.desc}</p>
                    </div>
                  ))}
                </div>

                <div className="bg-[#10253B] text-white rounded-2xl px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <Building2 className="w-6 h-6 text-teal-400 shrink-0" />
                    <p className="text-sm font-medium">
                      <strong className="text-teal-300">Bonus #7 — True Outlet Contribution:</strong> See exactly how much profit Plaza Showroom, Main Shop, Wholesale Branch, Bags Shop & GP Tanks each bring home after expenses.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* SLIDE 3: 6 CORE ERP MODULES */}
            {slide === 3 && (
              <div className="flex-1 flex flex-col justify-between gap-5">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest text-teal-600">03 · What You Will Get</p>
                    <h2 className="text-3xl font-extrabold text-[#10253B] mt-1">
                      6 Tightly Connected ERP Modules — Built from Scratch
                    </h2>
                  </div>
                  <Link
                    to="/login"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-700 bg-teal-50 border border-teal-200 px-3.5 py-2 rounded-xl hover:bg-teal-100"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" /> All 6 Modules Are Live in the Demo
                  </Link>
                </div>

                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {[
                    {
                      num: '01', title: 'Products, Barcodes & FIFO',
                      points: ['Auto-generated barcodes & label printing', 'Flexible units (bags, cartons, metres, sets)', 'Available, Reserved, In-Transit & Quarantine', 'Excel/CSV opening stock import'],
                    },
                    {
                      num: '02', title: 'Controlled Stock Transfers',
                      points: ['5-stage Request → Approve → Dispatch → Receive', 'Shortage & excess discrepancy locking', 'Inter-business transfers (Plumbing ↔ GP)', 'Reason-backed stock counts & adjustments'],
                    },
                    {
                      num: '03', title: 'Fast Outlet POS & Invoices',
                      points: ['Cashiers locked to their own outlet', 'Retail, Wholesale & outlet price lists', 'Split payments (Cash + Transfer + POS + Credit)', 'Hidden internal delivery/service fee breakdown'],
                    },
                    {
                      num: '04', title: 'Credit & Returns Quarantine',
                      points: ['Instalment history & printable statements', 'Soft credit limit warnings (never stalls a sale)', 'Manual return deduction → auto net refund', 'Returned goods quarantined until manager decides'],
                    },
                    {
                      num: '05', title: 'Purchasing & Suppliers',
                      points: ['Shared suppliers with separate division books', 'Purchase Orders & Goods Received Notes', 'Stock increases ONLY when goods arrive', 'Supplier part-payments & payable statements'],
                    },
                    {
                      num: '06', title: 'Finance, Expenses & P&L',
                      points: ['Shared Cash/Bank tagged by business & outlet', 'True FIFO Cost of Goods & Gross Profit', 'Outlet contribution & expense tracking', '1-click Excel & PDF report downloads'],
                    },
                  ].map((m) => (
                    <div key={m.num} className="border border-slate-200 rounded-2xl p-5 bg-slate-50/70 flex flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-extrabold text-teal-600 bg-teal-50 px-2.5 py-0.5 rounded-full border border-teal-200">
                            MODULE {m.num}
                          </span>
                        </div>
                        <h3 className="font-bold text-[#10253B] text-base mb-2.5">{m.title}</h3>
                        <ul className="space-y-1.5">
                          {m.points.map((pt) => (
                            <li key={pt} className="text-xs text-slate-600 flex items-start gap-2">
                              <CheckCircle2 className="w-3.5 h-3.5 text-teal-600 shrink-0 mt-0.5" />
                              <span>{pt}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* SLIDE 4: STOCK TRANSFER CONTROL VISUAL */}
            {slide === 4 && (
              <div className="flex-1 flex flex-col justify-between gap-6">
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-teal-600">04 · Anti-Leakage Stock Control</p>
                  <h2 className="text-3xl font-extrabold text-[#10253B] mt-1">
                    How Stock Moves Between Warehouses & Shops Without Leakage
                  </h2>
                  <p className="text-slate-600 text-sm mt-1">
                    Every transfer follows a strict 5-step digital chain. Nothing is ever silently adjusted.
                  </p>
                </div>

                {/* 5-step visual pipeline */}
                <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
                  {[
                    { step: '1', label: 'Request', actor: 'Shop Staff', detail: 'Main Shop requests 100 pcs 1" uPVC Elbows from Warehouse 1', tone: 'border-slate-300 bg-slate-50' },
                    { step: '2', label: 'Approve', actor: 'Manager', detail: 'Warehouse Manager approves 100 pcs (or edits / rejects)', tone: 'border-blue-300 bg-blue-50' },
                    { step: '3', label: 'Dispatch', actor: 'Warehouse 1', detail: '100 pcs deducted from WH-1 and moved to "In-Transit" (never double-counted)', tone: 'border-indigo-300 bg-indigo-50' },
                    { step: '4', label: 'Receive', actor: 'Main Shop', detail: 'Shop counts actual arrival: enters 95 pcs received', tone: 'border-amber-400 bg-amber-50' },
                    { step: '5', label: 'Reconcile', actor: 'Owner / Mgr', detail: '5-pc shortage stays FLAGGED IN RED until investigated & resolved', tone: 'border-rose-400 bg-rose-50' },
                  ].map((st) => (
                    <div key={st.step} className={`rounded-2xl border-2 p-4 flex flex-col justify-between ${st.tone}`}>
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span className="w-7 h-7 rounded-full bg-[#10253B] text-white text-xs font-bold flex items-center justify-center">
                            {st.step}
                          </span>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600">{st.actor}</span>
                        </div>
                        <h3 className="font-extrabold text-slate-900 text-sm">{st.label}</h3>
                        <p className="text-xs text-slate-700 mt-1.5 leading-relaxed">{st.detail}</p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Live scenario callout */}
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-5 flex items-start gap-4">
                    <div className="p-2.5 bg-rose-100 text-rose-700 rounded-xl shrink-0">
                      <AlertTriangle className="w-6 h-6" />
                    </div>
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-rose-700">Live Example Seeded in Demo (TRF-2026-0104)</p>
                      <h4 className="font-bold text-slate-900 mt-0.5">100 Sent → 95 Received = 5 Pieces Flagged</h4>
                      <p className="text-xs text-slate-600 mt-1">
                        Only the 95 verified pieces enter Main Shop stock. The 5 missing pieces (₦2,100 cost value) trigger an instant manager alert and stay open in the audit log until resolved.
                      </p>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-teal-200 bg-teal-50/70 p-5 flex items-start gap-4">
                    <div className="p-2.5 bg-teal-100 text-teal-700 rounded-xl shrink-0">
                      <Receipt className="w-6 h-6" />
                    </div>
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-teal-700">POS Delivery Charge Transparency</p>
                      <h4 className="font-bold text-slate-900 mt-0.5">Clean Customer Invoice, Traceable Internal Breakdown</h4>
                      <p className="text-xs text-slate-600 mt-1">
                        When extra delivery or service charges are added at checkout, the customer sees one clean final total — while management sees the exact Naira breakdown internally.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* SLIDE 5: INTERACTIVE USER ACCESS & RBAC */}
            {slide === 5 && (
              <div className="flex-1 flex flex-col justify-between gap-5">
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-teal-600">05 · Security & User Access Control</p>
                  <h2 className="text-3xl font-extrabold text-[#10253B] mt-1">
                    Interactive Role-Based Control (Just Like a Hospital System)
                  </h2>
                  <p className="text-slate-600 text-sm mt-1">
                    Click any staff role below to inspect exactly what they can see and do. Plus Super Admin & Custom Roles.
                  </p>
                </div>

                <div className="grid lg:grid-cols-12 gap-5 items-start">
                  {/* Role selector list */}
                  <div className="lg:col-span-4 grid grid-cols-2 lg:grid-cols-1 gap-2">
                    {RBAC_ROLES.map((r, idx) => (
                      <button
                        key={r.name}
                        onClick={() => setSelectedRoleIdx(idx)}
                        className={`text-left px-4 py-2.5 rounded-xl border transition cursor-pointer flex items-center justify-between ${
                          selectedRoleIdx === idx
                            ? 'bg-[#10253B] text-white border-[#10253B] shadow-md'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        <span className="text-xs font-bold flex items-center gap-2">
                          <Users className="w-3.5 h-3.5 opacity-75" /> {r.name}
                        </span>
                        <ChevronRight className={`w-3.5 h-3.5 ${selectedRoleIdx === idx ? 'text-teal-400' : 'text-slate-400'}`} />
                      </button>
                    ))}
                  </div>

                  {/* Role Permissions Detail Panel */}
                  <div className="lg:col-span-8 bg-slate-50 border border-slate-200 rounded-2xl p-6 space-y-5">
                    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4">
                      <div>
                        <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-teal-700 bg-teal-50 px-2.5 py-1 rounded-full border border-teal-200 mb-1.5">
                          <Lock className="w-3 h-3" /> {activeRole.scope}
                        </div>
                        <h3 className="text-2xl font-extrabold text-[#10253B]">{activeRole.name}</h3>
                        <p className="text-sm text-slate-600 mt-1">{activeRole.desc}</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {Object.entries(activeRole.perms).map(([mod, level]) => {
                        const isNone = level === 'None';
                        const isFull = level.includes('Full') || level.includes('Approve');
                        return (
                          <div
                            key={mod}
                            className={`rounded-xl p-3.5 border ${
                              isNone
                                ? 'bg-slate-100/80 border-slate-200 opacity-60'
                                : isFull
                                ? 'bg-teal-50 border-teal-300'
                                : 'bg-white border-blue-200'
                            }`}
                          >
                            <p className="text-[11px] font-semibold text-slate-500 uppercase">{mod}</p>
                            <p
                              className={`text-sm font-extrabold mt-1 ${
                                isNone ? 'text-slate-400' : isFull ? 'text-teal-800' : 'text-blue-800'
                              }`}
                            >
                              {isNone ? 'Blocked' : level}
                            </p>
                          </div>
                        );
                      })}
                    </div>

                    <div className="bg-[#10253B] text-slate-200 rounded-xl p-4 text-xs flex flex-wrap items-center justify-between gap-3">
                      <span>
                        <strong className="text-white">Immutable Audit Trail:</strong> No completed sale or expense is ever deleted — only manager-approved reversals with full history.
                      </span>
                      <Link to="/login" className="text-teal-300 font-bold hover:underline shrink-0">
                        Test Role Switching in Demo →
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* SLIDE 6: DUAL BUSINESS SEPARATION + COMBINED VIEW */}
            {slide === 6 && (
              <div className="flex-1 flex flex-col justify-between gap-6">
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-teal-600">06 · Two Businesses, One Roof</p>
                  <h2 className="text-3xl font-extrabold text-[#10253B] mt-1">
                    Clean Separation for Plumbing & GP Tanks + Combined Executive View
                  </h2>
                </div>

                <div className="grid md:grid-cols-2 gap-6">
                  <div className="rounded-2xl border-2 border-blue-200 bg-gradient-to-br from-blue-50/80 to-white p-6 space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="px-3 py-1 rounded-full bg-blue-600 text-white text-xs font-bold">DIVISION 01</span>
                      <img src="/images/prod-shower.jpg" alt="Plumbing" className="w-14 h-14 rounded-xl object-cover border border-slate-200 shadow-sm" />
                    </div>
                    <h3 className="text-xl font-extrabold text-[#10253B]">Plumbing Materials & Bathroom Equipment</h3>
                    <ul className="space-y-2 text-sm text-slate-700">
                      <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-blue-600" /> Showers, bathtubs, toilets, sinks, taps, pumps & pipes</li>
                      <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-blue-600" /> 4 Outlets + 5 Market Warehouses</li>
                      <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-blue-600" /> Dedicated P&L, stock valuation, credit & supplier books</li>
                    </ul>
                  </div>

                  <div className="rounded-2xl border-2 border-teal-200 bg-gradient-to-br from-teal-50/80 to-white p-6 space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="px-3 py-1 rounded-full bg-teal-600 text-white text-xs font-bold">DIVISION 02</span>
                      <img src="/images/gp-tanks.jpg" alt="GP Tanks" className="w-14 h-14 rounded-xl object-cover border border-slate-200 shadow-sm" />
                    </div>
                    <h3 className="text-xl font-extrabold text-[#10253B]">GP Tank Business</h3>
                    <ul className="space-y-2 text-sm text-slate-700">
                      <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-teal-600" /> 1,000L, 2,500L, 5,000L & 10,000L UV Storage Tanks</li>
                      <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-teal-600" /> Dedicated Tank Yard Depot & Shared Sales Premises</li>
                      <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-teal-600" /> Separate cashflow, borehole contractor credit & P&L</li>
                    </ul>
                  </div>
                </div>

                <div className="snit-gradient text-white rounded-2xl p-6 flex flex-col md:flex-row items-center justify-between gap-4 shadow-lg">
                  <div className="space-y-1">
                    <p className="text-xs font-bold uppercase tracking-wider text-teal-200">Combined Owner Command View</p>
                    <h4 className="text-lg font-extrabold">Zero Double-Counting on Inter-Business Transfers</h4>
                    <p className="text-xs text-white/90 max-w-2xl">
                      When Plumbing sends brass tank fittings to GP Tanks, both divisions record the internal cost accurately — while your combined group revenue automatically eliminates internal movements so numbers are 100% honest. Add a 3rd or 4th business anytime without rewriting software.
                    </p>
                  </div>
                  <div className="bg-white/15 backdrop-blur rounded-xl px-4 py-3 text-center shrink-0 border border-white/20">
                    <p className="text-2xl font-extrabold">∞</p>
                    <p className="text-[11px] font-semibold">Unlimited Future Divisions</p>
                  </div>
                </div>
              </div>
            )}

            {/* SLIDE 7: WEBSITE, SEO & PAPER DATA MIGRATION */}
            {slide === 7 && (
              <div className="flex-1 flex flex-col justify-between gap-6">
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-teal-600">07 · Growth & Hassle-Free Onboarding</p>
                  <h2 className="text-3xl font-extrabold text-[#10253B] mt-1">
                    More Than an ERP — Full Online Presence & Paper Migration
                  </h2>
                </div>

                <div className="grid md:grid-cols-3 gap-5">
                  <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 space-y-3">
                    <div className="w-11 h-11 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center">
                      <Globe className="w-6 h-6" />
                    </div>
                    <h3 className="text-lg font-extrabold text-[#10253B]">Company Website</h3>
                    <p className="text-xs text-slate-600">Showcases both Plumbing & GP Tanks, builds instant credibility with developers & estate buyers.</p>
                    <ul className="space-y-1.5 text-xs text-slate-700 pt-1">
                      <li>• Product & category showcase</li>
                      <li>• All outlet & warehouse maps/hours</li>
                      <li>• Instant Quotation & WhatsApp chat</li>
                      <li>• Mobile-first, fast HTTPS hosting</li>
                    </ul>
                  </div>

                  <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 space-y-3">
                    <div className="w-11 h-11 rounded-xl bg-teal-100 text-teal-700 flex items-center justify-center">
                      <Megaphone className="w-6 h-6" />
                    </div>
                    <h3 className="text-lg font-extrabold text-[#10253B]">Nationwide SEO Launch</h3>
                    <p className="text-xs text-slate-600">Put Snitstores at the top when Nigerians search for plumbing supplies & GP Tanks.</p>
                    <ul className="space-y-1.5 text-xs text-slate-700 pt-1">
                      <li>• Keyword SEO across Nigerian states</li>
                      <li>• Google Business Profile per outlet</li>
                      <li>• Analytics & Search Console tracking</li>
                      <li>• Social media setup + launch posts</li>
                    </ul>
                  </div>

                  <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 space-y-3">
                    <div className="w-11 h-11 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center">
                      <Database className="w-6 h-6" />
                    </div>
                    <h3 className="text-lg font-extrabold text-[#10253B]">Done-For-You Migration</h3>
                    <p className="text-xs text-slate-600">Your current records are on paper — our team digitizes your opening balances for you.</p>
                    <ul className="space-y-1.5 text-xs text-slate-700 pt-1">
                      <li>• Opening stock across all warehouses</li>
                      <li>• Customer & supplier balances entered</li>
                      <li>• Error & duplicate review before save</li>
                      <li>• Hands-on role training for every staff</li>
                    </ul>
                  </div>
                </div>
              </div>
            )}

            {/* SLIDE 8: 8-WEEK ROADMAP & 14 ACCEPTANCE TESTS */}
            {slide === 8 && (
              <div className="flex-1 flex flex-col justify-between gap-5">
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-teal-600">08 · Structured Execution & Proof</p>
                  <h2 className="text-3xl font-extrabold text-[#10253B] mt-1">
                    8 Weeks to Full Go-Live — Backed by 14 Live Acceptance Tests
                  </h2>
                </div>

                {/* Mobile Stacked Roadmap */}
                <div className="md:hidden bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-2.5">
                  {[
                    { name: 'Discovery & Workshops', color: 'bg-teal-500', tag: 'Week 1' },
                    { name: 'ERP Build (Phases 1–8)', color: 'bg-[#10253B]', tag: 'Weeks 2–6' },
                    { name: 'Company Website (Parallel)', color: 'bg-blue-600', tag: 'Weeks 2–6' },
                    { name: 'Paper Data Entry & Training', color: 'bg-emerald-600', tag: 'Weeks 6–7' },
                    { name: 'Acceptance Tests, SEO & Go-Live', color: 'bg-indigo-600', tag: 'Week 8' },
                  ].map((row) => (
                    <div key={row.name} className="flex items-center justify-between gap-3 bg-white p-3 rounded-xl border border-slate-200">
                      <span className="text-xs font-bold text-slate-800">{row.name}</span>
                      <span className={`${row.color} text-white text-[10px] font-bold py-1 px-2.5 rounded-lg shrink-0`}>{row.tag}</span>
                    </div>
                  ))}
                </div>

                {/* Desktop Visual Gantt bars */}
                <div className="hidden md:block bg-slate-50 border border-slate-200 rounded-2xl p-5 space-y-3">
                  <div className="grid grid-cols-12 text-[11px] font-bold uppercase text-slate-500 pb-1 border-b border-slate-200">
                    <div className="col-span-4">Workstream</div>
                    <div className="col-span-2 text-center">Weeks 1–2</div>
                    <div className="col-span-2 text-center">Weeks 3–4</div>
                    <div className="col-span-2 text-center">Weeks 5–6</div>
                    <div className="col-span-2 text-center">Weeks 7–8</div>
                  </div>
                  {[
                    { name: 'Discovery & Workshops', start: 'col-start-5 col-span-1', color: 'bg-teal-500', tag: 'Wk 1' },
                    { name: 'ERP Build (Phases 1–8)', start: 'col-start-6 col-span-5', color: 'bg-[#10253B]', tag: 'Weeks 2–6' },
                    { name: 'Company Website (Parallel)', start: 'col-start-6 col-span-5', color: 'bg-blue-600', tag: 'Weeks 2–6' },
                    { name: 'Paper Data Entry & Training', start: 'col-start-10 col-span-2', color: 'bg-emerald-600', tag: 'Weeks 6–7' },
                    { name: 'Acceptance Tests, SEO & Go-Live', start: 'col-start-12 col-span-1', color: 'bg-indigo-600', tag: 'Wk 8' },
                  ].map((row) => (
                    <div key={row.name} className="grid grid-cols-12 items-center gap-2">
                      <div className="col-span-4 text-xs font-bold text-slate-800">{row.name}</div>
                      <div className={`${row.start} ${row.color} text-white text-[11px] font-bold py-1.5 px-2 rounded-lg text-center shadow-sm`}>
                        {row.tag}
                      </div>
                    </div>
                  ))}
                </div>

                {/* 14 Acceptance Tests Preview */}
                <div>
                  <div className="flex items-center gap-2 mb-2.5">
                    <FileCheck2 className="w-4 h-4 text-teal-600" />
                    <h3 className="text-sm font-extrabold text-[#10253B]">14 Live Acceptance Tests Demonstrated Before Final Payment:</h3>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-1.5">
                    {ACCEPTANCE_TESTS.map((t, i) => (
                      <div key={i} className="flex items-start gap-2 text-[11px] text-slate-700 bg-slate-50 px-2.5 py-1.5 rounded-lg border border-slate-200/80">
                        <span className="font-extrabold text-teal-700 shrink-0">{String(i + 1).padStart(2, '0')}.</span>
                        <span>{t}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* SLIDE 9: INVESTMENT & NEXT STEPS */}
            {slide === 9 && (
              <div className="flex-1 flex flex-col justify-between gap-5">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest text-teal-600">09 · Transparent Investment</p>
                    <h2 className="text-3xl font-extrabold text-[#10253B] mt-1">
                      One-Off Package Including Year 1 Cloud Hosting & Support
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowPricing((v) => !v)}
                    aria-pressed={showPricing}
                    className={`inline-flex items-center gap-2.5 px-4 py-2 rounded-xl border text-xs font-bold transition cursor-pointer ${
                      showPricing
                        ? 'bg-teal-50 border-teal-300 text-teal-900'
                        : 'bg-[#10253B] border-[#10253B] text-white hover:bg-slate-800 shadow'
                    }`}
                  >
                    {showPricing ? <EyeOff className="w-4 h-4 text-teal-700" /> : <Eye className="w-4 h-4 text-teal-300" />}
                    {showPricing ? 'Hide Pricing Figures' : 'Reveal Investment Pricing'}
                  </button>
                </div>

                <div className="grid lg:grid-cols-12 gap-6 items-start">
                  {/* Left: Itemized Cost Table */}
                  <div className="lg:col-span-7 bg-slate-50 border border-slate-200 rounded-2xl overflow-hidden">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-[#10253B] text-white text-xs">
                          <th className="py-3 px-4 font-bold">Deliverable</th>
                          <th className="py-3 px-4 font-bold text-right">Investment (₦)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 text-xs">
                        <tr>
                          <td className="py-2.5 px-4 font-semibold text-slate-900">Custom Management System (ERP) — All 6 Modules</td>
                          <td className="py-2.5 px-4 text-right font-bold text-slate-900">{showPricing ? '₦1,850,000' : '••••••'}</td>
                        </tr>
                        <tr>
                          <td className="py-2.5 px-4 font-semibold text-slate-900">Paper Data Entry & Role-Based Staff Training</td>
                          <td className="py-2.5 px-4 text-right font-bold text-slate-900">{showPricing ? '₦450,000' : '••••••'}</td>
                        </tr>
                        <tr>
                          <td className="py-2.5 px-4 font-semibold text-slate-900">Professional Company Website (Plumbing + GP Tanks)</td>
                          <td className="py-2.5 px-4 text-right font-bold text-slate-900">{showPricing ? '₦550,000' : '••••••'}</td>
                        </tr>
                        <tr>
                          <td className="py-2.5 px-4 font-semibold text-slate-900">Nationwide Digital Marketing & SEO Launch</td>
                          <td className="py-2.5 px-4 text-right font-bold text-slate-900">{showPricing ? '₦250,000' : '••••••'}</td>
                        </tr>
                        <tr>
                          <td className="py-2.5 px-4 font-semibold text-slate-900">Cloud Hosting, Daily Backups & IT Support (Year 1)</td>
                          <td className="py-2.5 px-4 text-right font-bold text-slate-900">{showPricing ? '₦400,000' : '••••••'}</td>
                        </tr>
                        <tr className="bg-slate-100/80">
                          <td className="py-2.5 px-4 font-bold text-slate-700">Subtotal (Before VAT)</td>
                          <td className="py-2.5 px-4 text-right font-extrabold text-slate-900">{showPricing ? '₦3,500,000' : 'Hidden'}</td>
                        </tr>
                        <tr>
                          <td className="py-2 px-4 text-slate-600">VAT (7.5%)</td>
                          <td className="py-2 px-4 text-right font-semibold text-slate-700">{showPricing ? '₦262,500' : '••••••'}</td>
                        </tr>
                        <tr className="bg-teal-50">
                          <td className="py-3 px-4 font-extrabold text-sm text-[#10253B]">Total Payable (Incl. VAT)</td>
                          <td className="py-3 px-4 text-right font-extrabold text-base text-teal-800">{showPricing ? '₦3,762,500' : 'Click Reveal'}</td>
                        </tr>
                      </tbody>
                    </table>
                    <div className="px-4 py-2.5 bg-white border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
                      <span>Only recurring fee from Year 2 onwards (Hosting, Backups & Support):</span>
                      <strong className="text-[#10253B]">{showPricing ? '₦400,000 / year' : 'Hidden'}</strong>
                    </div>
                  </div>

                  {/* Right: Milestones + Bank + Live Demo CTA */}
                  <div className="lg:col-span-5 space-y-4">
                    <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3">
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Payment Schedule (60 / 40)</p>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-sm">
                          <span className="font-semibold text-slate-700">On Signing (60%)</span>
                          <span className="font-extrabold text-[#10253B]">{showPricing ? '₦2,257,500' : '••••••'}</span>
                        </div>
                        <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden flex">
                          <div className="w-[60%] bg-teal-500 h-full" />
                          <div className="w-[40%] bg-blue-600 h-full" />
                        </div>
                        <div className="flex items-center justify-between text-sm">
                          <span className="font-semibold text-slate-700">On ERP Go-Live & Website Launch (40%)</span>
                          <span className="font-extrabold text-blue-700">{showPricing ? '₦1,505,000' : '••••••'}</span>
                        </div>
                      </div>
                    </div>

                    <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-1 text-xs">
                      <p className="font-bold text-[#10253B] flex items-center gap-1.5 mb-1">
                        <Banknote className="w-4 h-4 text-teal-600" /> Payment Details (Valid 30 Days)
                      </p>
                      <p><span className="text-slate-500">Bank:</span> <strong>Zenith Bank</strong></p>
                      <p><span className="text-slate-500">Account Name:</span> <strong>Appnovia Solutions Limited</strong></p>
                      <p><span className="text-slate-500">Account No:</span> <strong>1226332069</strong> · <span className="text-slate-500">TIN:</span> <strong>2620024987532</strong></p>
                    </div>

                    <Link
                      to="/login"
                      className="w-full snit-gradient text-white rounded-2xl p-4 flex items-center justify-between hover:brightness-105 transition shadow-xl shadow-blue-900/20"
                    >
                      <div>
                        <p className="text-xs text-teal-100 font-semibold">Don't just read the slides — see it live!</p>
                        <p className="text-base font-extrabold">Launch Working Snitstores ERP Demo</p>
                      </div>
                      <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
                        <Play className="w-5 h-5 fill-current" />
                      </div>
                    </Link>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Slide Footer Navigation */}
          <div className="no-print border-t border-slate-200 bg-slate-50 px-6 py-3.5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="text-xs font-bold text-[#10253B]">
                Slide {slide + 1} / {totalSlides}
              </span>
              <div className="hidden sm:flex items-center gap-1">
                {Array.from({ length: totalSlides }).map((_, idx) => (
                  <button
                    key={idx}
                    onClick={() => setSlide(idx)}
                    aria-label={`Go to slide ${idx + 1}`}
                    className={`h-2 rounded-full transition-all cursor-pointer ${
                      slide === idx ? 'w-7 bg-teal-600' : 'w-2 bg-slate-300 hover:bg-slate-400'
                    }`}
                  />
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={prev}
                disabled={slide === 0}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold border border-slate-300 text-slate-700 bg-white hover:bg-slate-100 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                <ChevronLeft className="w-4 h-4" /> Previous
              </button>
              {slide < totalSlides - 1 ? (
                <button
                  onClick={next}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-bold bg-[#10253B] text-white hover:bg-slate-800 cursor-pointer shadow"
                >
                  Next Slide <ChevronRight className="w-4 h-4" />
                </button>
              ) : (
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-bold bg-teal-600 text-white hover:bg-teal-700 shadow"
                >
                  Open Live ERP Demo <Play className="w-3.5 h-3.5 fill-current" />
                </Link>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
