import React, { useEffect, useState } from 'react';
import { Activity, CheckCircle2, Database, GitBranch, History, Pencil, Plus, RefreshCw, RotateCcw, Save, Shield } from 'lucide-react';
import { useSrms } from '../context/SrmsContext';
import { getRolePolicy } from '../engine/rbac';
import { MasterDataVersion, RoleId, SecurityAuditFinding, WorkflowDefinition } from '../types/srms';
import { DemoValueBadge, SectionHeader, StatusBadge } from '../components/SharedUi';
import { FormModal } from '../components/FormModal';
import { TablePagination } from '../components/TablePagination';

export const AdminConfigModule: React.FC<{ fixedTab?: 'workflow_builder' | 'master_data' | 'audit' | 'api_platform' }> = ({ fixedTab }) => {
  const {
    persona,
    workflows,
    masterData,
    auditLogs,
    apiLogs,
    securityAudits,
    saveWorkflowDefinition,
    proposeMasterDataVersion,
    approveOrRollbackMasterData,
    updateMasterDataRules,
    retryApiLog,
    updateSecurityFinding,
    createSecurityAuditFinding,
  } = useSrms();

  const policy = getRolePolicy(persona?.roleId);
  const canSeeMasters = policy.canProposeMasterData || policy.canApproveMasterData;
  const defaultAdminTab = policy.canEditWorkflows ? 'workflow_builder' : canSeeMasters ? 'master_data' : 'audit';
  const [tab, setTab] = useState<'workflow_builder' | 'master_data' | 'audit' | 'api_platform' | 'security_audit'>(fixedTab ?? defaultAdminTab);
  const [secTitle, setSecTitle] = useState('Add CSP header check for API gateway endpoints');
  const [secSev, setSecSev] = useState<SecurityAuditFinding['severity']>('Medium');
  const [showMdModal, setShowMdModal] = useState(false);
  const [editingMd, setEditingMd] = useState<MasterDataVersion | null>(null);
  const [showSecModal, setShowSecModal] = useState(false);

  useEffect(() => {
    setTab(fixedTab ?? defaultAdminTab);
  }, [fixedTab, defaultAdminTab]);
  const [selectedWfId, setSelectedWfId] = useState('holding_v1');
  const latestActiveWf =
    [...workflows].filter((w) => w.workflowId === selectedWfId).sort((a, b) => b.version - a.version)[0] ?? workflows[0];

  const [draftWf, setDraftWf] = useState<WorkflowDefinition>(() => JSON.parse(JSON.stringify(latestActiveWf)));
  const [newStageLabel, setNewStageLabel] = useState('');
  const [newStageRole, setNewStageRole] = useState<RoleId>('assessment_officer');
  const [newStageSla, setNewStageSla] = useState(48);
  const [auditFilter, setAuditFilter] = useState('');
  const [auditPage, setAuditPage] = useState(1);
  const [apiPage, setApiPage] = useState(1);

  const [mdTitle, setMdTitle] = useState('ARV Road Category A Rate Update (Draft)');
  const [mdRoadARate, setMdRoadARate] = useState(4.5);
  const [mdEff, setMdEff] = useState('2027-04-01');
  const [mdLog, setMdLog] = useState('Updated Road Category A monthly rate per FY 2027 review.');

  const handleSelectWf = (id: string) => {
    setSelectedWfId(id);
    const found = [...workflows].filter((w) => w.workflowId === id).sort((a, b) => b.version - a.version)[0];
    if (found) setDraftWf(JSON.parse(JSON.stringify(found)));
  };

  const handleAddStage = () => {
    if (!newStageLabel.trim()) return;
    const id = newStageLabel.toLowerCase().replace(/[^a-z0-9]+/g, '_');
    const endIdx = draftWf.stages.findIndex((s) => s.type === 'end');
    const insertAt = endIdx > 0 ? endIdx : draftWf.stages.length;
    const prevStage = draftWf.stages[insertAt - 1];
    const endStage = draftWf.stages[insertAt];

    const updatedStages = [...draftWf.stages];
    updatedStages.splice(insertAt, 0, {
      id,
      label: newStageLabel.trim(),
      type: 'step',
      role: newStageRole,
      department: 'Configured Dept',
      routingRule: 'by_ward',
      slaHours: newStageSla,
      actions: ['forward', 'return'],
    });

    const updatedTransitions = draftWf.transitions.map((t) =>
      prevStage && endStage && t.from === prevStage.id && t.to === endStage.id ? { ...t, to: id } : t
    );
    if (endStage) {
      updatedTransitions.push({ from: id, to: endStage.id, action: 'approve' });
    }
    setDraftWf({ ...draftWf, stages: updatedStages, transitions: updatedTransitions });
    setNewStageLabel('');
  };

  const filteredAudit = auditLogs.filter((a) => {
    const q = auditFilter.trim().toLowerCase();
    if (!q) return true;
    return (
      a.entityId.toLowerCase().includes(q) ||
      a.actorName.toLowerCase().includes(q) ||
      a.action.toLowerCase().includes(q) ||
      a.remarks.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Admin: No-Code Workflow Builder, Masters, API Platform & Audit Trail"
        subtitle="Versioned stage-list editor (running cases keep original version), effective-dated masters, API logs & immutable audit trail."
        sowRef="§5, §7"
        right={<DemoValueBadge label="App Server: 8 vCPU · 32 GB RAM (Assumption)" />}
      />

      <div className={fixedTab ? 'hidden' : 'flex items-center gap-2 border-b border-slate-200 pb-2 flex-wrap'}>
        {[
          ...(policy.canEditWorkflows ? [{ id: 'workflow_builder', label: 'Workflow Builder (§5)' }] : []),
          ...(canSeeMasters ? [{ id: 'master_data', label: `Master Data (${masterData.length})` }] : []),
          ...(policy.canViewAuditAndApi
            ? [
                { id: 'audit', label: `Audit Trail (${auditLogs.length})` },
                { id: 'api_platform', label: `API Platform (${apiLogs.length})` },
              ]
            : []),
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id as typeof tab)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              tab === t.id ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 border border-slate-200'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'workflow_builder' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <GitBranch className="w-4 h-4 text-indigo-600" />
                <select value={selectedWfId} onChange={(e) => handleSelectWf(e.target.value)} className="text-xs font-bold border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white">
                  <option value="holding_v1">W1 · New Holding Number</option>
                  <option value="mutation_v1">W4 · Ownership Mutation</option>
                </select>
                <StatusBadge label={`Latest v${latestActiveWf.version} (${latestActiveWf.status})`} tone="purple" />
              </div>
              <div className="flex gap-1.5">
                <button
                  onClick={() => saveWorkflowDefinition(draftWf, 'DRAFT', 'Saved workflow draft')}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Save Draft
                </button>
                <button
                  onClick={() => saveWorkflowDefinition(draftWf, 'PUBLISHED', 'Published new workflow version (new apps use this; running apps keep original)')}
                  className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" /> Approve &amp; Publish v{latestActiveWf.version + 1}
                </button>
              </div>
            </div>

            <div className="space-y-2">
              {draftWf.stages.map((s, i) => (
                <div key={s.id} className="p-3 rounded-lg border border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <div className="font-bold text-slate-900">
                      {i + 1}. {s.label} <span className="font-mono text-[10px] text-slate-500">({s.id})</span>
                    </div>
                    <div className="text-[11px] text-slate-600">
                      Role: <strong>{s.role ?? 'System'}</strong> · Routing: {s.routingRule ?? 'default'}
                    </div>
                  </div>
                  {s.type !== 'end' && (
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] text-slate-500">SLA (h):</span>
                      <input
                        type="number"
                        value={s.slaHours ?? 72}
                        onChange={(e) =>
                          setDraftWf((prev) => ({
                            ...prev,
                            stages: prev.stages.map((st) => (st.id === s.id ? { ...st, slaHours: Number(e.target.value) } : st)),
                          }))
                        }
                        className="w-16 border border-slate-300 rounded px-2 py-1 text-xs bg-white font-mono"
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="p-3 rounded-lg border border-dashed border-indigo-300 bg-indigo-50/40 space-y-2 text-xs">
              <div className="font-bold text-indigo-900">Add Stage to List (No-Code Stage Builder)</div>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                <input value={newStageLabel} onChange={(e) => setNewStageLabel(e.target.value)} placeholder="New stage title (e.g. Revenue Audit)..." className="sm:col-span-2 border border-slate-200 rounded px-2.5 py-1.5 bg-white" />
                <select value={newStageRole} onChange={(e) => setNewStageRole(e.target.value as RoleId)} className="border border-slate-200 rounded px-2 py-1.5 bg-white">
                  <option value="assessment_officer">Assessment Officer</option>
                  <option value="revenue_officer">Revenue Officer</option>
                  <option value="ward_officer">Ward Officer</option>
                  <option value="legal_officer">Legal Officer</option>
                  <option value="commissioner">Commissioner</option>
                </select>
                <button type="button" onClick={handleAddStage} className="inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded bg-slate-900 text-white font-semibold cursor-pointer">
                  <Plus className="w-3.5 h-3.5" /> Add Stage
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-3">
            <div className="bg-white rounded-xl border border-slate-200 p-3 text-xs space-y-1.5">
              <div className="font-bold text-slate-800">Published Version History</div>
              {workflows.filter((w) => w.workflowId === selectedWfId).map((w) => (
                <div key={`${w.workflowId}-${w.version}`} className="flex justify-between text-[11px]">
                  <span className="font-mono">v{w.version} ({w.stages.length} stages)</span>
                  <StatusBadge label={w.status} tone={w.status === 'PUBLISHED' ? 'emerald' : 'slate'} />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'master_data' && (
        <div className="space-y-4">
          {policy.canProposeMasterData && (
            <div className="flex justify-end">
              <button type="button" onClick={() => setShowMdModal(true)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer">
                <Plus className="w-4 h-4" /> Propose Rate / Rule Change
              </button>
              <FormModal open={showMdModal} onClose={() => setShowMdModal(false)} title="Propose Master Rate / Rule Change (Data Steward)" subtitle="Saved as DRAFT; requires Dept Head approval before publishing." maxWidth="2xl">
                <div className="space-y-3 text-xs">
                  <div><label className="block font-semibold text-slate-700 mb-1">Proposal Title</label><input value={mdTitle} onChange={(e) => setMdTitle(e.target.value)} className="w-full border border-slate-200 rounded-lg px-2.5 py-2" /></div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div><label className="block font-semibold text-slate-700 mb-1">Road Cat A Rate (₹/sq ft)</label><input type="number" step="0.5" min="1" value={mdRoadARate} onChange={(e) => setMdRoadARate(Number(e.target.value))} className="w-full border border-slate-200 rounded-lg px-2.5 py-2 font-mono" /></div>
                    <div><label className="block font-semibold text-slate-700 mb-1">Effective From</label><input type="date" value={mdEff} onChange={(e) => setMdEff(e.target.value)} className="w-full border border-slate-200 rounded-lg px-2.5 py-2" /></div>
                  </div>
                  <div><label className="block font-semibold text-slate-700 mb-1">Changelog / Rationale</label><textarea rows={3} value={mdLog} onChange={(e) => setMdLog(e.target.value)} className="w-full border border-slate-200 rounded-lg px-2.5 py-2" /></div>
                  <div className="flex justify-end gap-2 pt-1">
                    <button type="button" onClick={() => setShowMdModal(false)} className="px-3.5 py-2 rounded-lg border border-slate-300 text-slate-700 font-semibold cursor-pointer">Cancel</button>
                    <button
                      type="button"
                      onClick={() => {
                        proposeMasterDataVersion('ARV_RATES', mdTitle, mdLog, mdEff, [
                          { key: 'ROAD_A_RATE', label: 'Road Category A Rate (₹/sq ft)', value: `₹${mdRoadARate}`, isDemoValue: true },
                          { key: 'ROAD_BC_RATES', label: 'Road Cat B / C Monthly Rate', value: '₹3 / ₹2', isDemoValue: true },
                        ]);
                        setShowMdModal(false);
                      }}
                      className="px-4 py-2 rounded-lg bg-indigo-600 text-white font-semibold cursor-pointer"
                    >
                      Propose Rate Change
                    </button>
                  </div>
                </div>
              </FormModal>
            </div>
          )}

          <div className="space-y-3">
            {masterData.map((m: MasterDataVersion) => (
              <div key={m.id} className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-indigo-700">{m.id}</span>
                    <StatusBadge label={`v${m.version}`} tone="indigo" />
                    <StatusBadge label={m.status} tone={m.status === 'APPROVED' ? 'emerald' : m.status === 'DRAFT' ? 'amber' : 'slate'} />
                  </div>
                  <span className="text-[11px] text-slate-500">Effective: {m.effectiveFrom}</span>
                </div>
                <div className="font-bold text-slate-900">{m.title}</div>
                <div className="text-slate-600">{m.changelog}</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {m.rules.map((r) => (
                    <div key={r.key} className="p-2 rounded bg-slate-50 border border-slate-100 flex justify-between items-center">
                      <span className="text-slate-600">{r.label}</span>
                      <span className="font-bold text-slate-900">{r.value}</span>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2">
                  {m.status === 'DRAFT' && policy.canApproveMasterData && (
                    <button onClick={() => approveOrRollbackMasterData(m.id, 'APPROVED')} className="inline-flex items-center gap-1 px-3 py-1 rounded bg-emerald-600 text-white font-semibold cursor-pointer">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Approve &amp; Publish (Dept Head)
                    </button>
                  )}
                  {m.status === 'DRAFT' && !policy.canApproveMasterData && (
                    <StatusBadge label="Awaiting Dept Head / Revenue Approval" tone="amber" />
                  )}
                  {m.status === 'APPROVED' && policy.canApproveMasterData && (
                    <button onClick={() => approveOrRollbackMasterData(m.id, 'ARCHIVED')} className="inline-flex items-center gap-1 px-3 py-1 rounded border border-slate-300 text-slate-700 font-semibold cursor-pointer">
                      <RotateCcw className="w-3 h-3" /> Archive
                    </button>
                  )}
                  {(policy.canProposeMasterData || policy.canApproveMasterData) && (
                    <button
                      type="button"
                      onClick={() => setEditingMd(JSON.parse(JSON.stringify(m)))}
                      className="inline-flex items-center gap-1 px-3 py-1 rounded bg-indigo-50 border border-indigo-200 text-indigo-700 font-semibold hover:bg-indigo-100 cursor-pointer"
                    >
                      <Pencil className="w-3 h-3" /> Edit All Fields
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <FormModal
            open={Boolean(editingMd)}
            onClose={() => setEditingMd(null)}
            title={editingMd ? `Edit Master Data · ${editingMd.id} (${editingMd.title})` : 'Edit Master Data'}
            subtitle="Changes apply immediately across ARV, tax, penalty, rebate, and fee calculations."
            maxWidth="2xl"
          >
            {editingMd && (
              <div className="space-y-3 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Effective From</label>
                    <input
                      type="date"
                      value={editingMd.effectiveFrom}
                      onChange={(e) => setEditingMd({ ...editingMd, effectiveFrom: e.target.value })}
                      className="w-full border border-slate-200 rounded-lg px-2.5 py-2"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Changelog / Reason</label>
                    <input
                      value={editingMd.changelog}
                      onChange={(e) => setEditingMd({ ...editingMd, changelog: e.target.value })}
                      className="w-full border border-slate-200 rounded-lg px-2.5 py-2"
                    />
                  </div>
                </div>
                <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                  {editingMd.rules.map((r, idx) => (
                    <div key={r.key} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center p-2 rounded-lg bg-slate-50 border border-slate-200">
                      <div className="sm:col-span-5">
                        <div className="font-semibold text-slate-800">{r.label}</div>
                        <div className="text-[10px] font-mono text-slate-400">{r.key}</div>
                      </div>
                      <div className="sm:col-span-7">
                        <input
                          value={r.value}
                          onChange={(e) => {
                            const nextRules = editingMd.rules.map((item, i) =>
                              i === idx ? { ...item, value: e.target.value } : item
                            );
                            setEditingMd({ ...editingMd, rules: nextRules });
                          }}
                          className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 font-semibold text-slate-900 bg-white"
                        />
                      </div>
                    </div>
                  ))}
                </div>
                <div className="flex justify-end gap-2 pt-1">
                  <button type="button" onClick={() => setEditingMd(null)} className="px-3.5 py-2 rounded-lg border border-slate-300 text-slate-700 font-semibold cursor-pointer">
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      updateMasterDataRules(editingMd.id, editingMd.rules, editingMd.effectiveFrom, editingMd.changelog);
                      setEditingMd(null);
                    }}
                    className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold cursor-pointer"
                  >
                    Save &amp; Apply Everywhere
                  </button>
                </div>
              </div>
            )}
          </FormModal>
        </div>
      )}

      {tab === 'audit' && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
              <History className="w-4 h-4 text-indigo-600" /> Immutable Audit Log (Before / After / Actor / e-Sign)
            </h3>
            <input value={auditFilter} onChange={(e) => setAuditFilter(e.target.value)} placeholder="Filter audit log..." className="border border-slate-200 rounded-lg px-3 py-1 text-xs" />
          </div>
          <div className="overflow-x-auto max-h-[520px]">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 sticky top-0">
                <tr>
                  <th className="py-2 px-3 font-semibold">Time</th>
                  <th className="py-2 px-3 font-semibold">Actor &amp; Role</th>
                  <th className="py-2 px-3 font-semibold">Entity / Action</th>
                  <th className="py-2 px-3 font-semibold">Before → After</th>
                  <th className="py-2 px-3 font-semibold">Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredAudit.slice((auditPage - 1) * 10, auditPage * 10).map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50">
                    <td className="py-2 px-3 font-mono text-[11px] text-slate-500 whitespace-nowrap">{new Date(a.timestamp).toLocaleString()}</td>
                    <td className="py-2 px-3"><div className="font-semibold">{a.actorName}</div><div className="text-[10px] text-slate-500">{a.actorRole}</div></td>
                    <td className="py-2 px-3"><div className="font-mono font-bold text-indigo-700">{a.entityId}</div><div className="text-[11px] font-medium">{a.action}</div></td>
                    <td className="py-2 px-3 text-[11px] text-slate-600">{a.beforeState ?? '-'} → {a.afterState ?? '-'}</td>
                    <td className="py-2 px-3 text-slate-600"><div>{a.remarks}</div>{a.eSignRef && <div className="font-mono text-[10px] text-emerald-700">{a.eSignRef}</div>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <TablePagination totalItems={filteredAudit.length} currentPage={auditPage} pageSize={10} onPageChange={setAuditPage} />
        </div>
      )}

      {tab === 'api_platform' && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-1.5"><Activity className="w-4 h-4 text-indigo-600" /> External API Gateway Monitor &amp; Consent Logs</h3>
            <StatusBadge label="7 External Connectors (Mock)" tone="sky" />
          </div>
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="py-2.5 px-3 font-semibold">System &amp; Endpoint</th>
                <th className="py-2.5 px-3 font-semibold">Consent Ref</th>
                <th className="py-2.5 px-3 font-semibold">Latency</th>
                <th className="py-2.5 px-3 font-semibold">Status</th>
                <th className="py-2.5 px-3 font-semibold">Retry</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {apiLogs.slice((apiPage - 1) * 8, apiPage * 8).map((l) => (
                <tr key={l.id} className="hover:bg-slate-50">
                  <td className="py-2.5 px-3"><div className="font-semibold text-slate-900">{l.system}</div><div className="font-mono text-[11px] text-slate-500">{l.direction} · {l.endpoint}</div></td>
                  <td className="py-2.5 px-3 font-mono text-slate-600">{l.consentRef}</td>
                  <td className="py-2.5 px-3 font-mono">{l.latencyMs} ms</td>
                  <td className="py-2.5 px-3"><StatusBadge label={l.status} tone={l.status.includes('OK') ? 'emerald' : 'rose'} /></td>
                  <td className="py-2.5 px-3">
                    {!l.status.includes('OK') ? (
                      <button onClick={() => retryApiLog(l.id)} className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-indigo-600 text-white text-[11px] font-semibold cursor-pointer">
                        <RefreshCw className="w-3 h-3" /> Retry
                      </button>
                    ) : (
                      <span className="text-[11px] text-slate-500">{l.retryCount} retries</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <TablePagination totalItems={apiLogs.length} currentPage={apiPage} pageSize={8} onPageChange={setApiPage} />
        </div>
      )}

      {tab === 'security_audit' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button type="button" onClick={() => setShowSecModal(true)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer">
              <Plus className="w-4 h-4" /> Log Security Finding
            </button>
            <FormModal open={showSecModal} onClose={() => setShowSecModal(false)} title="Audit & Log Security Finding" subtitle="Starts Open; Admin assigns to IT Cell; Auditor retests & closes." maxWidth="md">
              <div className="space-y-3 text-xs">
                <div><label className="block font-semibold text-slate-700 mb-1">Finding Description</label><input value={secTitle} onChange={(e) => setSecTitle(e.target.value)} className="w-full border border-slate-200 rounded-lg px-2.5 py-2" /></div>
                <div><label className="block font-semibold text-slate-700 mb-1">Severity</label><select value={secSev} onChange={(e) => setSecSev(e.target.value as SecurityAuditFinding['severity'])} className="w-full border border-slate-200 rounded-lg px-2.5 py-2 bg-white"><option value="Critical">Critical</option><option value="High">High</option><option value="Medium">Medium</option><option value="Low">Low</option></select></div>
                <div className="flex justify-end gap-2 pt-1">
                  <button type="button" onClick={() => setShowSecModal(false)} className="px-3.5 py-2 rounded-lg border border-slate-300 text-slate-700 font-semibold cursor-pointer">Cancel</button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!secTitle.trim()) return;
                      createSecurityAuditFinding({ title: secTitle.trim(), severity: secSev, module: 'Core Platform' });
                      setShowSecModal(false);
                    }}
                    className="px-4 py-2 rounded-lg bg-indigo-600 text-white font-semibold cursor-pointer"
                  >
                    Audit &amp; Log Finding
                  </button>
                </div>
              </div>
            </FormModal>
          </div>
          {securityAudits.map((s) => (
            <div key={s.id} className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Shield className="w-4 h-4 text-indigo-600" />
                  <span className="font-mono font-bold text-indigo-700">{s.id}</span>
                  <StatusBadge label={s.severity} tone={s.severity === 'Critical' || s.severity === 'High' ? 'rose' : 'amber'} />
                  <StatusBadge label={s.status} tone={s.status === 'Retested & Closed' ? 'emerald' : 'amber'} />
                </div>
                <div className="font-bold text-slate-900 text-sm">{s.title}</div>
                <div className="text-slate-500">{s.auditCycle} · {s.module} · Owner: {s.assignedTo} · SLA: {s.slaDeadline}</div>
                {s.remediationNotes && <div className="text-emerald-700">Notes: {s.remediationNotes}</div>}
              </div>
              {s.status !== 'Retested & Closed' && (
                <div className="flex gap-1.5 flex-wrap">
                  {s.status === 'Open' && (
                    <button onClick={() => updateSecurityFinding(s.id, 'Assigned', 'Assigned to IT Cell by System Admin')} className="px-3 py-1.5 rounded-lg bg-sky-600 text-white font-semibold cursor-pointer">
                      Assign Fix (System Admin)
                    </button>
                  )}
                  {(s.status === 'Open' || s.status === 'Assigned') && (
                    <button onClick={() => updateSecurityFinding(s.id, 'Remediated', 'Patched & unit tested by IT Cell')} className="px-3 py-1.5 rounded-lg bg-amber-600 text-white font-semibold cursor-pointer">
                      Fix (IT Cell)
                    </button>
                  )}
                  {s.status === 'Remediated' && (
                    <button onClick={() => updateSecurityFinding(s.id, 'Retested & Closed', 'Retested & verified closed by Security Auditor')} className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold cursor-pointer">
                      Retest &amp; Close (Auditor)
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
