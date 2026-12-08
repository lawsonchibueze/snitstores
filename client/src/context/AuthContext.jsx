import React, { createContext, useContext, useState } from 'react';

export const DEMO_PROFILES = [
  {
    id: 'owner',
    name: 'Chief Emeka (Owner)',
    email: 'owner@snitstores.com',
    role: 'owner',
    roleLabel: 'Business Owner',
    badge: 'Full Control · Both Divisions',
    scope: 'All Divisions · 4 Outlets · 6 Warehouses',
    lockedLocationCode: null,
    canSeeCosts: true,
    canApprove: true,
    canSwitchBusiness: true,
    allowedModules: ['dashboard', 'inventory', 'transfers', 'pos', 'customers', 'purchasing', 'finance', 'roles'],
    description: 'Complete visibility across Plumbing & GP Tanks, real FIFO profit, approvals, pricing & full audit trail.',
  },
  {
    id: 'accountant',
    name: 'Mrs. Ngozi',
    email: 'accounts@snitstores.com',
    role: 'accountant',
    roleLabel: 'Accountant',
    badge: 'Finance, Credit & Expenses',
    scope: 'All Divisions · Financial & Audit Control',
    lockedLocationCode: null,
    canSeeCosts: true,
    canApprove: false,
    canSwitchBusiness: true,
    allowedModules: ['dashboard', 'customers', 'purchasing', 'finance', 'roles'],
    description: 'Manages P&L, cash & bank books, customer credit instalments, supplier payables, and outlet expenses.',
  },
  {
    id: 'warehouse',
    name: 'Chinedu Nwachukwu',
    email: 'warehouse@snitstores.com',
    role: 'warehouse_manager',
    roleLabel: 'Warehouse Manager',
    badge: 'Warehouses & Stock Transfers',
    scope: '5 Market Warehouses · Dispatch & Receiving',
    lockedLocationCode: null,
    canSeeCosts: false,
    canApprove: true,
    canSwitchBusiness: true,
    allowedModules: ['dashboard', 'inventory', 'transfers', 'purchasing'],
    description: 'Controls warehouse stock, approves/dispatches transfers, flags shortages, and inspects returned quarantine goods. No access to P&L.',
  },
  {
    id: 'cashier',
    name: 'Adaeze Okafor',
    email: 'plaza.cashier@snitstores.com',
    role: 'cashier',
    roleLabel: 'Cashier (Plaza Showroom)',
    badge: 'Locked to Plaza Outlet POS',
    scope: 'Plaza Showroom ONLY · No Cost/Profit View',
    lockedLocationCode: 'OUT-PLZ',
    canSeeCosts: false,
    canApprove: false,
    canSwitchBusiness: false,
    allowedModules: ['pos', 'customers'],
    description: 'Restricted strictly to Plaza Showroom POS & invoices. Cannot see other outlets, FIFO cost prices, GP Tank stock, or company profit.',
  },
];

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('snitstores_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [selectedBusiness, setSelectedBusiness] = useState('all'); // 'all' | '1' | '2'

  const loginWithProfile = (profileId, customEmail, customName) => {
    const base = DEMO_PROFILES.find((p) => p.id === profileId) || DEMO_PROFILES[0];
    const nextUser = {
      ...base,
      email: customEmail?.trim() || base.email,
      name: customName?.trim() || base.name,
      loginTime: new Date().toISOString(),
    };
    setUser(nextUser);
    if (!nextUser.canSwitchBusiness) {
      setSelectedBusiness('1');
    }
    localStorage.setItem('snitstores_user', JSON.stringify(nextUser));
    return nextUser;
  };

  const switchRole = (profileId) => {
    const base = DEMO_PROFILES.find((p) => p.id === profileId) || DEMO_PROFILES[0];
    const nextUser = {
      ...base,
      loginTime: new Date().toISOString(),
    };
    setUser(nextUser);
    if (!nextUser.canSwitchBusiness) {
      setSelectedBusiness('1');
    }
    localStorage.setItem('snitstores_user', JSON.stringify(nextUser));
    return nextUser;
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('snitstores_user');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        selectedBusiness,
        setSelectedBusiness,
        loginWithProfile,
        switchRole,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
