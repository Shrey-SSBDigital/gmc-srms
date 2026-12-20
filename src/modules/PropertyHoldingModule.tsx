import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Bot,
  Building,
  CheckCircle2,
  FileCheck2,
  GitMerge,
  History,
  MapPin,
  Plus,
  QrCode,
  RotateCcw,
  Search,
  ShieldAlert,
  X,
} from 'lucide-react';
import { useSrms } from '../context/SrmsContext';
import { WARDS, ZONES } from '../data/seedData';
import { calculateArvAndTax, maskEmail, maskPhone } from '../adapters/externalAdapters';
import { getRolePolicy } from '../engine/rbac';
import { canRoleActOnStage, computeSlaStatus, getAvailableTransitions, getStageMeta } from '../engine/workflowEngine';
import { Property } from '../types/srms';
import { DemoValueBadge, QrCodeSvg, SectionHeader, StatusBadge, formatINR, getWardName, getZoneName } from '../components/SharedUi';
import { FormModal } from '../components/FormModal';
import { LeafletGisMap } from '../components/LeafletGisMap';
import { TablePagination } from '../components/TablePagination';

export const PropertyHoldingModule: React.FC<{ fixedTab?: 'registry' | 'holding_apps' }> = ({ fixedTab }) => {
  const navigate = useNavigate();
  const {
    persona,
    scopedProperties,
    holdingApps,
    workflows,
    masterData,
    submitHoldingApplication,
    transitionHoldingApp,
    rollbackHoldingApp,
    verifyDocumentItem,
    reuploadDocumentItem,
    mergeDuplicateProperty,
    addSubPropertyUnit,
    payTaxOrFee,
  } = useSrms();

  const [tab, setTab] = useState<'registry' | 'holding_apps'>(fixedTab ?? 'registry');
  useEffect(() => {
    if (fixedTab) setTab(fixedTab);
  }, [fixedTab]);
  const [search, setSearch] = useState('');
  const [zoneFilter, setZoneFilter] = useState('ALL');
  const [wardFilter, setWardFilter] = useState('ALL');
  const [onlyDuplicates, setOnlyDuplicates] = useState(false);
  const [propPage, setPropPage] = useState(1);
  const PROP_PAGE_SIZE = 8;
  const [selectedPropState, setSelectedProp] = useState<Property | null>(scopedProperties[0] ?? null);
  const selectedProp = selectedPropState
    ? scopedProperties.find((p) => p.gmcPid === selectedPropState.gmcPid) ?? selectedPropState
    : null;
  const [showQrModal, setShowQrModal] = useState<Property | null>(null);
  const [showNewForm, setShowNewForm] = useState(false);
  const [showAddFlat, setShowAddFlat] = useState(false);
  const [flatForm, setFlatForm] = useState({ unitLabel: 'Flat 3B', floor: '3rd Floor', usage: 'residential' as Property['usageType'], areaSqFt: 950, ownerName: 'Priya Das' });
  const [remarksMap, setRemarksMap] = useState<Record<string, string>>({});

  const isSelfScope = persona?.scope === 'self';
  const visibleHoldingApps = useMemo(() => {
    if (!isSelfScope) return holdingApps;
    const myName = (persona?.name ?? '').toLowerCase();
    return holdingApps.filter((a) => a.applicantName.toLowerCase().includes(myName));
  }, [holdingApps, isSelfScope, persona?.name]);

  const [form, setForm] = useState({
    applicantName: 'Vikram Talukdar',
    applicantPhone: '+91 98640 11185',
    wardId: 'W-04',
    roadCategory: 'A' as Property['roadCategory'],
    address: 'Plot 25, Narakasur Road A, Guwahati',
    usageType: 'residential' as Property['usageType'],
    constructionType: 'RCC' as Property['constructionType'],
    builtUpAreaSqFt: 1600,
    floors: 2,
    buildingAgeYears: 4,
    existingGmcPid: 'GMC-EVZ-W04-0016',
    occupancy: 'Self-occupied' as 'Self-occupied' | 'Rented' | 'Mixed',
  });
  const [uploadedDocNames, setUploadedDocNames] = useState<string[]>([]);

  const arvMaster = masterData.find((m) => m.category === 'ARV_RATES' && m.status === 'APPROVED');
  const liveEstimate = useMemo(() => calculateArvAndTax(form, arvMaster), [form, arvMaster]);
  const canViewPii = persona?.canViewPii ?? false;
  const policy = getRolePolicy(persona?.roleId);

  const filteredProperties = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopedProperties.filter((p) => {
      if (zoneFilter !== 'ALL' && p.zoneId !== zoneFilter) return false;
      if (wardFilter !== 'ALL' && p.wardId !== wardFilter) return false;
      if (onlyDuplicates && !p.duplicateFlag) return false;
      if (!q) return true;
      const qrToken = q.includes('|') ? q.split('|')[1] ?? q : q;
      return (
        p.gmcPid.toLowerCase().includes(qrToken) ||
        (p.holdingNo ?? '').toLowerCase().includes(qrToken) ||
        (p.legacyHoldingNo ?? '').toLowerCase().includes(qrToken) ||
        p.ownerName.toLowerCase().includes(q) ||
        p.ownerPhone.toLowerCase().includes(q) ||
        p.locality.toLowerCase().includes(q) ||
        (p.subProperties ?? []).some((sp) => sp.gmcPid.toLowerCase().includes(qrToken) || sp.ownerName.toLowerCase().includes(q))
      );
    });
  }, [scopedProperties, search, zoneFilter, wardFilter, onlyDuplicates]);

  const handleSubmitHolding = (e: React.FormEvent) => {
    e.preventDefault();
    submitHoldingApplication({ ...form, uploadedDocNames });
    setUploadedDocNames([]);
    setShowNewForm(false);
    setTab('holding_apps');
  };

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Property Master (GMC-PID) & Holding Number (W1)"
        subtitle="300 GIS-linked properties with parent/flat sub-units, effective-dated ownership history, duplicate merge review & W1 Holding workflow."
        sowRef="W1 & W10 · Property Master"
        right={
          <div className="flex items-center gap-2 flex-wrap">
            <DemoValueBadge label="ARV Formula: Demo values" />
            {policy.canUseOfficialAi && (
              <button
                type="button"
                onClick={() =>
                  navigate(
                    `/official-ai?q=${encodeURIComponent('Scrutinise pending holding applications and check ARV eligibility rules in my scope')}&purpose=${encodeURIComponent('Case Scrutiny')}`
                  )
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-50 border border-indigo-200 text-indigo-700 hover:bg-indigo-100 cursor-pointer"
              >
                <Bot className="w-3.5 h-3.5" /> Ask Official AI
              </button>
            )}
            {policy.canApplyHolding && (
              <button
                onClick={() => {
                  setTab('holding_apps');
                  setShowNewForm(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Apply Holding No (W1)
              </button>
            )}
          </div>
        }
      />

      <div className={fixedTab ? 'hidden' : 'flex items-center gap-2 border-b border-slate-200 pb-2'}>
        <button
          onClick={() => setTab('registry')}
          className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
            tab === 'registry' ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 border border-slate-200'
          }`}
        >
          Property Master ({scopedProperties.length} in scope)
        </button>
        <button
          onClick={() => setTab('holding_apps')}
          className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
            tab === 'holding_apps' ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 border border-slate-200'
          }`}
        >
          W1 Holding Applications ({visibleHoldingApps.length})
        </button>
      </div>

      {tab === 'registry' && (
        <div className="space-y-4">
          <div className="bg-white p-3.5 rounded-xl border border-slate-200 flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search GMC-PID, Holding No, Owner, Mobile, Locality or paste QR string..."
                className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg"
              />
            </div>
            <select value={zoneFilter} onChange={(e) => setZoneFilter(e.target.value)} className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white">
              <option value="ALL">All Zones (4)</option>
              {ZONES.map((z) => (
                <option key={z.id} value={z.id}>{z.name}</option>
              ))}
            </select>
            <select value={wardFilter} onChange={(e) => setWardFilter(e.target.value)} className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white">
              <option value="ALL">All Wards (12)</option>
              {WARDS.map((w) => (
                <option key={w.id} value={w.id}>Ward {w.number} · {w.name}</option>
              ))}
            </select>
            <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 cursor-pointer">
              <input type="checkbox" checked={onlyDuplicates} onChange={(e) => setOnlyDuplicates(e.target.checked)} />
              Duplicate Review Only
            </label>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
              <div className="overflow-x-auto max-h-[540px]">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 sticky top-0">
                    <tr>
                      <th className="py-2.5 px-3 font-semibold">GMC-PID / Legacy</th>
                      <th className="py-2.5 px-3 font-semibold">Owner &amp; Ward</th>
                      <th className="py-2.5 px-3 font-semibold">ARV Inputs</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Due</th>
                      <th className="py-2.5 px-3 font-semibold">QR</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredProperties.slice((propPage - 1) * PROP_PAGE_SIZE, propPage * PROP_PAGE_SIZE).map((p) => (
                      <tr
                        key={p.gmcPid}
                        onClick={() => setSelectedProp(p)}
                        className={`hover:bg-indigo-50/40 cursor-pointer ${selectedProp?.gmcPid === p.gmcPid ? 'bg-indigo-50/70' : ''}`}
                      >
                        <td className="py-2.5 px-3">
                          <div className="font-mono font-semibold text-indigo-700">{p.gmcPid}</div>
                          <div className="text-[11px] text-slate-500">
                            {p.holdingNo ?? <span className="text-amber-600 font-medium">Pending</span>} · {p.legacyHoldingNo}
                          </div>
                          {p.duplicateFlag && (
                            <span className="inline-flex items-center gap-1 text-[10px] text-rose-700 font-semibold">
                              <AlertCircle className="w-3 h-3" /> Duplicate Flagged
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="font-semibold text-slate-800">{p.ownerName}</div>
                          <div className="text-[11px] text-slate-500">
                            {getWardName(p.wardId)} · {maskPhone(p.ownerPhone, canViewPii)}
                          </div>
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="capitalize">
                            {p.usageType} {p.subProperties ? `(${p.subProperties.length} flats)` : ''}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {p.builtUpAreaSqFt} sq ft · Rd {p.roadCategory} · {p.constructionType}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <div className={`font-semibold ${p.currentDue > 0 ? 'text-rose-700' : 'text-emerald-700'}`}>
                            {formatINR(p.currentDue)}
                          </div>
                        </td>
                        <td className="py-2.5 px-3">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setShowQrModal(p);
                            }}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-medium cursor-pointer"
                          >
                            <QrCode className="w-3 h-3" /> Slip
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <TablePagination
                totalItems={filteredProperties.length}
                currentPage={propPage}
                pageSize={PROP_PAGE_SIZE}
                onPageChange={setPropPage}
              />
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-4">
              {selectedProp ? (
                <>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-[11px] font-mono font-bold text-indigo-700">{selectedProp.gmcPid}</div>
                      <h3 className="font-bold text-slate-900">{selectedProp.ownerName}</h3>
                      <p className="text-xs text-slate-500">
                        {selectedProp.address} · {maskEmail(selectedProp.ownerEmail, canViewPii)}
                      </p>
                    </div>
                    <StatusBadge
                      label={selectedProp.status}
                      tone={selectedProp.status === 'Verified' ? 'emerald' : selectedProp.status === 'Disputed' ? 'rose' : 'amber'}
                    />
                  </div>

                  {selectedProp.duplicateFlag && selectedProp.duplicateCandidatePid && (
                    <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs space-y-2">
                      <div className="font-semibold text-rose-800 flex items-center gap-1.5">
                        <GitMerge className="w-4 h-4" /> De-duplication &amp; Merge Review
                      </div>
                      <p className="text-rose-700">
                        Legacy {selectedProp.legacyHoldingNo} overlaps GIS parcel{' '}
                        <span className="font-mono font-bold">{selectedProp.duplicateCandidatePid}</span>.
                      </p>
                      {policy.canMergeDuplicates ? (
                        <button
                          onClick={() => mergeDuplicateProperty(selectedProp.gmcPid, selectedProp.duplicateCandidatePid!)}
                          className="px-2.5 py-1 rounded bg-rose-700 text-white font-medium hover:bg-rose-800 cursor-pointer"
                        >
                          Approve Merge (Assessment Officer)
                        </button>
                      ) : (
                        <StatusBadge label="Merge restricted to Assessment Officer" tone="rose" />
                      )}
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                      <div className="text-[10px] text-slate-500 uppercase">Holding / Legacy</div>
                      <div className="font-semibold font-mono">{selectedProp.holdingNo ?? 'Pending'}</div>
                      <div className="text-[10px] text-slate-400">{selectedProp.legacyHoldingNo}</div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                      <div className="text-[10px] text-slate-500 uppercase">Zone / Ward</div>
                      <div className="font-semibold truncate">{getZoneName(selectedProp.zoneId).split(' ')[0]}</div>
                      <div className="text-[10px] text-slate-500">{getWardName(selectedProp.wardId)}</div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                      <div className="text-[10px] text-slate-500 uppercase">ARV / Tax (12%)</div>
                      <div className="font-semibold">{formatINR(selectedProp.annualArv)} / {formatINR(selectedProp.annualTax)}</div>
                      <div className="text-[10px] text-slate-500">+ ₹600 SWM</div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                      <div className="text-[10px] text-slate-500 uppercase">GIS Coords</div>
                      <div className="font-mono text-[11px]">{selectedProp.gisLat}, {selectedProp.gisLng}</div>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-emerald-600" /> Parcel GIS Location (Leaflet · Google Maps)
                    </div>
                    <LeafletGisMap
                      markers={[
                        {
                          id: selectedProp.gmcPid,
                          lat: selectedProp.gisLat,
                          lng: selectedProp.gisLng,
                          title: selectedProp.gmcPid,
                          subtitle: `${selectedProp.ownerName} · ${selectedProp.address}`,
                          tone: 'emerald',
                        },
                      ]}
                      center={[selectedProp.gisLat, selectedProp.gisLng]}
                      zoom={16}
                      focusedId={selectedProp.gmcPid}
                      heightClass="h-44"
                    />
                  </div>

                  {/* Effective-dated Ownership History (Never overwritten!) */}
                  <div className="space-y-1.5">
                    <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <History className="w-3.5 h-3.5 text-indigo-600" /> Effective-Dated Ownership History
                    </div>
                    {selectedProp.ownerHistory.map((oh, idx) => (
                      <div key={idx} className="p-2 rounded bg-slate-50 border border-slate-200 text-[11px] flex justify-between">
                        <div>
                          <span className="font-semibold text-slate-800">{oh.ownerName}</span>
                          {oh.mutationRef && <span className="ml-1 font-mono text-indigo-600">({oh.mutationRef})</span>}
                        </div>
                        <span className="text-slate-500 font-mono">
                          {oh.effectiveFrom} → {oh.effectiveTo ?? 'Present'}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                        <Building className="w-3.5 h-3.5 text-indigo-600" /> Parent &amp; Flat Sub-Units ({selectedProp.subProperties?.length ?? 0})
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowAddFlat((v) => !v)}
                        className="text-[11px] font-semibold text-indigo-600 hover:underline cursor-pointer"
                      >
                        {showAddFlat ? 'Cancel' : '+ Add Flat / Sub-Holding'}
                      </button>
                    </div>

                    <FormModal
                      open={showAddFlat}
                      onClose={() => setShowAddFlat(false)}
                      title={`Register Flat / Sub-Holding (${selectedProp.gmcPid})`}
                      subtitle="Creates a permanent child GMC-PID and auto-calculates annual tax."
                      maxWidth="xl"
                    >
                      <div className="space-y-3 text-xs">
                        <div className="grid grid-cols-2 gap-2.5">
                          <div><label className="block font-semibold text-slate-700 mb-1">Unit Label</label><input value={flatForm.unitLabel} onChange={(e) => setFlatForm({ ...flatForm, unitLabel: e.target.value })} placeholder="Unit (e.g. Flat 3B)" className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white" /></div>
                          <div><label className="block font-semibold text-slate-700 mb-1">Floor</label><input value={flatForm.floor} onChange={(e) => setFlatForm({ ...flatForm, floor: e.target.value })} placeholder="Floor" className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white" /></div>
                          <div><label className="block font-semibold text-slate-700 mb-1">Area (sq ft)</label><input type="number" value={flatForm.areaSqFt} onChange={(e) => setFlatForm({ ...flatForm, areaSqFt: Number(e.target.value) })} className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white" /></div>
                          <div><label className="block font-semibold text-slate-700 mb-1">Usage</label><select value={flatForm.usage} onChange={(e) => setFlatForm({ ...flatForm, usage: e.target.value as Property['usageType'] })} className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white"><option value="residential">Residential</option><option value="commercial">Commercial</option></select></div>
                        </div>
                        <div><label className="block font-semibold text-slate-700 mb-1">Flat Owner Name</label><input value={flatForm.ownerName} onChange={(e) => setFlatForm({ ...flatForm, ownerName: e.target.value })} placeholder="Flat owner name" className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white" /></div>
                        <div className="flex justify-end gap-2 pt-1">
                          <button type="button" onClick={() => setShowAddFlat(false)} className="px-3.5 py-2 rounded-lg border border-slate-300 text-slate-700 font-semibold cursor-pointer">Cancel</button>
                          <button
                            type="button"
                            onClick={() => {
                              if (!flatForm.unitLabel.trim()) return;
                              addSubPropertyUnit(selectedProp.gmcPid, flatForm);
                              setShowAddFlat(false);
                            }}
                            className="px-4 py-2 rounded-lg bg-indigo-600 text-white font-semibold cursor-pointer"
                          >
                            Register Sub-Holding &amp; Compute Tax
                          </button>
                        </div>
                      </div>
                    </FormModal>

                    {(selectedProp.subProperties ?? []).map((sp) => (
                      <div key={sp.id} className="p-2 rounded border border-slate-200 bg-slate-50 text-[11px] flex items-center justify-between gap-2">
                        <div>
                          <div className="font-semibold text-slate-800">{sp.unitLabel} ({sp.floor})</div>
                          <div className="text-slate-500 font-mono">{sp.gmcPid} · {sp.ownerName}</div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-semibold text-indigo-700">{formatINR(sp.annualTax)}/yr</span>
                          <button
                            type="button"
                            onClick={() =>
                              payTaxOrFee({
                                gmcPid: sp.gmcPid,
                                amount: sp.annualTax,
                                gateway: 'UPI',
                                head: 'Property Tax',
                                payerName: sp.ownerName,
                              })
                            }
                            className="px-2 py-0.5 rounded bg-emerald-600 text-white font-semibold cursor-pointer"
                          >
                            Pay
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex gap-2 pt-1">
                    <button onClick={() => navigate('/payments')} className="flex-1 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 cursor-pointer">
                      Pay / No-Dues
                    </button>
                    <button onClick={() => navigate('/mutation')} className="flex-1 py-1.5 rounded-lg border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer">
                      Mutation (W4)
                    </button>
                  </div>
                </>
              ) : null}
            </div>
          </div>
        </div>
      )}

      {tab === 'holding_apps' && (
        <div className="space-y-4">
          <FormModal
            open={showNewForm}
            onClose={() => setShowNewForm(false)}
            title="W1 · Apply for New Holding Number"
            subtitle="Pre-filled property declaration with live ARV self-assessment preview."
            maxWidth="4xl"
          >
            <form onSubmit={handleSubmitHolding} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Applicant Name</label>
                  <input required value={form.applicantName} onChange={(e) => setForm({ ...form, applicantName: e.target.value })} className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5" />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Mobile</label>
                  <input required value={form.applicantPhone} onChange={(e) => setForm({ ...form, applicantPhone: e.target.value })} className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5" />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Ward</label>
                  <select value={form.wardId} onChange={(e) => setForm({ ...form, wardId: e.target.value })} className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white">
                    {WARDS.map((w) => (
                      <option key={w.id} value={w.id}>Ward {w.number} · {w.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Road Category</label>
                  <select value={form.roadCategory} onChange={(e) => setForm({ ...form, roadCategory: e.target.value as 'A' | 'B' | 'C' })} className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white">
                    <option value="A">Category A (₹4/sq ft/mo)</option>
                    <option value="B">Category B (₹3/sq ft/mo)</option>
                    <option value="C">Category C (₹2/sq ft/mo)</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-medium text-slate-700 mb-1">Address</label>
                  <input required value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5" />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Usage Factor</label>
                  <select value={form.usageType} onChange={(e) => setForm({ ...form, usageType: e.target.value as Property['usageType'] })} className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white">
                    <option value="residential">Residential (1.0)</option>
                    <option value="commercial">Commercial (2.0)</option>
                    <option value="industrial">Industrial (1.5)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Construction Factor</label>
                  <select value={form.constructionType} onChange={(e) => setForm({ ...form, constructionType: e.target.value as Property['constructionType'] })} className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white">
                    <option value="RCC">RCC (1.0)</option>
                    <option value="semi-pucca">Semi-pucca (0.8)</option>
                    <option value="kutcha">Kutcha (0.6)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Built-up Area (sq ft)</label>
                  <input type="number" min={100} value={form.builtUpAreaSqFt} onChange={(e) => setForm({ ...form, builtUpAreaSqFt: Number(e.target.value) })} className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5" />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Age (Years)</label>
                  <input type="number" min={0} value={form.buildingAgeYears} onChange={(e) => setForm({ ...form, buildingAgeYears: Number(e.target.value) })} className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5" />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Floors</label>
                  <input type="number" min={1} value={form.floors} onChange={(e) => setForm({ ...form, floors: Number(e.target.value) })} className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5" />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Occupancy</label>
                  <select value={form.occupancy} onChange={(e) => setForm({ ...form, occupancy: e.target.value as 'Self-occupied' | 'Rented' | 'Mixed' })} className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white">
                    <option value="Self-occupied">Self-occupied</option>
                    <option value="Rented">Rented</option>
                    <option value="Mixed">Mixed</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-medium text-slate-700 mb-1">Existing GMC-PID (Optional)</label>
                  <input value={form.existingGmcPid} onChange={(e) => setForm({ ...form, existingGmcPid: e.target.value })} placeholder="e.g. GMC-NRZ-W01-0001" className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5 font-mono" />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-medium text-slate-700 mb-1">Upload Docs / Photos (Simulated)</label>
                  <input
                    type="file"
                    multiple
                    onChange={(e) => {
                      const files = Array.from(e.target.files ?? []).map((f) => f.name);
                      setUploadedDocNames(files);
                    }}
                    className="w-full border border-slate-200 rounded-lg px-2 py-1 text-[11px] bg-white"
                  />
                  {uploadedDocNames.length > 0 && (
                    <div className="text-[10px] text-emerald-700 mt-0.5">Attached: {uploadedDocNames.join(', ')}</div>
                  )}
                </div>
              </div>

              <div className="p-3 rounded-lg bg-indigo-50 border border-indigo-200 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <span className="font-semibold text-indigo-900">ARV Preview:</span>{' '}
                  {form.builtUpAreaSqFt} × ₹{liveEstimate.breakdown.monthlyRate} × 12 × {liveEstimate.breakdown.usageFactor} × {liveEstimate.breakdown.constructionFactor} × {liveEstimate.breakdown.ageFactor} ={' '}
                  <strong>{formatINR(liveEstimate.annualArv)}</strong> → Annual Tax (12%):{' '}
                  <strong className="text-indigo-700">{formatINR(liveEstimate.annualTax)}</strong> + ₹600 SWM
                </div>
                <button type="submit" className="px-4 py-1.5 rounded-lg bg-indigo-600 text-white font-semibold hover:bg-indigo-700 cursor-pointer">
                  Submit W1 Application
                </button>
              </div>
            </form>
          </FormModal>

          {visibleHoldingApps.map((app) => {
            // Preserve the workflow version locked at application creation (§5)!
            const appWorkflow =
              workflows.find((w) => w.workflowId === app.workflowId && w.version === app.workflowVersion) ??
              workflows[0];
            const stageMeta = getStageMeta(appWorkflow, app.currentStage);
            const isEnd = stageMeta?.type === 'end';
            const transitions = getAvailableTransitions(appWorkflow, app.currentStage, {
              fraudFlag: Boolean(app.fraudAdvisoryFlag),
            });
            const sla = computeSlaStatus(app.slaDeadline, isEnd);
            const canAct = persona ? canRoleActOnStage(stageMeta, persona.roleId) : false;
            const remarkVal = remarksMap[app.id] ?? '';

            return (
              <div key={app.id} className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono font-bold text-indigo-700 text-sm">{app.id}</span>
                      <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-slate-100 text-slate-600">{app.fileTrackingNo}</span>
                      <StatusBadge label={`Workflow v${app.workflowVersion}`} tone="purple" />
                      <StatusBadge label={stageMeta?.label ?? app.currentStage} tone={isEnd ? 'emerald' : 'indigo'} />
                      <StatusBadge label={`SLA: ${sla.label}`} tone={sla.tone} />
                    </div>
                    <div className="text-sm font-bold text-slate-900 mt-1">
                      {app.applicantName} · {getWardName(app.wardId)} · Road {app.roadCategory} ({app.builtUpAreaSqFt} sq ft)
                    </div>
                  </div>
                  <div className="text-right text-xs">
                    <div className="text-slate-500">Tax (12% ARV)</div>
                    <div className="font-bold text-slate-900">{formatINR(app.estimatedAnnualTax)}/yr</div>
                    {app.generatedHoldingNo && (
                      <div className="mt-1 font-mono text-emerald-700 font-bold">
                        {app.generatedHoldingNo} · {app.generatedGmcPid}
                      </div>
                    )}
                  </div>
                </div>

                {app.fraudAdvisoryFlag && (
                  <div className="p-3 rounded-lg bg-amber-50 border border-amber-300 text-xs text-amber-900 flex items-start gap-2">
                    <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <span>{app.fraudAdvisoryFlag}</span>
                  </div>
                )}

                {/* Stage Progress */}
                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                  {appWorkflow.stages
                    .filter((s) => s.id !== 'rejected')
                    .map((s, idx, arr) => {
                      const active = s.id === app.currentStage;
                      const visited = app.stageHistory.some((h) => h.stage === s.id);
                      return (
                        <React.Fragment key={s.id}>
                          <span
                            className={`px-2.5 py-1 rounded-md border font-medium ${
                              active
                                ? 'bg-indigo-600 text-white border-indigo-600'
                                : visited
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : 'bg-slate-50 text-slate-500 border-slate-200'
                            }`}
                          >
                            {s.label}
                          </span>
                          {idx < arr.length - 1 && <span className="text-slate-300">→</span>}
                        </React.Fragment>
                      );
                    })}
                </div>

                {/* W10 Document Verification */}
                <div className="border-t border-slate-100 pt-3">
                  <div className="text-xs font-bold text-slate-700 mb-2 flex items-center gap-1.5">
                    <FileCheck2 className="w-3.5 h-3.5 text-indigo-600" /> W10 Document Verification Queue
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                    {app.documents.map((d) => (
                      <div key={d.id} className="p-2.5 rounded-lg border border-slate-200 bg-slate-50 text-xs space-y-1.5">
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-semibold text-slate-800 truncate">{d.name}</span>
                          <StatusBadge
                            label={d.status}
                            tone={d.status === 'Verified' ? 'emerald' : d.status === 'Rejected' ? 'rose' : 'amber'}
                          />
                        </div>
                        <div className="text-[10px] text-slate-500">Retention: {d.retentionYears} yrs · QR: {d.qrVerifyCode}</div>
                        {policy.canVerifyDocs && d.status !== 'Verified' && (
                          <div className="flex gap-1">
                            <button
                              onClick={() => verifyDocumentItem('HOLDING_APP', app.id, d.id, 'Verified', 'Verified by officer')}
                              className="px-2 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-medium cursor-pointer"
                            >
                              Verify
                            </button>
                            <button
                              onClick={() => verifyDocumentItem('HOLDING_APP', app.id, d.id, 'Resubmission Requested', 'Re-upload clearer scan')}
                              className="px-2 py-0.5 rounded bg-amber-500 text-white text-[10px] font-medium cursor-pointer"
                            >
                              Request Re-sub
                            </button>
                            <button
                              onClick={() => verifyDocumentItem('HOLDING_APP', app.id, d.id, 'Rejected', 'Invalid / unreadable document')}
                              className="px-2 py-0.5 rounded bg-rose-600 text-white text-[10px] font-medium cursor-pointer"
                            >
                              Reject
                            </button>
                          </div>
                        )}
                        {policy.canApplyHolding && d.status === 'Resubmission Requested' && (
                          <button
                            onClick={() => reuploadDocumentItem('HOLDING_APP', app.id, d.id)}
                            className="px-2 py-0.5 rounded bg-indigo-600 text-white text-[10px] font-medium cursor-pointer"
                          >
                            Re-upload Doc (Applicant)
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {!isEnd && (
                  <div className="border-t border-slate-100 pt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <input
                      value={remarkVal}
                      onChange={(e) => setRemarksMap({ ...remarksMap, [app.id]: e.target.value })}
                      placeholder={
                        canAct
                          ? 'Enter officer remarks...'
                          : `Assigned to role: ${stageMeta?.role ?? 'Officer'} (Switch persona in header to act)`
                      }
                      disabled={!canAct}
                      className="flex-1 text-xs border border-slate-200 rounded-lg px-3 py-1.5 disabled:bg-slate-50"
                    />
                    <div className="flex items-center gap-2 flex-wrap">
                      {canAct ? (
                        transitions.map(({ transition, targetStage }) => (
                          <button
                            key={`${transition.from}-${transition.to}`}
                            onClick={() =>
                              transitionHoldingApp(
                                app.id,
                                targetStage.id,
                                transition.action,
                                remarkVal || `Moved to ${targetStage.label}`
                              )
                            }
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold text-white cursor-pointer ${
                              transition.action === 'reject'
                                ? 'bg-rose-600 hover:bg-rose-700'
                                : transition.action === 'return'
                                  ? 'bg-amber-600 hover:bg-amber-700'
                                  : 'bg-indigo-600 hover:bg-indigo-700'
                            }`}
                          >
                            {transition.action.toUpperCase()} → {targetStage.label}
                          </button>
                        ))
                      ) : (
                        <StatusBadge label={`Awaiting ${stageMeta?.role}`} tone="slate" />
                      )}
                      {persona && !['citizen', 'business_advertiser'].includes(persona.roleId) && app.stageHistory.length > 0 && (
                        <button
                          onClick={() => rollbackHoldingApp(app.id, remarkVal || 'Returned to previous stage')}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" /> Rollback
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {showQrModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-700">Guwahati Municipal Corporation</div>
                <h3 className="text-base font-bold text-slate-900">Smart Property QR Slip (GMC-PID)</h3>
              </div>
              <button onClick={() => setShowQrModal(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex items-center gap-4">
              <QrCodeSvg value={showQrModal.gmcPid} size={108} />
              <div className="space-y-1 text-xs">
                <div className="font-mono font-bold text-sm text-indigo-700">{showQrModal.gmcPid}</div>
                <div className="font-semibold text-slate-900">{showQrModal.ownerName}</div>
                <div className="text-slate-600">{showQrModal.address}</div>
                <div className="text-slate-500">Holding: {showQrModal.holdingNo ?? 'Pending'}</div>
                <button
                  onClick={() => {
                    setShowQrModal(null);
                    navigate(`/verify/${showQrModal.gmcPid}`);
                  }}
                  className="text-indigo-600 font-semibold hover:underline cursor-pointer"
                >
                  Open Public Verify Page →
                </button>
              </div>
            </div>
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>GIS Geo-tagged ({showQrModal.gisLat}, {showQrModal.gisLng})</span>
              </div>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-2.5 py-1 rounded bg-slate-900 text-white text-[11px] font-semibold hover:bg-indigo-700 cursor-pointer shrink-0"
              >
                Print / Save PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
