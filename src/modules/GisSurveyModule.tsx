import React, { useState } from 'react';
import { CheckCircle2, Layers, MapPin, Plus, ShieldAlert, XCircle } from 'lucide-react';
import { useSrms } from '../context/SrmsContext';
import { WARDS } from '../data/seedData';
import { getRolePolicy } from '../engine/rbac';
import { GisChangeTask } from '../types/srms';
import { SectionHeader, StatusBadge, formatINR, getWardName } from '../components/SharedUi';
import { FormModal } from '../components/FormModal';

export const GisSurveyModule: React.FC = () => {
  const { persona, gisTasks, properties, hoardings, createSurveyChangeTask, verifySurveySite, confirmGisChangeTask } = useSrms();
  const policy = getRolePolicy(persona?.roleId);

  const [pid, setPid] = useState(properties[0]?.gmcPid ?? 'GMC-NRZ-W01-0001');
  const [source, setSource] = useState<GisChangeTask['detectionSource']>('Drone Ortho 2026');
  const [desc, setDesc] = useState('New rooftop commercial floor detected (+600 sq ft)');
  const [newSqFt, setNewSqFt] = useState(2400);
  const [showSurveyModal, setShowSurveyModal] = useState(false);

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Property Survey & GIS Change Detection"
        subtitle="4-step flow: Survey Area (GIS Cell) → Flag Changes (System) → Verify on Site (Revenue Inspector) → Revise Assessment (Assessment Officer)."
        sowRef="W12 · GIS Cell"
      />

      <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center gap-2">
        <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
        <span>
          <strong>Non-Negotiable Rule:</strong> Survey &amp; GIS change detection never auto-revise property tax. Revenue Inspector verifies on site, and Assessment Officer confirms revision.
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-indigo-600" /> Spatial Ward &amp; Asset Layer
              </h3>
              <StatusBadge label="300 Parcels Geo-Tagged" tone="emerald" />
            </div>
            <svg viewBox="0 0 360 220" className="w-full h-52 rounded-xl bg-slate-900 border border-slate-800">
              <path d="M0,36 Q100,18 200,32 T360,24 L360,0 L0,0 Z" fill="#0ea5e9" fillOpacity="0.28" />
              <text x="12" y="18" fill="#7dd3fc" fontSize="9" fontFamily="monospace">Brahmaputra North Channel</text>
              {WARDS.map((w, idx) => {
                const x = 30 + (idx % 6) * 58;
                const y = idx < 6 ? 88 : 165;
                return (
                  <g key={w.id}>
                    <rect x={x - 20} y={y - 18} width="44" height="36" rx="6" fill="#1e293b" stroke="#334155" />
                    <circle cx={x} cy={y} r="4" fill="#34d399" />
                    <text x={x + 2} y={y + 14} textAnchor="middle" fill="#cbd5e1" fontSize="8">W{w.number}</text>
                  </g>
                );
              })}
              <circle cx="30" cy="88" r="10" fill="none" stroke="#f43f5e" strokeWidth="1.5" strokeDasharray="3 2" />
            </svg>
            <div className="text-[11px] text-slate-500 flex justify-between">
              <span>{properties.length} property parcels</span>
              <span>{hoardings.length} hoarding pins</span>
            </div>
          </div>

          {policy.canRaiseGisTask && (
            <>
              <button
                type="button"
                onClick={() => setShowSurveyModal(true)}
                className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" /> + Survey Area &amp; Flag Change (GIS Cell)
              </button>
              <FormModal
                open={showSurveyModal}
                onClose={() => setShowSurveyModal(false)}
                title="Survey Area & Flag GIS Change Task"
                subtitle="Routes to Revenue Inspector for site verification before Assessment Officer revises tax."
                maxWidth="lg"
              >
                <div className="space-y-3 text-xs">
                  <div><label className="block font-semibold text-slate-700 mb-1">GMC-PID</label><input value={pid} onChange={(e) => setPid(e.target.value)} className="w-full border border-slate-200 rounded-lg px-2.5 py-2 font-mono" /></div>
                  <div><label className="block font-semibold text-slate-700 mb-1">Detection Source</label><select value={source} onChange={(e) => setSource(e.target.value as GisChangeTask['detectionSource'])} className="w-full border border-slate-200 rounded-lg px-2.5 py-2 bg-white"><option value="Drone Ortho 2026">Drone Ortho 2026</option><option value="Satellite Change Layer">Satellite Change Layer</option><option value="Field Survey">Field Survey</option></select></div>
                  <div><label className="block font-semibold text-slate-700 mb-1">Detected Change</label><input value={desc} onChange={(e) => setDesc(e.target.value)} className="w-full border border-slate-200 rounded-lg px-2.5 py-2" /></div>
                  <div><label className="block font-semibold text-slate-700 mb-1">Detected Built-up Area (sq ft)</label><input type="number" value={newSqFt} onChange={(e) => setNewSqFt(Number(e.target.value))} className="w-full border border-slate-200 rounded-lg px-2.5 py-2" /></div>
                  <div className="flex justify-end gap-2 pt-1">
                    <button type="button" onClick={() => setShowSurveyModal(false)} className="px-3.5 py-2 rounded-lg border border-slate-300 text-slate-700 font-semibold cursor-pointer">Cancel</button>
                    <button
                      type="button"
                      onClick={() => {
                        createSurveyChangeTask({ gmcPid: pid, detectionSource: source, detectedChange: desc, detectedSqFt: newSqFt, estimatedTaxDelta: 3456 });
                        setShowSurveyModal(false);
                      }}
                      className="px-4 py-2 rounded-lg bg-indigo-600 text-white font-semibold cursor-pointer"
                    >
                      Flag Change Task
                    </button>
                  </div>
                </div>
              </FormModal>
            </>
          )}
        </div>

        <div className="lg:col-span-7 space-y-3">
          {gisTasks.map((t) => (
            <div key={t.id} className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-indigo-700">{t.id}</span>
                  <span className="font-mono text-[11px] text-slate-500">{t.gmcPid}</span>
                  <StatusBadge label={t.detectionSource} tone="sky" />
                </div>
                <StatusBadge
                  label={t.status}
                  tone={t.status === 'Confirmed & Assessment Revised' ? 'emerald' : t.status === 'Dismissed' ? 'slate' : t.status === 'Site Verified (RI)' ? 'indigo' : 'amber'}
                />
              </div>
              <div className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-rose-500" /> {t.detectedChange}
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="p-2 rounded bg-slate-50"><div className="text-[10px] text-slate-500">Current Area</div><div className="font-bold">{t.currentSqFt} sq ft</div></div>
                <div className="p-2 rounded bg-slate-50"><div className="text-[10px] text-slate-500">Detected Area</div><div className="font-bold text-rose-700">{t.detectedSqFt} sq ft</div></div>
                <div className="p-2 rounded bg-slate-50"><div className="text-[10px] text-slate-500">Tax Delta</div><div className="font-bold text-indigo-700">+{formatINR(t.estimatedTaxDelta)}/yr</div></div>
              </div>
              <div className="flex items-center justify-between pt-1 flex-wrap gap-2">
                <span className="text-[11px] text-slate-500">
                  {getWardName(t.wardId)} {t.siteVerifiedBy ? `· Verified by ${t.siteVerifiedBy}` : ''}
                </span>
                {t.status === 'Flagged by GIS' && policy.canVerifySurveySite && (
                  <button onClick={() => verifySurveySite(t.id)} className="px-3 py-1.5 rounded-lg bg-sky-600 text-white font-semibold cursor-pointer">
                    Verify on Site (RI / Ward)
                  </button>
                )}
                {(t.status === 'Site Verified (RI)' || t.status === 'Pending Officer Confirmation' || t.status === 'Flagged by GIS') && policy.canConfirmGisRevision && (
                  <div className="flex gap-2">
                    <button onClick={() => confirmGisChangeTask(t.id, true)} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold cursor-pointer">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Revise Assessment (Assessment Officer)
                    </button>
                    <button onClick={() => confirmGisChangeTask(t.id, false)} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 text-slate-700 font-semibold cursor-pointer">
                      <XCircle className="w-3.5 h-3.5" /> Dismiss
                    </button>
                  </div>
                )}
                {t.reviewedBy && <span className="text-[11px] text-emerald-700 font-medium">Reviewed by {t.reviewedBy}</span>}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
