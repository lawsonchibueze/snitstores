import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck, Mail, ArrowRight, Lock, CheckCircle2, Presentation, Home, UserCheck } from 'lucide-react';
import BrandLogo from '../components/BrandLogo';
import { DEMO_PROFILES, useAuth } from '../context/AuthContext';

export default function Login() {
  const { loginWithProfile } = useAuth();
  const navigate = useNavigate();

  const [selectedProfile, setSelectedProfile] = useState('owner');
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');

  const handleEnter = (profileId, customEmail, customName) => {
    const loggedIn = loginWithProfile(profileId, customEmail, customName);
    if (loggedIn.role === 'cashier') {
      navigate('/erp/pos');
    } else {
      navigate('/erp/dashboard');
    }
  };

  const handleGmailSubmit = (e) => {
    e.preventDefault();
    const displayName = name.trim() || (email.includes('@') ? email.split('@')[0] : 'Snitstores Executive');
    handleEnter(selectedProfile, email || 'owner@snitstores.com', displayName);
  };

  return (
    <div className="min-h-screen bg-slate-50 grid lg:grid-cols-12">
      {/* Left Brand & Control Panel */}
      <div className="lg:col-span-5 snit-navy text-white p-8 sm:p-12 flex flex-col justify-between relative overflow-hidden">
        <div className="absolute -bottom-24 -right-24 w-72 h-72 rounded-full bg-teal-500/15 blur-3xl" />

        <div className="relative z-10 space-y-8">
          <div className="flex items-center justify-between">
            <Link to="/">
              <BrandLogo variant="dark" size="md" />
            </Link>
            <div className="flex gap-2">
              <Link to="/" className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white" title="Company Website">
                <Home className="w-4 h-4" />
              </Link>
              <Link to="/pitch" className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-teal-300" title="Proposal Deck">
                <Presentation className="w-4 h-4" />
              </Link>
            </div>
          </div>

          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-500/20 text-teal-300 text-xs font-bold">
              <ShieldCheck className="w-3.5 h-3.5" /> Live Multi-Business ERP Demo
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold leading-tight">
              Experience Total Control Over Snitstores in 60 Seconds.
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              Sign in with your Gmail or pick any role on the right to see how every screen adapts — from the Owner's real-time FIFO profit dashboard down to a locked single-outlet Cashier POS.
            </p>
          </div>

          <div className="space-y-3 pt-2">
            {[
              'Plumbing & GP Tank divisions separated + Combined View',
              'Live 5-stage Warehouse Transfer with 5-piece shortage alert',
              'Bags ↔ Pieces POS checkout & hidden delivery fee breakdown',
              'Real SQLite database persistence — every action is saved live',
            ].map((pt) => (
              <div key={pt} className="flex items-start gap-2.5 text-xs text-slate-200">
                <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
                <span>{pt}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 pt-8 border-t border-white/10 mt-8 text-xs text-slate-400 flex items-center justify-between">
          <span>Built by Appnovia Solutions</span>
          <Link to="/pitch" className="text-teal-300 font-bold hover:underline">
            View 10-Slide Proposal →
          </Link>
        </div>
      </div>

      {/* Right Interactive Login & Role Selector */}
      <div className="lg:col-span-7 p-6 sm:p-10 lg:p-14 flex items-center justify-center">
        <div className="w-full max-w-xl space-y-8">
          <div>
            <h2 className="text-2xl font-extrabold text-[#10253B]">Sign In to Snitstores ERP</h2>
            <p className="text-sm text-slate-600 mt-1">
              Enter your Gmail / work email or launch directly with a pre-configured staff role to test permissions.
            </p>
          </div>

          {/* Role Cards */}
          <div className="space-y-2.5">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <UserCheck className="w-3.5 h-3.5 text-teal-600" /> 1. Choose Access Role to Experience (Switchable Anytime Inside)
            </label>
            <div className="grid sm:grid-cols-2 gap-3">
              {DEMO_PROFILES.map((prof) => {
                const active = selectedProfile === prof.id;
                return (
                  <button
                    key={prof.id}
                    type="button"
                    onClick={() => setSelectedProfile(prof.id)}
                    className={`text-left p-4 rounded-2xl border-2 transition cursor-pointer ${
                      active
                        ? 'border-teal-600 bg-teal-50/60 shadow-md shadow-teal-900/5'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-extrabold text-[#10253B]">{prof.roleLabel}</span>
                      <span className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${active ? 'border-teal-600 bg-teal-600' : 'border-slate-300'}`}>
                        {active && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                      </span>
                    </div>
                    <p className="text-[11px] font-bold text-teal-700 mt-0.5">{prof.badge}</p>
                    <p className="text-xs text-slate-600 mt-1.5 leading-snug">{prof.description}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Gmail / Email Sign-In Form */}
          <form onSubmit={handleGmailSubmit} className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Your Gmail / Email (Optional for Demo)</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@gmail.com"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-teal-500 outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Display Name (For Audit Trail)</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Leave blank for role default"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-teal-500 outline-none"
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <button
                type="submit"
                className="flex-1 snit-gradient text-white py-3.5 px-5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 hover:brightness-105 transition shadow-lg shadow-blue-900/15 cursor-pointer"
              >
                <Lock className="w-4 h-4" />
                Continue as {DEMO_PROFILES.find((p) => p.id === selectedProfile)?.roleLabel}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <p className="text-[11px] text-slate-500 text-center">
              All actions you perform are stamped with your signed-in identity in the live Audit Trail.
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
