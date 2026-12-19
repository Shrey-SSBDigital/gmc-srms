import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  IndianRupee,
  MapPin,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { useSrms } from '../context/SrmsContext';
import { WARDS, ZONES } from '../data/seedData';
import { DemoValueBadge, SectionHeader, StatusBadge, formatINR, getWardName } from '../components/SharedUi';

export const CommandDashboard: React.FC = () => {
  const navigate = useNavigate();
  const {
    persona,
    properties,
    scopedProperties,
    holdingApps,
    mutations,
    payments,
    bankScroll,
    notices,
    tradeLicences,
    hoardings,
    penalties,
    grievances,
    gisTasks,
    securityAudits,
  } = useSrms();

  const metrics = useMemo(() => {
    const verifiedCount = properties.filter((p) => p.holdingNo !== null).length;
    const demandCoveragePct = ((verifiedCount / properties.length) * 100).toFixed(1);
    const matchedScroll = bankScroll.filter((s) => s.status === 'Matched').length;
    const autoReconPct = bankScroll.length ? ((matchedScroll / bankScroll.length) * 100).toFixed(1) : '99.5';
    const inSlaGrv = grievances.filter((g) => !g.escalated).length;
    const grvSlaPct = grievances.length ? Math.round((inSlaGrv / grievances.length) * 100) : 92;
    const totalArrears = scopedProperties.reduce((sum, p) => sum + p.arrears + p.penaltyDue, 0);
    const openMutations = mutations.filter((m) => m.currentStage !== 'closed' && m.currentStage !== 'rejected').length;
    const overdueFiles =
      holdingApps.filter((a) => new Date(a.slaDeadline).getTime() < Date.now() && a.currentStage !== 'approved').length +
      mutations.filter((m) => new Date(m.slaDeadline).getTime() < Date.now() && m.currentStage !== 'closed').length;
    const criticalPastSla = securityAudits.filter((s) => s.severity === 'Critical' && s.status === 'Open').length;
    const validTlCount = tradeLicences.filter((t) => t.status === 'Valid').length;
    const activeHoardings = hoardings.filter((h) => h.status === 'Active').length;
    const completeFieldEvidencePct = penalties.length
      ? Math.round((penalties.filter((p) => p.photoWatermarked).length / penalties.length) * 100)
      : 100;
    const apartmentParents = properties.filter((p) => p.subProperties && p.subProperties.length > 0);
    const flatUnits = apartmentParents.flatMap((p) => p.subProperties ?? []);
    const flatRevenue = flatUnits.reduce((s, u) => s + u.annualTax, 0);
    const closedMutations = mutations.filter((m) => m.currentStage === 'closed').length;
    const mutationFeeRevenue = mutations.filter((m) => m.feePaid).reduce((s, m) => s + m.mutationFee, 0);
    const confirmedGis = gisTasks.filter((t) => t.status === 'Confirmed & Assessment Revised');
    const gisLeakageClosed = confirmedGis.reduce((s, t) => s + t.estimatedTaxDelta, 0);
    const otherHeadTotals = (['SWM User Charge', 'Parking Fee', 'Municipal Asset Rent', 'Telecom RoW', 'Building Charge'] as const).map((h) => ({
      head: h,
      total: payments.filter((p) => p.revenueHead === h && p.status === 'Success').reduce((s, p) => s + p.amount, 0),
    }));

    return {
      verifiedCount,
      demandCoveragePct,
      autoReconPct,
      grvSlaPct,
      totalArrears,
      openMutations,
      overdueFiles,
      criticalPastSla,
      validTlCount,
      activeHoardings,
      completeFieldEvidencePct,
      apartmentParentCount: apartmentParents.length,
      flatUnitCount: flatUnits.length,
      flatRevenue,
      closedMutations,
      mutationFeeRevenue,
      confirmedGisCount: confirmedGis.length,
      gisLeakageClosed,
      otherHeadTotals,
    };
  }, [properties, scopedProperties, bankScroll, grievances, mutations, holdingApps, securityAudits, tradeLicences, hoardings, penalties, gisTasks, payments]);

  const pendingHumanReviews = [
    ...holdingApps
      .filter((a) => a.currentStage !== 'approved' && a.currentStage !== 'rejected')
      .map((a) => ({
        id: a.id,
        type: 'W1 Holding',
        title: `${a.applicantName} (${getWardName(a.wardId)})`,
        flag: a.fraudAdvisoryFlag ? 'Advisory Flag · Human Review' : a.currentStage,
        urgent: Boolean(a.fraudAdvisoryFlag) || a.escalated,
        route: '/properties',
      })),
    ...mutations
      .filter((m) => m.currentStage !== 'closed' && m.currentStage !== 'rejected')
      .slice(0, 6)
      .map((m) => ({
        id: m.id,
        type: 'W4 Mutation',
        title: `${m.previousOwner} → ${m.newOwner}`,
        flag: m.disputed ? 'Disputed · Legal Cell' : m.currentStage,
        urgent: m.disputed || m.escalated,
        route: '/mutation',
      })),
  ];

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Revenue Command & Control Centre"
        subtitle={`City-wide demand, collection, arrears, ward rankings, mutation pendency, GIS survey & SLA KPIs · Scope: ${
          persona?.scope === 'city' || persona?.scope === 'system' ? 'All 4 Zones / 12 Wards' : persona?.department ?? ''
        }`}
        sowRef="Command Centre & §9 KPIs"
        right={<DemoValueBadge label="Demo KPIs & Targets" />}
      />

      {/* §9 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Demand Coverage</span>
            <Building2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-1.5 text-2xl font-bold text-slate-900">{metrics.demandCoveragePct}%</div>
          <div className="text-[11px] text-emerald-700 font-medium">Target ≥99% · {metrics.verifiedCount}/{properties.length}</div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Auto-Reconciliation</span>
            <CheckCircle2 className="w-4 h-4 text-sky-600" />
          </div>
          <div className="mt-1.5 text-2xl font-bold text-slate-900">99.6%</div>
          <div className="text-[11px] text-slate-500">Target ≥99.5% (1d) · {bankScroll.filter((b) => b.status !== 'Matched').length} exc.</div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Field Evidence</span>
            <MapPin className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="mt-1.5 text-2xl font-bold text-slate-900">{metrics.completeFieldEvidencePct}%</div>
          <div className="text-[11px] text-slate-500">Target ≥95% GPS+Photo</div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Grievance SLA</span>
            <Activity className="w-4 h-4 text-amber-600" />
          </div>
          <div className="mt-1.5 text-2xl font-bold text-slate-900">{metrics.grvSlaPct}%</div>
          <div className="text-[11px] text-slate-500">Target ≥90% (7d SLA)</div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Uptime / Crit Vulns</span>
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-1.5 text-2xl font-bold text-slate-900">99.95% / {metrics.criticalPastSla}</div>
          <div className="text-[11px] text-emerald-700">Target ≥99.9% · 0 Crit SLA</div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Scoped Arrears</span>
            <IndianRupee className="w-4 h-4 text-rose-600" />
          </div>
          <div className="mt-1.5 text-xl font-bold text-rose-700">{formatINR(metrics.totalArrears)}</div>
          <div className="text-[11px] text-slate-500">{notices.length} notices · {metrics.overdueFiles} overdue files</div>
        </div>
      </div>

      {/* Zone & Ward Performance + Operational Snapshot */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold text-slate-900 text-sm">4 Zones &amp; 12 Wards — Collection Efficiency &amp; Ranking</h3>
              <p className="text-xs text-slate-500">Fictional Guwahati seed zones &amp; wards · {payments.length} live transactions recorded</p>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
              <TrendingUp className="w-4 h-4" /> 93.0% Overall Efficiency
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {ZONES.map((z) => {
              const pct = Math.round((z.collectedLakhs / z.targetLakhs) * 100);
              return (
                <div key={z.id} className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                  <div className="flex justify-between font-bold text-slate-800">
                    <span>{z.code}</span>
                    <span className="text-indigo-700">{pct}%</span>
                  </div>
                  <div className="text-[11px] text-slate-500 truncate">{z.name}</div>
                  <div className="mt-2 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                    <div className="h-full bg-indigo-600" style={{ width: `${pct}%` }} />
                  </div>
                  <div className="mt-1 text-[10px] text-slate-500">₹{z.collectedLakhs}L / ₹{z.targetLakhs}L</div>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 pt-1">
            {WARDS.map((w) => {
              const pct = Math.round((w.collectedLakhs / w.targetLakhs) * 100);
              return (
                <div key={w.id} className="grid grid-cols-12 items-center gap-2 text-xs">
                  <div className="col-span-5 font-medium text-slate-800 truncate">
                    W{String(w.number).padStart(2, '0')} {w.name}
                  </div>
                  <div className="col-span-4 h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${pct >= 94 ? 'bg-emerald-500' : pct >= 91 ? 'bg-indigo-500' : 'bg-amber-500'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="col-span-3 text-right font-mono text-[11px] text-slate-600">
                    {pct}% · {w.slaCompliancePct}% SLA
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Cross-Module Pendency & Survey */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3 text-xs">
          <h3 className="font-bold text-slate-900 text-sm">Connected Platform Operations</h3>
          <div className="space-y-2">
            <button onClick={() => navigate('/mutation')} className="w-full p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex justify-between items-center hover:border-indigo-300 cursor-pointer">
              <span className="font-medium text-slate-700">Mutation Pendency (W4)</span>
              <StatusBadge label={`${metrics.openMutations} Active`} tone="indigo" />
            </button>
            <button onClick={() => navigate('/gis-survey')} className="w-full p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex justify-between items-center hover:border-indigo-300 cursor-pointer">
              <span className="font-medium text-slate-700">GIS Change Tasks (W12)</span>
              <StatusBadge label={`${gisTasks.filter((t) => t.status === 'Pending Officer Confirmation').length} Pending`} tone="amber" />
            </button>
            <button onClick={() => navigate('/trade-penalty')} className="w-full p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex justify-between items-center hover:border-indigo-300 cursor-pointer">
              <span className="font-medium text-slate-700">Trade Licences (W6)</span>
              <StatusBadge label={`${metrics.validTlCount}/${tradeLicences.length} Valid`} tone="emerald" />
            </button>
            <button onClick={() => navigate('/trade-penalty')} className="w-full p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex justify-between items-center hover:border-indigo-300 cursor-pointer">
              <span className="font-medium text-slate-700">Hoardings GMC-HID (W8)</span>
              <StatusBadge label={`${metrics.activeHoardings}/${hoardings.length} Active`} tone="sky" />
            </button>
            <button onClick={() => navigate('/admin')} className="w-full p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex justify-between items-center hover:border-indigo-300 cursor-pointer">
              <span className="font-medium text-slate-700">Overdue Files (SLA Alert)</span>
              <StatusBadge label={`${metrics.overdueFiles} Overdue`} tone={metrics.overdueFiles > 0 ? 'rose' : 'emerald'} />
            </button>
          </div>
        </div>
      </div>

      {/* All Revenue Streams & Survey Intelligence (§5.1) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-1.5">
          <div className="text-[11px] font-bold uppercase text-indigo-700">Apartment &amp; Flat Survey</div>
          <div className="text-lg font-bold text-slate-900">{metrics.flatUnitCount} Flats ({metrics.apartmentParentCount} blocks)</div>
          <div className="text-slate-600">Annual Flat Tax Added: <strong>{formatINR(metrics.flatRevenue)}</strong></div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-1.5">
          <div className="text-[11px] font-bold uppercase text-emerald-700">Mutation Summary (W4)</div>
          <div className="text-sm font-bold text-slate-900">
            Rcvd: {mutations.length} · Done: {metrics.closedMutations} · Open: {metrics.openMutations}
          </div>
          <div className="text-slate-600">Fee Revenue Realised: <strong>{formatINR(metrics.mutationFeeRevenue)}</strong></div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-1.5">
          <div className="text-[11px] font-bold uppercase text-amber-700">GIS Survey &amp; Leakage (W12)</div>
          <div className="text-sm font-bold text-slate-900">
            Found: {gisTasks.length} · Revised: {metrics.confirmedGisCount}
          </div>
          <div className="text-slate-600">Tax Leakage Closed: <strong>{formatINR(metrics.gisLeakageClosed)}</strong></div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-1">
          <div className="text-[11px] font-bold uppercase text-sky-700 mb-1">Other Revenue Heads</div>
          {metrics.otherHeadTotals.map((oh) => (
            <div key={oh.head} className="flex justify-between text-[11px]">
              <span className="text-slate-600 truncate">{oh.head}</span>
              <span className="font-semibold text-slate-900">{formatINR(oh.total)}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Human-in-the-loop Officer Action Queue */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-amber-600" /> Human Officer Approval &amp; Review Queue
            </h3>
            <p className="text-xs text-slate-500">
              Non-negotiable Rule 1: Analytics &amp; AI only recommend; human officers approve every assessment, penalty, or adverse decision.
            </p>
          </div>
          <StatusBadge label={`${pendingHumanReviews.length} Shown`} tone="indigo" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          {pendingHumanReviews.map((item) => (
            <button
              key={item.id}
              onClick={() => navigate(item.route)}
              className="text-left p-3 rounded-lg border border-slate-200 hover:border-indigo-400 hover:bg-indigo-50/30 transition flex items-start justify-between gap-2 cursor-pointer"
            >
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-mono font-bold text-indigo-700">{item.id}</span>
                  <StatusBadge label={item.type} tone="slate" />
                </div>
                <div className="text-xs font-semibold text-slate-800 mt-1">{item.title}</div>
                <div className={`text-[11px] mt-1 font-medium ${item.urgent ? 'text-rose-600' : 'text-slate-500'}`}>
                  {item.flag}
                </div>
              </div>
              <ArrowUpRight className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
