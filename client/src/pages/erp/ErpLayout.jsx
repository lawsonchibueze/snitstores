import React, { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  ArrowRightLeft,
  ShoppingCart,
  Users,
  Truck,
  BarChart3,
  ShieldCheck,
  LogOut,
  Presentation,
  Globe,
  RotateCcw,
  Menu,
  X,
  Building2,
  Lock,
} from 'lucide-react';
import BrandLogo from '../../components/BrandLogo';
import { DEMO_PROFILES, useAuth } from '../../context/AuthContext';
import { apiRequest } from '../../lib/api';

const NAV_ITEMS = [
  { key: 'dashboard', to: '/erp/dashboard', label: 'Executive Dashboard', icon: LayoutDashboard },
  { key: 'inventory', to: '/erp/inventory', label: 'Products & Warehouses', icon: Package },
  { key: 'transfers', to: '/erp/transfers', label: 'Stock Transfers', icon: ArrowRightLeft },
  { key: 'pos', to: '/erp/pos', label: 'Point of Sale (POS)', icon: ShoppingCart },
  { key: 'customers', to: '/erp/customers', label: 'Credit & Returns', icon: Users },
  { key: 'purchasing', to: '/erp/purchasing', label: 'Suppliers & Expenses', icon: Truck },
  { key: 'finance', to: '/erp/finance', label: 'Finance & FIFO P&L', icon: BarChart3 },
  { key: 'roles', to: '/erp/roles', label: 'Roles & Audit Trail', icon: ShieldCheck },
];

export default function ErpLayout() {
  const { user, selectedBusiness, setSelectedBusiness, switchRole, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [resetting, setResetting] = useState(false);

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center max-w-md space-y-4 shadow-sm">
          <BrandLogo size="md" />
          <h2 className="text-xl font-extrabold text-[#10253B]">Session Required</h2>
          <p className="text-sm text-slate-600">Please sign in to access the Snitstores Business Management System.</p>
          <Link to="/login" className="inline-block px-6 py-2.5 rounded-xl snit-gradient text-white font-bold text-sm">
            Go to Sign In
          </Link>
        </div>
      </div>
    );
  }

  const handleRoleSwitch = (profileId) => {
    const nextUser = switchRole(profileId);
    if (!nextUser.allowedModules.includes('dashboard')) {
      navigate('/erp/pos');
    } else {
      navigate('/erp/dashboard');
    }
  };

  const handleResetDemo = async () => {
    if (!confirm('Reset all demo transactions, stock levels, and audit logs back to the fresh starting snapshot?')) return;
    setResetting(true);
    try {
      await apiRequest('/api/demo/reset', { method: 'POST', actor: user });
      window.location.reload();
    } catch (err) {
      alert(err.message);
    } finally {
      setResetting(false);
    }
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#10253B] text-white">
      <div className="p-4 border-b border-white/10 flex items-center justify-between">
        <Link to="/" className="hover:opacity-90">
          <BrandLogo variant="dark" size="sm" />
        </Link>
        <button onClick={() => setMobileOpen(false)} aria-label="Close menu" className="lg:hidden p-1.5 text-slate-300 hover:bg-white/10 rounded-lg">
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Signed-in Role Banner */}
      <div className="px-4 py-3 bg-white/5 border-b border-white/10">
        <p className="text-[10px] font-bold uppercase tracking-wider text-teal-300">Active Role & Scope</p>
        <p className="text-sm font-bold text-white truncate mt-0.5">{user.name}</p>
        <p className="text-[11px] text-slate-300 truncate">{user.roleLabel}</p>
        <div className="mt-2 flex items-center gap-1.5 text-[10px] bg-teal-500/15 text-teal-200 px-2 py-1 rounded-md border border-teal-500/20">
          <Lock className="w-3 h-3 shrink-0" />
          <span className="truncate">{user.scope}</span>
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 overflow-y-auto p-3 space-y-1">
        {NAV_ITEMS.map((item) => {
          const allowed = user.allowedModules.includes(item.key);
          if (!allowed) {
            return (
              <div
                key={item.key}
                title={`Restricted for ${user.roleLabel} role`}
                className="flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium text-slate-500 cursor-not-allowed select-none"
              >
                <span className="flex items-center gap-2.5">
                  <item.icon className="w-4 h-4 opacity-40" />
                  {item.label}
                </span>
                <Lock className="w-3 h-3 opacity-50" />
              </div>
            );
          }

          return (
            <NavLink
              key={item.key}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition ${
                  isActive
                    ? 'bg-gradient-to-r from-teal-500 to-blue-600 text-white shadow-md'
                    : 'text-slate-200 hover:bg-white/10'
                }`
              }
            >
              <item.icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* Bottom Shortcuts */}
      <div className="p-3 border-t border-white/10 space-y-1.5">
        <Link
          to="/pitch"
          className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-teal-300 hover:bg-white/10 transition"
        >
          <Presentation className="w-4 h-4" /> 10-Slide Proposal Deck
        </Link>
        <Link
          to="/"
          className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-slate-300 hover:bg-white/10 transition"
        >
          <Globe className="w-4 h-4" /> Public Company Website
        </Link>
        <button
          onClick={handleResetDemo}
          disabled={resetting}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-amber-300 hover:bg-white/10 transition cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" /> {resetting ? 'Resetting...' : 'Reset Demo Snapshot'}
        </button>
        <button
          onClick={() => { logout(); navigate('/login'); }}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-rose-300 hover:bg-rose-500/15 transition cursor-pointer"
        >
          <LogOut className="w-4 h-4" /> Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex overflow-x-hidden">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-72 max-w-[85vw] h-full shadow-2xl">{sidebarContent}</div>
          <div className="flex-1 bg-slate-950/60" onClick={() => setMobileOpen(false)} />
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Command Header */}
        <header className="no-print sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-slate-200 px-3 sm:px-6 py-2.5 sm:py-3 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 min-w-0 max-w-full">
            <button
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-2 rounded-xl border border-slate-200 text-slate-700 shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>

            {/* Business Division Switcher */}
            {user.canSwitchBusiness ? (
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200 overflow-x-auto max-w-full">
                {[
                  { id: 'all', label: 'Combined' },
                  { id: '1', label: 'Plumbing & Bath' },
                  { id: '2', label: 'GP Tanks' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    onClick={() => setSelectedBusiness(opt.id)}
                    className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                      selectedBusiness === opt.id
                        ? 'bg-[#10253B] text-white shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            ) : (
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-[11px] sm:text-xs font-bold truncate">
                <Building2 className="w-4 h-4 text-amber-600 shrink-0" />
                <span className="truncate">Locked: Plaza Showroom</span>
              </div>
            )}
          </div>

          {/* Instant Role Demo Switcher */}
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <span className="hidden md:inline text-[11px] font-bold uppercase tracking-wider text-slate-400 shrink-0">
              Preview As Role:
            </span>
            <select
              value={user.id}
              onChange={(e) => handleRoleSwitch(e.target.value)}
              className="w-full sm:w-auto px-3 py-1.5 rounded-xl border border-teal-300 bg-teal-50/70 text-teal-950 text-xs font-bold outline-none focus:ring-2 focus:ring-teal-500 cursor-pointer"
            >
              {DEMO_PROFILES.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.roleLabel} — {p.badge}
                </option>
              ))}
            </select>
          </div>
        </header>

        {/* Active Module Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
