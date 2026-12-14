import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  FileCheck2,
  Info,
  KeyRound,
  Layers,
  Lock,
  QrCode,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react';
import { useSrms } from '../context/SrmsContext';
import { PERSONAS } from '../data/seedData';
import { getRolePolicy } from '../engine/rbac';
import { DemoValueBadge, StatusBadge } from '../components/SharedUi';

type RoleCategoryFilter = 'all' | 'external' | 'revenue_field' | 'governance';

const REVENUE_FIELD_ROLES = new Set([
  'revenue_officer',
  'ward_officer',
  'assessment_officer',
  'mutation_officer',
  'circle_officer',
  'tl_inspector',
  'hoarding_officer',
  'finance_officer',
  'field_collector',
  'verification_officer',
]);

const GOVERNANCE_ROLES = new Set([
  'commissioner',
  'enforcement_officer',
  'legal_officer',
  'call_centre',
  'gis_officer',
  'data_steward',
  'system_admin',
]);

function filterPersonasByCategory(cat: RoleCategoryFilter) {
  if (cat === 'external') return PERSONAS.filter((p) => !p.mfaRequired);
  if (cat === 'revenue_field') return PERSONAS.filter((p) => REVENUE_FIELD_ROLES.has(p.roleId));
  if (cat === 'governance') return PERSONAS.filter((p) => GOVERNANCE_ROLES.has(p.roleId));
  return PERSONAS;
}

export const LandingLoginPage: React.FC = () => {
  const { startLogin, verifyMfa, cancelMfa, mfaPendingPersona } = useSrms();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const initialRoleParam = searchParams.get('role');
  const initialPersona =
    PERSONAS.find((p) => p.id === initialRoleParam || p.roleId === initialRoleParam) ?? PERSONAS[0];

  const [roleCategory, setRoleCategory] = useState<RoleCategoryFilter>('all');
  const [selectedPersonaId, setSelectedPersonaId] = useState(initialPersona.id);
  const [username, setUsername] = useState(initialPersona.username);
  const [password, setPassword] = useState(initialPersona.password);
  const [showPassword, setShowPassword] = useState(false);
  const [mfaInput, setMfaInput] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const roleParam = searchParams.get('role');
    if (roleParam) {
      const found = PERSONAS.find((p) => p.id === roleParam || p.roleId === roleParam);
      if (found) {
        setRoleCategory('all');
        setSelectedPersonaId(found.id);
        setUsername(found.username);
        setPassword(found.password);
        cancelMfa();
      }
    }
  }, [searchParams]);

  const filteredPersonas = useMemo(() => filterPersonasByCategory(roleCategory), [roleCategory]);

  const handleCategoryChange = (cat: RoleCategoryFilter) => {
    setRoleCategory(cat);
    const list = filterPersonasByCategory(cat);
    if (list.length > 0 && !list.some((p) => p.id === selectedPersonaId)) {
      const first = list[0];
      setSelectedPersonaId(first.id);
      setUsername(first.username);
      setPassword(first.password);
      setError('');
      cancelMfa();
    }
  };

  const handleSelectRoleDropdown = (id: string) => {
    const found = PERSONAS.find((p) => p.id === id);
    if (!found) return;
    setSelectedPersonaId(found.id);
    setUsername(found.username);
    setPassword(found.password);
    setError('');
    cancelMfa();
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const res = startLogin(username, password);
    if (!res.ok) {
      setError(res.error ?? 'Login failed');
      return;
    }
    const matched = PERSONAS.find((p) => p.username.toLowerCase() === username.trim().toLowerCase());
    if (res.requiresMfa && matched) {
      setMfaInput(matched.mfaCode);
    } else if (matched) {
      navigate(getRolePolicy(matched.roleId).homeRoute);
    }
  };

  const handleMfaSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const target = mfaPendingPersona;
    if (!verifyMfa(mfaInput)) {
      setError('Invalid MFA OTP code. Use the pre-filled 6-digit demo code.');
      return;
    }
    if (target) {
      navigate(getRolePolicy(target.roleId).homeRoute);
    }
  };

  const selectedRoleObj = PERSONAS.find((p) => p.id === selectedPersonaId) ?? PERSONAS[0];

  return (
    <div className="relative min-h-screen bg-slate-950 text-white overflow-hidden flex flex-col justify-between">
      {/* Ambient Background Layers */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,_rgba(79,70,229,0.28),_transparent_50%),radial-gradient(ellipse_at_bottom_right,_rgba(16,185,129,0.18),_transparent_50%),radial-gradient(ellipse_at_top_right,_rgba(14,165,233,0.16),_transparent_45%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(148,163,184,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.12) 1px, transparent 1px)',
          backgroundSize: '42px 42px',
        }}
      />

      {/* Top Glass Header */}
      <header className="relative z-10 border-b border-white/10 bg-slate-950/60 backdrop-blur-md">
        <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 via-blue-600 to-emerald-500 text-white font-black flex items-center justify-center text-xs shadow-lg shadow-indigo-500/30 ring-1 ring-white/25">
              GMC
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm sm:text-base font-extrabold tracking-tight text-white">
                  GMC-SRMS
                </span>
                <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-400/25">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Live Demo Portal
                </span>
              </div>
              <div className="text-[11px] text-slate-400">
                Guwahati Municipal Corporation · Smart Revenue Management System
              </div>
            </div>
          </div>

          <nav className="flex items-center gap-2 text-xs">
            <Link
              to="/info"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-slate-100 border border-white/15 font-semibold backdrop-blur transition"
            >
              <Info className="w-3.5 h-3.5 text-indigo-300" />
              <span>19 Roles &amp; Scope</span>
            </Link>
            <Link
              to="/verify/GMC-RCPT-2026-481201"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-400/10 hover:bg-amber-400/20 text-amber-300 border border-amber-400/25 font-semibold backdrop-blur transition"
            >
              <QrCode className="w-3.5 h-3.5" />
              <span>Verify QR Receipt</span>
            </Link>
          </nav>
        </div>
      </header>

      {/* Main Hero + Login Form */}
      <main className="relative z-10 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12 flex-1 flex items-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left Brand Editorial Column */}
          <div className="lg:col-span-6 space-y-6 text-center lg:text-left">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/15 border border-indigo-400/30 text-indigo-200 text-xs font-semibold">
              <Building2 className="w-3.5 h-3.5 text-indigo-300" />
              <span>Unified GIS-Linked Municipal Revenue Platform</span>
            </div>

            <div className="space-y-3">
              <h1 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-black tracking-tight leading-[1.12] text-white">
                One Civic Identity.{' '}
                <span className="bg-gradient-to-r from-indigo-300 via-sky-300 to-emerald-300 bg-clip-text text-transparent">
                  Transparent Revenue Governance.
                </span>
              </h1>
              <p className="text-sm sm:text-base text-slate-300 max-w-xl mx-auto lg:mx-0 leading-relaxed">
                Sign in with any citizen, field inspector, officer, or commissioner persona to experience
                Guwahati&apos;s end-to-end property, mutation, trade licence, recovery, and audit platform.
              </p>
            </div>

            {/* 3 Modern Highlight Cards */}
            <div className="grid grid-cols-3 gap-3 max-w-xl mx-auto lg:mx-0">
              <div className="rounded-2xl bg-white/5 border border-white/10 p-3.5 backdrop-blur-sm text-left">
                <div className="flex items-center gap-1.5 text-indigo-300 text-xs font-semibold mb-1">
                  <Layers className="w-3.5 h-3.5" />
                  <span>Flows</span>
                </div>
                <div className="text-xl sm:text-2xl font-black text-white">16</div>
                <div className="text-[11px] text-slate-400">End-to-end journeys</div>
              </div>
              <div className="rounded-2xl bg-white/5 border border-white/10 p-3.5 backdrop-blur-sm text-left">
                <div className="flex items-center gap-1.5 text-emerald-300 text-xs font-semibold mb-1">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>RBAC</span>
                </div>
                <div className="text-xl sm:text-2xl font-black text-white">19</div>
                <div className="text-[11px] text-slate-400">Role &amp; ward scopes</div>
              </div>
              <div className="rounded-2xl bg-white/5 border border-white/10 p-3.5 backdrop-blur-sm text-left">
                <div className="flex items-center gap-1.5 text-amber-300 text-xs font-semibold mb-1">
                  <FileCheck2 className="w-3.5 h-3.5" />
                  <span>Audit</span>
                </div>
                <div className="text-xl sm:text-2xl font-black text-white">100%</div>
                <div className="text-[11px] text-slate-400">Human-approved actions</div>
              </div>
            </div>

            <div className="hidden sm:flex flex-wrap items-center justify-center lg:justify-start gap-x-5 gap-y-2 text-xs text-slate-400 pt-1">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                Pre-filled demo login &amp; 2-step MFA
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                Zero backend required (browser persisted)
              </span>
            </div>
          </div>

          {/* Right Elevated Login Card */}
          <div className="lg:col-span-6 w-full max-w-md mx-auto lg:ml-auto lg:mr-0">
            <div className="relative rounded-3xl bg-white text-slate-900 shadow-[0_25px_70px_-15px_rgba(79,70,229,0.45)] ring-1 ring-white/30 overflow-hidden">
              {/* Top Gradient Accent Bar */}
              <div className="h-1.5 w-full bg-gradient-to-r from-indigo-600 via-blue-500 to-emerald-500" />

              <div className="p-6 sm:p-7 space-y-5">
                {/* Card Header */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
                      <KeyRound className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="text-lg font-extrabold text-slate-900 tracking-tight">
                        Portal Sign In
                      </h2>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Select a persona to pre-fill credentials &amp; MFA
                      </p>
                    </div>
                  </div>
                  <DemoValueBadge />
                </div>

                {!mfaPendingPersona ? (
                  <form onSubmit={handleLoginSubmit} className="space-y-4 text-xs">
                    {/* Role Category Filter Pills */}
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="font-bold text-slate-700">Role Persona (19 Roles)</label>
                        <span className="text-[11px] text-slate-400">
                          {filteredPersonas.length} shown
                        </span>
                      </div>
                      <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-slate-100 mb-2">
                        {(
                          [
                            ['all', 'All (19)'],
                            ['external', 'Public'],
                            ['revenue_field', 'Revenue'],
                            ['governance', 'Admin/Gov'],
                          ] as [RoleCategoryFilter, string][]
                        ).map(([key, label]) => (
                          <button
                            key={key}
                            type="button"
                            onClick={() => handleCategoryChange(key)}
                            className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
                              roleCategory === key
                                ? 'bg-white text-indigo-700 shadow-sm'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>

                      <select
                        value={selectedPersonaId}
                        onChange={(e) => handleSelectRoleDropdown(e.target.value)}
                        className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 bg-slate-50/80 font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition"
                      >
                        {filteredPersonas.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.roleLabel} — {p.name} ({p.scope})
                          </option>
                        ))}
                      </select>

                      {/* Compact Selected Scope Strip */}
                      <div className="mt-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200/80 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                        <span className="text-slate-600 font-medium truncate max-w-[215px]">
                          {selectedRoleObj.department}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <StatusBadge label={selectedRoleObj.badge} tone="slate" />
                          <StatusBadge
                            label={selectedRoleObj.mfaRequired ? 'MFA Required' : 'External Auth'}
                            tone={selectedRoleObj.mfaRequired ? 'indigo' : 'emerald'}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Username */}
                    <div>
                      <label className="block font-bold text-slate-700 mb-1.5">Username</label>
                      <div className="relative">
                        <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          required
                          value={username}
                          onChange={(e) => setUsername(e.target.value)}
                          className="w-full border border-slate-200 rounded-xl pl-9 pr-3.5 py-2.5 font-mono text-slate-900 bg-slate-50/60 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
                        />
                      </div>
                    </div>

                    {/* Password */}
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="font-bold text-slate-700">Password</label>
                        <span className="text-[11px] text-emerald-600 font-semibold">Pre-filled</span>
                      </div>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type={showPassword ? 'text' : 'password'}
                          required
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          className="w-full border border-slate-200 rounded-xl pl-9 pr-10 py-2.5 font-mono text-slate-900 bg-slate-50/60 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer transition"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    {error && (
                      <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
                        {error}
                      </div>
                    )}

                    <button
                      type="submit"
                      className="w-full py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/25 cursor-pointer transition"
                    >
                      <span>{selectedRoleObj.mfaRequired ? 'Continue to MFA Verification' : 'Sign In to Portal'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>

                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[11px]">
                      <span className="text-slate-500 flex items-center gap-1">
                        <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
                        Role matrix &amp; 16 flow guide
                      </span>
                      <Link
                        to="/info"
                        className="text-indigo-600 font-bold hover:text-indigo-700 hover:underline inline-flex items-center gap-1"
                      >
                        <span>Open /info</span>
                        <ArrowRight className="w-3 h-3" />
                      </Link>
                    </div>
                  </form>
                ) : (
                  <form onSubmit={handleMfaSubmit} className="space-y-4 text-xs">
                    <div className="p-3.5 rounded-2xl bg-indigo-50/70 border border-indigo-100 flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
                        <Lock className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-slate-900">Official 2-Step MFA Verification</h3>
                        <p className="text-[11px] text-slate-600">
                          {mfaPendingPersona.name} · {mfaPendingPersona.roleLabel}
                        </p>
                      </div>
                    </div>

                    <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-2 text-emerald-900">
                      <span className="font-medium">Demo Authenticator OTP:</span>
                      <span className="font-mono font-extrabold text-sm tracking-widest bg-white px-2.5 py-1 rounded-lg border border-emerald-200 text-emerald-700">
                        {mfaPendingPersona.mfaCode}
                      </span>
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1.5">Enter 6-Digit MFA Code</label>
                      <input
                        required
                        value={mfaInput}
                        onChange={(e) => setMfaInput(e.target.value)}
                        className="w-full border border-slate-200 rounded-xl px-3.5 py-3 font-mono text-lg font-bold tracking-[0.4em] text-center text-slate-900 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 transition"
                      />
                    </div>

                    {error && (
                      <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
                        {error}
                      </div>
                    )}

                    <div className="flex gap-2.5 pt-1">
                      <button
                        type="button"
                        onClick={cancelMfa}
                        className="px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 font-semibold text-slate-700 cursor-pointer transition"
                      >
                        Back
                      </button>
                      <button
                        type="submit"
                        className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold shadow-lg shadow-emerald-600/25 cursor-pointer transition flex items-center justify-center gap-1.5"
                      >
                        <span>Verify MFA &amp; Enter</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Subtle Footer */}
      <footer className="relative z-10 border-t border-white/10 bg-slate-950/50 backdrop-blur-sm">
        <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            Static Browser Demo · Strict RBAC Separation across 19 Roles · Mock External Services
          </span>
          <span className="text-slate-500">All tax rates &amp; SLA figures are labelled Demo values</span>
        </div>
      </footer>
    </div>
  );
};
