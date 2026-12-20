import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bot, CalendarClock, CheckCircle2, FileSignature, Gavel, Info, Plus, Send, Smartphone, UserCheck } from 'lucide-react';
import { useSrms } from '../context/SrmsContext';
import { WARDS } from '../data/seedData';
import { computeExplainableRiskScore } from '../adapters/externalAdapters';
import { getRolePolicy } from '../engine/rbac';
import { LegalNoticeCase } from '../types/srms';
import { DemoValueBadge, SectionHeader, StatusBadge, formatINR, getWardName } from '../components/SharedUi';
import { FormModal } from '../components/FormModal';
import { UpiQrPaymentBox } from '../components/UpiQrPaymentBox';
import { TablePagination } from '../components/TablePagination';

export const RecoveryLegalModule: React.FC<{ fixedTab?: 'defaulters' | 'legal' | 'field_collector' }> = ({ fixedTab }) => {
  const navigate = useNavigate();
  const {
    persona,
    scopedProperties,
    notices,
    fieldRoutes,
    issueLegalNotice,
    updateLegalNotice,
    payTaxOrFee,
    assignFieldRoute,
    recordFieldVisitCollection,
    matchFieldRouteByFinance,
  } = useSrms();
  const policy = getRolePolicy(persona?.roleId);

  const defaultRecTab = policy.canCollectOnFieldRoute || policy.canReconcileBankScroll
    ? 'field_collector'
    : policy.canPayOrObjectNotice
      ? 'legal'
      : 'defaulters';

  const [tab, setTab] = useState<'defaulters' | 'legal' | 'field_collector'>(fixedTab ?? defaultRecTab);
  useEffect(() => {
    setTab(fixedTab ?? defaultRecTab);
  }, [fixedTab, defaultRecTab]);

  const [noticeType, setNoticeType] = useState<LegalNoticeCase['noticeType']>('Demand Notice');
  const [legalProvision, setLegalProvision] = useState('GMC Act Sec. 184 (Property Tax Demand)');
  const [legalCatFilter, setLegalCatFilter] = useState('ALL');
  const [expandedRiskPid, setExpandedRiskPid] = useState<string | null>(null);
  const [hearingInput, setHearingInput] = useState<Record<string, string>>({});
  const [orderInput, setOrderInput] = useState<Record<string, string>>({});
  const [objInput, setObjInput] = useState<Record<string, string>>({});
  const [routeWard, setRouteWard] = useState(WARDS[0].id);
  const [routeTarget, setRouteTarget] = useState(12);
  const [showRouteModal, setShowRouteModal] = useState(false);
  const [defWardFilter, setDefWardFilter] = useState('ALL');
  const [defTopN, setDefTopN] = useState(15);
  const [partialAmtMap, setPartialAmtMap] = useState<Record<string, number>>({});
  const [planInputMap, setPlanInputMap] = useState<Record<string, string>>({});
  const [defPage, setDefPage] = useState(1);
  const [noticePage, setNoticePage] = useState(1);

  const topDefaulters = useMemo(() => {
    return scopedProperties
      .filter((p) => p.arrears > 0 && (defWardFilter === 'ALL' || p.wardId === defWardFilter))
      .map((p) => {
        const ageingDays = 95 + ((p.builtUpAreaSqFt * 7) % 450);
        const risk = computeExplainableRiskScore(p.arrears + p.penaltyDue, ageingDays, p.usageType);
        return { ...p, ageingDays, riskScore: risk.total, riskFactors: risk.factors };
      })
      .sort((a, b) => b.riskScore - a.riskScore)
      .slice(0, defTopN);
  }, [scopedProperties, defWardFilter, defTopN]);

  const recoveryStats = useMemo(() => {
    const totalTarget = fieldRoutes.reduce((s, r) => s + r.targetCount, 0);
    const totalCompleted = fieldRoutes.reduce((s, r) => s + r.completedCount, 0);
    const totalCollected = fieldRoutes.reduce((s, r) => s + r.collectedAmount, 0);
    const matchedRoutes = fieldRoutes.filter((r) => r.matchedByFinance).length;
    const visitPct = totalTarget > 0 ? Math.round((totalCompleted / totalTarget) * 100) : 0;
    return { totalTarget, totalCompleted, totalCollected, matchedRoutes, visitPct };
  }, [fieldRoutes]);

  const legalStats = useMemo(() => {
    const objections = notices.filter((n) => n.appealStatus === 'Objection Filed').length;
    const hearings = notices.filter((n) => n.appealStatus === 'Hearing Scheduled').length;
    const ordersOrAppeals = notices.filter((n) => n.appealStatus === 'Speaking Order Issued' || n.appealStatus === 'Appeal / Settlement').length;
    return { total: notices.length, objections, hearings, ordersOrAppeals };
  }, [notices]);

  const filteredNotices = useMemo(() => {
    const base =
      persona?.scope === 'self'
        ? notices.filter((n) => n.ownerName.toLowerCase() === (persona?.name ?? '').toLowerCase())
        : notices;
    if (legalCatFilter === 'ALL') return base;
    return base.filter((n) => n.revenueCategory === legalCatFilter);
  }, [notices, legalCatFilter, persona?.scope, persona?.name]);

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Defaulter Recovery, Notice & Legal Workflow, and Door-to-Door Collection"
        subtitle="Explainable risk scoring (Revenue Officer) → Notice (Legal/Revenue) → Citizen Objection/Pay → Hearing & Order → Enforcement Wing; plus Route Assignment & Finance Matching."
        sowRef="W5 & W11"
        right={
          <div className="flex items-center gap-2 flex-wrap">
            <DemoValueBadge label="Explainable Risk + 1%/mo Late Fee (Demo)" />
            {policy.canUseOfficialAi && (
              <button
                type="button"
                onClick={() =>
                  navigate(
                    `/official-ai?q=${encodeURIComponent('Summarise high-risk defaulter notices, statutory recovery warrants and door-to-door collection routes in my scope')}&purpose=${encodeURIComponent('Dues & Reconciliation')}`
                  )
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-50 border border-indigo-200 text-indigo-700 hover:bg-indigo-100 cursor-pointer"
              >
                <Bot className="w-3.5 h-3.5" /> Ask Official AI
              </button>
            )}
          </div>
        }
      />

      <div className={fixedTab ? 'hidden' : 'flex items-center gap-2 border-b border-slate-200 pb-2 flex-wrap'}>
        {(policy.canReviewDefaultersAndNotices || policy.canEnforceAttachmentOrSealing || policy.canViewCommandDashboard) && (
          <button onClick={() => setTab('defaulters')} className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${tab === 'defaulters' ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 border border-slate-200'}`}>
            Defaulter Recovery ({topDefaulters.length})
          </button>
        )}
        {(policy.canReviewDefaultersAndNotices || policy.canLegalReview || policy.canEnforceAttachmentOrSealing || policy.canPayOrObjectNotice || policy.canViewCommandDashboard) && (
          <button onClick={() => setTab('legal')} className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${tab === 'legal' ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 border border-slate-200'}`}>
            Notices, Objections, Hearings &amp; Appeals ({notices.length})
          </button>
        )}
        {(policy.canAssignFieldRoute || policy.canCollectOnFieldRoute || policy.canReconcileBankScroll || policy.canViewCommandDashboard) && (
          <button onClick={() => setTab('field_collector')} className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${tab === 'field_collector' ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 border border-slate-200'}`}>
            Door-to-Door Collection &amp; Routes ({fieldRoutes.length})
          </button>
        )}
      </div>

      {tab === 'defaulters' && (
        <div className="space-y-4">
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-900 flex flex-wrap items-center justify-between gap-2">
            <span>
              <strong>Rule 1:</strong> System flags &amp; scores; Revenue/Legal Officer reviews before sending reminders or demand notices.
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <select value={defWardFilter} onChange={(e) => setDefWardFilter(e.target.value)} className="border border-amber-300 bg-white rounded-lg px-2 py-1 text-xs">
                <option value="ALL">All Wards (12)</option>
                {WARDS.map((w) => (
                  <option key={w.id} value={w.id}>W{w.number} · {w.name}</option>
                ))}
              </select>
              <select value={defTopN} onChange={(e) => setDefTopN(Number(e.target.value))} className="border border-amber-300 bg-white rounded-lg px-2 py-1 text-xs">
                <option value={10}>Top 10</option>
                <option value={15}>Top 15</option>
                <option value={50}>Top 50</option>
              </select>
              <select value={noticeType} onChange={(e) => setNoticeType(e.target.value as LegalNoticeCase['noticeType'])} className="border border-amber-300 bg-white rounded-lg px-2.5 py-1 text-xs">
                <option value="Reminder">Reminder (System)</option>
                <option value="Demand Notice">Demand Notice (Revenue/Legal)</option>
                <option value="Show-Cause">Show-Cause Notice</option>
                <option value="Attachment / Recovery">Attachment / Recovery (Enforcement Wing)</option>
              </select>
              <select value={legalProvision} onChange={(e) => setLegalProvision(e.target.value)} className="border border-amber-300 bg-white rounded-lg px-2 py-1 text-xs max-w-[210px]">
                <option value="GMC Act Sec. 184 (Property Tax Demand)">Sec. 184 · Property Tax</option>
                <option value="GMC Act Sec. 189 (Show-Cause / Attachment)">Sec. 189 · Recovery</option>
                <option value="GMC TL Bye-Laws (Unlicensed Trade)">TL Bye-Laws · Trade</option>
                <option value="GMC Advt Rules (Unauthorised Hoarding)">Advt Rules · Hoarding</option>
                <option value="GMC Lease Rules (Asset Rent / Building)">Lease Rules · Asset/Bldg</option>
              </select>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="py-2.5 px-3 font-semibold">Property / Owner</th>
                  <th className="py-2.5 px-3 font-semibold">Ward</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Arrears + Late Fee</th>
                  <th className="py-2.5 px-3 font-semibold">Ageing</th>
                  <th className="py-2.5 px-3 font-semibold">Risk Score</th>
                  <th className="py-2.5 px-3 font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {topDefaulters.slice((defPage - 1) * 8, defPage * 8).map((d) => (
                  <React.Fragment key={d.gmcPid}>
                    <tr className="hover:bg-slate-50">
                      <td className="py-2.5 px-3">
                        <div className="font-semibold text-slate-900">{d.ownerName}</div>
                        <div className="font-mono text-[11px] text-indigo-700">{d.gmcPid}</div>
                      </td>
                      <td className="py-2.5 px-3 text-slate-600">{getWardName(d.wardId)}</td>
                      <td className="py-2.5 px-3 text-right font-bold text-rose-700">{formatINR(d.arrears + d.penaltyDue)}</td>
                      <td className="py-2.5 px-3"><StatusBadge label={`${d.ageingDays} days`} tone={d.ageingDays > 365 ? 'rose' : 'amber'} /></td>
                      <td className="py-2.5 px-3">
                        <button onClick={() => setExpandedRiskPid(expandedRiskPid === d.gmcPid ? null : d.gmcPid)} className="inline-flex items-center gap-1.5 font-mono font-bold text-slate-800 hover:text-indigo-700 cursor-pointer">
                          <span>{d.riskScore}/100</span>
                          <Info className="w-3.5 h-3.5 text-indigo-500" />
                        </button>
                      </td>
                      <td className="py-2.5 px-3">
                        {(policy.canReviewDefaultersAndNotices || policy.canEnforceAttachmentOrSealing) && (
                          <button
                            onClick={() => issueLegalNotice({ gmcPid: d.gmcPid, noticeType, legalProvision, remarks: `Reviewed risk ${d.riskScore}; ageing ${d.ageingDays}d` })}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-indigo-600 text-white text-[11px] font-semibold hover:bg-indigo-700 cursor-pointer"
                          >
                            <FileSignature className="w-3 h-3" /> Issue {noticeType}
                          </button>
                        )}
                      </td>
                    </tr>
                    {expandedRiskPid === d.gmcPid && (
                      <tr className="bg-indigo-50/50">
                        <td colSpan={6} className="px-4 py-2.5">
                          <div className="text-[11px] font-semibold text-indigo-900 mb-1">Explainable Risk Factors ({d.riskScore} pts):</div>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            {d.riskFactors.map((f, idx) => (
                              <div key={idx} className="bg-white p-2 rounded border border-indigo-100 text-[11px]">
                                <div className="font-bold text-slate-800">{f.factor}: +{f.points} pts</div>
                                <div className="text-slate-500">{f.detail}</div>
                              </div>
                            ))}
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
          <TablePagination totalItems={topDefaulters.length} currentPage={defPage} pageSize={8} onPageChange={setDefPage} />
        </div>
      )}

      {tab === 'legal' && (
        <div className="space-y-4">
          {/* Legal Deadline / SLA Summary Strip & Category Filter */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-3">
              <span className="px-2.5 py-1 rounded-lg bg-slate-100 font-semibold text-slate-800">Total Cases: {legalStats.total}</span>
              <span className="px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 font-semibold text-amber-800">Objections: {legalStats.objections}</span>
              <span className="px-2.5 py-1 rounded-lg bg-indigo-50 border border-indigo-200 font-semibold text-indigo-800">Hearings Scheduled: {legalStats.hearings}</span>
              <span className="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 font-semibold text-emerald-800">Orders / Appeals: {legalStats.ordersOrAppeals}</span>
            </div>
            <select value={legalCatFilter} onChange={(e) => setLegalCatFilter(e.target.value)} className="border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white text-xs">
              <option value="ALL">All Revenue Heads</option>
              <option value="Property Tax">Property Tax</option>
              <option value="Trade Licence">Trade Licence</option>
              <option value="Hoarding Licence">Hoarding Licence</option>
              <option value="Municipal Asset Rent">Municipal Asset Rent</option>
              <option value="Building Charge">Building Charge</option>
            </select>
          </div>
          {filteredNotices.slice((noticePage - 1) * 6, noticePage * 6).map((n) => (
            <div key={n.id} className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono font-bold text-indigo-700 text-sm">{n.noticeNo}</span>
                    <StatusBadge label={n.noticeType} tone="rose" />
                    <StatusBadge label={n.appealStatus} tone="indigo" />
                    <StatusBadge label={`Risk ${n.riskScore}/100`} tone="amber" />
                  </div>
                  <div className="text-sm font-bold text-slate-900 mt-1">{n.ownerName} · {n.gmcPid} ({getWardName(n.wardId)})</div>
                  <div className="text-xs text-slate-500">{n.legalProvision} · Proof: {n.proofOfService} · e-Sign: <span className="font-mono text-emerald-700">{n.eSignRef}</span></div>
                </div>
                <div className="text-right text-xs">
                  <div className="text-slate-500">Demand</div>
                  <div className="text-lg font-bold text-rose-700">{formatINR(n.arrearsAmount)}</div>
                </div>
              </div>

              {n.objectionFiled && (
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                  <strong>Citizen Objection:</strong> {n.objectionFiled}
                </div>
              )}
              {n.speakingOrder && (
                <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                  <strong>Hearing Order:</strong> {n.speakingOrder}
                </div>
              )}
              {n.paymentPlan && (
                <div className="p-2.5 rounded-lg bg-indigo-50 border border-indigo-200 text-xs text-indigo-900">
                  <strong>Payment Plan / Settlement:</strong> {n.paymentPlan}
                </div>
              )}

              {/* Partial Payment & Payment Plan Tracking */}
              {(policy.canPayOrObjectNotice || policy.canReviewDefaultersAndNotices) && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs pt-1">
                  <div className="flex gap-1.5 items-center flex-wrap">
                    <UpiQrPaymentBox
                      amount={partialAmtMap[n.noticeNo] ?? Math.round(n.arrearsAmount / 2)}
                      reference={n.noticeNo}
                      label="Notice Payment UPI QR"
                      compact
                    />
                    <input
                      type="number"
                      min={100}
                      max={n.arrearsAmount}
                      value={partialAmtMap[n.id] ?? Math.round(n.arrearsAmount / 3)}
                      onChange={(e) => setPartialAmtMap({ ...partialAmtMap, [n.id]: Number(e.target.value) })}
                      className="w-28 border border-slate-200 rounded-lg px-2 py-1 font-mono bg-white"
                      placeholder="Partial ₹"
                    />
                    <button
                      onClick={() => {
                        const amt = partialAmtMap[n.id] ?? Math.round(n.arrearsAmount / 3);
                        payTaxOrFee({ gmcPid: n.gmcPid, amount: amt, gateway: 'UPI', head: 'Property Tax', payerName: n.ownerName });
                      }}
                      className="px-2.5 py-1 rounded-lg bg-teal-600 text-white font-semibold cursor-pointer"
                    >
                      Pay Partial
                    </button>
                  </div>
                  <div className="flex gap-1.5 items-center flex-wrap">
                    <UpiQrPaymentBox
                      amount={partialAmtMap[n.noticeNo] ?? Math.round(n.arrearsAmount / 2)}
                      reference={n.noticeNo}
                      label="Notice Payment UPI QR"
                      compact
                    />
                    <input
                      value={planInputMap[n.id] ?? ''}
                      onChange={(e) => setPlanInputMap({ ...planInputMap, [n.id]: e.target.value })}
                      placeholder="e.g. 3 monthly installments..."
                      className="flex-1 border border-slate-200 rounded-lg px-2 py-1 bg-white"
                    />
                    <button
                      onClick={() => updateLegalNotice(n.id, { paymentPlan: planInputMap[n.id] || '3 monthly equal installments approved', appealStatus: 'Appeal / Settlement' })}
                      className="px-2.5 py-1 rounded-lg bg-slate-700 text-white font-semibold cursor-pointer"
                    >
                      Set Plan
                    </button>
                  </div>
                </div>
              )}

              {/* Citizen / Taxpayer actions: Pay or File Objection / Appeal */}
              {policy.canPayOrObjectNotice && (
                <div className="flex flex-wrap gap-2 text-xs pt-1">
                  <input
                    value={objInput[n.id] ?? ''}
                    onChange={(e) => setObjInput({ ...objInput, [n.id]: e.target.value })}
                    placeholder="Enter objection or appeal reason (Citizen)..."
                    className="flex-1 min-w-[200px] border border-slate-200 rounded-lg px-2.5 py-1.5"
                  />
                  <button
                    onClick={() => updateLegalNotice(n.id, { objectionFiled: objInput[n.id] || 'Citizen filed formal objection requesting reassessment.', appealStatus: 'Objection Filed' })}
                    className="px-3 py-1.5 rounded-lg bg-amber-600 text-white font-semibold cursor-pointer"
                  >
                    File Objection (Citizen)
                  </button>
                  {n.appealStatus === 'Speaking Order Issued' && (
                    <button
                      onClick={() => updateLegalNotice(n.id, { appealStatus: 'Appeal / Settlement', paymentPlan: objInput[n.id] || 'Citizen appealed order' })}
                      className="px-3 py-1.5 rounded-lg bg-purple-700 text-white font-semibold cursor-pointer"
                    >
                      Appeal Order (Citizen)
                    </button>
                  )}
                  <button
                    onClick={() => payTaxOrFee({ gmcPid: n.gmcPid, amount: n.arrearsAmount, gateway: 'UPI', head: 'Property Tax', payerName: n.ownerName })}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold cursor-pointer"
                  >
                    Pay Demand
                  </button>
                </div>
              )}

              {/* Hearing Officer / Legal Cell actions */}
              {policy.canLegalReview && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs pt-1">
                  <div className="flex gap-2">
                    <input value={hearingInput[n.id] ?? n.hearingDate ?? ''} onChange={(e) => setHearingInput({ ...hearingInput, [n.id]: e.target.value })} placeholder="Hearing date/time..." className="flex-1 border border-slate-200 rounded-lg px-2.5 py-1.5" />
                    <button onClick={() => updateLegalNotice(n.id, { hearingDate: hearingInput[n.id] || '2026-12-22 11:30 AM', appealStatus: 'Hearing Scheduled' })} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-800 text-white font-medium cursor-pointer">
                      <CalendarClock className="w-3.5 h-3.5" /> Hold Hearing
                    </button>
                  </div>
                  <div className="flex gap-2">
                    <input value={orderInput[n.id] ?? ''} onChange={(e) => setOrderInput({ ...orderInput, [n.id]: e.target.value })} placeholder="Pass speaking order..." className="flex-1 border border-slate-200 rounded-lg px-2.5 py-1.5" />
                    <button onClick={() => updateLegalNotice(n.id, { speakingOrder: orderInput[n.id] || '3-installment settlement order passed.', appealStatus: 'Speaking Order Issued' })} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 text-white font-medium cursor-pointer">
                      <Gavel className="w-3.5 h-3.5" /> Pass Order
                    </button>
                  </div>
                </div>
              )}

              {/* Enforcement Wing execution */}
              {policy.canEnforceAttachmentOrSealing && n.noticeType !== 'Attachment / Recovery' && (
                <div className="pt-1">
                  <button
                    onClick={() => issueLegalNotice({ gmcPid: n.gmcPid, noticeType: 'Attachment / Recovery', legalProvision: 'GMC Act Sec. 189', remarks: `Enforcement Wing recovery action for ${n.noticeNo}` })}
                    className="px-3 py-1.5 rounded-lg bg-rose-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    Execute Recovery Action (Enforcement Wing)
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {tab === 'legal' && filteredNotices.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
          <TablePagination totalItems={filteredNotices.length} currentPage={noticePage} pageSize={6} onPageChange={setNoticePage} />
        </div>
      )}

      {tab === 'field_collector' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Mobile Collector App */}
          <div className="lg:col-span-5 max-w-sm mx-auto w-full bg-slate-900 rounded-[2rem] p-3 shadow-xl border-4 border-slate-800">
            <div className="bg-white rounded-[1.5rem] overflow-hidden">
              <div className="bg-indigo-700 text-white px-4 py-3 flex items-center justify-between">
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-indigo-200">Door-to-Door · Field Collector</div>
                  <div className="text-sm font-bold flex items-center gap-1.5"><Smartphone className="w-4 h-4" /> Visit House &amp; Collect</div>
                </div>
                <span className="text-[10px] bg-indigo-800 px-2 py-0.5 rounded-full">Geo-Tagged</span>
              </div>
              <div className="p-3 space-y-2.5 max-h-[420px] overflow-y-auto">
                {topDefaulters.slice(0, 5).map((d) => (
                  <div key={d.gmcPid} className="p-3 rounded-xl border border-slate-200 bg-slate-50 space-y-2 text-xs">
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="font-bold text-slate-900">{d.ownerName}</div>
                        <div className="font-mono text-[10px] text-indigo-700">{d.gmcPid}</div>
                        <div className="text-[11px] text-slate-500">{d.address}</div>
                      </div>
                      <div className="font-bold text-rose-700">{formatINR(d.arrears + d.penaltyDue)}</div>
                    </div>
                    {policy.canCollectOnFieldRoute && (
                      <div className="flex gap-2">
                        <button
                          onClick={() => {
                            const amt = d.arrears + d.penaltyDue;
                            payTaxOrFee({ gmcPid: d.gmcPid, amount: amt, gateway: 'Field POS', head: 'Property Tax', payerName: d.ownerName });
                            if (fieldRoutes[0]) recordFieldVisitCollection(fieldRoutes[0].id, amt);
                          }}
                          className="flex-1 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold hover:bg-emerald-700 cursor-pointer"
                        >
                          Collect &amp; QR Receipt
                        </button>
                        <button
                          onClick={() => issueLegalNotice({ gmcPid: d.gmcPid, noticeType: 'Demand Notice', legalProvision: 'GMC Act Sec. 184', remarks: 'Served notice at house with geo/time evidence' })}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-slate-700 cursor-pointer"
                        >
                          <Send className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Revenue Officer Route Assignment + Finance Matching */}
          <div className="lg:col-span-7 space-y-4 text-xs">
            {/* Recovery Officer Performance KPI Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="bg-white rounded-xl border border-slate-200 p-3 shadow-sm">
                <div className="text-[10px] text-slate-500 uppercase font-semibold">Total Collected</div>
                <div className="text-base font-bold text-emerald-700">{formatINR(recoveryStats.totalCollected)}</div>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 p-3 shadow-sm">
                <div className="text-[10px] text-slate-500 uppercase font-semibold">Visit Completion</div>
                <div className="text-base font-bold text-indigo-700">{recoveryStats.visitPct}% ({recoveryStats.totalCompleted}/{recoveryStats.totalTarget})</div>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 p-3 shadow-sm">
                <div className="text-[10px] text-slate-500 uppercase font-semibold">Notices Issued</div>
                <div className="text-base font-bold text-slate-900">{notices.length}</div>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 p-3 shadow-sm">
                <div className="text-[10px] text-slate-500 uppercase font-semibold">Finance Matched</div>
                <div className="text-base font-bold text-teal-700">{recoveryStats.matchedRoutes}/{fieldRoutes.length} routes</div>
              </div>
            </div>
            {policy.canAssignFieldRoute && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setShowRouteModal(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-600 text-white font-semibold hover:bg-indigo-700 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Assign Collector Route
                </button>
                <FormModal
                  open={showRouteModal}
                  onClose={() => setShowRouteModal(false)}
                  title="Assign Door-to-Door Collector Route"
                  subtitle="Assigns a ward route & visit target to a Field Collector."
                  maxWidth="md"
                >
                  <div className="space-y-3 text-xs">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Ward</label>
                      <select value={routeWard} onChange={(e) => setRouteWard(e.target.value)} className="w-full border border-slate-200 rounded-lg px-2.5 py-2 bg-white">
                        {WARDS.map((w) => (
                          <option key={w.id} value={w.id}>Ward {w.number} · {w.name}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Target House Visits</label>
                      <input type="number" value={routeTarget} onChange={(e) => setRouteTarget(Number(e.target.value))} className="w-full border border-slate-200 rounded-lg px-2.5 py-2" />
                    </div>
                    <div className="flex justify-end gap-2 pt-1">
                      <button type="button" onClick={() => setShowRouteModal(false)} className="px-3.5 py-2 rounded-lg border border-slate-300 text-slate-700 font-semibold cursor-pointer">Cancel</button>
                      <button
                        type="button"
                        onClick={() => {
                          assignFieldRoute(routeWard, 'Bikash Rabha', routeTarget);
                          setShowRouteModal(false);
                        }}
                        className="px-4 py-2 rounded-lg bg-indigo-600 text-white font-semibold cursor-pointer"
                      >
                        Assign Route
                      </button>
                    </div>
                  </div>
                </FormModal>
              </div>
            )}

            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-3">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                <UserCheck className="w-4 h-4 text-emerald-600" /> Daily Collection Reports &amp; Finance Matching
              </h3>
              {fieldRoutes.map((r) => (
                <div key={r.id} className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-mono font-bold text-indigo-700">{r.id} · {getWardName(r.wardId)}</div>
                    <div className="text-slate-700">Collector: <strong>{r.collectorName}</strong> · Visits: {r.completedCount}/{r.targetCount} · Collected: <strong>{formatINR(r.collectedAmount)}</strong></div>
                    <div className="text-[11px] text-slate-500">Assigned by {r.assignedBy}</div>
                  </div>
                  {r.matchedByFinance ? (
                    <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold"><CheckCircle2 className="w-3.5 h-3.5" /> Matched by Finance</span>
                  ) : policy.canReconcileBankScroll ? (
                    <button onClick={() => matchFieldRouteByFinance(r.id)} className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold cursor-pointer">
                      Match Collection (Finance Officer)
                    </button>
                  ) : (
                    <StatusBadge label="Pending Finance Match" tone="amber" />
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
