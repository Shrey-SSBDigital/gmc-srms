import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bot, CheckCircle2, FolderKanban, Plus, RotateCcw, Scale, Search, X } from 'lucide-react';
import { useSrms } from '../context/SrmsContext';
import { getRolePolicy } from '../engine/rbac';
import { getMasterNumbers } from '../adapters/externalAdapters';
import { canRoleActOnStage, computeSlaStatus, getAvailableTransitions, getStageMeta } from '../engine/workflowEngine';
import { MutationCase } from '../types/srms';
import { DemoValueBadge, QrCodeSvg, SectionHeader, StatusBadge, formatINR, getWardName } from '../components/SharedUi';
import { FormModal } from '../components/FormModal';
import { UpiQrPaymentBox } from '../components/UpiQrPaymentBox';
import { TablePagination } from '../components/TablePagination';

export const MutationFileModule: React.FC<{ fixedTab?: 'mutations' | 'file_tracking' | 'documents' }> = ({ fixedTab }) => {
  const navigate = useNavigate();
  const {
    persona,
    properties,
    mutations,
    holdingApps,
    workflows,
    masterData,
    auditLogs,
    allDocuments,
    submitMutationCase,
    transitionMutationCase,
    rollbackMutationCase,
    verifyDocumentItem,
    escalateOverdueFiles,
  } = useSrms();

  const [tab, setTab] = useState<'mutations' | 'file_tracking' | 'documents'>(fixedTab ?? 'mutations');
  useEffect(() => {
    if (fixedTab) setTab(fixedTab);
  }, [fixedTab]);
  const [showNew, setShowNew] = useState(false);
  const [remarksMap, setRemarksMap] = useState<Record<string, string>>({});
  const [certModal, setCertModal] = useState<MutationCase | null>(null);
  const [ftSearch, setFtSearch] = useState('');
  const [mutFilter, setMutFilter] = useState<'ALL' | 'OPEN' | 'OVERDUE' | 'CLOSED'>('OPEN');
  const [mutPage, setMutPage] = useState(1);
  const [ftPage, setFtPage] = useState(1);
  const [docPage, setDocPage] = useState(1);
  const policy = getRolePolicy(persona?.roleId);
  const mutationFee = useMemo(() => getMasterNumbers(masterData).mutationFee, [masterData]);

  const [form, setForm] = useState({
    gmcPid: 'GMC-EVZ-W04-0016',
    transferType: 'sale' as MutationCase['transferType'],
    newOwner: 'Vikram Talukdar',
    newOwnerPhone: '+91 98640 11185',
    igrDeedRef: 'IGR-GHY-2026-99102',
    disputed: false,
  });

  const prefillProp = properties.find((p) => p.gmcPid === form.gmcPid);

  const mutStats = useMemo(() => {
    const approved = mutations.filter((m) => m.currentStage === 'closed').length;
    const rejected = mutations.filter((m) => m.currentStage === 'rejected').length;
    const pending = mutations.length - approved - rejected;
    const overdue = mutations.filter(
      (m) => m.currentStage !== 'closed' && m.currentStage !== 'rejected' && new Date(m.slaDeadline).getTime() < Date.now()
    ).length;
    return { received: mutations.length, approved, rejected, pending, overdue };
  }, [mutations]);

  const isSelfScope = persona?.scope === 'self';
  const myMutations = useMemo(() => {
    if (!isSelfScope) return mutations;
    const myName = (persona?.name ?? '').toLowerCase();
    return mutations.filter((m) => m.previousOwner.toLowerCase() === myName || m.newOwner.toLowerCase().includes(myName));
  }, [mutations, isSelfScope, persona?.name]);

  const myHoldingApps = useMemo(() => {
    if (!isSelfScope) return holdingApps;
    const myName = (persona?.name ?? '').toLowerCase();
    return holdingApps.filter((h) => h.applicantName.toLowerCase().includes(myName));
  }, [holdingApps, isSelfScope, persona?.name]);

  const visibleMutations = useMemo(() => {
    return myMutations.filter((m) => {
      const isClosed = m.currentStage === 'closed' || m.currentStage === 'rejected';
      const isOverdue = !isClosed && new Date(m.slaDeadline).getTime() < Date.now();
      if (mutFilter === 'OPEN') return !isClosed;
      if (mutFilter === 'OVERDUE') return isOverdue;
      if (mutFilter === 'CLOSED') return isClosed;
      return true;
    });
  }, [myMutations, mutFilter]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    submitMutationCase(form);
    setShowNew(false);
  };

  const unifiedFiles = useMemo(() => {
    const q = ftSearch.trim().toLowerCase();
    const list = [
      ...myMutations.map((m) => ({
        ftn: m.fileTrackingNo,
        id: m.id,
        kind: 'W4 Mutation',
        gmcPid: m.gmcPid,
        applicant: `${m.previousOwner} → ${m.newOwner}`,
        wardId: m.wardId,
        stage: m.currentStage,
        officer: m.assignedOfficer,
        slaDeadline: m.slaDeadline,
        isEnd: m.currentStage === 'closed' || m.currentStage === 'rejected',
      })),
      ...myHoldingApps.map((h) => ({
        ftn: h.fileTrackingNo,
        id: h.id,
        kind: 'W1 Holding',
        gmcPid: h.generatedGmcPid ?? 'Pending PID',
        applicant: h.applicantName,
        wardId: h.wardId,
        stage: h.currentStage,
        officer: h.assignedOfficer,
        slaDeadline: h.slaDeadline,
        isEnd: h.currentStage === 'approved' || h.currentStage === 'rejected',
      })),
    ];
    if (!q) return list;
    return list.filter(
      (f) =>
        f.ftn.toLowerCase().includes(q) ||
        f.id.toLowerCase().includes(q) ||
        f.gmcPid.toLowerCase().includes(q) ||
        f.applicant.toLowerCase().includes(q)
    );
  }, [myMutations, myHoldingApps, ftSearch]);

  return (
    <div className="space-y-5">
      <SectionHeader
        title="W4 Mutation of Holding, File Tracking & Document Repository"
        subtitle="30 seeded mutations with Dharitree (ILRMS) & IGR Assam verification, legal exception routing, rollback trail, and QR certificates."
        sowRef="W4, W10 · File Tracking"
        right={
          <div className="flex items-center gap-2 flex-wrap">
            <DemoValueBadge label="Mutation Fee ₹500 · SLA 30d (Demo)" />
            {policy.canUseOfficialAi && (
              <button
                type="button"
                onClick={() =>
                  navigate(
                    `/official-ai?q=${encodeURIComponent('Review mutation cases, disputed legal holds and file tracking rollback rules')}&purpose=${encodeURIComponent('Case Scrutiny')}`
                  )
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-50 border border-indigo-200 text-indigo-700 hover:bg-indigo-100 cursor-pointer"
              >
                <Bot className="w-3.5 h-3.5" /> Ask Official AI
              </button>
            )}
            {policy.canApplyMutation && (
              <button
                onClick={() => {
                  setTab('mutations');
                  setShowNew(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Apply Mutation
              </button>
            )}
          </div>
        }
      />

      <div className={fixedTab ? 'hidden' : 'flex items-center gap-2 border-b border-slate-200 pb-2 flex-wrap'}>
        <button
          onClick={() => setTab('mutations')}
          className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
            tab === 'mutations' ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 border border-slate-200'
          }`}
        >
          W4 Mutations ({mutations.length})
        </button>
        <button
          onClick={() => setTab('file_tracking')}
          className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
            tab === 'file_tracking' ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 border border-slate-200'
          }`}
        >
          Unified File Tracking ({unifiedFiles.length})
        </button>
        <button
          onClick={() => setTab('documents')}
          className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
            tab === 'documents' ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 border border-slate-200'
          }`}
        >
          Document Repository ({allDocuments.length})
        </button>
      </div>

      {tab === 'mutations' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-xs">
            <div className="bg-white rounded-xl border border-slate-200 p-3 shadow-sm"><div className="text-[10px] text-slate-500 uppercase font-semibold">Received</div><div className="text-base font-bold text-slate-900">{mutStats.received}</div></div>
            <div className="bg-white rounded-xl border border-slate-200 p-3 shadow-sm"><div className="text-[10px] text-slate-500 uppercase font-semibold">Pending</div><div className="text-base font-bold text-indigo-700">{mutStats.pending}</div></div>
            <div className="bg-white rounded-xl border border-slate-200 p-3 shadow-sm"><div className="text-[10px] text-slate-500 uppercase font-semibold">Approved / Disposed</div><div className="text-base font-bold text-emerald-700">{mutStats.approved}</div></div>
            <div className="bg-white rounded-xl border border-slate-200 p-3 shadow-sm"><div className="text-[10px] text-slate-500 uppercase font-semibold">Rejected</div><div className="text-base font-bold text-slate-700">{mutStats.rejected}</div></div>
            <div className="bg-white rounded-xl border border-slate-200 p-3 shadow-sm"><div className="text-[10px] text-slate-500 uppercase font-semibold">Overdue SLA</div><div className="text-base font-bold text-rose-700">{mutStats.overdue}</div></div>
          </div>
          <div className="flex gap-2 text-xs">
            {(['OPEN', 'OVERDUE', 'CLOSED', 'ALL'] as const).map((f) => (
              <button
                key={f}
                onClick={() => setMutFilter(f)}
                className={`px-3 py-1 rounded-lg font-semibold cursor-pointer ${
                  mutFilter === f ? 'bg-indigo-600 text-white' : 'bg-white border border-slate-200 text-slate-600'
                }`}
              >
                {f}
              </button>
            ))}
          </div>

          <FormModal
            open={showNew}
            onClose={() => setShowNew(false)}
            title="Apply Ownership Mutation (Auto-Prefill by GMC-PID)"
            subtitle="Mutation application pre-filled by GMC-PID; ₹500 fee paid on submission."
            maxWidth="4xl"
          >
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Property GMC-PID</label>
                  <input required value={form.gmcPid} onChange={(e) => setForm({ ...form, gmcPid: e.target.value })} className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5 font-mono" />
                  {prefillProp && (
                    <div className="text-[11px] text-emerald-700 mt-1">
                      Current Owner: {prefillProp.ownerName} ({prefillProp.holdingNo})
                    </div>
                  )}
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Transfer Type</label>
                  <select value={form.transferType} onChange={(e) => setForm({ ...form, transferType: e.target.value as MutationCase['transferType'] })} className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white">
                    <option value="sale">Sale</option>
                    <option value="gift">Gift</option>
                    <option value="inheritance">Inheritance</option>
                    <option value="partition">Partition</option>
                    <option value="lease">Lease</option>
                    <option value="succession">Succession</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">IGR Assam Deed Ref</label>
                  <input required value={form.igrDeedRef} onChange={(e) => setForm({ ...form, igrDeedRef: e.target.value })} className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5 font-mono" />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">New Owner Name</label>
                  <input required value={form.newOwner} onChange={(e) => setForm({ ...form, newOwner: e.target.value })} className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5" />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">New Owner Phone</label>
                  <input required value={form.newOwnerPhone} onChange={(e) => setForm({ ...form, newOwnerPhone: e.target.value })} className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5" />
                </div>
                <div className="flex items-center pt-4">
                  <label className="inline-flex items-center gap-2 font-medium text-slate-700 cursor-pointer">
                    <input type="checkbox" checked={form.disputed} onChange={(e) => setForm({ ...form, disputed: e.target.checked })} />
                    Disputed / Court Case (routes to Legal)
                  </label>
                </div>
              </div>
              <UpiQrPaymentBox
                amount={mutationFee}
                reference={`MUT-FEE-${form.gmcPid}`}
                label="Mutation Application Fee (UPI QR)"
                compact
              />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowNew(false)} className="px-3.5 py-2 rounded-lg border border-slate-300 text-slate-700 text-xs font-semibold cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 cursor-pointer">
                  Pay {formatINR(mutationFee)} Fee &amp; Submit Mutation
                </button>
              </div>
            </form>
          </FormModal>

          {visibleMutations.slice((mutPage - 1) * 6, mutPage * 6).map((m) => {
            const mutWf =
              workflows.find((w) => w.workflowId === m.workflowId && w.version === m.workflowVersion) ?? workflows[1];
            const stageMeta = getStageMeta(mutWf, m.currentStage);
            const isEnd = stageMeta?.type === 'end';
            const transitions = getAvailableTransitions(mutWf, m.currentStage, { disputed: m.disputed });
            const sla = computeSlaStatus(m.slaDeadline, isEnd);
            const canAct = persona ? canRoleActOnStage(stageMeta, persona.roleId) : false;
            const remarkVal = remarksMap[m.id] ?? '';

            return (
              <div key={m.id} className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono font-bold text-indigo-700 text-sm">{m.id}</span>
                      <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-slate-100 text-slate-700">{m.fileTrackingNo}</span>
                      <StatusBadge label={`v${m.workflowVersion}`} tone="purple" />
                      <StatusBadge label={stageMeta?.label ?? m.currentStage} tone={isEnd ? 'emerald' : m.disputed ? 'amber' : 'indigo'} />
                      <StatusBadge label={`SLA: ${sla.label}`} tone={sla.tone} />
                      {m.disputed && <StatusBadge label="Legal Exception" tone="rose" />}
                    </div>
                    <div className="text-sm font-bold text-slate-900 mt-1">
                      {m.previousOwner} → {m.newOwner}{' '}
                      <span className="text-xs font-normal text-slate-500">
                        ({m.transferType.toUpperCase()} · {m.gmcPid} · {getWardName(m.wardId)})
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="text-right text-xs">
                      <div className="text-slate-500">Fee {formatINR(m.mutationFee)}</div>
                      <div className="font-mono text-[11px] text-slate-600">{m.igrDeedRef}</div>
                    </div>
                    {m.certificateQr && (
                      <button onClick={() => setCertModal(m)} className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 cursor-pointer">
                        QR Certificate
                      </button>
                    )}
                  </div>
                </div>

                {/* External Check Badges */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between">
                    <span className="font-semibold text-slate-700">Dharitree (ILRMS)</span>
                    <StatusBadge label={m.dharitreeStatus} tone={m.dharitreeStatus === 'Verified' ? 'emerald' : 'rose'} />
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between">
                    <span className="font-semibold text-slate-700">IGR Assam Deed Check</span>
                    <StatusBadge label={m.igrMatched ? 'Verified' : 'Mismatch'} tone={m.igrMatched ? 'emerald' : 'amber'} />
                  </div>
                </div>

                {/* Dynamic Workflow Stepper */}
                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                  {mutWf.stages
                    .filter((s) => s.id !== 'rejected' && (s.id !== 'legal_review' || m.disputed))
                    .map((s, idx, arr) => {
                      const active = s.id === m.currentStage;
                      const visited = m.stageHistory.some((h) => h.stage === s.id);
                      return (
                        <React.Fragment key={s.id}>
                          <span
                            className={`px-2 py-0.5 rounded border font-medium flex items-center gap-1 ${
                              active
                                ? 'bg-indigo-600 text-white border-indigo-600'
                                : visited
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : 'bg-slate-50 text-slate-500 border-slate-200'
                            }`}
                          >
                            {s.id === 'legal_review' && <Scale className="w-3 h-3" />}
                            {s.label}
                          </span>
                          {idx < arr.length - 1 && <span className="text-slate-300">→</span>}
                        </React.Fragment>
                      );
                    })}
                </div>

                {/* Doc quick check */}
                <div className="flex flex-wrap gap-2 text-xs">
                  {m.documents.map((d) => (
                    <div key={d.id} className="px-2.5 py-1 rounded border border-slate-200 bg-slate-50 flex items-center gap-2">
                      <span className="font-medium">{d.name}</span>
                      <StatusBadge label={d.status} tone={d.status === 'Verified' ? 'emerald' : 'amber'} />
                      {policy.canVerifyDocs && d.status !== 'Verified' && (
                        <button
                          onClick={() => verifyDocumentItem('MUTATION', m.id, d.id, 'Verified', 'Verified by officer')}
                          className="px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[10px] cursor-pointer"
                        >
                          Verify
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                {!isEnd && (
                  <div className="border-t border-slate-100 pt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <input
                      value={remarkVal}
                      onChange={(e) => setRemarksMap({ ...remarksMap, [m.id]: e.target.value })}
                      placeholder={
                        canAct
                          ? 'Enter scrutiny / hearing / order remarks...'
                          : `Assigned to role: ${stageMeta?.role ?? 'Officer'} (Switch persona to act)`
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
                              transitionMutationCase(
                                m.id,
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
                      {persona && !['citizen', 'business_advertiser'].includes(persona.roleId) && m.stageHistory.length > 0 && (
                        <button
                          onClick={() => rollbackMutationCase(m.id, remarkVal || 'Rolled back for re-check')}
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
          {visibleMutations.length > 0 && (
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
              <TablePagination totalItems={visibleMutations.length} currentPage={mutPage} pageSize={6} onPageChange={setMutPage} />
            </div>
          )}
        </div>
      )}

      {tab === 'file_tracking' && (
        <div className="space-y-4">
          <div className="bg-white p-3.5 rounded-xl border border-slate-200 flex items-center gap-3">
            <Search className="w-4 h-4 text-slate-400" />
            <input
              value={ftSearch}
              onChange={(e) => setFtSearch(e.target.value)}
              placeholder="Search File Tracking No (FTN-...), GMC-PID, Case ID, or Applicant..."
              className="flex-1 text-xs focus:outline-none"
            />
            <button onClick={escalateOverdueFiles} className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold cursor-pointer">
              Escalate Late Files (System)
            </button>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
            <div className="overflow-x-auto max-h-[420px]">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 sticky top-0">
                  <tr>
                    <th className="py-2.5 px-3 font-semibold">File Tracking No</th>
                    <th className="py-2.5 px-3 font-semibold">Workflow &amp; Case</th>
                    <th className="py-2.5 px-3 font-semibold">GMC-PID &amp; Applicant</th>
                    <th className="py-2.5 px-3 font-semibold">Current Officer / Stage</th>
                    <th className="py-2.5 px-3 font-semibold">SLA Timer</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {unifiedFiles.slice((ftPage - 1) * 8, ftPage * 8).map((f) => {
                    const sla = computeSlaStatus(f.slaDeadline, f.isEnd);
                    return (
                      <tr key={f.ftn} className="hover:bg-slate-50">
                        <td className="py-2.5 px-3 font-mono font-bold text-indigo-700">{f.ftn}</td>
                        <td className="py-2.5 px-3">
                          <div className="font-medium text-slate-800">{f.kind}</div>
                          <div className="text-[11px] font-mono text-slate-500">{f.id}</div>
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="font-medium text-slate-800">{f.applicant}</div>
                          <div className="text-[11px] font-mono text-slate-500">{f.gmcPid} · {getWardName(f.wardId)}</div>
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="font-medium text-slate-800">{f.officer}</div>
                          <StatusBadge label={f.stage} tone={f.isEnd ? 'emerald' : 'indigo'} />
                        </td>
                        <td className="py-2.5 px-3">
                          <StatusBadge label={sla.label} tone={sla.tone} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <TablePagination totalItems={unifiedFiles.length} currentPage={ftPage} pageSize={8} onPageChange={setFtPage} />
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-2">
            <h3 className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
              <FolderKanban className="w-4 h-4 text-indigo-600" /> Append-Only Trail Logs (Rollbacks never delete entries)
            </h3>
            <div className="space-y-1.5 max-h-52 overflow-y-auto text-xs">
              {auditLogs.slice(0, 10).map((log) => (
                <div key={log.id} className="p-2 rounded bg-slate-50 border border-slate-100 flex justify-between gap-2">
                  <div>
                    <span className="font-mono font-semibold text-indigo-700">{log.fileTrackingNo ?? log.entityId}</span> ·{' '}
                    <span className="font-semibold">{log.action}</span>{' '}
                    {log.beforeState && log.afterState && <span className="text-slate-500">({log.beforeState} → {log.afterState})</span>}
                    <div className="text-[11px] text-slate-600">{log.remarks}</div>
                  </div>
                  <div className="text-right text-[10px] text-slate-500 shrink-0">{log.actorName}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'documents' && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="py-2.5 px-3 font-semibold">Document &amp; Type</th>
                <th className="py-2.5 px-3 font-semibold">Tags &amp; Linked Case</th>
                <th className="py-2.5 px-3 font-semibold">Retention</th>
                <th className="py-2.5 px-3 font-semibold">Status</th>
                <th className="py-2.5 px-3 font-semibold">Public QR Verify</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {allDocuments.slice((docPage - 1) * 10, docPage * 10).map((d) => (
                <tr key={d.id} className="hover:bg-slate-50">
                  <td className="py-2.5 px-3">
                    <div className="font-semibold text-slate-900">{d.name}</div>
                    <div className="text-[11px] text-slate-500">{d.docType} · Uploaded by {d.uploadedBy}</div>
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="font-mono text-[11px] text-indigo-700">{d.linkedEntityId}</div>
                    <div className="flex gap-1 mt-0.5">
                      {d.tags.map((t) => (
                        <span key={t} className="px-1.5 py-0.2 bg-slate-100 rounded text-[10px] text-slate-600">{t}</span>
                      ))}
                    </div>
                  </td>
                  <td className="py-2.5 px-3 text-slate-600">{d.retentionYears} years</td>
                  <td className="py-2.5 px-3">
                    <StatusBadge label={d.status} tone={d.status === 'Verified' ? 'emerald' : 'amber'} />
                  </td>
                  <td className="py-2.5 px-3">
                    <button
                      onClick={() => navigate(`/verify/${d.qrVerifyCode}`)}
                      className="text-indigo-600 font-mono text-[11px] hover:underline cursor-pointer"
                    >
                      {d.qrVerifyCode} →
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <TablePagination totalItems={allDocuments.length} currentPage={docPage} pageSize={10} onPageChange={setDocPage} />
        </div>
      )}

      {certModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">Signed Mutation Certificate</div>
                <h3 className="text-base font-bold text-slate-900">{certModal.id}</h3>
              </div>
              <button onClick={() => setCertModal(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex items-center gap-4">
              <QrCodeSvg value={certModal.certificateQr ?? certModal.id} size={108} />
              <div className="text-xs space-y-1">
                <div><span className="text-slate-500">GMC-PID:</span> <strong className="font-mono">{certModal.gmcPid}</strong></div>
                <div><span className="text-slate-500">New Owner:</span> <strong>{certModal.newOwner}</strong></div>
                <div><span className="text-slate-500">Previous:</span> {certModal.previousOwner}</div>
                <div><span className="text-slate-500">Effective Date:</span> {certModal.effectiveDate}</div>
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    onClick={() => {
                      setCertModal(null);
                      navigate(`/verify/${certModal.id}`);
                    }}
                    className="text-indigo-600 font-semibold hover:underline cursor-pointer"
                  >
                    Open Public Verification →
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="text-slate-700 font-semibold hover:underline cursor-pointer"
                  >
                    Print / Save PDF
                  </button>
                </div>
              </div>
            </div>
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Effective-dated ownership history appended without overwriting prior owner records.</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
