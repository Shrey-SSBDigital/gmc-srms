import React, { useEffect, useState } from 'react';
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  Bot,
  Building2,
  CheckCircle2,
  CreditCard,
  FileText,
  Gavel,
  Info,
  LayoutDashboard,
  ListChecks,
  Lock,
  LogOut,
  Map,
  Menu,
  MessageSquare,
  RotateCcw,
  Settings2,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Store,
  UserCheck,
  X,
} from 'lucide-react';
import { SrmsProvider, useSrms } from './context/SrmsContext';
import { PERSONAS } from './data/seedData';
import { getRolePolicy } from './engine/rbac';
import { LandingLoginPage } from './pages/LandingLoginPage';
import { RolesInfoPage } from './pages/RolesInfoPage';
import { PublicVerifyPage } from './pages/PublicVerifyPage';
import { CitizenPortalPage } from './pages/CitizenPortalPage';
import { CommandDashboard } from './modules/CommandDashboard';
import { PropertyHoldingModule } from './modules/PropertyHoldingModule';
import { MutationFileModule } from './modules/MutationFileModule';
import { PaymentsBillingModule } from './modules/PaymentsBillingModule';
import { RecoveryLegalModule } from './modules/RecoveryLegalModule';
import { TradePenaltyModule } from './modules/TradePenaltyModule';
import { GrievanceWhatsAppModule } from './modules/GrievanceWhatsAppModule';
import { GisSurveyModule } from './modules/GisSurveyModule';
import { OfficialAiModule } from './modules/OfficialAiModule';
import { AdminConfigModule } from './modules/AdminConfigModule';

const NAV_ITEMS = [
  { path: '/dashboard', label: 'Command Centre', sub: 'City & Ward Overview', icon: LayoutDashboard },
  { path: '/citizen', label: 'Citizen Portal', sub: 'Overview & Wallet', icon: Smartphone },
  { path: '/properties', label: 'Property Master', sub: 'Properties & Sub-Units', icon: Building2 },
  { path: '/holding-apps', label: 'Holding Applications', sub: 'Apply & Verify Holding', icon: FileText },
  { path: '/mutation', label: 'Mutations', sub: 'Ownership Transfer', icon: FileText },
  { path: '/file-tracking', label: 'File Tracking', sub: 'Application SLA & Status', icon: ListChecks },
  { path: '/documents', label: 'Document Repository', sub: 'Uploaded Files & Checks', icon: FileText },
  { path: '/demand-roll', label: 'Demand Billing', sub: 'Generate & Revise Bills', icon: CreditCard },
  { path: '/payments', label: 'Payments & Receipts', sub: 'Pay Dues & UPI QR', icon: CreditCard },
  { path: '/bank-reconciliation', label: 'Bank Reconciliation', sub: 'Match Bank Scroll', icon: CreditCard },
  { path: '/other-revenues', label: 'Other Revenue Heads', sub: 'SWM, Parking & Rent', icon: Building2 },
  { path: '/recovery', label: 'Defaulter Recovery', sub: 'Arrears & Risk List', icon: Gavel },
  { path: '/legal-notices', label: 'Legal Notices & Hearings', sub: 'Notices & Orders', icon: Gavel },
  { path: '/field-collection', label: 'Field Collection', sub: 'Door-to-Door Routes', icon: Smartphone },
  { path: '/trade-licences', label: 'Trade Licences', sub: 'Apply, Inspect & Renew', icon: Store },
  { path: '/field-penalty', label: 'Field Shop Penalties', sub: 'Inspector & Enforcement', icon: ShieldAlert },
  { path: '/hoardings', label: 'Hoardings', sub: 'Licences & Unauthorised', icon: Store },
  { path: '/grievances', label: 'Grievances', sub: 'Complaints & Resolution', icon: MessageSquare },
  { path: '/call-centre', label: 'Call Centre', sub: 'Agent Tickets & Assist', icon: MessageSquare },
  { path: '/whatsapp-bot', label: 'WhatsApp Bot', sub: 'Citizen Chat Assistant', icon: MessageSquare },
  { path: '/gis-survey', label: 'GIS & Survey', sub: 'Google Map & Survey', icon: Map },
  { path: '/official-ai', label: 'Official AI', sub: 'Staff Assistant', icon: Bot },
  { path: '/workflow-builder', label: 'Workflow Builder', sub: 'Edit Stages & Rules', icon: Settings2 },
  { path: '/master-data', label: 'Master Data', sub: 'Tax Rates & Fee Rules', icon: Settings2 },
  { path: '/audit-trail', label: 'Audit Trail', sub: 'System Activity Log', icon: ShieldCheck },
  { path: '/api-logs', label: 'API Platform', sub: 'External Integration Logs', icon: Settings2 },
];

const DEMO_STEPS = [
  { step: 1, label: 'Apply holding → approve → get PID & demand → pay → reconcile', route: '/holding-apps', role: 'usr-citizen' },
  { step: 2, label: 'Apply mutation → roll back once → approve → download cert', route: '/mutation', role: 'usr-mutation' },
  { step: 3, label: 'Fail a payment, then retry and match it in Bank Scroll', route: '/payments', role: 'usr-citizen' },
  { step: 4, label: 'Send defaulter notice & record objection + hearing', route: '/recovery', role: 'usr-revenue' },
  { step: 5, label: 'Apply for a trade licence; penalise an unlicensed shop', route: '/field-penalty', role: 'usr-tl' },
  { step: 6, label: 'License a hoarding; remove an unauthorised one', route: '/hoardings', role: 'usr-hoarding' },
  { step: 7, label: 'Raise a grievance through the call centre & close it', route: '/call-centre', role: 'usr-callcentre' },
  { step: 8, label: 'Ask the Official AI Assistant a question & check source', route: '/official-ai', role: 'usr-commissioner' },
  { step: 9, label: 'Commissioner views dashboard KPIs & audit trail', route: '/dashboard', role: 'usr-commissioner' },
  { step: 10, label: 'Admin changes a master rate & adds a workflow stage', route: '/workflow-builder', role: 'usr-admin' },
];

const AuthenticatedShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    persona,
    switchPersonaDirect,
    logout,
    resetTesterDemoData,
    resetDemoData,
    notifications,
    toast,
    clearToast,
  } = useSrms();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showNotifs, setShowNotifs] = useState(false);
  const [showDemoGuide, setShowDemoGuide] = useState(false);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(clearToast, 4000);
    return () => clearTimeout(timer);
  }, [toast, clearToast]);

  if (!persona) {
    return <Navigate to="/" replace />;
  }

  const policy = getRolePolicy(persona.roleId);
  const visibleNavItems = NAV_ITEMS.filter((item) => policy.allowedRoutes.includes(item.path));
  const isRouteAllowed = policy.allowedRoutes.includes(location.pathname);

  const handleRoleSwitch = (id: string) => {
    const nextPersona = PERSONAS.find((p) => p.id === id);
    if (!nextPersona) return;
    switchPersonaDirect(id);
    const nextPolicy = getRolePolicy(nextPersona.roleId);
    if (!nextPolicy.allowedRoutes.includes(location.pathname)) {
      navigate(nextPolicy.homeRoute);
    }
  };

  return (
    <div className="min-h-screen flex bg-gradient-to-br from-slate-50 via-indigo-50/25 to-emerald-50/20 text-slate-900">
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 h-screen lg:sticky lg:top-0 lg:h-screen shrink-0 bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 border-r border-slate-800/80 text-slate-100 flex flex-col transition-transform lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="px-4 py-4 border-b border-slate-800/80 flex items-center justify-between shrink-0 bg-slate-950/60">
          <button onClick={() => navigate(policy.homeRoute)} className="text-left cursor-pointer flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 to-emerald-500 flex items-center justify-center text-white font-black text-xs shadow-md shadow-indigo-950/60 shrink-0">
              G
            </div>
            <div>
              <div className="text-[10px] font-bold uppercase tracking-widest text-emerald-400">Guwahati Municipal Corp.</div>
              <div className="text-sm font-extrabold tracking-tight text-white leading-tight">GMC-SRMS</div>
            </div>
          </button>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-slate-400 hover:text-white cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 min-h-0 p-3 space-y-1 overflow-y-auto sidebar-scroll">
          <div className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Permitted for {persona.roleLabel}
          </div>
          {visibleNavItems.map((item) => {
            const Icon = item.icon;
            const active = location.pathname === item.path;
            return (
              <button
                key={item.path}
                onClick={() => {
                  navigate(item.path);
                  setSidebarOpen(false);
                }}
                className={`w-full text-left px-3 py-2 rounded-xl flex items-center justify-between gap-2 transition-all cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-indigo-600 to-indigo-500 text-white shadow-md shadow-indigo-950/50 ring-1 ring-indigo-400/30'
                    : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-white' : 'text-slate-400'}`} />
                  <div className="truncate">
                    <div className="text-xs font-semibold truncate">{item.label}</div>
                    <div className={`text-[10px] truncate ${active ? 'text-indigo-100' : 'text-slate-400'}`}>{item.sub}</div>
                  </div>
                </div>
              </button>
            );
          })}
          {['citizen', 'business_advertiser'].includes(persona.roleId) && (
            <div className="mx-2 mt-3 p-2.5 rounded-xl bg-slate-800/70 border border-slate-700 text-[10px] text-slate-400 flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-rose-400 shrink-0" />
              <span>Internal officer tools &amp; Official AI hidden by RBAC.</span>
            </div>
          )}
        </nav>

        <div className="p-3 border-t border-slate-800 text-[11px] text-slate-400 space-y-2">
          <Link to="/info" className="flex items-center gap-1.5 text-indigo-300 hover:text-white font-semibold">
            <Info className="w-3.5 h-3.5" /> All 19 Roles Info (/info)
          </Link>
          <div className="flex items-center justify-between">
            <button onClick={resetDemoData} className="inline-flex items-center gap-1 text-amber-300 hover:underline cursor-pointer">
              <RotateCcw className="w-3 h-3" /> Reset Seed
            </button>
            <button
              onClick={() => {
                logout();
                navigate('/');
              }}
              className="inline-flex items-center gap-1 text-slate-300 hover:text-white cursor-pointer"
            >
              <LogOut className="w-3 h-3" /> Sign Out
            </button>
          </div>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200/80 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 shadow-sm">
          <div className="flex items-center gap-2">
            <button onClick={() => setSidebarOpen(true)} className="lg:hidden p-1.5 rounded-lg border border-slate-200 text-slate-700 cursor-pointer">
              <Menu className="w-4 h-4" />
            </button>
            <div className="hidden sm:flex items-center gap-2 text-xs">
              <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold">
                Scope: {persona.scope.toUpperCase()}
              </span>
              <span className={`px-2 py-0.5 rounded font-medium border ${persona.canViewPii ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-800 border-amber-200'}`}>
                {persona.canViewPii ? 'PII Authorised' : 'PII Masked'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={resetDemoData}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold hover:bg-amber-100 cursor-pointer"
              title="Resets all demo data back to initial seed state"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset All
            </button>

            <button
              onClick={() => setShowDemoGuide(!showDemoGuide)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-semibold hover:bg-indigo-100 cursor-pointer"
            >
              <ListChecks className="w-3.5 h-3.5" /> 10-Step Guide
            </button>

            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1">
              <UserCheck className="w-3.5 h-3.5 text-indigo-600" />
              <select
                aria-label="Switch Role"
                value={persona.id}
                onChange={(e) => handleRoleSwitch(e.target.value)}
                className="text-xs font-semibold text-slate-900 bg-transparent focus:outline-none cursor-pointer max-w-[230px]"
              >
                {PERSONAS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.roleLabel} — {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="relative">
              <button onClick={() => setShowNotifs(!showNotifs)} className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 relative cursor-pointer">
                <Bell className="w-4 h-4" />
                {notifications.length > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-indigo-600 text-white text-[9px] font-bold flex items-center justify-center">
                    {notifications.length}
                  </span>
                )}
              </button>
              {showNotifs && (
                <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl border border-slate-200 shadow-lg p-3 z-50 text-xs space-y-2">
                  <div className="font-bold text-slate-900 flex justify-between items-center">
                    <span>SMS / WhatsApp Mock Log</span>
                    <button onClick={() => setShowNotifs(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer"><X className="w-3.5 h-3.5" /></button>
                  </div>
                  {notifications.length === 0 ? (
                    <div className="text-slate-500 py-4 text-center">No alerts dispatched yet.</div>
                  ) : (
                    <div className="max-h-60 overflow-y-auto space-y-1.5">
                      {notifications.slice(0, 8).map((n) => (
                        <div key={n.id} className="p-2 rounded bg-slate-50 border border-slate-100">
                          <div className="flex justify-between font-semibold text-indigo-700"><span>{n.channel}</span><span className="text-[10px] text-emerald-700">{n.status}</span></div>
                          <div className="text-[11px] text-slate-700 mt-0.5">{n.template}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </header>

        <div className="bg-gradient-to-r from-indigo-600/10 via-sky-500/10 to-emerald-500/10 border-b border-indigo-100/80 px-4 py-1.5 text-[11px] text-indigo-950 flex flex-wrap items-center justify-between gap-2">
          <span>
            <strong>{persona.name}</strong> ({persona.roleLabel} · {persona.department}) — {persona.responsibilities[0]}
          </span>
          <span className="text-indigo-700 font-medium">{persona.badge}</span>
        </div>

        {showDemoGuide && (
          <div className="bg-slate-900 text-white px-4 py-3 border-b border-slate-800 text-xs">
            <div className="max-w-[1440px] mx-auto space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-emerald-400">§S 10-Step Guide — Click any step to jump with the required role:</span>
                <button onClick={() => setShowDemoGuide(false)} className="text-slate-400 hover:text-white cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                {DEMO_STEPS.map((s) => (
                  <button
                    key={s.step}
                    onClick={() => {
                      switchPersonaDirect(s.role);
                      navigate(s.route);
                    }}
                    className="text-left p-2 rounded-lg bg-slate-800 hover:bg-indigo-700 border border-slate-700 transition cursor-pointer"
                  >
                    <span className="font-mono font-bold text-amber-300">Step {s.step}:</span> {s.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        <main key={`${persona.id}-${location.pathname}`} className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
          {isRouteAllowed ? (
            children
          ) : (
            <div className="bg-white rounded-2xl border border-rose-200 p-8 text-center max-w-xl mx-auto mt-8 space-y-3 shadow-sm">
              <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <h2 className="text-lg font-bold text-slate-900">Access Restricted</h2>
              <p className="text-xs text-slate-600">
                Role <strong>{persona.roleLabel}</strong> ({persona.department}) does not have permission for <span className="font-mono">{location.pathname}</span>.
              </p>
              <button
                onClick={() => navigate(policy.homeRoute)}
                className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 cursor-pointer"
              >
                Go to Permitted Workspace ({policy.homeRoute})
              </button>
            </div>
          )}
        </main>
      </div>

      {toast && (
        <div className="fixed bottom-4 right-4 z-50 bg-slate-900 text-white px-4 py-2.5 rounded-xl shadow-lg text-xs font-medium flex items-center gap-2 max-w-md">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
};

export function App() {
  return (
    <SrmsProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingLoginPage />} />
          <Route path="/info" element={<RolesInfoPage />} />
          <Route path="/verify" element={<PublicVerifyPage />} />
          <Route path="/verify/:code" element={<PublicVerifyPage />} />
          <Route path="/dashboard" element={<AuthenticatedShell><CommandDashboard /></AuthenticatedShell>} />
          <Route path="/citizen" element={<AuthenticatedShell><CitizenPortalPage /></AuthenticatedShell>} />
          <Route path="/properties" element={<AuthenticatedShell><PropertyHoldingModule fixedTab="registry" /></AuthenticatedShell>} />
          <Route path="/holding-apps" element={<AuthenticatedShell><PropertyHoldingModule fixedTab="holding_apps" /></AuthenticatedShell>} />
          <Route path="/mutation" element={<AuthenticatedShell><MutationFileModule fixedTab="mutations" /></AuthenticatedShell>} />
          <Route path="/file-tracking" element={<AuthenticatedShell><MutationFileModule fixedTab="file_tracking" /></AuthenticatedShell>} />
          <Route path="/documents" element={<AuthenticatedShell><MutationFileModule fixedTab="documents" /></AuthenticatedShell>} />
          <Route path="/demand-roll" element={<AuthenticatedShell><PaymentsBillingModule fixedTab="demand_roll" /></AuthenticatedShell>} />
          <Route path="/payments" element={<AuthenticatedShell><PaymentsBillingModule fixedTab="portal" /></AuthenticatedShell>} />
          <Route path="/bank-reconciliation" element={<AuthenticatedShell><PaymentsBillingModule fixedTab="reconciliation" /></AuthenticatedShell>} />
          <Route path="/other-revenues" element={<AuthenticatedShell><PaymentsBillingModule fixedTab="stubs" /></AuthenticatedShell>} />
          <Route path="/recovery" element={<AuthenticatedShell><RecoveryLegalModule fixedTab="defaulters" /></AuthenticatedShell>} />
          <Route path="/legal-notices" element={<AuthenticatedShell><RecoveryLegalModule fixedTab="legal" /></AuthenticatedShell>} />
          <Route path="/field-collection" element={<AuthenticatedShell><RecoveryLegalModule fixedTab="field_collector" /></AuthenticatedShell>} />
          <Route path="/trade-licences" element={<AuthenticatedShell><TradePenaltyModule fixedTab="trade_licences" /></AuthenticatedShell>} />
          <Route path="/field-penalty" element={<AuthenticatedShell><TradePenaltyModule fixedTab="smart_penalty" /></AuthenticatedShell>} />
          <Route path="/hoardings" element={<AuthenticatedShell><TradePenaltyModule fixedTab="hoardings" /></AuthenticatedShell>} />
          <Route path="/grievances" element={<AuthenticatedShell><GrievanceWhatsAppModule fixedTab="grievance" /></AuthenticatedShell>} />
          <Route path="/call-centre" element={<AuthenticatedShell><GrievanceWhatsAppModule fixedTab="callcentre" /></AuthenticatedShell>} />
          <Route path="/whatsapp-bot" element={<AuthenticatedShell><GrievanceWhatsAppModule fixedTab="whatsapp" /></AuthenticatedShell>} />
          <Route path="/gis-survey" element={<AuthenticatedShell><GisSurveyModule /></AuthenticatedShell>} />
          <Route path="/official-ai" element={<AuthenticatedShell><OfficialAiModule /></AuthenticatedShell>} />
          <Route path="/workflow-builder" element={<AuthenticatedShell><AdminConfigModule fixedTab="workflow_builder" /></AuthenticatedShell>} />
          <Route path="/master-data" element={<AuthenticatedShell><AdminConfigModule fixedTab="master_data" /></AuthenticatedShell>} />
          <Route path="/audit-trail" element={<AuthenticatedShell><AdminConfigModule fixedTab="audit" /></AuthenticatedShell>} />
          <Route path="/api-logs" element={<AuthenticatedShell><AdminConfigModule fixedTab="api_platform" /></AuthenticatedShell>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </SrmsProvider>
  );
}

export default App;
