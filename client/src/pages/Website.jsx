import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Play,
  Presentation,
  MapPin,
  Phone,
  Clock,
  CheckCircle2,
  Droplets,
  Building2,
  Warehouse,
  ArrowRight,
  MessageCircle,
  Send,
  ShieldCheck,
  Truck,
  Sparkles,
  X,
  Eye,
  EyeOff,
} from 'lucide-react';
import BrandLogo from '../components/BrandLogo';
import { apiRequest, formatNaira } from '../lib/api';

export default function Website() {
  const [bootstrap, setBootstrap] = useState({ businesses: [], locations: [], products: [] });
  const [activeFilter, setActiveFilter] = useState('All');
  const [showPrices, setShowPrices] = useState(false);
  const [quoteOpen, setQuoteOpen] = useState(false);
  const [quoteSubmitted, setQuoteSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    division: 'Plumbing & Sanitaryware',
    outlet_pref: 'Plaza Showroom',
    message: '',
  });

  useEffect(() => {
    apiRequest('/api/bootstrap').then(setBootstrap).catch(console.error);
  }, []);

  const filterTabs = ['All', 'Showers & Mixers', 'Bathtubs & Jacuzzis', 'Toilets & Basins', 'Pipes & Fittings', 'Water Pumps', 'GP Tanks'];

  const filteredProducts = bootstrap.products.filter((p) => {
    if (activeFilter === 'All') return true;
    if (activeFilter === 'GP Tanks') return p.business_code === 'GPTANK';
    return p.category === activeFilter;
  });

  const outlets = bootstrap.locations.filter((l) => l.type === 'outlet');
  const warehouses = bootstrap.locations.filter((l) => l.type === 'warehouse');

  const handleQuoteSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await apiRequest('/api/enquiries', { method: 'POST', body: form });
      setQuoteSubmitted(true);
      setForm({ name: '', phone: '', email: '', division: 'Plumbing & Sanitaryware', outlet_pref: 'Plaza Showroom', message: '' });
    } catch (err) {
      alert(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Executive Demo Banner (Shows owner this is his live preview!) */}
      <div className="snit-navy text-white text-xs py-2 px-3 sm:px-4 border-b border-white/10">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-teal-500/20 text-teal-300 font-bold shrink-0">
              <Sparkles className="w-3 h-3" /> Preview
            </span>
            <span className="text-slate-300 truncate sm:whitespace-normal">
              Prepared by <strong className="text-white">Appnovia</strong> for <strong className="text-white">Snitstores</strong>
              <span className="hidden md:inline"> — Website + Proposal Deck + Live Multi-Warehouse ERP</span>
            </span>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <Link to="/pitch" className="text-teal-300 hover:text-teal-200 font-bold underline underline-offset-2">
              Proposal Deck →
            </Link>
            <Link to="/login" className="bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold px-2.5 py-1 rounded-md transition">
              Live ERP
            </Link>
          </div>
        </div>
      </div>

      {/* Main Navigation */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-20 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center">
            <BrandLogo size="md" subtitle="Plumbing · Sanitaryware · GP Tanks" />
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-semibold text-slate-700">
            <a href="#divisions" className="hover:text-teal-700 transition">Our Divisions</a>
            <a href="#catalog" className="hover:text-teal-700 transition">Products</a>
            <a href="#gp-tanks" className="hover:text-teal-700 transition">GP Tanks</a>
            <a href="#locations" className="hover:text-teal-700 transition">Outlets & Warehouses</a>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link
              to="/pitch"
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border border-slate-300 text-slate-800 hover:bg-slate-50 transition"
            >
              <Presentation className="w-4 h-4 text-teal-600" /> Proposal Deck
            </Link>
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold snit-gradient text-white shadow-md shadow-blue-900/15 hover:brightness-105 transition"
            >
              <Play className="w-3.5 h-3.5 fill-current" /> ERP Portal
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-slate-50 via-white to-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 lg:py-20 grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-teal-50 border border-teal-200 text-teal-800 text-xs font-bold">
              <Droplets className="w-3.5 h-3.5" /> Direct Importer · Wholesale & Retail Across Nigeria
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-[3.4rem] font-extrabold tracking-tight text-[#10253B] leading-[1.08]">
              Premium Plumbing, Sanitaryware &{' '}
              <span className="snit-text-gradient">GP Water Tanks.</span>
            </h1>

            <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
              From luxury Italian showers, freestanding bathtubs, and rimless sanitaryware at our{' '}
              <strong className="text-slate-900">Plaza Showroom</strong> to container-scale pipes, pumps, fittings, and heavy-duty{' '}
              <strong className="text-slate-900">GP Storage Tanks</strong> across our Major Market warehouses and Wholesale hub.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                onClick={() => { setQuoteSubmitted(false); setQuoteOpen(true); }}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#10253B] text-white font-bold text-sm hover:bg-slate-800 transition shadow-xl shadow-slate-900/15 cursor-pointer"
              >
                Request Wholesale / Project Quote <ArrowRight className="w-4 h-4" />
              </button>
              <Link
                to="/pitch"
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl border-2 border-teal-600 text-teal-800 font-bold text-sm hover:bg-teal-50 transition"
              >
                <Presentation className="w-4 h-4" /> View Executive Proposal
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-blue-50 text-blue-800 border border-blue-200 font-bold text-sm hover:bg-blue-100 transition"
              >
                <Play className="w-4 h-4 fill-current" /> Live ERP Demo
              </Link>
            </div>

            {/* Trust Stats */}
            <div className="grid grid-cols-3 gap-2.5 sm:gap-4 pt-4 border-t border-slate-200/80">
              <div>
                <p className="text-base sm:text-2xl font-extrabold text-[#10253B]">2 Divisions</p>
                <p className="text-[11px] sm:text-xs text-slate-500">Plumbing + GP Tanks</p>
              </div>
              <div>
                <p className="text-base sm:text-2xl font-extrabold text-[#10253B]">4+ Outlets</p>
                <p className="text-[11px] sm:text-xs text-slate-500">Showroom & Market</p>
              </div>
              <div>
                <p className="text-base sm:text-2xl font-extrabold text-[#10253B]">6 Warehouses</p>
                <p className="text-[11px] sm:text-xs text-slate-500">Live Container Stock</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 space-y-4">
            <div className="relative rounded-3xl overflow-hidden shadow-2xl border border-slate-200 aspect-[16/10]">
              <img
                src="/images/hero-showroom.jpg"
                alt="Snitstores Luxury Sanitaryware Showroom"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#10253B]/75 via-transparent to-transparent flex items-end p-6">
                <div className="text-white">
                  <span className="text-[11px] font-bold uppercase tracking-wider bg-teal-500 text-slate-950 px-2.5 py-0.5 rounded-full">
                    Plaza Showroom Flagship
                  </span>
                  <h3 className="text-xl font-bold mt-1.5">Luxury Bath, Showers & Sanitaryware</h3>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              {[
                { img: '/images/prod-shower.jpg', label: 'Rain Showers' },
                { img: '/images/prod-pipes.jpg', label: 'uPVC & PPR Pipes' },
                { img: '/images/gp-tanks.jpg', label: 'GP Water Tanks' },
              ].map((card) => (
                <div key={card.label} className="group rounded-2xl overflow-hidden border border-slate-200 bg-white shadow-sm">
                  <div className="aspect-square overflow-hidden bg-slate-100">
                    <img
                      src={card.img}
                      alt={card.label}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                    />
                  </div>
                  <p className="text-xs font-bold text-center py-2 text-slate-800">{card.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Dual Business Divisions Section */}
      <section id="divisions" className="py-16 bg-slate-50 border-y border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="max-w-2xl mb-10">
            <p className="text-xs font-bold uppercase tracking-widest text-teal-600">Two Connected Businesses · One Trusted Name</p>
            <h2 className="text-3xl font-extrabold text-[#10253B] mt-1">
              Everything Water, Piping, Sanitaryware & Storage Under One Roof
            </h2>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-lg transition flex flex-col">
              <div className="h-56 overflow-hidden relative">
                <img src="/images/prod-bathtub.jpg" alt="Plumbing & Sanitaryware" className="w-full h-full object-cover" />
                <div className="absolute top-4 left-4 bg-[#10253B] text-white text-xs font-bold px-3 py-1 rounded-full">
                  Division 01 · Plumbing & Bathroom
                </div>
              </div>
              <div className="p-7 flex-1 flex flex-col justify-between space-y-4">
                <div>
                  <h3 className="text-2xl font-extrabold text-[#10253B]">Plumbing Materials & Bathroom Equipment</h3>
                  <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                    Direct container imports for estates, hotels, developers, contractors, and homeowners — available in single retail pieces, contractor bags, cartons, or full wholesale consignments.
                  </p>
                  <div className="grid grid-cols-2 gap-2 mt-4 text-xs font-semibold text-slate-700">
                    {['Rain Showers & Mixers', 'Freestanding Bathtubs', 'Rimless WC & Basins', 'uPVC & PPR Pressure Pipes', 'Booster & Borehole Pumps', 'Brass Valves & Taps'].map((i) => (
                      <div key={i} className="flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" /> {i}
                      </div>
                    ))}
                  </div>
                </div>
                <a href="#catalog" className="inline-flex items-center gap-1.5 text-sm font-bold text-blue-700 hover:underline pt-2">
                  Explore Plumbing Catalog <ArrowRight className="w-4 h-4" />
                </a>
              </div>
            </div>

            <div id="gp-tanks" className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-lg transition flex flex-col">
              <div className="h-56 overflow-hidden relative">
                <img src="/images/gp-tanks.jpg" alt="GP Water Storage Tanks" className="w-full h-full object-cover" />
                <div className="absolute top-4 left-4 bg-teal-600 text-white text-xs font-bold px-3 py-1 rounded-full">
                  Division 02 · GP Tank Business
                </div>
              </div>
              <div className="p-7 flex-1 flex flex-col justify-between space-y-4">
                <div>
                  <h3 className="text-2xl font-extrabold text-[#10253B]">GP Water Storage Tanks (500L – 10,000L+)</h3>
                  <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                    Heavy-duty triple-layer UV-stabilized overhead and commercial polyethylene water tanks paired seamlessly with brass tank connectors, float valves, and booster pumps.
                  </p>
                  <div className="grid grid-cols-2 gap-2 mt-4 text-xs font-semibold text-slate-700">
                    {['1,000L Residential Tanks', '2,500L Ribbed Overhead', '5,000L Estate Commercial', '10,000L Industrial Storage', 'Food-Grade Anti-Algae Liner', 'Nationwide Flatbed Delivery'].map((i) => (
                      <div key={i} className="flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0" /> {i}
                      </div>
                    ))}
                  </div>
                </div>
                <button
                  onClick={() => {
                    setForm((f) => ({ ...f, division: 'GP Tanks', outlet_pref: 'GP Tank Sales Counter' }));
                    setQuoteSubmitted(false);
                    setQuoteOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 text-sm font-bold text-teal-700 hover:underline pt-2 cursor-pointer"
                >
                  Request GP Tank Bulk Quote <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Live ERP-Synced Product Catalog */}
      <section id="catalog" className="py-16 max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-teal-600">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" /> Live ERP-Connected Inventory Showcase
            </div>
            <h2 className="text-3xl font-extrabold text-[#10253B] mt-1">Featured Plumbing & GP Tank Catalog</h2>
            <p className="text-sm text-slate-600 mt-1">
              Stock counts below pull directly from the live Snitstores ERP backend across all warehouses and outlets.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            {/* Price Visibility Toggle (Hidden by default) */}
            <button
              type="button"
              onClick={() => setShowPrices((v) => !v)}
              aria-pressed={showPrices}
              className={`inline-flex items-center justify-between sm:justify-start gap-2.5 px-3.5 py-2 rounded-xl border text-xs font-bold transition cursor-pointer shrink-0 ${
                showPrices
                  ? 'bg-teal-50 border-teal-300 text-teal-900'
                  : 'bg-slate-100 border-slate-300 text-slate-700 hover:bg-slate-200/70'
              }`}
            >
              <span className="inline-flex items-center gap-1.5">
                {showPrices ? <Eye className="w-3.5 h-3.5 text-teal-600" /> : <EyeOff className="w-3.5 h-3.5 text-slate-500" />}
                {showPrices ? 'Prices Visible' : 'Show Prices'}
              </span>
              <span
                className={`w-9 h-5 rounded-full p-0.5 transition-colors flex items-center ${
                  showPrices ? 'bg-teal-600 justify-end' : 'bg-slate-300 justify-start'
                }`}
              >
                <span className="w-4 h-4 rounded-full bg-white shadow-sm block" />
              </span>
            </button>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 sm:flex-wrap -mx-4 px-4 sm:mx-0 sm:px-0">
              {filterTabs.map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveFilter(tab)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition cursor-pointer ${
                    activeFilter === tab
                      ? 'bg-[#10253B] text-white shadow'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {filteredProducts.map((p) => (
            <div key={p.id} className="group bg-white border border-slate-200 rounded-2xl overflow-hidden hover:shadow-xl transition flex flex-col">
              <div className="aspect-square bg-slate-50 relative overflow-hidden">
                <img
                  src={p.image_url || '/images/prod-pipes.jpg'}
                  alt={p.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                />
                <span
                  className={`absolute top-3 left-3 text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-full ${
                    p.business_code === 'GPTANK' ? 'bg-teal-600 text-white' : 'bg-[#10253B] text-white'
                  }`}
                >
                  {p.business_name}
                </span>
                <span className="absolute bottom-3 right-3 bg-white/95 backdrop-blur text-emerald-700 text-[11px] font-bold px-2.5 py-1 rounded-lg shadow-sm border border-emerald-200">
                  {Number(p.total_available).toLocaleString()} {p.base_unit}s in stock
                </span>
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                <div>
                  <p className="text-[11px] font-semibold text-slate-500">{p.category} · {p.brand}</p>
                  <h3 className="font-bold text-slate-900 text-sm mt-0.5 leading-snug">{p.name}</h3>
                  <p className="text-xs text-slate-500 mt-1 line-clamp-2">{p.spec}</p>
                </div>

                <div className="pt-3 border-t border-slate-100 space-y-2">
                  {showPrices ? (
                    <div className="flex items-baseline justify-between">
                      <div>
                        <p className="text-[10px] uppercase font-bold text-slate-400">Retail</p>
                        <p className="text-base font-extrabold text-[#10253B]">{formatNaira(p.retail_price)}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-[10px] uppercase font-bold text-teal-600">Wholesale</p>
                        <p className="text-sm font-bold text-teal-700">{formatNaira(p.wholesale_price)}</p>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-500">Price on Request</span>
                      <button
                        type="button"
                        onClick={() => {
                          setForm((f) => ({
                            ...f,
                            division: p.business_code === 'GPTANK' ? 'GP Tanks' : 'Plumbing & Sanitaryware',
                            message: `Please send retail & wholesale pricing for: ${p.name} (${p.sku}).`,
                          }));
                          setQuoteSubmitted(false);
                          setQuoteOpen(true);
                        }}
                        className="text-xs font-bold text-teal-700 hover:text-teal-800 hover:underline cursor-pointer"
                      >
                        Request Quote →
                      </button>
                    </div>
                  )}
                  {p.pack_unit && (
                    <p className="text-[11px] text-blue-700 bg-blue-50 px-2 py-1 rounded-md font-semibold text-center">
                      Sold in {p.base_unit}s or {p.pack_unit}s ({p.pack_conversion} {p.base_unit}s/{p.pack_unit})
                    </p>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Outlets & Warehouses Network */}
      <section id="locations" className="py-16 bg-[#10253B] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-teal-400">Nationwide Distribution Network</p>
              <h2 className="text-3xl font-extrabold mt-1">Our Sales Outlets & Dedicated Warehouses</h2>
              <p className="text-sm text-slate-300 mt-1 max-w-2xl">
                Visit our Plaza Showroom for luxury sanitaryware, our Major Market hub for high-volume retail & wholesale, or our GP Tank Yard for estate deliveries.
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <span className="flex items-center gap-1.5 bg-white/10 px-3 py-1.5 rounded-lg">
                <ShieldCheck className="w-4 h-4 text-teal-400" /> Verified Imported Brands
              </span>
              <span className="flex items-center gap-1.5 bg-white/10 px-3 py-1.5 rounded-lg">
                <Truck className="w-4 h-4 text-teal-400" /> Nationwide Dispatch
              </span>
            </div>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {outlets.map((loc) => (
              <div key={loc.id} className="bg-white/5 border border-white/10 rounded-2xl p-5 space-y-2.5 hover:bg-white/10 transition">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-teal-500/20 text-teal-300">
                    {loc.business_name}
                  </span>
                  <span className="text-xs font-mono text-slate-400">{loc.code}</span>
                </div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-teal-400 shrink-0" /> {loc.name}
                </h3>
                <p className="text-xs text-slate-300 flex items-start gap-2">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" /> {loc.address}
                </p>
                <div className="pt-1 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300 border-t border-white/10">
                  <span className="flex items-center gap-1"><Phone className="w-3.5 h-3.5 text-teal-400" /> {loc.phone}</span>
                  <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5 text-slate-400" /> {loc.hours}</span>
                </div>
              </div>
            ))}
          </div>

          {/* Warehouses strip */}
          <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
            <div className="flex items-center gap-2 text-sm font-bold text-teal-300 mb-3">
              <Warehouse className="w-5 h-5" /> {warehouses.length} High-Capacity Import & Distribution Warehouses Connected Live
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {warehouses.map((w) => (
                <div key={w.id} className="bg-[#0B1929]/70 border border-white/10 rounded-xl px-4 py-3 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold text-white">{w.name}</p>
                    <p className="text-[11px] text-slate-400">{w.address}</p>
                  </div>
                  <span className="text-[10px] font-mono text-teal-300 bg-teal-500/15 px-2 py-0.5 rounded">{w.code}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Executive CTA Footer */}
      <section className="py-16 bg-gradient-to-br from-slate-50 to-teal-50/40">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 text-center space-y-6">
          <div className="inline-block">
            <BrandLogo size="lg" />
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-[#10253B]">
            Ready to See Your Entire Snitstores Empire in One Live Dashboard?
          </h2>
          <p className="text-slate-600 max-w-2xl mx-auto">
            Explore the interactive 10-slide proposal deck or step straight into the live ERP demo — test multi-warehouse stock transfers, bags-to-pieces POS checkout, FIFO profit reports, and staff access controls.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <Link
              to="/pitch"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white border-2 border-[#10253B] text-[#10253B] font-bold text-sm hover:bg-slate-50 transition shadow-sm"
            >
              <Presentation className="w-4 h-4" /> View 10-Slide Proposal Deck
            </Link>
            <Link
              to="/login"
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl snit-gradient text-white font-bold text-sm shadow-xl shadow-blue-900/20 hover:brightness-105 transition"
            >
              <Play className="w-4 h-4 fill-current" /> Launch Live Snitstores ERP
            </Link>
            <button
              onClick={() => { setQuoteSubmitted(false); setQuoteOpen(true); }}
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-emerald-600 text-white font-bold text-sm hover:bg-emerald-700 transition cursor-pointer"
            >
              <MessageCircle className="w-4 h-4" /> Send Project Enquiry
            </button>
          </div>
        </div>
      </section>

      <footer className="bg-[#0B1929] text-slate-400 text-xs py-8 px-4 border-t border-white/10">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <p>© 2026 Snitstores (Plumbing & Bathroom Equipment · GP Tank Business). All rights reserved.</p>
          <p>
            ERP, Website & Digital Platform Prototype crafted by <strong className="text-white">Appnovia Solutions Limited</strong> (appnovia.com)
          </p>
        </div>
      </footer>

      {/* Quote / Enquiry Modal */}
      {quoteOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl overflow-hidden border border-slate-200">
            <div className="snit-navy text-white px-6 py-5 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-extrabold">Request a Quotation</h3>
                <p className="text-xs text-slate-300">Submissions route directly into the Snitstores ERP Dashboard</p>
              </div>
              <button onClick={() => setQuoteOpen(false)} className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            {quoteSubmitted ? (
              <div className="p-8 text-center space-y-4">
                <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h4 className="text-xl font-extrabold text-[#10253B]">Enquiry Logged Live!</h4>
                <p className="text-sm text-slate-600">
                  Your quotation request has been saved to the database and is now visible on the Owner Dashboard inside the Live ERP Demo.
                </p>
                <div className="flex justify-center gap-3 pt-2">
                  <button onClick={() => setQuoteOpen(false)} className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-bold text-slate-700 cursor-pointer">
                    Close
                  </button>
                  <Link to="/login" className="px-5 py-2 rounded-xl bg-teal-600 text-white text-sm font-bold hover:bg-teal-700">
                    View in ERP Dashboard →
                  </Link>
                </div>
              </div>
            ) : (
              <form onSubmit={handleQuoteSubmit} className="p-6 space-y-4">
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Full Name / Company *</label>
                    <input
                      required
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      placeholder="e.g. Engr. Chika Okafor"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-teal-500 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Phone / WhatsApp *</label>
                    <input
                      required
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      placeholder="+234 803 ..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-teal-500 outline-none"
                    />
                  </div>
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Business Division</label>
                    <select
                      value={form.division}
                      onChange={(e) => setForm({ ...form, division: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                    >
                      <option>Plumbing & Sanitaryware</option>
                      <option>GP Tanks</option>
                      <option>Both Divisions (Project Bundle)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Preferred Outlet</label>
                    <select
                      value={form.outlet_pref}
                      onChange={(e) => setForm({ ...form, outlet_pref: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                    >
                      <option>Plaza Showroom</option>
                      <option>Main Shop (Major Market)</option>
                      <option>Wholesale Branch</option>
                      <option>Bags Shop</option>
                      <option>GP Tank Sales Counter</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Items Needed & Quantities *</label>
                  <textarea
                    required
                    rows={3}
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    placeholder="Tell us the showers, pipes, pumps, or GP Tank capacities you need..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-teal-500 outline-none"
                  />
                </div>
                <button
                  disabled={submitting}
                  type="submit"
                  className="w-full py-3 rounded-xl snit-gradient text-white font-bold text-sm flex items-center justify-center gap-2 hover:brightness-105 cursor-pointer disabled:opacity-60"
                >
                  <Send className="w-4 h-4" /> {submitting ? 'Submitting...' : 'Submit Quotation Request'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
