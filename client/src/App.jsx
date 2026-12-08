import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Website from './pages/Website';
import PitchDeck from './pages/PitchDeck';
import Login from './pages/Login';
import ErpLayout from './pages/erp/ErpLayout';
import Dashboard from './pages/erp/Dashboard';
import Inventory from './pages/erp/Inventory';
import Transfers from './pages/erp/Transfers';
import Pos from './pages/erp/Pos';
import CustomersReturns from './pages/erp/CustomersReturns';
import PurchasingExpenses from './pages/erp/PurchasingExpenses';
import FinanceReports from './pages/erp/FinanceReports';
import RolesAudit from './pages/erp/RolesAudit';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Website />} />
          <Route path="/pitch" element={<PitchDeck />} />
          <Route path="/login" element={<Login />} />
          <Route path="/erp" element={<ErpLayout />}>
            <Route index element={<Navigate to="/erp/dashboard" replace />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="inventory" element={<Inventory />} />
            <Route path="transfers" element={<Transfers />} />
            <Route path="pos" element={<Pos />} />
            <Route path="customers" element={<CustomersReturns />} />
            <Route path="purchasing" element={<PurchasingExpenses />} />
            <Route path="finance" element={<FinanceReports />} />
            <Route path="roles" element={<RolesAudit />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
