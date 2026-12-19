import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  BookOpen,
  Bot,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Cpu,
  Download,
  ExternalLink,
  FileEdit,
  FlaskConical,
  Lock,
  Mic,
  Plus,
  Send,
  ShieldCheck,
  Volume2,
} from 'lucide-react';
import { useSrms } from '../context/SrmsContext';
import { PERSONAS } from '../data/seedData';
import {
  KNOWLEDGE_META_BY_ID,
  MODEL_GATEWAY_PROFILES,
  PROMPT_INVENTORY,
} from '../data/aiKnowledgeSeed';
import {
  AcceptanceTestResult,
  AccessPurpose,
  AiDataSnapshot,
  AiQueryResult,
  DraftKind,
  GUIDED_WORKFLOW_PRESETS,
  buildDraftOutput,
  getKnowledgeExpiryState,
  isKnowledgeVisibleToRole,
  isOfficialPersona,
  runAcceptanceSuite,
  runOfficialAiQuery,
} from '../engine/aiEngine';
import { SectionHeader, StatusBadge } from '../components/SharedUi';

interface AiExchange {
  id: string;
  result: AiQueryResult;
  purpose: AccessPurpose;
  timestamp: string;
  reviewed: boolean;
  escalated: boolean;
}

const ACCESS_PURPOSES: AccessPurpose[] = [
  'Case Scrutiny',
  'Dues & Reconciliation',
  'Inspection Preparation',
  'Call Centre Support',
  'Commissioner MIS & Audit',
];

const DRAFT_KIND_LABELS: { id: DraftKind; label: string }[] = [
  { id: 'notesheet', label: 'Office Notesheet' },
  { id: 'summary', label: 'Briefing Summary' },
  { id: 'report', label: 'MIS Report' },
  { id: 'communication', label: 'Official Communication' },
];

export const OfficialAiModule: React.FC = () => {
  const {
    persona,
    knowledgeBase,
    properties,
    holdingApps,
    mutations,
    payments,
    bankScroll,
    notices,
    tradeLicences,
    penalties,
    hoardings,
    grievances,
    callTickets,
    fieldRoutes,
    gisTasks,
    demandBatches,
    securityAudits,
    apiLogs,
    auditLogs,
    updateKnowledgeItemStatus,
    addKnowledgeItem,
    logAiQuery,
    confirmAiReview,
    escalateAiQuery,
  } = useSrms();

  const [searchParams, setSearchParams] = useSearchParams();
  const [tab, setTab] = useState<'assistant' | 'governance' | 'gateway' | 'audit'>('assistant');
  const [purpose, setPurpose] = useState<AccessPurpose>('Case Scrutiny');
  const [query, setQuery] = useState('');
  const [voiceListening, setVoiceListening] = useState(false);
  const [exchanges, setExchanges] = useState<AiExchange[]>([]);

  // Editable draft composer state
  const [draftKind, setDraftKind] = useState<DraftKind>('notesheet');
  const [draftText, setDraftText] = useState('');
  const [activeExchangeId, setActiveExchangeId] = useState<string | null>(null);
  const [copiedDraft, setCopiedDraft] = useState(false);

  // Governed KB creation state
  const [kbTitle, setKbTitle] = useState('');
  const [kbDept, setKbDept] = useState('Revenue Branch');
  const [kbRef, setKbRef] = useState('GMC/CIR-2026/19');
  const [kbContent, setKbContent] = useState('');

  // Acceptance suite state
  const [acceptanceResults, setAcceptanceResults] = useState<AcceptanceTestResult[] | null>(null);

  const initialUrlLaunchDone = useRef(false);

  const dataSnapshot: AiDataSnapshot = useMemo(
    () => ({
      properties,
      holdingApps,
      mutations,
      payments,
      bankScroll,
      notices,
      tradeLicences,
      penalties,
      hoardings,
      grievances,
      callTickets,
      fieldRoutes,
      gisTasks,
      demandBatches,
      securityAudits,
      apiLogs,
    }),
    [
      properties,
      holdingApps,
      mutations,
      payments,
      bankScroll,
      notices,
      tradeLicences,
      penalties,
      hoardings,
      grievances,
      callTickets,
      fieldRoutes,
      gisTasks,
      demandBatches,
      securityAudits,
      apiLogs,
    ]
  );

  const executeQuery = (
    rawQ: string,
    overridePurpose?: AccessPurpose,
    workflowTag?: string,
    asDraft = false
  ) => {
    if (!persona || !isOfficialPersona(persona)) return;
    const trimmed = rawQ.trim();
    if (!trimmed) return;
    const activePurpose = overridePurpose ?? purpose;

    const result = runOfficialAiQuery({
      question: trimmed,
      persona,
      purpose: activePurpose,
      knowledgeBase,
      data: dataSnapshot,
      workflowTag,
    });

    const exId = `EX-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const newExchange: AiExchange = {
      id: exId,
      result,
      purpose: activePurpose,
      timestamp: new Date().toLocaleTimeString(),
      reviewed: false,
      escalated: false,
    };

    setExchanges((prev) => [newExchange, ...prev]);
    setActiveExchangeId(exId);
    setDraftKind(result.recommendedDraftKind);
    setDraftText(result.draftContextText);
    setQuery('');

    logAiQuery(
      trimmed,
      result.citations.map((c) => c.id),
      asDraft ? result.draftContextText : undefined,
      {
        purpose: activePurpose,
        workflow: result.workflowTag,
        refused: result.refused,
        latencyMs: result.latencyMs,
      }
    );
  };

  // Support deep-linking from module "Ask Official AI" triggers: /ai?q=...&purpose=...
  useEffect(() => {
    if (initialUrlLaunchDone.current) return;
    if (!persona || !isOfficialPersona(persona)) return;
    const urlQ = searchParams.get('q');
    const urlPurpose = searchParams.get('purpose') as AccessPurpose | null;
    if (urlPurpose && ACCESS_PURPOSES.includes(urlPurpose)) {
      setPurpose(urlPurpose);
    }
    if (urlQ && urlQ.trim()) {
      initialUrlLaunchDone.current = true;
      executeQuery(urlQ, urlPurpose && ACCESS_PURPOSES.includes(urlPurpose) ? urlPurpose : undefined, 'Contextual Launch');
      setSearchParams({}, { replace: true });
    }
  }, [persona, searchParams]);

  if (!isOfficialPersona(persona)) {
    return (
      <div className="bg-white rounded-2xl border border-rose-200 p-8 text-center max-w-xl mx-auto mt-8 space-y-3 shadow-sm">
        <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
          <Lock className="w-6 h-6" />
        </div>
        <h2 className="text-lg font-bold text-slate-900">Access Restricted: Officials-Only AI Assistant (§13)</h2>
        <p className="text-xs text-slate-600 leading-relaxed">
          The Official AI Assistant is English-only and strictly restricted to MFA-authenticated GMC officials. It is never exposed to citizens, businesses, or public channels.
        </p>
      </div>
    );
  }

  const handleVoiceInput = () => {
    const SpeechRec = (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown }).SpeechRecognition
      || (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;

    if (SpeechRec) {
      try {
        setVoiceListening(true);
        const rec = new SpeechRec() as {
          lang: string;
          interimResults: boolean;
          onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
          onerror: () => void;
          onend: () => void;
          start: () => void;
        };
        rec.lang = 'en-IN';
        rec.interimResults = false;
        rec.onresult = (e) => {
          const transcript = e.results[0]?.[0]?.transcript ?? '';
          if (transcript) setQuery(transcript);
        };
        rec.onerror = () => setVoiceListening(false);
        rec.onend = () => setVoiceListening(false);
        rec.start();
        return;
      } catch {
        setVoiceListening(false);
      }
    }

    setVoiceListening(true);
    window.setTimeout(() => {
      setVoiceListening(false);
      setQuery('Scrutinise pending holding applications and SLA-breached grievances in my scope');
    }, 650);
  };

  const handleReadAloud = (text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text.slice(0, 600));
    utter.lang = 'en-IN';
    window.speechSynthesis.speak(utter);
  };

  const handleSwitchDraftKind = (kind: DraftKind) => {
    setDraftKind(kind);
    const activeEx = exchanges.find((e) => e.id === activeExchangeId) ?? exchanges[0];
    if (!activeEx) return;
    const regenerated = buildDraftOutput({
      kind,
      persona,
      purpose: activeEx.purpose,
      question: activeEx.result.question,
      dataPoints: activeEx.result.dataPoints,
      citations: activeEx.result.citations,
    });
    setDraftText(regenerated);
  };

  const handleCopyDraft = () => {
    if (!draftText) return;
    navigator.clipboard?.writeText(draftText);
    setCopiedDraft(true);
    window.setTimeout(() => setCopiedDraft(false), 1800);
  };

  const handleExportGovernanceJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      exportedBy: `${persona.name} (${persona.roleLabel})`,
      gateways: MODEL_GATEWAY_PROFILES,
      promptInventory: PROMPT_INVENTORY,
      knowledgeBase,
      aiAuditLogs: auditLogs.filter((a) => a.entityType === 'AI_QUERY'),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gmc-official-ai-governance-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const aiAuditLogs = auditLogs.filter((a) => a.entityType === 'AI_QUERY');
  const visibleKb = knowledgeBase.filter((k) => isKnowledgeVisibleToRole(k, persona.roleId));

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Official AI Assistant & Knowledge Governance"
        subtitle="Officials-only (MFA) English text + voice assistant. Grounded in approved GMC Acts, SOPs, and live role-scoped SRMS data — zero unverified guessing or automated actions."
        sowRef="§13 · Official AI"
        right={
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'assistant', label: 'Official AI & Guided Workflows' },
                { id: 'governance', label: `Governed KB (${visibleKb.length})` },
                { id: 'gateway', label: 'Model Gateway & Exit Export' },
                { id: 'audit', label: 'Audit & Acceptance Tests' },
              ] as const
            ).map((tItem) => (
              <button
                key={tItem.id}
                type="button"
                onClick={() => setTab(tItem.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition ${
                  tab === tItem.id
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {tItem.label}
              </button>
            ))}
          </div>
        }
      />

      {tab === 'assistant' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left Column: Query + Guided Workflows + Exchanges */}
          <div className="lg:col-span-7 space-y-4">
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                  <Bot className="w-4 h-4 text-indigo-600" />
                  <span>Scoped Query Console ({persona.scope.toUpperCase()})</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-semibold text-slate-500">Purpose:</span>
                  <select
                    value={purpose}
                    onChange={(e) => setPurpose(e.target.value as AccessPurpose)}
                    className="border border-slate-200 rounded-lg px-2 py-1 text-xs bg-slate-50 font-medium text-slate-800"
                  >
                    {ACCESS_PURPOSES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex gap-2">
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') executeQuery(query);
                  }}
                  placeholder="Ask in English (e.g. 'Check HLD-2026-1001 eligibility' or 'Show GMC-NRZ-W01-0001 dues')..."
                  className="flex-1 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <button
                  type="button"
                  onClick={handleVoiceInput}
                  title="English Voice Input"
                  className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1 cursor-pointer ${
                    voiceListening
                      ? 'bg-rose-50 border-rose-300 text-rose-700 animate-pulse'
                      : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Mic className="w-3.5 h-3.5" /> {voiceListening ? 'Listening...' : 'Voice'}
                </button>
                <button
                  type="button"
                  onClick={() => executeQuery(query)}
                  className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" /> Ask
                </button>
                <button
                  type="button"
                  onClick={() => executeQuery(query, undefined, 'Draft Note', true)}
                  className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <FileEdit className="w-3.5 h-3.5" /> Draft
                </button>
              </div>

              {/* Guided Workflows */}
              <div className="pt-1">
                <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                  Guided Official Workflows
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {GUIDED_WORKFLOW_PRESETS.map((wf) => (
                    <button
                      key={wf.id}
                      type="button"
                      onClick={() => {
                        setPurpose(wf.purpose);
                        executeQuery(wf.samplePrompt, wf.purpose, wf.title);
                      }}
                      className="text-left p-2.5 rounded-lg border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/40 transition cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-bold text-slate-800">{wf.title}</span>
                        <span className="text-[10px] font-mono text-indigo-600">{wf.sowCapability}</span>
                      </div>
                      <p className="text-[11px] text-slate-500 truncate mt-0.5">{wf.samplePrompt}</p>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Exchange Feed */}
            <div className="space-y-3">
              {exchanges.length === 0 && (
                <div className="bg-slate-50 border border-dashed border-slate-300 rounded-xl p-6 text-center text-xs text-slate-500">
                  Run a query or select a Guided Workflow above. All responses cite approved GMC sources and respect your{' '}
                  <strong>{persona.scope.toUpperCase()}</strong> permission boundary.
                </div>
              )}
              {exchanges.map((ex) => (
                <div
                  key={ex.id}
                  onClick={() => {
                    setActiveExchangeId(ex.id);
                    setDraftKind(ex.result.recommendedDraftKind);
                    setDraftText(ex.result.draftContextText);
                  }}
                  className={`bg-white rounded-xl border p-4 shadow-sm space-y-3 cursor-pointer transition ${
                    activeExchangeId === ex.id ? 'border-indigo-400 ring-1 ring-indigo-200' : 'border-slate-200'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <StatusBadge
                        label={ex.result.refused ? 'Grounded Refusal' : 'Grounded Response'}
                        tone={ex.result.refused ? 'rose' : 'emerald'}
                      />
                      <StatusBadge label={ex.purpose} tone="indigo" />
                      {ex.result.piiMasked && <StatusBadge label="PII Masked" tone="amber" />}
                      {ex.result.deptRedacted && <StatusBadge label="Security Redacted" tone="slate" />}
                    </div>
                    <div className="flex items-center gap-2 text-[11px] text-slate-400 font-mono">
                      <span>{ex.result.latencyMs} ms</span>
                      <span>·</span>
                      <span>{ex.timestamp}</span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleReadAloud(ex.result.answer);
                        }}
                        title="Read response aloud"
                        className="p-1 rounded hover:bg-slate-100 text-slate-600 cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="text-xs font-bold text-slate-900">Q: {ex.result.question}</div>
                  <div className="text-xs text-slate-700 whitespace-pre-line leading-relaxed bg-slate-50 rounded-lg p-3 border border-slate-100">
                    {ex.result.answer}
                  </div>

                  {ex.result.citations.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {ex.result.citations.map((c) => (
                        <span
                          key={c.id}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-50 border border-indigo-200 text-[10px] font-medium text-indigo-800"
                        >
                          <BookOpen className="w-3 h-3" /> {c.id} · {c.sourceRef} (Eff. {c.effectiveDate})
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100">
                    <span className="text-[11px] text-slate-500">Scope: {ex.result.scopeSummary}</span>
                    <div className="flex items-center gap-2">
                      {(ex.result.escalationRecommended || !ex.escalated) && (
                        <button
                          type="button"
                          disabled={ex.escalated}
                          onClick={(e) => {
                            e.stopPropagation();
                            escalateAiQuery(
                              ex.result.question,
                              ex.result.refused ? 'Ungrounded query / missing KB' : 'Officer escalation requested'
                            );
                            setExchanges((prev) =>
                              prev.map((item) => (item.id === ex.id ? { ...item, escalated: true } : item))
                            );
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-amber-300 bg-amber-50 text-amber-800 text-[11px] font-semibold disabled:opacity-50 cursor-pointer"
                        >
                          <AlertTriangle className="w-3 h-3" /> {ex.escalated ? 'Escalated' : 'Escalate'}
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={ex.reviewed}
                        onClick={(e) => {
                          e.stopPropagation();
                          confirmAiReview(ex.result.question);
                          setExchanges((prev) =>
                            prev.map((item) => (item.id === ex.id ? { ...item, reviewed: true } : item))
                          );
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-semibold disabled:opacity-50 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3 h-3" /> {ex.reviewed ? 'Human Review Confirmed' : 'Confirm Human Review'}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right Column: Editable Draft Composer */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-3 sticky top-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <FileEdit className="w-4 h-4 text-indigo-600" /> Editable Draft Composer
                </h3>
                <StatusBadge label="Human Sign-Off Required" tone="amber" />
              </div>

              <div className="flex flex-wrap gap-1.5">
                {DRAFT_KIND_LABELS.map((dk) => (
                  <button
                    key={dk.id}
                    type="button"
                    onClick={() => handleSwitchDraftKind(dk.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                      draftKind === dk.id
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {dk.label}
                  </button>
                ))}
              </div>

              <textarea
                rows={15}
                value={draftText}
                onChange={(e) => setDraftText(e.target.value)}
                placeholder="Run any query or click 'Draft' to generate an editable office notesheet, MIS report, or official communication..."
                className="w-full border border-slate-200 rounded-xl p-3 text-xs font-mono text-slate-800 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />

              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-slate-500">Zero automated SRMS state changes.</span>
                <button
                  type="button"
                  disabled={!draftText}
                  onClick={handleCopyDraft}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white text-xs font-semibold cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" /> {copiedDraft ? 'Copied!' : 'Copy Draft'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'governance' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 space-y-3">
            {visibleKb.map((k) => {
              const meta = KNOWLEDGE_META_BY_ID[k.id];
              const expiryState = getKnowledgeExpiryState(k.expiryDate);
              return (
                <div key={k.id} className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-2 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono font-bold text-indigo-700">{k.id}</span>
                      <StatusBadge label={`v${k.version}`} tone="slate" />
                      {meta && <StatusBadge label={meta.docCategory} tone="sky" />}
                      <StatusBadge
                        label={k.status}
                        tone={k.status === 'PUBLISHED' ? 'emerald' : k.status === 'DRAFT' ? 'amber' : 'slate'}
                      />
                      {expiryState !== 'VALID' && <StatusBadge label={expiryState} tone="rose" />}
                    </div>
                    <span className="text-[11px] text-slate-500 font-mono">
                      Eff: {k.effectiveDate} · Exp: {k.expiryDate}
                    </span>
                  </div>

                  <div className="font-bold text-slate-900 text-sm">{k.title}</div>
                  <p className="text-slate-600 leading-relaxed">{k.content}</p>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-slate-500 border-t border-slate-100">
                    <span>
                      Owner: <strong>{meta?.contentOwner ?? k.department}</strong> · Ref: <code>{k.sourceRef}</code>
                    </span>
                    <div className="flex items-center gap-2">
                      {meta?.officialSourceUrl && (
                        <a
                          href={meta.officialSourceUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-indigo-600 hover:underline font-semibold"
                        >
                          Portal <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                      {['data_steward', 'commissioner', 'system_admin'].includes(persona.roleId) && (
                        <>
                          {k.status !== 'PUBLISHED' && (
                            <button
                              type="button"
                              onClick={() => updateKnowledgeItemStatus(k.id, 'PUBLISHED')}
                              className="px-2.5 py-1 rounded bg-emerald-600 text-white font-semibold cursor-pointer"
                            >
                              Approve &amp; Publish
                            </button>
                          )}
                          {k.status === 'PUBLISHED' && (
                            <button
                              type="button"
                              onClick={() => updateKnowledgeItemStatus(k.id, 'ROLLED_BACK')}
                              className="px-2.5 py-1 rounded border border-slate-300 text-slate-700 font-semibold cursor-pointer"
                            >
                              Roll Back
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="lg:col-span-4">
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-3 text-xs">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                <Plus className="w-4 h-4 text-indigo-600" /> Propose New KB Circular (Draft)
              </h3>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Title</label>
                <input
                  value={kbTitle}
                  onChange={(e) => setKbTitle(e.target.value)}
                  placeholder="e.g. Circular: Rebate on Early Tax Payment"
                  className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Department</label>
                <input
                  value={kbDept}
                  onChange={(e) => setKbDept(e.target.value)}
                  className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Source Ref</label>
                <input
                  value={kbRef}
                  onChange={(e) => setKbRef(e.target.value)}
                  className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5 font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Approved Content</label>
                <textarea
                  rows={4}
                  value={kbContent}
                  onChange={(e) => setKbContent(e.target.value)}
                  placeholder="Enter verified circular / SOP text..."
                  className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5"
                />
              </div>
              <button
                type="button"
                disabled={!kbTitle.trim() || !kbContent.trim()}
                onClick={() => {
                  const kws = kbTitle
                    .toLowerCase()
                    .split(/\W+/)
                    .filter((w) => w.length > 3);
                  addKnowledgeItem(kbTitle.trim(), kbDept.trim(), kbRef.trim(), kbContent.trim(), kws);
                  setKbTitle('');
                  setKbContent('');
                }}
                className="w-full py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white font-semibold cursor-pointer"
              >
                Submit Draft to KB
              </button>
            </div>
          </div>
        </div>
      )}

      {tab === 'gateway' && (
        <div className="space-y-5">
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <Cpu className="w-4 h-4 text-indigo-600" /> Sovereign Model Gateway &amp; Exit Portability
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                India-hosted model endpoints with zero-training guarantee and vendor-independent JSON exit export.
              </p>
            </div>
            <button
              type="button"
              onClick={handleExportGovernanceJson}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> Export KB &amp; AI Audit JSON
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {MODEL_GATEWAY_PROFILES.map((gw) => (
              <div key={gw.id} className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-indigo-700">{gw.id}</span>
                  <StatusBadge label={gw.status} tone={gw.status === 'Active' ? 'emerald' : 'slate'} />
                </div>
                <div className="font-bold text-slate-900 text-sm">{gw.name}</div>
                <div className="text-slate-600">{gw.providerType} · {gw.region}</div>
                <div className="p-2 rounded bg-slate-50 font-mono text-[11px] text-slate-700">{gw.modelVersion}</div>
                <div className="flex justify-between text-[11px] text-slate-500 pt-1">
                  <span>{gw.rateLimitRpm} RPM</span>
                  <span>₹{gw.costPer1kTokensInr}/1k tok</span>
                  <span>~{gw.avgLatencyMs} ms</span>
                </div>
                <div className="text-[11px] text-emerald-700 font-semibold flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" /> Zero-Training Guarantee
                </div>
              </div>
            ))}
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-3">
            <h3 className="text-sm font-bold text-slate-900">Governed Prompt Inventory</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-600 uppercase text-[10px]">
                  <tr>
                    <th className="p-2.5">ID</th>
                    <th className="p-2.5">Prompt Template</th>
                    <th className="p-2.5">Workflow</th>
                    <th className="p-2.5">Guardrail</th>
                    <th className="p-2.5">Version</th>
                    <th className="p-2.5">Evaluated</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {PROMPT_INVENTORY.map((p) => (
                    <tr key={p.id}>
                      <td className="p-2.5 font-mono font-bold text-indigo-700">{p.id}</td>
                      <td className="p-2.5 font-semibold text-slate-800">{p.name}</td>
                      <td className="p-2.5 text-slate-600">{p.workflow}</td>
                      <td className="p-2.5 text-slate-600">{p.guardrail}</td>
                      <td className="p-2.5 font-mono">{p.version}</td>
                      <td className="p-2.5 font-mono text-slate-500">{p.lastEvaluated}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'audit' && (
        <div className="space-y-5">
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <FlaskConical className="w-4 h-4 text-indigo-600" /> Official AI Acceptance Suite (AT-01–AT-06)
                </h3>
                <p className="text-xs text-slate-500">
                  Verifies grounding, zero-hallucination refusal, citizen RBAC block, ward isolation, PII masking, and latency SLA.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setAcceptanceResults(
                    runAcceptanceSuite({
                      knowledgeBase,
                      data: dataSnapshot,
                      personas: PERSONAS,
                    })
                  )
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
              >
                <ClipboardCheck className="w-3.5 h-3.5" /> Run Acceptance Suite
              </button>
            </div>

            {acceptanceResults && (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 text-slate-600 uppercase text-[10px]">
                    <tr>
                      <th className="p-2.5">Test ID</th>
                      <th className="p-2.5">Criterion</th>
                      <th className="p-2.5">Threshold</th>
                      <th className="p-2.5">Observed</th>
                      <th className="p-2.5">Result</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {acceptanceResults.map((r) => (
                      <tr key={r.id}>
                        <td className="p-2.5 font-mono font-bold text-indigo-700">{r.id}</td>
                        <td className="p-2.5 font-semibold text-slate-800">{r.criterion}</td>
                        <td className="p-2.5 text-slate-600">{r.threshold}</td>
                        <td className="p-2.5 font-mono text-[11px] text-slate-700">{r.actual}</td>
                        <td className="p-2.5">
                          <StatusBadge label={r.passed ? 'PASS' : 'FAIL'} tone={r.passed ? 'emerald' : 'rose'} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-3">
            <h3 className="text-sm font-bold text-slate-900">AI Governance Audit Trail ({aiAuditLogs.length})</h3>
            <div className="space-y-2 max-h-80 overflow-y-auto">
              {aiAuditLogs.length === 0 && (
                <div className="text-xs text-slate-500 py-4 text-center">No AI audit events logged yet.</div>
              )}
              {aiAuditLogs.map((log) => (
                <div key={log.id} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs flex flex-wrap justify-between gap-2">
                  <div>
                    <span className="font-mono font-bold text-indigo-700 mr-2">{log.action}</span>
                    <span className="font-semibold text-slate-800">{log.actorName}</span>
                    <span className="text-slate-500 ml-1">({log.actorRole})</span>
                    <div className="text-[11px] text-slate-600 mt-0.5">{log.remarks}</div>
                  </div>
                  <span className="font-mono text-[10px] text-slate-400">{log.timestamp}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
