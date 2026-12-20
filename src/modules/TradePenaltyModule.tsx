import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, CheckCircle2, MapPin, Plus, QrCode, Search, ShieldAlert, Smartphone, Store, Tv } from 'lucide-react';
import { useSrms } from '../context/SrmsContext';
import { WARDS } from '../data/seedData';
import { getRolePolicy } from '../engine/rbac';
import { HoardingLicence, PenaltyCase, TradeLicence } from '../types/srms';
import { DemoValueBadge, QrCodeSvg, SectionHeader, StatusBadge, formatINR, getWardName } from '../components/SharedUi';
import { FormModal } from '../components/FormModal';
import { UpiQrPaymentBox } from '../components/UpiQrPaymentBox';
import { TablePagination } from '../components/TablePagination';

const TL_CATEGORIES = [
  { label: 'Retail General', fee: 1000 },
  { label: 'Hardware & Electronics', fee: 2000 },
  { label: 'Restaurant & Cafe', fee: 2500 },
  { label: 'Pharmacy & Clinic', fee: 3000 },
  { label: 'Wholesale Depot', fee: 5000 },
];

export const TradePenaltyModule: React.FC<{ fixedTab?: 'smart_penalty' | 'trade_licences' | 'hoardings' }> = ({ fixedTab }) => {
  const navigate = useNavigate();
  const {
    persona,
    properties,
    tradeLicences,
    penalties,
    hoardings,
    applyTradeLicence,
    recordTradeLicenceInspection,
    approveOrRenewTradeLicence,
    createSmartPenalty,
    remindOrEscalatePenalty,
    payPenalty,
    applyHoarding,
    advanceHoardingStage,
    detectUnauthorisedHoarding,
    payTaxOrFee,
  } = useSrms();

  const policy = getRolePolicy(persona?.roleId);
  const isSelfScope = persona?.scope === 'self';

  const matchesSelfBusiness = (fields: (string | undefined)[]) => {
    if (!isSelfScope) return true;
    const raw = (persona?.name ?? '').toLowerCase();
    const shortName = raw.split('(')[0].trim();
    const bizName = raw.includes('(') ? raw.split('(')[1].replace(')', '').trim() : '';
    const joined = fields.filter(Boolean).join(' ').toLowerCase();
    return (
      (raw && joined.includes(raw)) ||
      (shortName && joined.includes(shortName)) ||
      (bizName && joined.includes(bizName))
    );
  };

  const scopedTradeLicences = useMemo(
    () => tradeLicences.filter((t) => matchesSelfBusiness([t.ownerName, t.businessName])),
    [tradeLicences, isSelfScope, persona?.name]
  );

  const visiblePenalties = useMemo(
    () => {
      const ownTlNos = new Set(scopedTradeLicences.map((t) => t.tlNo));
      return penalties.filter(
        (p) => matchesSelfBusiness([p.establishmentName, p.ownerName]) || (p.tlNo ? ownTlNos.has(p.tlNo) : false)
      );
    },
    [penalties, scopedTradeLicences, isSelfScope, persona?.name]
  );

  const visibleHoardings = useMemo(
    () => hoardings.filter((h) => matchesSelfBusiness([h.agencyName])),
    [hoardings, isSelfScope, persona?.name]
  );

  const defaultTab = policy.canIssueSmartPenalty
    ? 'smart_penalty'
    : policy.canApplyTradeLicence || policy.canApproveTradeLicence
      ? 'trade_licences'
      : 'hoardings';

  const [tab, setTab] = useState<'smart_penalty' | 'trade_licences' | 'hoardings'>(fixedTab ?? defaultTab);
  useEffect(() => {
    setTab(fixedTab ?? defaultTab);
  }, [fixedTab, defaultTab]);

  const [query, setQuery] = useState('');
  const [tlStatusFilter, setTlStatusFilter] = useState<'ALL' | TradeLicence['status']>('ALL');
  const [tlPage, setTlPage] = useState(1);
  const [hoardPage, setHoardPage] = useState(1);
  const [selectedEst, setSelectedEst] = useState<TradeLicence>(tradeLicences[0]);
  const [approvedPenalty, setApprovedPenalty] = useState(5000);
  const [photoCaptured, setPhotoCaptured] = useState(true);
  const [gpsCoords, setGpsCoords] = useState('26.15410° N, 91.73420° E');
  const [remarks, setRemarks] = useState('Inspected premises; operating commercial shop without valid trade licence.');
  const [ownerAck, setOwnerAck] = useState<PenaltyCase['ownerAckStatus']>('Digital Signature');

  const [tlForm, setTlForm] = useState({
    businessName: 'Brahmaputra Mart',
    ownerName: 'Rohan Das (Brahmaputra Mart)',
    ownerPhone: '+91 98640 33112',
    category: TL_CATEGORIES[0].label,
    wardId: WARDS[0].id,
    gmcPid: properties[0]?.gmcPid ?? 'GMC-NRZ-W01-0001',
    docAttached: true,
  });
  const [tlError, setTlError] = useState('');
  const [showTlModal, setShowTlModal] = useState(false);

  // Hoarding apply & detect forms
  const [hAgency, setHAgency] = useState('Rohan Das (Brahmaputra Mart)');
  const [hLoc, setHLoc] = useState('GS Road Junction, Near Ganeshguri Flyover');
  const [hWard, setHWard] = useState(WARDS[0].id);
  const [hSize, setHSize] = useState(300);
  const [hType, setHType] = useState<HoardingLicence['type']>('Unipole');
  const [unauthLoc, setUnauthLoc] = useState('Zoo Road Crossing Pillar #14');
  const [showHoardingModal, setShowHoardingModal] = useState(false);
  const [showUnauthModal, setShowUnauthModal] = useState(false);

  const selectedTlCat = TL_CATEGORIES.find((c) => c.label === tlForm.category) ?? TL_CATEGORIES[0];

  const computeMatrixPenalty = (est: TradeLicence) => {
    if (est.status === 'Not Found') return { code: 'TL-NONE', label: 'No Trade Licence (₹5,000)', amount: 5000 };
    if (est.status === 'Suspended') return { code: 'TL-SUSPENDED', label: 'Suspended but Operating (₹10,000)', amount: 10000 };
    if (est.status === 'Expired') {
      const amt = 2000 + Math.max(1, est.daysOverdue) * 50;
      return { code: 'TL-EXPIRED', label: `Expired (${est.daysOverdue}d × ₹50 + ₹2,000)`, amount: amt };
    }
    return { code: 'TL-VALID', label: 'Valid Licence (₹0)', amount: 0 };
  };

  const matrixCalc = computeMatrixPenalty(selectedEst);

  const tlStats = useMemo(() => {
    const valid = scopedTradeLicences.filter((t) => t.status === 'Valid').length;
    const expired = scopedTradeLicences.filter((t) => t.status === 'Expired').length;
    const suspended = scopedTradeLicences.filter((t) => t.status === 'Suspended').length;
    const unlicensed = scopedTradeLicences.filter((t) => t.status === 'Not Found').length;
    const pending = scopedTradeLicences.filter((t) => t.status === 'Pending Inspection' || t.status === 'Inspected').length;
    return { valid, expired, suspended, unlicensed, pending };
  }, [scopedTradeLicences]);

  const visibleTradeLicences = useMemo(() => {
    if (tlStatusFilter === 'ALL') return scopedTradeLicences;
    return scopedTradeLicences.filter((t) => t.status === tlStatusFilter);
  }, [scopedTradeLicences, tlStatusFilter]);

  const filteredTL = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return scopedTradeLicences;
    return scopedTradeLicences.filter(
      (t) =>
        t.tlNo.toLowerCase().includes(q) ||
        t.businessName.toLowerCase().includes(q) ||
        t.ownerName.toLowerCase().includes(q) ||
        t.ownerPhone.toLowerCase().includes(q) ||
        t.gmcPid.toLowerCase().includes(q)
    );
  }, [scopedTradeLicences, query]);

  const handleSelectEst = (tl: TradeLicence) => {
    setSelectedEst(tl);
    const calc = computeMatrixPenalty(tl);
    setApprovedPenalty(calc.amount);
    setGpsCoords(`${tl.gisLat.toFixed(5)}° N, ${tl.gisLng.toFixed(5)}° E`);
  };

  const handleIssuePenalty = (e: React.FormEvent) => {
    e.preventDefault();
    if (!photoCaptured || approvedPenalty <= 0 || !policy.canIssueSmartPenalty) return;
    createSmartPenalty({
      establishmentName: selectedEst.businessName,
      ownerName: selectedEst.ownerName,
      tlNo: selectedEst.status === 'Not Found' ? undefined : selectedEst.tlNo,
      gmcPid: selectedEst.gmcPid,
      wardId: selectedEst.wardId,
      violationCode: matrixCalc.code,
      violationLabel: matrixCalc.label,
      systemCalculatedPenalty: matrixCalc.amount,
      approvedPenalty,
      gpsCoords,
      remarks,
      ownerAckStatus: ownerAck,
    });
  };

  const handleApplyTradeLicence = (e: React.FormEvent) => {
    e.preventDefault();
    setTlError('');
    if (!tlForm.businessName.trim()) {
      setTlError('Please enter a Business / Establishment Name.');
      return;
    }
    if (!tlForm.docAttached) {
      setTlError('Please confirm premises document upload.');
      return;
    }
    applyTradeLicence({
      businessName: tlForm.businessName.trim(),
      ownerName: tlForm.ownerName.trim() || persona?.name || 'Applicant',
      ownerPhone: tlForm.ownerPhone.trim() || '+91 98640 00000',
      category: selectedTlCat.label,
      annualFee: selectedTlCat.fee,
      wardId: tlForm.wardId,
      gmcPid: tlForm.gmcPid,
    });
    setTlForm((prev) => ({ ...prev, businessName: 'Brahmaputra Mart & General Store' }));
    setShowTlModal(false);
  };

  const penaltyStats = useMemo(() => {
    const totalAmt = visiblePenalties.reduce((s, p) => s + p.approvedPenalty, 0);
    const collectedAmt = visiblePenalties.filter((p) => p.paymentStatus === 'Paid').reduce((s, p) => s + p.approvedPenalty, 0);
    const pendingAmt = totalAmt - collectedAmt;
    const escalatedCount = visiblePenalties.filter((p) => p.escalatedToEnforcement).length;
    return { total: visiblePenalties.length, totalAmt, collectedAmt, pendingAmt, escalatedCount };
  }, [visiblePenalties]);

  const showSmartPenaltyTab = policy.canIssueSmartPenalty || policy.canPayDues || policy.canEnforceAttachmentOrSealing || policy.canViewCommandDashboard;
  const showTlTab = policy.canApplyTradeLicence || policy.canInspectTradeLicence || policy.canApproveTradeLicence || policy.canEnforceAttachmentOrSealing || policy.canViewCommandDashboard;
  const showHoardingTab =
    policy.canApplyHoarding ||
    policy.canVerifyHoardingSite ||
    policy.canManageHoarding ||
    policy.canDetectUnauthorisedHoarding ||
    policy.canEnforceAttachmentOrSealing ||
    policy.canViewCommandDashboard;

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Trade Licence, Mobile Field Penalty & Advertisement (Hoarding)"
        subtitle="Full 2-part lifecycles: TL Apply → Inspection → Approve → Issue → Renew & Unlicensed Penalty → Remind → Enforcement; Hoarding Apply → RI Verify → Pay → Approve → Inspect → Renew/Transfer/Cancel & Unauthorised Removal."
        sowRef="W6, W7, W8"
        right={<DemoValueBadge label="TL ₹1k–₹5k · No TL ₹5k · Hoarding ₹10k+Removal (Demo)" />}
      />

      <div className={fixedTab ? 'hidden' : 'flex items-center gap-2 border-b border-slate-200 pb-2 flex-wrap'}>
        {showTlTab && (
          <button onClick={() => setTab('trade_licences')} className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${tab === 'trade_licences' ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 border border-slate-200'}`}>
            Trade Licences ({tradeLicences.length})
          </button>
        )}
        {showSmartPenaltyTab && (
          <button onClick={() => setTab('smart_penalty')} className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${tab === 'smart_penalty' ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 border border-slate-200'}`}>
            {policy.canIssueSmartPenalty ? 'Field Penalty Mobile App' : 'Penalty Notices & Enforcement'} ({penalties.length})
          </button>
        )}
        {showHoardingTab && (
          <button onClick={() => setTab('hoardings')} className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${tab === 'hoardings' ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 border border-slate-200'}`}>
            Advertisement / Hoardings ({hoardings.length})
          </button>
        )}
      </div>

      {tab === 'trade_licences' && (
        <div className="space-y-4">
          {policy.canApplyTradeLicence && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setShowTlModal(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Apply for Trade Licence
              </button>
              <FormModal
                open={showTlModal}
                onClose={() => setShowTlModal(false)}
                title="Apply for Trade Licence with Fee"
                subtitle="Application submits directly to Inspection queue."
                maxWidth="4xl"
              >
                <form onSubmit={handleApplyTradeLicence} className="space-y-3 text-xs">
                  <div className="flex justify-end">
                    <StatusBadge label={`Fee: ${formatINR(selectedTlCat.fee)}/yr`} tone="indigo" />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input value={tlForm.businessName} onChange={(e) => setTlForm({ ...tlForm, businessName: e.target.value })} placeholder="Business / Shop Name *" className="border border-slate-200 rounded-lg px-2.5 py-2" />
                    <select value={tlForm.category} onChange={(e) => setTlForm({ ...tlForm, category: e.target.value })} className="border border-slate-200 rounded-lg px-2.5 py-2 bg-white">
                      {TL_CATEGORIES.map((c) => (
                        <option key={c.label} value={c.label}>{c.label} ({formatINR(c.fee)}/yr)</option>
                      ))}
                    </select>
                    <select value={tlForm.wardId} onChange={(e) => setTlForm({ ...tlForm, wardId: e.target.value })} className="border border-slate-200 rounded-lg px-2.5 py-2 bg-white">
                      {WARDS.map((w) => (
                        <option key={w.id} value={w.id}>Ward {w.number} · {w.name}</option>
                      ))}
                    </select>
                    <input value={tlForm.ownerName} onChange={(e) => setTlForm({ ...tlForm, ownerName: e.target.value })} placeholder="Owner Name" className="border border-slate-200 rounded-lg px-2.5 py-2" />
                    <input value={tlForm.ownerPhone} onChange={(e) => setTlForm({ ...tlForm, ownerPhone: e.target.value })} placeholder="Mobile" className="border border-slate-200 rounded-lg px-2.5 py-2" />
                    <input value={tlForm.gmcPid} onChange={(e) => setTlForm({ ...tlForm, gmcPid: e.target.value })} placeholder="GMC-PID" className="border border-slate-200 rounded-lg px-2.5 py-2 font-mono" />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                    <label className="inline-flex items-center gap-2 text-slate-700 font-medium cursor-pointer">
                      <input type="checkbox" checked={tlForm.docAttached} onChange={(e) => setTlForm({ ...tlForm, docAttached: e.target.checked })} />
                      Premises proof uploaded &amp; Fee paid (Mock)
                    </label>
                    <div className="flex gap-2">
                      <button type="button" onClick={() => setShowTlModal(false)} className="px-3.5 py-2 rounded-lg border border-slate-300 text-slate-700 font-semibold cursor-pointer">Cancel</button>
                      <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold cursor-pointer">
                        <Plus className="w-3.5 h-3.5" /> Submit Trade Licence Application
                      </button>
                    </div>
                  </div>
                  {tlError && <div className="text-rose-600 font-semibold">{tlError}</div>}
                </form>
              </FormModal>
            </div>
          )}

          {/* Expired & Unlicensed Summary Dashboard + Filter */}
          <div className="bg-white rounded-xl border border-slate-200 p-3.5 shadow-sm flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              {([
                ['ALL', `All (${tradeLicences.length})`, 'bg-slate-900 text-white'],
                ['Valid', `Valid (${tlStats.valid})`, 'bg-emerald-600 text-white'],
                ['Expired', `Expired (${tlStats.expired})`, 'bg-amber-600 text-white'],
                ['Suspended', `Suspended (${tlStats.suspended})`, 'bg-rose-600 text-white'],
                ['Not Found', `Unlicensed (${tlStats.unlicensed})`, 'bg-rose-700 text-white'],
                ['Pending Inspection', `Pending (${tlStats.pending})`, 'bg-indigo-600 text-white'],
              ] as const).map(([key, label, activeCls]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setTlStatusFilter(key)}
                  className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer ${
                    tlStatusFilter === key ? activeCls : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
            <div className="overflow-x-auto max-h-[480px]">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 sticky top-0">
                  <tr>
                    <th className="py-2.5 px-3 font-semibold">TL No / GMC-PID</th>
                    <th className="py-2.5 px-3 font-semibold">Establishment &amp; Owner</th>
                    <th className="py-2.5 px-3 font-semibold">Category / Fee</th>
                    <th className="py-2.5 px-3 font-semibold">Status</th>
                    <th className="py-2.5 px-3 font-semibold">Stage Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {visibleTradeLicences.slice((tlPage - 1) * 8, tlPage * 8).map((t) => (
                    <tr key={t.tlNo} className="hover:bg-slate-50">
                      <td className="py-2.5 px-3">
                        <div className="font-mono font-bold text-indigo-700">{t.tlNo}</div>
                        <div className="font-mono text-[11px] text-slate-500">{t.gmcPid}</div>
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="font-semibold text-slate-900 flex items-center gap-1"><Store className="w-3.5 h-3.5 text-slate-400" /> {t.businessName}</div>
                        <div className="text-[11px] text-slate-500">{t.ownerName} · {getWardName(t.wardId)}</div>
                        <div className="text-[10px] font-mono text-slate-400 flex items-center gap-1 mt-0.5"><MapPin className="w-3 h-3 text-emerald-600" /> {t.gisLat.toFixed(4)}, {t.gisLng.toFixed(4)}</div>
                      </td>
                      <td className="py-2.5 px-3">
                        <div>{t.category}</div>
                        <div className="text-[11px] text-slate-500">{formatINR(t.annualFee)}/yr</div>
                      </td>
                      <td className="py-2.5 px-3">
                        <StatusBadge
                          label={`${t.status}${t.expiryDate !== '-' ? ` (${t.expiryDate})` : ''}`}
                          tone={t.status === 'Valid' ? 'emerald' : ['Pending Inspection', 'Inspected', 'Expired'].includes(t.status) ? 'amber' : 'rose'}
                        />
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="flex gap-1.5 flex-wrap">
                          {policy.canInspectTradeLicence && t.status === 'Pending Inspection' && (
                            <button onClick={() => recordTradeLicenceInspection(t.tlNo)} className="px-2.5 py-1 rounded bg-sky-600 text-white text-[11px] font-semibold cursor-pointer">
                              Record Inspection
                            </button>
                          )}
                          {policy.canApproveTradeLicence && (t.status === 'Inspected' || t.status === 'Pending Inspection') && (
                            <button onClick={() => approveOrRenewTradeLicence(t.tlNo, 'Valid')} className="px-2.5 py-1 rounded bg-emerald-600 text-white text-[11px] font-semibold cursor-pointer">
                              Approve &amp; Issue
                            </button>
                          )}
                          {(policy.canApplyTradeLicence || policy.canApproveTradeLicence) && t.status === 'Expired' && (
                            <button onClick={() => approveOrRenewTradeLicence(t.tlNo, 'Valid')} className="px-2.5 py-1 rounded bg-indigo-600 text-white text-[11px] font-semibold cursor-pointer">
                              Renew on Expiry
                            </button>
                          )}
                          {(policy.canApproveTradeLicence || policy.canEnforceAttachmentOrSealing) && t.status === 'Valid' && (
                            <button onClick={() => approveOrRenewTradeLicence(t.tlNo, 'Suspended')} className="px-2.5 py-1 rounded bg-rose-600 text-white text-[11px] font-semibold cursor-pointer">
                              Suspend / Seal
                            </button>
                          )}
                          {t.status === 'Valid' && (
                            <button onClick={() => navigate(`/verify/${t.tlNo}`)} className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-200 text-slate-700 text-[11px] cursor-pointer">
                              <QrCode className="w-3 h-3" /> QR
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <TablePagination totalItems={visibleTradeLicences.length} currentPage={tlPage} pageSize={8} onPageChange={setTlPage} />
          </div>
        </div>
      )}

      {tab === 'smart_penalty' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {policy.canIssueSmartPenalty && (
            <div className="lg:col-span-5 bg-slate-900 rounded-[2rem] p-3 shadow-xl border-4 border-slate-800">
              <div className="bg-white rounded-[1.5rem] overflow-hidden">
                <div className="bg-rose-700 text-white px-4 py-3 flex items-center justify-between">
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-rose-200">If No Valid Licence · Mobile Inspector</div>
                    <div className="text-sm font-bold flex items-center gap-1.5"><Smartphone className="w-4 h-4" /> Smart Penalty Case</div>
                  </div>
                  <span className="text-[10px] bg-rose-800 px-2 py-0.5 rounded-full">{persona?.name.split(' ')[0]}</span>
                </div>

                <form onSubmit={handleIssuePenalty} className="p-4 space-y-3 text-xs max-h-[620px] overflow-y-auto">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">1. Search Shop (TL No, Name, Owner, Mobile, QR)</label>
                    <div className="relative mb-2">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
                      <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search shop or TL..." className="w-full pl-8 pr-2 py-1.5 border border-slate-200 rounded-lg text-xs" />
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {filteredTL.slice(0, 6).map((t) => (
                        <button
                          type="button"
                          key={t.tlNo}
                          onClick={() => handleSelectEst(t)}
                          className={`px-2 py-1 rounded border text-[11px] font-medium cursor-pointer ${
                            selectedEst.tlNo === t.tlNo ? 'bg-slate-900 text-white border-slate-900' : 'bg-slate-50 text-slate-700 border-slate-200'
                          }`}
                        >
                          {t.businessName.split(' ')[0]} ({t.status})
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900">{selectedEst.businessName}</span>
                      <StatusBadge label={selectedEst.status} tone={selectedEst.status === 'Valid' ? 'emerald' : selectedEst.status === 'Expired' ? 'amber' : 'rose'} />
                    </div>
                    <div className="text-[11px] text-slate-500 font-mono">{selectedEst.tlNo} · {selectedEst.gmcPid}</div>
                  </div>

                  <div className="p-3 rounded-xl border border-slate-200 space-y-2">
                    <div className="flex items-center justify-between font-bold text-slate-800">
                      <span>2. Capture Proof (GPS + Watermarked Photo)</span>
                      <button type="button" onClick={() => setPhotoCaptured(true)} className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 text-[11px] cursor-pointer">
                        <Camera className="w-3 h-3" /> Capture
                      </button>
                    </div>
                    {photoCaptured && (
                      <div className="rounded-lg bg-slate-800 text-white p-2.5 text-[10px] font-mono space-y-0.5">
                        <div className="flex justify-between text-emerald-400">
                          <span className="flex items-center gap-1"><MapPin className="w-3 h-3" /> {gpsCoords}</span>
                          <span>WATERMARKED</span>
                        </div>
                        <div className="text-slate-300">TS: {new Date().toLocaleString()} · Inspector: {persona?.name}</div>
                      </div>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <div className="font-bold text-slate-700">3. Matrix Penalty &amp; Officer Confirm</div>
                    <div className="p-2 rounded bg-amber-50 border border-amber-200 text-[11px] text-amber-900">{matrixCalc.label}</div>
                    <div className="grid grid-cols-2 gap-2">
                      <div><span className="text-[10px] text-slate-500">System Calc</span><div className="font-bold">{formatINR(matrixCalc.amount)}</div></div>
                      <div><span className="text-[10px] text-slate-500">Confirmed (₹)</span><input type="number" value={approvedPenalty} onChange={(e) => setApprovedPenalty(Number(e.target.value))} className="w-full border border-slate-200 rounded px-2 py-1 font-bold text-rose-700" /></div>
                    </div>
                  </div>

                  <select value={ownerAck} onChange={(e) => setOwnerAck(e.target.value as PenaltyCase['ownerAckStatus'])} className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white text-xs">
                    <option value="Digital Signature">Owner Digital Signature Captured</option>
                    <option value="Refused (Photo Evidence)">Owner Refused (Photo Evidence Logged)</option>
                  </select>
                  <textarea rows={2} value={remarks} onChange={(e) => setRemarks(e.target.value)} className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs" />
                  <button type="submit" disabled={approvedPenalty <= 0} className="w-full py-2 rounded-xl bg-rose-700 hover:bg-rose-800 disabled:opacity-40 text-white font-bold text-xs cursor-pointer">
                    Issue Penalty Notice (e-Signed)
                  </button>
                </form>
              </div>
            </div>
          )}

          <div className={`${policy.canIssueSmartPenalty ? 'lg:col-span-7' : 'lg:col-span-12'} space-y-3`}>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
              <div className="bg-white rounded-xl border border-slate-200 p-3 shadow-sm">
                <div className="text-[10px] text-slate-500 uppercase font-semibold">Issued ({penaltyStats.total})</div>
                <div className="text-base font-bold text-slate-900">{formatINR(penaltyStats.totalAmt)}</div>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 p-3 shadow-sm">
                <div className="text-[10px] text-slate-500 uppercase font-semibold">Collected</div>
                <div className="text-base font-bold text-emerald-700">{formatINR(penaltyStats.collectedAmt)}</div>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 p-3 shadow-sm">
                <div className="text-[10px] text-slate-500 uppercase font-semibold">Pending Recovery</div>
                <div className="text-base font-bold text-rose-700">{formatINR(penaltyStats.pendingAmt)}</div>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 p-3 shadow-sm">
                <div className="text-[10px] text-slate-500 uppercase font-semibold">Escalated</div>
                <div className="text-base font-bold text-purple-700">{penaltyStats.escalatedCount} cases</div>
              </div>
            </div>
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
              <span>Unpaid penalty notices support reminders (System) and escalation to Enforcement Wing for sealing/recovery.</span>
            </div>
            {visiblePenalties.map((p) => (
              <div key={p.penaltyRefNo} className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono font-bold text-rose-700">{p.penaltyRefNo}</span>
                    <StatusBadge label={p.paymentStatus} tone={p.paymentStatus === 'Paid' ? 'emerald' : 'rose'} />
                    {p.reminderCount ? <StatusBadge label={`${p.reminderCount} Reminder(s)`} tone="amber" /> : null}
                    {p.escalatedToEnforcement && <StatusBadge label="Escalated: Enforcement Wing" tone="purple" />}
                  </div>
                  <span className="text-base font-bold text-slate-900">{formatINR(p.approvedPenalty)}</span>
                </div>
                <div className="font-bold text-slate-900 text-sm">{p.establishmentName} ({p.ownerName} · {getWardName(p.wardId)})</div>
                <div className="text-slate-600">{p.violationLabel} — {p.remarks}</div>
                {p.enforcementAction && <div className="text-rose-700 font-semibold">{p.enforcementAction}</div>}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px]">
                  <span className="text-slate-500">GPS: {p.gpsCoords} · e-Sign: <span className="font-mono text-emerald-700">{p.eSignedNoticeRef}</span></span>
                  <div className="flex gap-1.5 flex-wrap items-center">
                    {p.paymentStatus === 'Unpaid' && policy.canPayDues && (
                      <>
                        <UpiQrPaymentBox amount={p.approvedPenalty} reference={p.penaltyRefNo} label="Penalty UPI QR" compact />
                        <button onClick={() => payPenalty(p.penaltyRefNo)} className="px-3 py-1 rounded-lg bg-emerald-600 text-white font-semibold cursor-pointer">
                          Pay Penalty (Business)
                        </button>
                      </>
                    )}
                    {p.paymentStatus === 'Unpaid' && policy.canIssueSmartPenalty && (
                      <>
                        <button onClick={() => remindOrEscalatePenalty(p.penaltyRefNo, 'remind')} className="px-2.5 py-1 rounded-lg border border-amber-300 bg-amber-50 text-amber-800 font-semibold cursor-pointer">
                          Send Reminder
                        </button>
                        {!p.escalatedToEnforcement && (
                          <button onClick={() => remindOrEscalatePenalty(p.penaltyRefNo, 'escalate')} className="px-2.5 py-1 rounded-lg bg-purple-700 text-white font-semibold cursor-pointer">
                            Escalate to Enforcement
                          </button>
                        )}
                      </>
                    )}
                    {p.paymentStatus === 'Unpaid' && policy.canEnforceAttachmentOrSealing && !p.enforcementAction && (
                      <button onClick={() => remindOrEscalatePenalty(p.penaltyRefNo, 'seal')} className="px-2.5 py-1 rounded-lg bg-rose-700 text-white font-semibold cursor-pointer">
                        Execute Sealing (Enforcement)
                      </button>
                    )}
                    {p.paymentStatus === 'Paid' && (
                      <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold"><CheckCircle2 className="w-3.5 h-3.5" /> Paid</span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
          {visibleHoardings.length > 0 && (
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
              <TablePagination totalItems={visibleHoardings.length} currentPage={hoardPage} pageSize={6} onPageChange={setHoardPage} />
            </div>
          )}
        </div>
      )}

      {tab === 'hoardings' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-end gap-2">
            {policy.canApplyHoarding && (
              <>
                <button type="button" onClick={() => setShowHoardingModal(true)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer">
                  <Plus className="w-4 h-4" /> Apply Hoarding Licence
                </button>
                <FormModal open={showHoardingModal} onClose={() => setShowHoardingModal(false)} title="Apply Hoarding / Advertisement Licence" subtitle="Submits for Revenue Inspector site check & Hoarding Cell approval." maxWidth="2xl">
                  <div className="space-y-3 text-xs">
                    <div className="grid grid-cols-2 gap-2.5">
                      <div><label className="block font-semibold text-slate-700 mb-1">Agency Name</label><input value={hAgency} onChange={(e) => setHAgency(e.target.value)} className="w-full border border-slate-200 rounded-lg px-2.5 py-2" /></div>
                      <div><label className="block font-semibold text-slate-700 mb-1">Ward</label><select value={hWard} onChange={(e) => setHWard(e.target.value)} className="w-full border border-slate-200 rounded-lg px-2.5 py-2 bg-white">{WARDS.map((w) => (<option key={w.id} value={w.id}>W{w.number} · {w.name}</option>))}</select></div>
                      <div className="col-span-2"><label className="block font-semibold text-slate-700 mb-1">Site Location</label><input value={hLoc} onChange={(e) => setHLoc(e.target.value)} className="w-full border border-slate-200 rounded-lg px-2.5 py-2" /></div>
                      <div><label className="block font-semibold text-slate-700 mb-1">Structure Type</label><select value={hType} onChange={(e) => setHType(e.target.value as HoardingLicence['type'])} className="w-full border border-slate-200 rounded-lg px-2.5 py-2 bg-white"><option value="Unipole">Unipole</option><option value="Digital LED">Digital LED</option><option value="Gantry">Gantry</option><option value="Rooftop">Rooftop</option></select></div>
                      <div><label className="block font-semibold text-slate-700 mb-1">Size (sq ft)</label><input type="number" value={hSize} onChange={(e) => setHSize(Number(e.target.value))} className="w-full border border-slate-200 rounded-lg px-2.5 py-2" /></div>
                    </div>
                    <div className="flex justify-end gap-2 pt-1">
                      <button type="button" onClick={() => setShowHoardingModal(false)} className="px-3.5 py-2 rounded-lg border border-slate-300 text-slate-700 font-semibold cursor-pointer">Cancel</button>
                      <button onClick={() => { if (!hAgency.trim() || !hLoc.trim()) return; applyHoarding({ agencyName: hAgency, location: hLoc, wardId: hWard, sizeSqFt: hSize, type: hType }); setShowHoardingModal(false); }} className="px-4 py-2 rounded-lg bg-indigo-600 text-white font-semibold cursor-pointer">Submit Hoarding Application</button>
                    </div>
                  </div>
                </FormModal>
              </>
            )}

            {policy.canDetectUnauthorisedHoarding && (
              <>
                <button type="button" onClick={() => setShowUnauthModal(true)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer">
                  <ShieldAlert className="w-4 h-4" /> Flag Unauthorised Hoarding
                </button>
                <FormModal open={showUnauthModal} onClose={() => setShowUnauthModal(false)} title="Flag Unauthorised Hoarding (GIS Cell / RI)" subtitle="Creates an enforcement case awaiting Hoarding Cell notice." maxWidth="md">
                  <div className="space-y-3 text-xs">
                    <div><label className="block font-semibold text-slate-700 mb-1">Unauthorised Location</label><input value={unauthLoc} onChange={(e) => setUnauthLoc(e.target.value)} className="w-full border border-slate-200 rounded-lg px-2.5 py-2" /></div>
                    <div><label className="block font-semibold text-slate-700 mb-1">Ward</label><select value={hWard} onChange={(e) => setHWard(e.target.value)} className="w-full border border-slate-200 rounded-lg px-2.5 py-2 bg-white">{WARDS.map((w) => (<option key={w.id} value={w.id}>W{w.number} · {w.name}</option>))}</select></div>
                    <div className="flex justify-end gap-2 pt-1">
                      <button type="button" onClick={() => setShowUnauthModal(false)} className="px-3.5 py-2 rounded-lg border border-slate-300 text-slate-700 font-semibold cursor-pointer">Cancel</button>
                      <button onClick={() => { if (!unauthLoc.trim()) return; detectUnauthorisedHoarding(unauthLoc, hWard, 250); setShowUnauthModal(false); }} className="px-4 py-2 rounded-lg bg-rose-600 text-white font-semibold cursor-pointer">Flag Unauthorised</button>
                    </div>
                  </div>
                </FormModal>
              </>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {visibleHoardings.slice((hoardPage - 1) * 6, hoardPage * 6).map((h) => (
              <div key={h.gmcHid} className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-3 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-mono font-bold text-indigo-700">{h.gmcHid}</div>
                    <div className="font-bold text-slate-900 text-sm mt-0.5 flex items-center gap-1"><Tv className="w-3.5 h-3.5 text-indigo-500" /> {h.agencyName}</div>
                  </div>
                  <StatusBadge
                    label={h.status}
                    tone={h.status === 'Active' ? 'emerald' : ['Pending Site Check', 'Site Verified', 'Fee Paid', 'Expired'].includes(h.status) ? 'amber' : 'rose'}
                  />
                </div>
                <div className="text-slate-600">{h.location} ({getWardName(h.wardId)})</div>
                <div className="flex items-center justify-between">
                  <div>
                    <div>{h.type} · {h.sizeSqFt} sq ft</div>
                    <div className="font-bold text-slate-900">Fee: {formatINR(h.annualFee)}/yr</div>
                    {h.lastInspectedAt && <div className="text-[10px] text-emerald-700">Last Inspected: {h.lastInspectedAt}</div>}
                  </div>
                  <QrCodeSvg value={h.qrCode} size={64} />
                </div>

                <div className="flex flex-wrap gap-1.5 pt-1">
                  {h.status === 'Pending Site Check' && (policy.canVerifyHoardingSite || policy.canManageHoarding) && (
                    <button onClick={() => advanceHoardingStage(h.gmcHid, 'Site Verified', 'RI verified hoarding site & GIS pin')} className="px-2.5 py-1 rounded bg-sky-600 text-white font-semibold cursor-pointer">
                      Verify Site (RI)
                    </button>
                  )}
                  {h.status === 'Site Verified' && (policy.canApplyHoarding || policy.canManageHoarding) && (
                    <div className="flex flex-wrap items-center gap-2">
                      <UpiQrPaymentBox amount={h.annualFee} reference={h.gmcHid} label="Hoarding Fee UPI QR" compact />
                      <button
                        onClick={() => {
                          payTaxOrFee({ gmcPid: 'GMC-NRZ-W01-0001', amount: h.annualFee, gateway: 'UPI', head: 'Hoarding Licence', payerName: h.agencyName });
                          advanceHoardingStage(h.gmcHid, 'Fee Paid', 'Agency paid hoarding fee');
                        }}
                        className="px-2.5 py-1 rounded bg-emerald-600 text-white font-semibold cursor-pointer"
                      >
                        Pay Fee ({formatINR(h.annualFee)})
                      </button>
                    </div>
                  )}
                  {h.status === 'Fee Paid' && policy.canManageHoarding && (
                    <button onClick={() => advanceHoardingStage(h.gmcHid, 'Active', 'Approved by Hoarding Cell; GMC-HID & QR issued')} className="px-2.5 py-1 rounded bg-indigo-600 text-white font-semibold cursor-pointer">
                      Approve &amp; Issue QR (Hoarding Cell)
                    </button>
                  )}
                  {h.status === 'Active' && (policy.canVerifyHoardingSite || policy.canManageHoarding) && (
                    <button onClick={() => advanceHoardingStage(h.gmcHid, 'Active', 'Periodic field inspection logged')} className="px-2 py-1 rounded border border-slate-300 text-slate-700 font-semibold cursor-pointer">
                      Inspect (RI)
                    </button>
                  )}
                  {(h.status === 'Active' || h.status === 'Expired') && policy.canApplyHoarding && (
                    <>
                      <button onClick={() => advanceHoardingStage(h.gmcHid, 'Active', 'Renewed by agency')} className="px-2 py-1 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 font-semibold cursor-pointer">
                        Renew
                      </button>
                      <button onClick={() => advanceHoardingStage(h.gmcHid, 'Active', 'Transferred agency ownership', `${h.agencyName} (Transferred)`)} className="px-2 py-1 rounded bg-slate-100 text-slate-700 font-semibold cursor-pointer">
                        Transfer
                      </button>
                      <button onClick={() => advanceHoardingStage(h.gmcHid, 'Cancelled', 'Cancelled by agency')} className="px-2 py-1 rounded bg-rose-50 text-rose-700 font-semibold cursor-pointer">
                        Cancel
                      </button>
                    </>
                  )}
                  {h.status === 'Unauthorised Flagged' && policy.canManageHoarding && (
                    <button onClick={() => advanceHoardingStage(h.gmcHid, 'Notice Issued', 'Hoarding Cell issued unauthorised notice')} className="w-full py-1.5 rounded bg-amber-600 text-white font-semibold cursor-pointer">
                      Issue Notice (Hoarding Cell)
                    </button>
                  )}
                  {h.status === 'Notice Issued' && policy.canApplyHoarding && (
                    <button
                      onClick={() => {
                        payTaxOrFee({ gmcPid: 'GMC-NRZ-W01-0001', amount: 15000, gateway: 'UPI', head: 'Hoarding Licence', payerName: h.agencyName });
                        advanceHoardingStage(h.gmcHid, 'Active', 'Owner paid penalty & regularised');
                      }}
                      className="w-full py-1.5 rounded bg-emerald-600 text-white font-semibold cursor-pointer"
                    >
                      Pay Penalty / Regularise
                    </button>
                  )}
                  {(h.status === 'Unauthorised Flagged' || h.status === 'Notice Issued') && policy.canEnforceAttachmentOrSealing && (
                    <button onClick={() => advanceHoardingStage(h.gmcHid, 'Removed', 'Removed by Enforcement Wing')} className="w-full py-1.5 rounded bg-rose-700 text-white font-semibold cursor-pointer">
                      Remove Hoarding (Enforcement Wing)
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
          {visibleHoardings.length > 0 && (
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
              <TablePagination totalItems={visibleHoardings.length} currentPage={hoardPage} pageSize={6} onPageChange={setHoardPage} />
            </div>
          )}
        </div>
      )}
    </div>
  );
};
