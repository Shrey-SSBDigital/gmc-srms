import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  ApiIntegrationLog,
  AuditLogEntry,
  BankScrollEntry,
  CallCentreTicket,
  DemandRevisionRequest,
  DemandRollBatch,
  DocumentItem,
  FieldRouteAssignment,
  GisChangeTask,
  GrievanceTicket,
  HoardingLicence,
  HoldingApplication,
  KnowledgeItem,
  LanguageCode,
  LegalNoticeCase,
  MasterDataVersion,
  MutationCase,
  PaymentTransaction,
  PenaltyCase,
  Persona,
  Property,
  RevenueHead,
  SecurityAuditFinding,
  StubDemandItem,
  TradeLicence,
  WorkflowAction,
  WorkflowDefinition,
} from '../types/srms';
import {
  INITIAL_API_LOGS,
  INITIAL_AUDIT_LOGS,
  INITIAL_BANK_SCROLL,
  INITIAL_CALL_CENTRE,
  INITIAL_DEMAND_BATCHES,
  INITIAL_DEMAND_REVISIONS,
  INITIAL_FIELD_ROUTES,
  INITIAL_GIS_TASKS,
  INITIAL_HOLDING_APPS,
  INITIAL_KNOWLEDGE_BASE,
  INITIAL_MASTER_DATA,
  INITIAL_NOTICES,
  INITIAL_PAYMENTS,
  INITIAL_PENALTIES,
  INITIAL_SECURITY_AUDITS,
  INITIAL_STUB_DEMANDS,
  INITIAL_WORKFLOWS,
  PERSONAS,
  WARDS,
  ZONES,
  generateSeedGrievances,
  generateSeedHoardings,
  generateSeedMutations,
  generateSeedProperties,
  generateSeedTradeLicences,
} from '../data/seedData';
import {
  DharitreeIlrmsAdapter,
  ESignAdapter,
  GisParcelAdapter,
  IgrAssamAdapter,
  NotificationAdapter,
  NotificationDispatchResult,
  PaymentGatewayAdapter,
  calculateArvAndTax,
  computeExplainableRiskScore,
  getMasterNumbers,
} from '../adapters/externalAdapters';
import { getAvailableTransitions, getNextSlaDeadline, getStageMeta } from '../engine/workflowEngine';
import { TRANSLATIONS } from '../i18n/translations';

const STORAGE_KEY = 'gmc_srms_data_v6';

interface PersistedState {
  personaId: string | null;
  mfaVerifiedSession: boolean;
  lang: LanguageCode;
  properties: Property[];
  holdingApps: HoldingApplication[];
  mutations: MutationCase[];
  payments: PaymentTransaction[];
  bankScroll: BankScrollEntry[];
  notices: LegalNoticeCase[];
  tradeLicences: TradeLicence[];
  penalties: PenaltyCase[];
  hoardings: HoardingLicence[];
  grievances: GrievanceTicket[];
  callTickets: CallCentreTicket[];
  stubDemands: StubDemandItem[];
  fieldRoutes: FieldRouteAssignment[];
  gisTasks: GisChangeTask[];
  securityAudits: SecurityAuditFinding[];
  apiLogs: ApiIntegrationLog[];
  workflows: WorkflowDefinition[];
  masterData: MasterDataVersion[];
  knowledgeBase: KnowledgeItem[];
  demandBatches: DemandRollBatch[];
  demandRevisions: DemandRevisionRequest[];
  auditLogs: AuditLogEntry[];
}

function buildInitialState(): PersistedState {
  const properties = generateSeedProperties(300);
  return {
    personaId: null, // Starts on Landing Page so user sees all roles & login/MFA flow
    mfaVerifiedSession: false,
    lang: 'en',
    properties,
    holdingApps: INITIAL_HOLDING_APPS,
    mutations: generateSeedMutations(properties, 30),
    payments: INITIAL_PAYMENTS,
    bankScroll: INITIAL_BANK_SCROLL,
    notices: INITIAL_NOTICES,
    tradeLicences: generateSeedTradeLicences(properties, 40),
    penalties: INITIAL_PENALTIES,
    hoardings: generateSeedHoardings(25),
    grievances: generateSeedGrievances(properties, 50),
    callTickets: INITIAL_CALL_CENTRE,
    stubDemands: INITIAL_STUB_DEMANDS,
    fieldRoutes: INITIAL_FIELD_ROUTES,
    gisTasks: INITIAL_GIS_TASKS,
    securityAudits: INITIAL_SECURITY_AUDITS,
    apiLogs: INITIAL_API_LOGS,
    workflows: INITIAL_WORKFLOWS,
    masterData: INITIAL_MASTER_DATA,
    knowledgeBase: INITIAL_KNOWLEDGE_BASE,
    demandBatches: INITIAL_DEMAND_BATCHES,
    demandRevisions: INITIAL_DEMAND_REVISIONS,
    auditLogs: INITIAL_AUDIT_LOGS,
  };
}

function mergeKnowledgeBase(saved: KnowledgeItem[] | undefined): KnowledgeItem[] {
  const byId = new Map<string, KnowledgeItem>();
  (saved ?? []).forEach((k) => byId.set(k.id, k));
  INITIAL_KNOWLEDGE_BASE.forEach((seed) => {
    const existing = byId.get(seed.id);
    if (!existing || seed.version > existing.version) {
      byId.set(seed.id, seed);
    }
  });
  return Array.from(byId.values());
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return buildInitialState();
    const parsed = JSON.parse(raw) as PersistedState;
    if (!parsed.properties?.length || !parsed.workflows?.length) return buildInitialState();
    return {
      ...parsed,
      demandRevisions: parsed.demandRevisions ?? INITIAL_DEMAND_REVISIONS,
      knowledgeBase: mergeKnowledgeBase(parsed.knowledgeBase),
    };
  } catch {
    return buildInitialState();
  }
}

interface SrmsContextValue extends PersistedState {
  persona: Persona | null;
  mfaPendingPersona: Persona | null;
  lang: LanguageCode;
  setLang: (l: LanguageCode) => void;
  t: (typeof TRANSLATIONS)['en'];
  scopedProperties: Property[];
  allDocuments: DocumentItem[];
  notifications: NotificationDispatchResult[];
  toast: string | null;
  clearToast: () => void;

  // Auth & MFA
  startLogin: (username: string, password: string) => { ok: boolean; requiresMfa?: boolean; error?: string };
  verifyMfa: (code: string) => boolean;
  cancelMfa: () => void;
  switchPersonaDirect: (personaId: string) => void;
  logout: () => void;
  resetTesterDemoData: () => void;
  resetDemoData: () => void;

  // Core Workflows & Actions
  submitHoldingApplication: (input: {
    applicantName: string;
    applicantPhone: string;
    wardId: string;
    roadCategory: 'A' | 'B' | 'C';
    address: string;
    usageType: Property['usageType'];
    constructionType: Property['constructionType'];
    builtUpAreaSqFt: number;
    floors: number;
    buildingAgeYears: number;
    existingGmcPid?: string;
    occupancy?: 'Self-occupied' | 'Rented' | 'Mixed';
    uploadedDocNames?: string[];
  }) => HoldingApplication;
  transitionHoldingApp: (appId: string, toStage: string, action: WorkflowAction, remarks: string) => void;
  rollbackHoldingApp: (appId: string, remarks: string) => void;
  verifyDocumentItem: (
    entityType: 'HOLDING_APP' | 'MUTATION',
    entityId: string,
    docId: string,
    status: DocumentItem['status'],
    remarks: string
  ) => void;
  submitMutationCase: (input: {
    gmcPid: string;
    transferType: MutationCase['transferType'];
    newOwner: string;
    newOwnerPhone: string;
    igrDeedRef: string;
    disputed: boolean;
  }) => MutationCase | null;
  transitionMutationCase: (caseId: string, toStage: string, action: WorkflowAction, remarks: string) => void;
  rollbackMutationCase: (caseId: string, remarks: string) => void;
  mergeDuplicateProperty: (duplicatePid: string, targetPid: string) => void;
  addSubPropertyUnit: (parentPid: string, input: { unitLabel: string; floor: string; usage: 'residential' | 'commercial' | 'industrial'; areaSqFt: number; ownerName: string }) => void;
  payTaxOrFee: (input: {
    gmcPid: string;
    amount: number;
    gateway: 'UPI' | 'Net Banking' | 'Card' | 'Field POS';
    head: RevenueHead;
    payerName?: string;
    simulateOutcome?: 'Success' | 'Failed' | 'Pending';
  }) => PaymentTransaction;
  retryFailedPayment: (paymentId: string) => PaymentTransaction | null;
  runDemandRoll: (zoneScope: string, surchargeRatePct?: number) => DemandRollBatch;
  approveDemandRoll: (batchId: string) => void;
  requestDemandRevision: (input: {
    gmcPid: string;
    adjustmentType: DemandRevisionRequest['adjustmentType'];
    deltaAmount: number;
    reason: string;
  }) => DemandRevisionRequest | null;
  reviewDemandRevision: (revisionId: string, approve: boolean, remarks: string) => void;
  reconcileScrollItem: (scrollId: string, action: 'match' | 'adjust' | 'refund', remarks: string) => void;
  issueLegalNotice: (input: {
    gmcPid: string;
    noticeType: LegalNoticeCase['noticeType'];
    legalProvision: string;
    remarks: string;
  }) => void;
  updateLegalNotice: (
    noticeId: string,
    updates: Partial<Pick<LegalNoticeCase, 'objectionFiled' | 'hearingDate' | 'speakingOrder' | 'appealStatus' | 'paymentPlan'>>
  ) => void;
  applyTradeLicence: (input: { businessName: string; ownerName: string; ownerPhone: string; category: string; annualFee: number; wardId: string; gmcPid: string }) => TradeLicence;
  recordTradeLicenceInspection: (tlNo: string) => void;
  approveOrRenewTradeLicence: (tlNo: string, action: 'Valid' | 'Suspended') => void;
  createSmartPenalty: (input: {
    establishmentName: string;
    ownerName: string;
    tlNo?: string;
    gmcPid?: string;
    wardId: string;
    violationCode: string;
    violationLabel: string;
    systemCalculatedPenalty: number;
    approvedPenalty: number;
    gpsCoords: string;
    remarks: string;
    ownerAckStatus: PenaltyCase['ownerAckStatus'];
  }) => PenaltyCase;
  remindOrEscalatePenalty: (penaltyRefNo: string, mode: 'remind' | 'escalate' | 'seal') => void;
  payPenalty: (penaltyRefNo: string) => void;
  applyHoarding: (input: { agencyName: string; location: string; wardId: string; sizeSqFt: number; type: HoardingLicence['type'] }) => HoardingLicence;
  advanceHoardingStage: (
    gmcHid: string,
    nextStatus: HoardingLicence['status'],
    remarks: string,
    transferAgency?: string
  ) => void;
  detectUnauthorisedHoarding: (location: string, wardId: string, sizeSqFt: number) => void;
  flagOrRemoveHoarding: (gmcHid: string, status: HoardingLicence['status']) => void;
  assignFieldRoute: (wardId: string, collectorName: string, targetCount: number) => void;
  recordFieldVisitCollection: (routeId: string, collectedAmount: number) => void;
  matchFieldRouteByFinance: (routeId: string) => void;
  createCallCentreTicket: (input: { callerName: string; callerPhone: string; channel: CallCentreTicket['channel']; category: GrievanceTicket['category']; wardId: string; subject: string }) => void;
  createSurveyChangeTask: (input: { gmcPid: string; detectionSource: GisChangeTask['detectionSource']; detectedChange: string; detectedSqFt: number; estimatedTaxDelta: number }) => void;
  verifySurveySite: (id: string) => void;
  createSecurityAuditFinding: (input: { title: string; severity: SecurityAuditFinding['severity']; module: string }) => void;
  runAutoMatchScroll: () => void;
  escalateOverdueFiles: () => void;
  reuploadDocumentItem: (entityType: 'HOLDING_APP' | 'MUTATION', entityId: string, docId: string) => void;
  confirmAiReview: (question: string) => void;
  createStubDemand: (input: { head: StubDemandItem['head']; gmcPid: string; applicantName: string; wardId: string; description: string; amount: number }) => void;
  requestServiceDemand: (input: { head: StubDemandItem['head']; gmcPid: string; wardId: string; description: string }) => void;
  approveServiceDemand: (id: string, amount: number) => void;
  payStubDemand: (id: string) => void;
  submitGrievance: (input: {
    channel?: GrievanceTicket['channel'];
    category: GrievanceTicket['category'];
    gmcPid?: string;
    wardId: string;
    subject: string;
    description: string;
  }) => GrievanceTicket;
  resolveGrievance: (id: string, remarks: string, mode?: 'resolve' | 'escalate' | 'close' | 'reopen') => void;
  confirmGisChangeTask: (id: string, confirm: boolean) => void;
  updateSecurityFinding: (id: string, status: SecurityAuditFinding['status'], notes: string) => void;
  retryApiLog: (id: string) => void;
  saveWorkflowDefinition: (def: WorkflowDefinition, status: WorkflowDefinition['status'], remarks: string) => void;
  proposeMasterDataVersion: (
    category: MasterDataVersion['category'],
    title: string,
    changelog: string,
    effectiveFrom: string,
    rules: { key: string; label: string; value: string; isDemoValue?: boolean }[]
  ) => void;
  approveOrRollbackMasterData: (id: string, status: 'APPROVED' | 'ARCHIVED') => void;
  updateMasterDataRules: (id: string, rules: MasterDataVersion['rules'], effectiveFrom: string, changelog: string) => void;
  updateKnowledgeItemStatus: (id: string, status: KnowledgeItem['status']) => void;
  addKnowledgeItem: (title: string, department: string, sourceRef: string, content: string, keywords: string[]) => void;
  logAiQuery: (
    question: string,
    citedIds: string[],
    draftNote?: string,
    meta?: { purpose?: string; workflow?: string; refused?: boolean; latencyMs?: number }
  ) => void;
  escalateAiQuery: (question: string, reason: string) => void;
}

const SrmsContext = createContext<SrmsContextValue | null>(null);

export const SrmsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PersistedState>(loadInitialState);
  const [mfaPendingPersona, setMfaPendingPersona] = useState<Persona | null>(null);
  const [notifications, setNotifications] = useState<NotificationDispatchResult[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors in browser storage
    }
  }, [state]);

  const showToast = (msg: string) => setToast(msg);
  const clearToast = () => setToast(null);

  const persona = useMemo(
    () => (state.personaId ? PERSONAS.find((p) => p.id === state.personaId) ?? null : null),
    [state.personaId]
  );

  const setLang = (lang: LanguageCode) => setState((prev) => ({ ...prev, lang }));
  const t = TRANSLATIONS[state.lang];

  const appendAudit = (
    prevLogs: AuditLogEntry[],
    entry: Omit<AuditLogEntry, 'id' | 'timestamp'>,
    overrideActor?: Persona
  ): AuditLogEntry[] => {
    const actor = overrideActor ?? persona;
    const newEntry: AuditLogEntry = {
      ...entry,
      actorId: entry.actorId || actor?.id || 'system',
      actorName: entry.actorName || actor?.name || 'System',
      actorRole: entry.actorRole || actor?.roleLabel || 'System',
      id: `AUD-${Math.floor(1000 + Math.random() * 9000)}-${Date.now().toString().slice(-3)}`,
      timestamp: new Date().toISOString(),
    };
    return [newEntry, ...prevLogs];
  };

  const pushNotif = (channels: ('WhatsApp' | 'SMS' | 'Email' | 'Push')[], recipient: string, template: string) => {
    const res = NotificationAdapter.dispatch(channels, recipient, template);
    setNotifications((prev) => [...res, ...prev].slice(0, 40));
  };

  const startLogin: SrmsContextValue['startLogin'] = (username, password) => {
    const found = PERSONAS.find(
      (p) => p.username.toLowerCase() === username.trim().toLowerCase() && p.password === password
    );
    if (!found) {
      return { ok: false, error: 'Invalid demo username or password.' };
    }
    if (found.mfaRequired) {
      setMfaPendingPersona(found);
      return { ok: true, requiresMfa: true };
    }
    setMfaPendingPersona(null);
    setState((prev) => ({
      ...prev,
      personaId: found.id,
      mfaVerifiedSession: true,
      auditLogs: appendAudit(
        prev.auditLogs,
        {
          entityType: 'AUTH',
          entityId: found.id,
          actorId: found.id,
          actorName: found.name,
          actorRole: found.roleLabel,
          action: 'LOGIN_SUCCESS',
          afterState: 'Authenticated (External Portal)',
          remarks: `Signed in as ${found.roleLabel}`,
        },
        found
      ),
    }));
    showToast(`Signed in as ${found.name} (${found.roleLabel})`);
    return { ok: true, requiresMfa: false };
  };

  const verifyMfa: SrmsContextValue['verifyMfa'] = (code) => {
    if (!mfaPendingPersona) return false;
    if (code.trim() !== mfaPendingPersona.mfaCode && code.trim() !== '000000') {
      return false;
    }
    const logged = mfaPendingPersona;
    setMfaPendingPersona(null);
    setState((prev) => ({
      ...prev,
      personaId: logged.id,
      mfaVerifiedSession: true,
      auditLogs: appendAudit(
        prev.auditLogs,
        {
          entityType: 'AUTH',
          entityId: logged.id,
          actorId: logged.id,
          actorName: logged.name,
          actorRole: logged.roleLabel,
          action: 'MFA_LOGIN_VERIFIED',
          afterState: `Authenticated (${logged.scope.toUpperCase()})`,
          remarks: `Official MFA verified for ${logged.roleLabel}`,
        },
        logged
      ),
    }));
    showToast(`MFA Verified · Welcome ${logged.name}`);
    return true;
  };

  const cancelMfa = () => setMfaPendingPersona(null);

  const switchPersonaDirect = (personaId: string) => {
    const found = PERSONAS.find((p) => p.id === personaId);
    if (!found) return;
    setMfaPendingPersona(null);
    setState((prev) => ({
      ...prev,
      personaId: found.id,
      mfaVerifiedSession: true,
      auditLogs: appendAudit(
        prev.auditLogs,
        {
          entityType: 'AUTH',
          entityId: found.id,
          actorId: found.id,
          actorName: found.name,
          actorRole: found.roleLabel,
          action: 'DEMO_ROLE_SWITCH',
          afterState: found.roleLabel,
          remarks: `Quick demo switch to ${found.name} (${found.scope})`,
        },
        found
      ),
    }));
    showToast(`Active role: ${found.roleLabel} (${found.name})`);
  };

  const logout = () => {
    setMfaPendingPersona(null);
    setState((prev) => ({ ...prev, personaId: null, mfaVerifiedSession: false }));
  };

  const resetTesterDemoData = () => {
    const fresh = buildInitialState();
    const isCitizenTester = (val?: string) => (val ?? '').toLowerCase().includes('vikram talukdar');
    const isBusinessTester = (val?: string) => {
      const s = (val ?? '').toLowerCase();
      return s.includes('rohan das') || s.includes('brahmaputra mart');
    };
    const isTesterPid = (pid?: string) => pid === 'GMC-EVZ-W04-0016';

    setState((prev) => ({
      ...prev,
      properties: [
        ...prev.properties.filter((p) => !isCitizenTester(p.ownerName) && !isTesterPid(p.gmcPid)),
        ...fresh.properties.filter((p) => isCitizenTester(p.ownerName) || isTesterPid(p.gmcPid)),
      ],
      holdingApps: prev.holdingApps.filter((a) => !isCitizenTester(a.applicantName)),
      mutations: prev.mutations.filter((m) => !isCitizenTester(m.previousOwner) && !isCitizenTester(m.newOwner)),
      notices: [
        ...prev.notices.filter((n) => !isCitizenTester(n.ownerName) && !isTesterPid(n.gmcPid)),
        ...fresh.notices.filter((n) => isCitizenTester(n.ownerName) || isTesterPid(n.gmcPid)),
      ],
      tradeLicences: [
        ...prev.tradeLicences.filter((t) => !isBusinessTester(t.ownerName) && !isBusinessTester(t.businessName) && t.tlNo !== 'UNLIC-SHOP-001'),
        ...fresh.tradeLicences.filter((t) => isBusinessTester(t.ownerName) || isBusinessTester(t.businessName) || t.tlNo === 'UNLIC-SHOP-001'),
      ],
      penalties: prev.penalties.filter((p) => !isBusinessTester(p.ownerName) && !isBusinessTester(p.establishmentName)),
      hoardings: prev.hoardings.filter((h) => !isBusinessTester(h.agencyName)),
      grievances: prev.grievances.filter((g) => !isCitizenTester(g.citizenName) && !isBusinessTester(g.citizenName) && !isTesterPid(g.gmcPid)),
      payments: prev.payments.filter((p) => !isCitizenTester(p.payerName) && !isBusinessTester(p.payerName) && !isTesterPid(p.gmcPid)),
      auditLogs: appendAudit(prev.auditLogs, {
        entityType: 'MASTER_DATA',
        entityId: 'DEMO-TESTERS-RESET',
        actorId: persona?.id ?? 'system',
        actorName: persona?.name ?? 'System',
        actorRole: persona?.roleLabel ?? 'User',
        action: 'RESET_TESTER_USERS',
        remarks: 'Reset only Demo Tester Citizen (Vikram Talukdar) & Business (Rohan Das / Brahmaputra Mart); static reference data preserved.',
      }),
    }));
    showToast('Reset Vikram Talukdar (Citizen) & Rohan Das (Business) records.');
  };

  const resetDemoData = () => {
    localStorage.removeItem(STORAGE_KEY);
    const fresh = buildInitialState();
    setState((prev) => ({
      ...fresh,
      personaId: prev.personaId,
      mfaVerifiedSession: prev.mfaVerifiedSession,
    }));
    showToast('All demo data reset to initial state.');
  };

  const scopedProperties = useMemo(() => {
    if (!persona) return state.properties;
    if (['city', 'system', 'domain', 'queue'].includes(persona.scope)) return state.properties;
    if (persona.scope === 'self') {
      const targetName = persona.name.toLowerCase();
      return state.properties.filter(
        (p) =>
          p.ownerName.toLowerCase() === targetName ||
          (p.subProperties ?? []).some((sp) => sp.ownerName.toLowerCase() === targetName)
      );
    }
    if ((persona.scope === 'zone' || persona.scope === 'circle') && persona.zoneId) {
      return state.properties.filter((p) => p.zoneId === persona.zoneId);
    }
    if ((persona.scope === 'ward' || persona.scope === 'route') && persona.wardIds?.length) {
      return state.properties.filter((p) => persona.wardIds!.includes(p.wardId));
    }
    return state.properties;
  }, [state.properties, persona]);

  const allDocuments = useMemo(() => {
    const hDocs = state.holdingApps.flatMap((h) => h.documents);
    const mDocs = state.mutations.flatMap((m) => m.documents);
    return [...hDocs, ...mDocs];
  }, [state.holdingApps, state.mutations]);

  const submitHoldingApplication: SrmsContextValue['submitHoldingApplication'] = (input) => {
    const ward = WARDS.find((w) => w.id === input.wardId) ?? WARDS[0];
    const arvMaster = state.masterData.find((m) => m.category === 'ARV_RATES' && m.status === 'APPROVED');
    const calc = calculateArvAndTax(input, arvMaster);
    // Use latest PUBLISHED holding workflow
    const wf =
      [...state.workflows]
        .filter((w) => w.workflowId === 'holding_v1' && w.status === 'PUBLISHED')
        .sort((a, b) => b.version - a.version)[0] ?? state.workflows[0];

    const firstStep = getAvailableTransitions(wf, 'submitted')[0]?.targetStage.id ?? 'doc_verification';
    const nextMeta = getStageMeta(wf, firstStep);
    const gisCheck = GisParcelAdapter.verifyCoordinates(ward.id, input.address);
    const fraudFlag =
      input.builtUpAreaSqFt < 500 && input.floors >= 3
        ? 'ADVISORY: Area appears small for multi-storey structure vs GIS footprint. Human review required.'
        : undefined;

    const appId = `HAPP-2026-${Math.floor(200 + Math.random() * 799)}`;
    const ftn = `FTN-HLD-2026-${Math.floor(2000 + Math.random() * 7999)}`;

    const app: HoldingApplication = {
      id: appId,
      fileTrackingNo: ftn,
      workflowId: wf.workflowId,
      workflowVersion: wf.version,
      applicantName: input.applicantName,
      applicantPhone: input.applicantPhone,
      zoneId: ward.zoneId,
      wardId: ward.id,
      roadCategory: input.roadCategory,
      address: input.address,
      usageType: input.usageType,
      constructionType: input.constructionType,
      builtUpAreaSqFt: input.builtUpAreaSqFt,
      floors: input.floors,
      buildingAgeYears: input.buildingAgeYears,
      estimatedArv: calc.annualArv,
      estimatedAnnualTax: calc.annualTax,
      fraudAdvisoryFlag: fraudFlag,
      gisVerified: gisCheck.roadBufferMatched,
      igrMatched: true,
      currentStage: firstStep,
      assignedOfficer: 'Pallavi Bezbaruah',
      slaDeadline: getNextSlaDeadline(nextMeta),
      escalated: false,
      documents:
        input.uploadedDocNames && input.uploadedDocNames.length > 0
          ? input.uploadedDocNames.map((name, i) => ({
              id: `DOC-${Date.now()}-${i + 1}`,
              name,
              docType: i === 0 ? 'Ownership Deed' : 'Supporting Document',
              tags: ['holding', ward.id],
              linkedEntityId: appId,
              uploadedBy: input.applicantName,
              uploadedAt: new Date().toISOString(),
              retentionYears: 30,
              status: 'Pending' as const,
              qrVerifyCode: `DOCQR-${appId}-${i + 1}`,
            }))
          : [
              {
                id: `DOC-${Date.now()}-1`,
                name: 'Ownership_Deed.pdf',
                docType: 'Ownership Deed',
                tags: ['holding', ward.id],
                linkedEntityId: appId,
                uploadedBy: input.applicantName,
                uploadedAt: new Date().toISOString(),
                retentionYears: 30,
                status: 'Pending',
                qrVerifyCode: `DOCQR-${appId}-1`,
              },
              {
                id: `DOC-${Date.now()}-2`,
                name: 'Site_Photo.jpg',
                docType: 'Property Photo',
                tags: ['holding', 'photo'],
                linkedEntityId: appId,
                uploadedBy: input.applicantName,
                uploadedAt: new Date().toISOString(),
                retentionYears: 10,
                status: 'Pending',
                qrVerifyCode: `DOCQR-${appId}-2`,
              },
            ],
      createdAt: new Date().toISOString(),
      stageHistory: [
        {
          stage: 'submitted',
          action: 'forward',
          by: `${persona?.name ?? input.applicantName}`,
          at: new Date().toISOString(),
          remarks: `Submitted with ARV ₹${calc.annualArv.toLocaleString()} (Tax ₹${calc.annualTax.toLocaleString()}/yr)${input.existingGmcPid ? ` · Ref PID: ${input.existingGmcPid}` : ''}${input.occupancy ? ` · ${input.occupancy}` : ''}`,
        },
      ],
    };

    setState((prev) => ({
      ...prev,
      holdingApps: [app, ...prev.holdingApps],
      auditLogs: appendAudit(prev.auditLogs, {
        entityType: 'HOLDING_APP',
        entityId: app.id,
        fileTrackingNo: app.fileTrackingNo,
        actorId: persona?.id ?? 'citizen',
        actorName: persona?.name ?? input.applicantName,
        actorRole: persona?.roleLabel ?? 'Citizen',
        action: 'CREATE_HOLDING_APP',
        beforeState: 'None',
        afterState: `${firstStep} (Workflow v${wf.version})`,
        remarks: `New Holding application created in ${ward.name}.`,
      }),
    }));
    pushNotif(['SMS', 'WhatsApp'], input.applicantPhone, `Holding App ${app.id} (${ftn}) submitted.`);
    showToast(`Holding Application ${app.id} submitted (Workflow v${wf.version})`);
    return app;
  };

  const transitionHoldingApp: SrmsContextValue['transitionHoldingApp'] = (appId, toStage, action, remarks) => {
    setState((prev) => {
      const app = prev.holdingApps.find((a) => a.id === appId);
      if (!app) return prev;
      // Preserve running instance's original workflow version (§5)!
      const wf =
        prev.workflows.find((w) => w.workflowId === app.workflowId && w.version === app.workflowVersion) ??
        prev.workflows.find((w) => w.workflowId === app.workflowId) ??
        prev.workflows[0];
      const targetMeta = getStageMeta(wf, toStage);
      let eSignRef: string | undefined;
      if (targetMeta?.requires?.includes('e_signature') || toStage === 'approved' || toStage === 'rejected') {
        eSignRef = ESignAdapter.signDocument(persona?.name ?? 'Ward Officer', persona?.roleLabel ?? 'Ward Officer', app.id).eSignRef;
      }

      let generatedHoldingNo = app.generatedHoldingNo;
      let generatedGmcPid = app.generatedGmcPid;
      let nextProps = prev.properties;

      if (toStage === 'approved') {
        const ward = WARDS.find((w) => w.id === app.wardId) ?? WARDS[0];
        const zone = ZONES.find((z) => z.id === ward.zoneId) ?? ZONES[0];
        generatedHoldingNo = `HLD-${String(ward.number).padStart(2, '0')}-${Math.floor(20000 + Math.random() * 9999)}`;
        generatedGmcPid = `GMC-${zone.code}-W${String(ward.number).padStart(2, '0')}-${Math.floor(1000 + Math.random() * 8999)}`;
        const newProp: Property = {
          gmcPid: generatedGmcPid,
          holdingNo: generatedHoldingNo,
          zoneId: app.zoneId,
          wardId: app.wardId,
          locality: `${ward.name} Sector 1`,
          roadCategory: app.roadCategory,
          address: app.address,
          gisLat: 26.1512,
          gisLng: 91.7715,
          ownerName: app.applicantName,
          ownerPhone: app.applicantPhone,
          ownerEmail: 'citizen@demo.gmc',
          ownerHistory: [{ ownerName: app.applicantName, ownerPhone: app.applicantPhone, effectiveFrom: '2026-12-14' }],
          usageType: app.usageType,
          constructionType: app.constructionType,
          builtUpAreaSqFt: app.builtUpAreaSqFt,
          floors: app.floors,
          buildingAgeYears: app.buildingAgeYears,
          annualArv: app.estimatedArv,
          annualTax: app.estimatedAnnualTax,
          swmCharge: 600,
          arrears: 0,
          currentDue: app.estimatedAnnualTax + 600,
          rebateEligible: true,
          penaltyDue: 0,
          status: 'Verified',
        };
        nextProps = [newProp, ...prev.properties];
      }

      pushNotif(['SMS', 'WhatsApp'], app.applicantPhone, `Holding ${app.id} moved to ${targetMeta?.label ?? toStage}.`);

      return {
        ...prev,
        properties: nextProps,
        holdingApps: prev.holdingApps.map((item) =>
          item.id !== appId
            ? item
            : {
                ...item,
                currentStage: toStage,
                assignedOfficer: targetMeta?.role === 'ward_officer' ? 'Dr. Barnali Baruah' : item.assignedOfficer,
                gisVerified: toStage === 'ward_approval' || toStage === 'approved' ? true : item.gisVerified,
                slaDeadline: getNextSlaDeadline(targetMeta),
                generatedHoldingNo,
                generatedGmcPid,
                stageHistory: [
                  ...item.stageHistory,
                  { stage: toStage, action, by: `${persona?.name ?? 'Officer'} (${persona?.roleLabel ?? ''})`, at: new Date().toISOString(), remarks },
                ],
              }
        ),
        auditLogs: appendAudit(prev.auditLogs, {
          entityType: 'HOLDING_APP',
          entityId: app.id,
          fileTrackingNo: app.fileTrackingNo,
          actorId: persona?.id ?? '',
          actorName: persona?.name ?? '',
          actorRole: persona?.roleLabel ?? '',
          action: action.toUpperCase(),
          beforeState: app.currentStage,
          afterState: toStage,
          remarks,
          eSignRef,
        }),
      };
    });
    showToast(`Holding Application ${appId} updated.`);
  };

  const rollbackHoldingApp: SrmsContextValue['rollbackHoldingApp'] = (appId, remarks) => {
    setState((prev) => {
      const app = prev.holdingApps.find((a) => a.id === appId);
      if (!app || app.stageHistory.length === 0) return prev;
      const previousStage = app.stageHistory[app.stageHistory.length - 1].stage;
      return {
        ...prev,
        holdingApps: prev.holdingApps.map((item) =>
          item.id !== appId
            ? item
            : {
                ...item,
                currentStage: previousStage,
                stageHistory: [
                  ...item.stageHistory,
                  { stage: previousStage, action: 'rollback', by: `${persona?.name ?? 'Officer'} (Rollback)`, at: new Date().toISOString(), remarks },
                ],
              }
        ),
        auditLogs: appendAudit(prev.auditLogs, {
          entityType: 'FILE_TRACK',
          entityId: app.id,
          fileTrackingNo: app.fileTrackingNo,
          actorId: persona?.id ?? '',
          actorName: persona?.name ?? '',
          actorRole: persona?.roleLabel ?? '',
          action: 'FILE_ROLLBACK',
          beforeState: app.currentStage,
          afterState: previousStage,
          remarks: `ROLLBACK (trail preserved): ${remarks}`,
        }),
      };
    });
    showToast(`Rolled back ${appId} with new audit entry preserved.`);
  };

  const verifyDocumentItem: SrmsContextValue['verifyDocumentItem'] = (entityType, entityId, docId, status, remarks) => {
    const updater = (docs: DocumentItem[]) => docs.map((d) => (d.id === docId ? { ...d, status, remarks } : d));
    setState((prev) => ({
      ...prev,
      holdingApps: entityType === 'HOLDING_APP' ? prev.holdingApps.map((a) => (a.id === entityId ? { ...a, documents: updater(a.documents) } : a)) : prev.holdingApps,
      mutations: entityType === 'MUTATION' ? prev.mutations.map((m) => (m.id === entityId ? { ...m, documents: updater(m.documents) } : m)) : prev.mutations,
      auditLogs: appendAudit(prev.auditLogs, {
        entityType,
        entityId,
        actorId: persona?.id ?? '',
        actorName: persona?.name ?? '',
        actorRole: persona?.roleLabel ?? '',
        action: `DOC_${status.toUpperCase().replace(/\s+/g, '_')}`,
        beforeState: 'Pending',
        afterState: status,
        remarks: `Document ${docId}: ${remarks}`,
      }),
    }));
    showToast(`Document ${docId} marked ${status}`);
  };

  const submitMutationCase: SrmsContextValue['submitMutationCase'] = (input) => {
    const prop = state.properties.find((p) => p.gmcPid === input.gmcPid);
    if (!prop) return null;
    const wf =
      [...state.workflows]
        .filter((w) => w.workflowId === 'mutation_v1' && w.status === 'PUBLISHED')
        .sort((a, b) => b.version - a.version)[0] ?? state.workflows[1];
    const nextStage = getAvailableTransitions(wf, 'submitted')[0]?.targetStage.id ?? 'scrutiny';
    const nextMeta = getStageMeta(wf, nextStage);

    const ilrms = DharitreeIlrmsAdapter.verifyOwnership(prop.holdingNo ?? prop.gmcPid, input.newOwner);
    const masterNums = getMasterNumbers(state.masterData);
    const igr = IgrAssamAdapter.verifyDeed(input.igrDeedRef);
    const mutId = `MUT-2026-${Math.floor(500 + Math.random() * 499)}`;

    const newCase: MutationCase = {
      id: mutId,
      fileTrackingNo: `FTN-MUT-2026-${Math.floor(3000 + Math.random() * 6999)}`,
      workflowId: wf.workflowId,
      workflowVersion: wf.version,
      gmcPid: prop.gmcPid,
      holdingNo: prop.holdingNo ?? 'PENDING',
      zoneId: prop.zoneId,
      wardId: prop.wardId,
      transferType: input.transferType,
      previousOwner: prop.ownerName,
      newOwner: input.newOwner,
      newOwnerPhone: input.newOwnerPhone,
      effectiveDate: new Date().toISOString().slice(0, 10),
      disputed: input.disputed || ilrms.status === 'Mismatch',
      dharitreeStatus: ilrms.status,
      igrDeedRef: input.igrDeedRef,
      igrMatched: igr.matched,
      mutationFee: masterNums.mutationFee,
      feePaid: true,
      currentStage: nextStage,
      assignedOfficer: 'Nandita Deka',
      slaDeadline: getNextSlaDeadline(nextMeta),
      escalated: false,
      documents: [
        {
          id: `MD-${Date.now()}-1`,
          name: 'Transfer_Deed_Upload.pdf',
          docType: 'Transfer Deed',
          tags: ['mutation', input.transferType],
          linkedEntityId: mutId,
          gmcPid: prop.gmcPid,
          uploadedBy: input.newOwner,
          uploadedAt: new Date().toISOString(),
          retentionYears: 30,
          status: 'Pending',
          qrVerifyCode: `DOCQR-${mutId}-1`,
        },
      ],
      createdAt: new Date().toISOString(),
      stageHistory: [
        { stage: 'submitted', action: 'forward', by: persona?.name ?? input.newOwner, at: new Date().toISOString(), remarks: `Prefilled from ${prop.gmcPid}; Mutation Fee ₹500 paid` },
      ],
    };

    setState((prev) => ({
      ...prev,
      mutations: [newCase, ...prev.mutations],
      auditLogs: appendAudit(prev.auditLogs, {
        entityType: 'MUTATION',
        entityId: newCase.id,
        fileTrackingNo: newCase.fileTrackingNo,
        actorId: persona?.id ?? '',
        actorName: persona?.name ?? '',
        actorRole: persona?.roleLabel ?? '',
        action: 'SUBMIT_MUTATION',
        beforeState: prop.ownerName,
        afterState: `${nextStage} (New Owner: ${input.newOwner})`,
        remarks: `Filed ${input.transferType} mutation on ${prop.gmcPid}`,
      }),
    }));
    showToast(`Mutation ${newCase.id} filed (FTN: ${newCase.fileTrackingNo})`);
    return newCase;
  };

  const transitionMutationCase: SrmsContextValue['transitionMutationCase'] = (caseId, toStage, action, remarks) => {
    setState((prev) => {
      const m = prev.mutations.find((x) => x.id === caseId);
      if (!m) return prev;
      const wf =
        prev.workflows.find((w) => w.workflowId === m.workflowId && w.version === m.workflowVersion) ??
        prev.workflows.find((w) => w.workflowId === m.workflowId) ??
        prev.workflows[1];
      const targetMeta = getStageMeta(wf, toStage);
      let eSignRef: string | undefined;
      let certificateQr = m.certificateQr;
      let nextProperties = prev.properties;

      if (toStage === 'closed' || toStage === 'rejected') {
        eSignRef = ESignAdapter.signDocument(persona?.name ?? 'Mutation Officer', persona?.roleLabel ?? 'Officer', m.id).eSignRef;
      }

      if (toStage === 'closed') {
        certificateQr = `GMCMUT|${m.id}|${m.gmcPid}|${m.newOwner}|${eSignRef}`;
        const today = new Date().toISOString().slice(0, 10);
        // Effective-dated ownership update + revised demand (§2 Rule 5 + Flow 2)!
        nextProperties = prev.properties.map((p) => {
          if (p.gmcPid !== m.gmcPid) return p;
          const closedHistory = p.ownerHistory.map((h, idx) =>
            idx === p.ownerHistory.length - 1 && !h.effectiveTo ? { ...h, effectiveTo: today } : h
          );
          const revisedDue = p.currentDue > 0 ? p.currentDue : p.annualTax + p.swmCharge;
          return {
            ...p,
            ownerName: m.newOwner,
            ownerPhone: m.newOwnerPhone,
            currentDue: revisedDue,
            ownerHistory: [
              ...closedHistory,
              { ownerName: m.newOwner, ownerPhone: m.newOwnerPhone, effectiveFrom: today, mutationRef: m.id },
            ],
            status: 'Verified',
          };
        });
      }

      pushNotif(['SMS', 'WhatsApp'], m.newOwnerPhone, `Mutation ${m.id} moved to ${targetMeta?.label ?? toStage}.`);

      return {
        ...prev,
        properties: nextProperties,
        mutations: prev.mutations.map((item) =>
          item.id !== caseId
            ? item
            : {
                ...item,
                currentStage: toStage,
                certificateQr,
                slaDeadline: getNextSlaDeadline(targetMeta),
                stageHistory: [
                  ...item.stageHistory,
                  { stage: toStage, action, by: `${persona?.name ?? 'Officer'} (${persona?.roleLabel ?? ''})`, at: new Date().toISOString(), remarks },
                ],
              }
        ),
        auditLogs: appendAudit(prev.auditLogs, {
          entityType: 'MUTATION',
          entityId: m.id,
          fileTrackingNo: m.fileTrackingNo,
          actorId: persona?.id ?? '',
          actorName: persona?.name ?? '',
          actorRole: persona?.roleLabel ?? '',
          action: action.toUpperCase(),
          beforeState: m.currentStage,
          afterState: toStage,
          remarks,
          eSignRef,
        }),
      };
    });
    showToast(`Mutation ${caseId} updated.`);
  };

  const rollbackMutationCase: SrmsContextValue['rollbackMutationCase'] = (caseId, remarks) => {
    setState((prev) => {
      const m = prev.mutations.find((x) => x.id === caseId);
      if (!m || m.stageHistory.length === 0) return prev;
      const previousStage = m.stageHistory[m.stageHistory.length - 1].stage;
      return {
        ...prev,
        mutations: prev.mutations.map((item) =>
          item.id !== caseId
            ? item
            : {
                ...item,
                currentStage: previousStage,
                stageHistory: [
                  ...item.stageHistory,
                  { stage: previousStage, action: 'rollback', by: `${persona?.name ?? 'Officer'} (Rollback)`, at: new Date().toISOString(), remarks },
                ],
              }
        ),
        auditLogs: appendAudit(prev.auditLogs, {
          entityType: 'FILE_TRACK',
          entityId: m.id,
          fileTrackingNo: m.fileTrackingNo,
          actorId: persona?.id ?? '',
          actorName: persona?.name ?? '',
          actorRole: persona?.roleLabel ?? '',
          action: 'FILE_ROLLBACK',
          beforeState: m.currentStage,
          afterState: previousStage,
          remarks: `ROLLBACK (new log added, history preserved): ${remarks}`,
        }),
      };
    });
    showToast(`Rolled back Mutation ${caseId} (new audit entry recorded).`);
  };

  const mergeDuplicateProperty: SrmsContextValue['mergeDuplicateProperty'] = (duplicatePid, targetPid) => {
    setState((prev) => ({
      ...prev,
      properties: prev.properties.map((p) =>
        p.gmcPid === duplicatePid ? { ...p, duplicateFlag: false, duplicateCandidatePid: undefined, status: 'Verified' } : p
      ),
      auditLogs: appendAudit(prev.auditLogs, {
        entityType: 'MASTER_DATA',
        entityId: duplicatePid,
        actorId: persona?.id ?? '',
        actorName: persona?.name ?? '',
        actorRole: persona?.roleLabel ?? '',
        action: 'MERGE_DUPLICATE_PID',
        beforeState: `Duplicate flagged (${duplicatePid})`,
        afterState: `Merged with ${targetPid}`,
        remarks: `Officer approved de-duplication of ${duplicatePid} into ${targetPid}`,
      }),
    }));
    showToast(`De-duplicated ${duplicatePid} into ${targetPid}`);
  };

  const addSubPropertyUnit: SrmsContextValue['addSubPropertyUnit'] = (parentPid, input) => {
    const parent = state.properties.find((p) => p.gmcPid === parentPid);
    if (!parent) return;
    const nextIdx = (parent.subProperties?.length ?? 0) + 1;
    const calc = calculateArvAndTax({
      builtUpAreaSqFt: input.areaSqFt,
      usageType: input.usage,
      constructionType: parent.constructionType,
      roadCategory: parent.roadCategory,
      buildingAgeYears: parent.buildingAgeYears,
    });
    const newUnit = {
      id: `SUB-${parentPid}-${nextIdx}`,
      gmcPid: `${parentPid}-U${String(nextIdx).padStart(2, '0')}`,
      unitLabel: input.unitLabel.trim(),
      floor: input.floor.trim() || '1st Floor',
      usage: input.usage,
      areaSqFt: input.areaSqFt,
      ownerName: input.ownerName.trim() || parent.ownerName,
      annualTax: calc.annualTax,
    };
    setState((prev) => ({
      ...prev,
      properties: prev.properties.map((p) =>
        p.gmcPid === parentPid
          ? { ...p, isApartmentParent: true, subProperties: [...(p.subProperties ?? []), newUnit] }
          : p
      ),
      auditLogs: appendAudit(prev.auditLogs, {
        entityType: 'MASTER_DATA',
        entityId: newUnit.gmcPid,
        actorId: persona?.id ?? '',
        actorName: persona?.name ?? '',
        actorRole: persona?.roleLabel ?? '',
        action: 'ADD_SUB_HOLDING',
        beforeState: `${parent.subProperties?.length ?? 0} sub-units`,
        afterState: `${newUnit.gmcPid} (${newUnit.unitLabel}, ₹${newUnit.annualTax}/yr)`,
        remarks: `Registered flat/sub-holding under ${parentPid} for ${newUnit.ownerName}`,
      }),
    }));
    showToast(`Registered sub-holding ${newUnit.gmcPid} (₹${newUnit.annualTax.toLocaleString()}/yr).`);
  };

  const payTaxOrFee: SrmsContextValue['payTaxOrFee'] = ({ gmcPid, amount, gateway, head, payerName, simulateOutcome }) => {
    const prop = state.properties.find((p) => p.gmcPid === gmcPid);
    const gw = PaymentGatewayAdapter.initiatePayment({ amount, gateway, gmcPid, head, simulateOutcome });
    const txn: PaymentTransaction = {
      id: `PAY-${Math.floor(1000 + Math.random() * 8999)}`,
      receiptNo: gw.receiptNo,
      qrCode: gw.qrCode,
      gmcPid,
      holdingNo: prop?.holdingNo ?? undefined,
      payerName: payerName ?? prop?.ownerName ?? persona?.name ?? 'Citizen',
      zoneId: prop?.zoneId ?? 'Z-NORTH',
      wardId: prop?.wardId ?? 'W-01',
      revenueHead: head,
      amount,
      gateway,
      gatewayRef: gw.gatewayRef,
      status: gw.status,
      reconciliationStatus: gw.status === 'Success' ? 'Pending Scroll' : 'Exception / Mismatch',
      timestamp: gw.timestamp,
    };

    setState((prev) => {
      const nextProps =
        gw.status === 'Success' && prop && (head === 'Property Tax' || head === 'SWM User Charge')
          ? prev.properties.map((p) =>
              p.gmcPid === gmcPid
                ? {
                    ...p,
                    arrears: 0,
                    currentDue: Math.max(0, p.currentDue - amount),
                    penaltyDue: 0,
                    lastPaidDate: new Date().toISOString().slice(0, 10),
                  }
                : p
            )
          : prev.properties;

      const nextScroll =
        gw.status === 'Success'
          ? [
              {
                id: `SCR-${Date.now()}`,
                scrollDate: new Date().toISOString().slice(0, 10),
                bankName: 'SBI Municipal Pool A/C',
                gatewayRef: gw.gatewayRef,
                amount,
                head,
                status: 'Unmatched' as const,
                matchedReceiptNo: gw.receiptNo,
              },
              ...prev.bankScroll,
            ]
          : prev.bankScroll;

      return {
        ...prev,
        properties: nextProps,
        payments: [txn, ...prev.payments],
        bankScroll: nextScroll,
        auditLogs: appendAudit(prev.auditLogs, {
          entityType: 'PAYMENT',
          entityId: txn.id,
          actorId: persona?.id ?? '',
          actorName: persona?.name ?? '',
          actorRole: persona?.roleLabel ?? '',
          action: `PAYMENT_${gw.status.toUpperCase()}`,
          beforeState: `Payable ₹${amount}`,
          afterState: `${gw.status} (${txn.receiptNo})`,
          remarks: `₹${amount.toLocaleString()} via ${gateway} (${head})`,
        }),
      };
    });

    if (prop && gw.status === 'Success') {
      pushNotif(['WhatsApp', 'SMS'], prop.ownerPhone, `Payment ₹${amount.toLocaleString()} received. QR Receipt: ${txn.receiptNo}`);
    }
    showToast(
      gw.status === 'Success'
        ? `Payment ₹${amount.toLocaleString()} successful! Receipt ${txn.receiptNo}`
        : `Payment status: ${gw.status} (Gateway Ref ${gw.gatewayRef})`
    );
    return txn;
  };

  const retryFailedPayment: SrmsContextValue['retryFailedPayment'] = (paymentId) => {
    const failed = state.payments.find((p) => p.id === paymentId);
    if (!failed) return null;
    const retryTxn = payTaxOrFee({
      gmcPid: failed.gmcPid,
      amount: failed.amount,
      gateway: failed.gateway,
      head: failed.revenueHead,
      payerName: failed.payerName,
      simulateOutcome: 'Success',
    });
    setState((prev) => ({
      ...prev,
      payments: prev.payments.map((p) =>
        p.id === paymentId ? { ...p, reconciliationStatus: 'Adjusted' } : p
      ),
      auditLogs: appendAudit(prev.auditLogs, {
        entityType: 'PAYMENT',
        entityId: paymentId,
        actorId: persona?.id ?? '',
        actorName: persona?.name ?? '',
        actorRole: persona?.roleLabel ?? '',
        action: 'PAYMENT_RETRY_SUCCESS',
        beforeState: failed.status,
        afterState: `Retried -> ${retryTxn.receiptNo} (Pending Bank Scroll)`,
        remarks: `Retried ${failed.status.toLowerCase()} txn ${paymentId}; queued in Bank Scroll for Finance match`,
      }),
    }));
    showToast(`Retried ${paymentId} → Receipt ${retryTxn.receiptNo} queued for Finance match.`);
    return retryTxn;
  };

  const runDemandRoll: SrmsContextValue['runDemandRoll'] = (zoneScope, surchargeRatePct = 0) => {
    const targetProps = zoneScope === 'All Zones' ? state.properties : state.properties.filter((p) => p.zoneId === zoneScope);
    const verified = targetProps.filter((p) => p.holdingNo !== null);
    const totalTax = verified.reduce((acc, p) => acc + p.annualTax, 0);
    const swm = verified.reduce((acc, p) => acc + p.swmCharge, 0);
    const masterNums = getMasterNumbers(state.masterData);
    const rebates = verified.filter((p) => p.rebateEligible).reduce((acc, p) => acc + p.annualTax * masterNums.earlyRebatePct, 0);
    const surcharge = totalTax * (Math.max(0, surchargeRatePct) / 100);

    const batch: DemandRollBatch = {
      id: `ROLL-${Date.now().toString().slice(-6)}`,
      financialYear: 'FY 2026-27 (Supplementary)',
      zoneScope: zoneScope === 'All Zones' ? 'All 4 Zones (12 Wards)' : ZONES.find((z) => z.id === zoneScope)?.name ?? zoneScope,
      eligibleHoldings: targetProps.length,
      demandGeneratedCount: verified.length,
      totalTaxDemandLakhs: Number((totalTax / 100000).toFixed(2)),
      swmMergedLakhs: Number((swm / 100000).toFixed(2)),
      rebatesAppliedLakhs: Number((rebates / 100000).toFixed(2)),
      surchargeRatePct: Math.max(0, surchargeRatePct),
      surchargeLakhs: Number((surcharge / 100000).toFixed(2)),
      noticesDispatched: 0,
      status: 'Draft (Awaiting Approval)',
      generatedAt: new Date().toLocaleString(),
      generatedBy: `${persona?.name ?? 'Revenue Officer'}`,
    };
    setState((prev) => ({
      ...prev,
      demandBatches: [batch, ...prev.demandBatches],
      auditLogs: appendAudit(prev.auditLogs, {
        entityType: 'PAYMENT',
        entityId: batch.id,
        actorId: persona?.id ?? '',
        actorName: persona?.name ?? '',
        actorRole: persona?.roleLabel ?? '',
        action: 'PREVIEW_DEMAND_ROLL',
        beforeState: 'None',
        afterState: `Draft (Surcharge ${batch.surchargeRatePct}%)`,
        remarks: `Prepared demand roll for ${batch.demandGeneratedCount} verified holdings (SWM ₹${batch.swmMergedLakhs}L, Rebate ₹${batch.rebatesAppliedLakhs}L, Surcharge ₹${batch.surchargeLakhs}L)`,
      }),
    }));
    showToast(`Demand Roll ${batch.id} generated in Draft (requires Officer Approval).`);
    return batch;
  };

  const approveDemandRoll: SrmsContextValue['approveDemandRoll'] = (batchId) => {
    const targetBatch = state.demandBatches.find((b) => b.id === batchId);
    const dispatchedCount = targetBatch?.demandGeneratedCount ?? 0;

    setState((prev) => ({
      ...prev,
      demandBatches: prev.demandBatches.map((b) =>
        b.id === batchId
          ? {
              ...b,
              status: 'Approved & Published',
              approvedBy: persona?.name ?? 'Revenue Officer',
              noticesDispatched: b.demandGeneratedCount,
            }
          : b
      ),
      auditLogs: appendAudit(prev.auditLogs, {
        entityType: 'PAYMENT',
        entityId: batchId,
        actorId: persona?.id ?? '',
        actorName: persona?.name ?? '',
        actorRole: persona?.roleLabel ?? '',
        action: 'APPROVE_DEMAND_ROLL',
        beforeState: 'Draft',
        afterState: `Approved & Published (${dispatchedCount} notices)`,
        remarks: `Officer approved bulk bills & dispatched SMS/Email/WhatsApp reminders for ${batchId}`,
      }),
    }));

    pushNotif(
      ['SMS', 'Email', 'WhatsApp'],
      `${dispatchedCount} verified holdings (${targetBatch?.zoneScope ?? 'All Zones'})`,
      `FY 2026-27 demand notice issued for batch ${batchId}. Pay online via GMC Portal or WhatsApp.`
    );
    showToast(`Demand Roll ${batchId} approved & ${dispatchedCount} SMS/Email/WhatsApp notices dispatched (Mock).`);
  };

  const requestDemandRevision: SrmsContextValue['requestDemandRevision'] = (input) => {
    const prop = state.properties.find((p) => p.gmcPid.toLowerCase() === input.gmcPid.trim().toLowerCase());
    if (!prop) {
      showToast(`Property ${input.gmcPid} not found for demand revision.`);
      return null;
    }
    const revisedDue = Math.max(0, prop.currentDue + input.deltaAmount);
    const rev: DemandRevisionRequest = {
      id: `REV-2026-${Math.floor(200 + Math.random() * 799)}`,
      gmcPid: prop.gmcPid,
      ownerName: prop.ownerName,
      wardId: prop.wardId,
      currentDue: prop.currentDue,
      adjustmentType: input.adjustmentType,
      deltaAmount: input.deltaAmount,
      revisedDue,
      reason: input.reason,
      status: 'Pending Approval',
      requestedBy: `${persona?.name ?? 'Revenue Officer'} (${persona?.roleLabel ?? ''})`,
      requestedAt: new Date().toLocaleString(),
    };
    setState((prev) => ({
      ...prev,
      demandRevisions: [rev, ...prev.demandRevisions],
      auditLogs: appendAudit(prev.auditLogs, {
        entityType: 'PAYMENT',
        entityId: rev.id,
        actorId: persona?.id ?? '',
        actorName: persona?.name ?? '',
        actorRole: persona?.roleLabel ?? '',
        action: 'REQUEST_DEMAND_REVISION',
        beforeState: `₹${prop.currentDue}`,
        afterState: `Pending Approval → ₹${revisedDue}`,
        remarks: `${input.adjustmentType} (${input.deltaAmount >= 0 ? '+' : ''}₹${input.deltaAmount}): ${input.reason}`,
      }),
    }));
    showToast(`Demand revision ${rev.id} submitted for officer approval.`);
    return rev;
  };

  const reviewDemandRevision: SrmsContextValue['reviewDemandRevision'] = (revisionId, approve, remarks) => {
    const rev = state.demandRevisions.find((r) => r.id === revisionId);
    if (!rev || rev.status !== 'Pending Approval') return;
    setState((prev) => ({
      ...prev,
      demandRevisions: prev.demandRevisions.map((r) =>
        r.id === revisionId
          ? {
              ...r,
              status: approve ? 'Approved' : 'Rejected',
              reviewedBy: `${persona?.name ?? 'Approver'} (${persona?.roleLabel ?? ''})`,
              reviewedAt: new Date().toLocaleString(),
              reviewRemarks: remarks,
            }
          : r
      ),
      properties: approve
        ? prev.properties.map((p) => (p.gmcPid === rev.gmcPid ? { ...p, currentDue: rev.revisedDue } : p))
        : prev.properties,
      auditLogs: appendAudit(prev.auditLogs, {
        entityType: 'PAYMENT',
        entityId: rev.id,
        actorId: persona?.id ?? '',
        actorName: persona?.name ?? '',
        actorRole: persona?.roleLabel ?? '',
        action: approve ? 'APPROVE_DEMAND_REVISION' : 'REJECT_DEMAND_REVISION',
        beforeState: `₹${rev.currentDue}`,
        afterState: approve ? `₹${rev.revisedDue} (Applied)` : `₹${rev.currentDue} (Unchanged)`,
        remarks: remarks || (approve ? 'Approved revision' : 'Rejected revision'),
      }),
    }));
    showToast(`Demand revision ${rev.id} ${approve ? 'approved & applied to property due' : 'rejected'}.`);
  };

  const reconcileScrollItem: SrmsContextValue['reconcileScrollItem'] = (scrollId, action, remarks) => {
    setState((prev) => {
      const target = prev.bankScroll.find((s) => s.id === scrollId);
      if (!target) return prev;
      return {
        ...prev,
        bankScroll: prev.bankScroll.map((s) => (s.id === scrollId ? { ...s, status: 'Matched' } : s)),
        payments: prev.payments.map((p) =>
          p.gatewayRef === target.gatewayRef
            ? {
                ...p,
                reconciliationStatus: action === 'match' ? 'Auto-Reconciled' : 'Adjusted',
                status: action === 'refund' ? 'Refunded' : p.status,
              }
            : p
        ),
        auditLogs: appendAudit(prev.auditLogs, {
          entityType: 'PAYMENT',
          entityId: scrollId,
          actorId: persona?.id ?? '',
          actorName: persona?.name ?? '',
          actorRole: persona?.roleLabel ?? '',
          action: `RECON_${action.toUpperCase()}`,
          beforeState: target.status,
          afterState: 'Matched / Reconciled',
          remarks: `Bank scroll ${target.gatewayRef}: ${remarks}`,
        }),
      };
    });
    showToast(`Bank scroll ${scrollId} reconciled.`);
  };

  const issueLegalNotice: SrmsContextValue['issueLegalNotice'] = (input) => {
    const prop = state.properties.find((p) => p.gmcPid === input.gmcPid);
    if (!prop) return;
    const eSign = ESignAdapter.signDocument(persona?.name ?? 'Legal Officer', persona?.roleLabel ?? 'Legal Officer', input.gmcPid);
    const risk = computeExplainableRiskScore(prop.arrears + prop.penaltyDue, 240, prop.usageType);
    const notice: LegalNoticeCase = {
      id: `NTC-2026-${Math.floor(400 + Math.random() * 599)}`,
      noticeNo: `GMC/LEG/NTC/2026/${Math.floor(400 + Math.random() * 599)}`,
      gmcPid: prop.gmcPid,
      ownerName: prop.ownerName,
      zoneId: prop.zoneId,
      wardId: prop.wardId,
      revenueCategory: 'Property Tax',
      legalProvision: input.legalProvision,
      noticeType: input.noticeType,
      arrearsAmount: prop.arrears + prop.penaltyDue,
      riskScore: risk.total,
      riskFactors: risk.factors,
      ageingDays: 240,
      eSignRef: eSign.eSignRef,
      proofOfService: 'WhatsApp + SpeedPost (Mock)',
      appealStatus: 'None',
      issuedAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      notices: [notice, ...prev.notices],
      auditLogs: appendAudit(prev.auditLogs, {
        entityType: 'NOTICE',
        entityId: notice.id,
        actorId: persona?.id ?? '',
        actorName: persona?.name ?? '',
        actorRole: persona?.roleLabel ?? '',
        action: 'ISSUE_STATUTORY_NOTICE',
        beforeState: 'Defaulter Reviewed',
        afterState: `${input.noticeType} (${notice.noticeNo})`,
        remarks: input.remarks,
        eSignRef: eSign.eSignRef,
      }),
    }));
    pushNotif(['WhatsApp', 'SMS'], prop.ownerPhone, `Statutory ${input.noticeType} ${notice.noticeNo} issued.`);
    showToast(`E-Signed ${input.noticeType} issued.`);
  };

  const updateLegalNotice: SrmsContextValue['updateLegalNotice'] = (noticeId, updates) => {
    setState((prev) => ({
      ...prev,
      notices: prev.notices.map((n) => (n.id === noticeId ? { ...n, ...updates } : n)),
      auditLogs: appendAudit(prev.auditLogs, {
        entityType: 'NOTICE',
        entityId: noticeId,
        actorId: persona?.id ?? '',
        actorName: persona?.name ?? '',
        actorRole: persona?.roleLabel ?? '',
        action: 'UPDATE_LEGAL_CASE',
        afterState: updates.appealStatus ?? 'Updated',
        remarks: `Legal workflow updated (${updates.speakingOrder ?? updates.paymentPlan ?? updates.hearingDate ?? 'notes'})`,
      }),
    }));
    showToast(`Legal notice ${noticeId} updated.`);
  };

  const applyTradeLicence: SrmsContextValue['applyTradeLicence'] = (input) => {
    const ward = WARDS.find((w) => w.id === input.wardId) ?? WARDS[0];
    const tlNo = `TL-GMC-2026-${Math.floor(2000 + Math.random() * 7999)}`;
    const tl: TradeLicence = {
      tlNo,
      gmcPid: input.gmcPid,
      businessName: input.businessName,
      ownerName: input.ownerName,
      ownerPhone: input.ownerPhone,
      category: input.category,
      zoneId: ward.zoneId,
      wardId: ward.id,
      status: 'Pending Inspection',
      expiryDate: 'Pending Approval',
      daysOverdue: 0,
      annualFee: input.annualFee,
      gisLat: 26.155,
      gisLng: 91.745,
      riskTier: input.annualFee >= 3000 ? 'Medium' : 'Low',
      qrCode: `GMCTL|${tlNo}|PendingInspection`,
    };
    setState((prev) => ({
      ...prev,
      tradeLicences: [tl, ...prev.tradeLicences],
      auditLogs: appendAudit(prev.auditLogs, {
        entityType: 'TRADE_LICENCE',
        entityId: tlNo,
        actorId: persona?.id ?? '',
        actorName: persona?.name ?? '',
        actorRole: persona?.roleLabel ?? '',
        action: 'APPLY_TRADE_LICENCE',
        beforeState: 'None',
        afterState: `Pending Inspection (Fee ₹${input.annualFee})`,
        remarks: `Trade Licence application submitted for ${input.businessName} (${input.category})`,
      }),
    }));
    pushNotif(['SMS', 'WhatsApp'], input.ownerPhone, `Trade Licence Application ${tlNo} received (7-day SLA).`);
    showToast(`Trade Licence application ${tlNo} submitted for TL Inspector review!`);
    return tl;
  };

  const recordTradeLicenceInspection: SrmsContextValue['recordTradeLicenceInspection'] = (tlNo) => {
    setState((prev) => ({
      ...prev,
      tradeLicences: prev.tradeLicences.map((t) =>
        t.tlNo === tlNo ? { ...t, status: 'Inspected', inspectedBy: persona?.name ?? 'TL Inspector' } : t
      ),
      auditLogs: appendAudit(prev.auditLogs, {
        entityType: 'TRADE_LICENCE',
        entityId: tlNo,
        actorId: persona?.id ?? '',
        actorName: persona?.name ?? '',
        actorRole: persona?.roleLabel ?? '',
        action: 'TL_FIELD_INSPECTED',
        beforeState: 'Pending Inspection',
        afterState: 'Inspected',
        remarks: `Site & risk inspection completed for ${tlNo}`,
      }),
    }));
    showToast(`Inspection recorded for ${tlNo}. Ready for Approval.`);
  };

  const approveOrRenewTradeLicence: SrmsContextValue['approveOrRenewTradeLicence'] = (tlNo, action) => {
    setState((prev) => ({
      ...prev,
      tradeLicences: prev.tradeLicences.map((t) =>
        t.tlNo === tlNo
          ? {
              ...t,
              status: action,
              expiryDate: action === 'Valid' ? '2027-03-31' : t.expiryDate,
              daysOverdue: action === 'Valid' ? 0 : t.daysOverdue,
              qrCode: `GMCTL|${tlNo}|${action}`,
            }
          : t
      ),
      auditLogs: appendAudit(prev.auditLogs, {
        entityType: 'TRADE_LICENCE',
        entityId: tlNo,
        actorId: persona?.id ?? '',
        actorName: persona?.name ?? '',
        actorRole: persona?.roleLabel ?? '',
        action: `TL_STATUS_${action.toUpperCase()}`,
        afterState: action,
        remarks: `Trade Licence ${tlNo} set to ${action}`,
      }),
    }));
    showToast(`Trade Licence ${tlNo} updated to ${action}.`);
  };

  const createSmartPenalty: SrmsContextValue['createSmartPenalty'] = (input) => {
    const ward = WARDS.find((w) => w.id === input.wardId) ?? WARDS[3];
    const refNo = `PNL-GMC-2026-${Math.floor(8000 + Math.random() * 1999)}`;
    const eSign = ESignAdapter.signDocument(persona?.name ?? 'TL Inspector', persona?.roleLabel ?? 'TL Inspector', refNo);
    const item: PenaltyCase = {
      penaltyRefNo: refNo,
      tlNo: input.tlNo,
      gmcPid: input.gmcPid,
      establishmentName: input.establishmentName,
      ownerName: input.ownerName,
      zoneId: ward.zoneId,
      wardId: ward.id,
      violationCode: input.violationCode,
      violationLabel: input.violationLabel,
      systemCalculatedPenalty: input.systemCalculatedPenalty,
      approvedPenalty: input.approvedPenalty,
      inspectorName: persona?.name ?? 'Rituraj Das',
      gpsCoords: input.gpsCoords,
      photoTimestamp: new Date().toISOString(),
      photoWatermarked: true,
      remarks: input.remarks,
      eSignedNoticeRef: eSign.eSignRef,
      ownerAckStatus: input.ownerAckStatus,
      paymentStatus: 'Unpaid',
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      penalties: [item, ...prev.penalties],
      auditLogs: appendAudit(prev.auditLogs, {
        entityType: 'PENALTY',
        entityId: refNo,
        actorId: persona?.id ?? '',
        actorName: persona?.name ?? '',
        actorRole: persona?.roleLabel ?? '',
        action: 'APPROVE_SMART_PENALTY',
        beforeState: `Matrix ₹${input.systemCalculatedPenalty}`,
        afterState: `Notice Issued ₹${input.approvedPenalty}`,
        remarks: `${input.establishmentName} — GPS & watermarked photo attached.`,
        eSignRef: eSign.eSignRef,
      }),
    }));
    pushNotif(['SMS', 'WhatsApp'], '+91 98640 55000', `Penalty Notice ${refNo} for ₹${input.approvedPenalty.toLocaleString()} issued.`);
    showToast(`Smart Penalty ${refNo} e-signed & issued!`);
    return item;
  };

  const remindOrEscalatePenalty: SrmsContextValue['remindOrEscalatePenalty'] = (penaltyRefNo, mode) => {
    setState((prev) => ({
      ...prev,
      penalties: prev.penalties.map((p) => {
        if (p.penaltyRefNo !== penaltyRefNo) return p;
        if (mode === 'remind') return { ...p, reminderCount: (p.reminderCount ?? 0) + 1 };
        if (mode === 'escalate') return { ...p, escalatedToEnforcement: true };
        return { ...p, enforcementAction: 'Premises Sealed / Attachment Executed by Enforcement Wing' };
      }),
      auditLogs: appendAudit(prev.auditLogs, {
        entityType: 'PENALTY',
        entityId: penaltyRefNo,
        actorId: persona?.id ?? '',
        actorName: persona?.name ?? '',
        actorRole: persona?.roleLabel ?? '',
        action: `PENALTY_${mode.toUpperCase()}`,
        afterState: mode === 'remind' ? 'Reminder Sent' : mode === 'escalate' ? 'Escalated to Enforcement' : 'Sealed / Enforced',
        remarks: `Penalty follow-up (${mode}) on ${penaltyRefNo}`,
      }),
    }));
    if (mode === 'remind') {
      pushNotif(['SMS', 'WhatsApp'], '+91 98640 55000', `Reminder: Unpaid Penalty Notice ${penaltyRefNo}.`);
    }
    showToast(mode === 'remind' ? 'Penalty reminder sent.' : mode === 'escalate' ? 'Escalated to Enforcement Wing.' : 'Enforcement action recorded.');
  };

  const payPenalty: SrmsContextValue['payPenalty'] = (penaltyRefNo) => {
    const target = state.penalties.find((p) => p.penaltyRefNo === penaltyRefNo);
    if (!target) return;
    setState((prev) => ({
      ...prev,
      penalties: prev.penalties.map((p) => (p.penaltyRefNo === penaltyRefNo ? { ...p, paymentStatus: 'Paid' } : p)),
    }));
    payTaxOrFee({
      gmcPid: target.gmcPid ?? 'GMC-EVZ-W04-0004',
      amount: target.approvedPenalty,
      gateway: 'UPI',
      head: 'Smart Penalty',
      payerName: target.establishmentName,
    });
  };

  const applyHoarding: SrmsContextValue['applyHoarding'] = (input) => {
    const ward = WARDS.find((w) => w.id === input.wardId) ?? WARDS[0];
    const gmcHid = `GMC-HID-2026-${Math.floor(200 + Math.random() * 799)}`;
    const h: HoardingLicence = {
      gmcHid,
      agencyName: input.agencyName,
      location: input.location,
      zoneId: ward.zoneId,
      wardId: ward.id,
      sizeSqFt: input.sizeSqFt,
      type: input.type,
      status: 'Pending Site Check',
      expiryDate: 'Pending Approval',
      annualFee: input.sizeSqFt * 120,
      qrCode: `GMCHID|${gmcHid}|Pending`,
      gisLat: 26.158,
      gisLng: 91.751,
    };
    setState((prev) => ({
      ...prev,
      hoardings: [h, ...prev.hoardings],
      auditLogs: appendAudit(prev.auditLogs, {
        entityType: 'HOARDING',
        entityId: gmcHid,
        actorId: persona?.id ?? '',
        actorName: persona?.name ?? '',
        actorRole: persona?.roleLabel ?? '',
        action: 'APPLY_HOARDING_LICENCE',
        afterState: 'Pending Site Check',
        remarks: `Applied hoarding permit for ${input.agencyName} at ${input.location}`,
      }),
    }));
    showToast(`Hoarding application ${gmcHid} submitted for RI site verification.`);
    return h;
  };

  const advanceHoardingStage: SrmsContextValue['advanceHoardingStage'] = (gmcHid, nextStatus, remarks, transferAgency) => {
    setState((prev) => ({
      ...prev,
      hoardings: prev.hoardings.map((h) => {
        if (h.gmcHid !== gmcHid) return h;
        return {
          ...h,
          status: nextStatus,
          agencyName: transferAgency ? transferAgency : h.agencyName,
          expiryDate: nextStatus === 'Active' ? '2027-03-31' : h.expiryDate,
          lastInspectedAt: remarks.includes('Inspect') ? new Date().toLocaleDateString() : h.lastInspectedAt,
          qrCode: `GMCHID|${gmcHid}|${nextStatus}`,
        };
      }),
      auditLogs: appendAudit(prev.auditLogs, {
        entityType: 'HOARDING',
        entityId: gmcHid,
        actorId: persona?.id ?? '',
        actorName: persona?.name ?? '',
        actorRole: persona?.roleLabel ?? '',
        action: `HOARDING_${nextStatus.toUpperCase().replace(/\s+/g, '_')}`,
        afterState: nextStatus,
        remarks,
      }),
    }));
    showToast(`Hoarding ${gmcHid}: ${nextStatus}`);
  };

  const detectUnauthorisedHoarding: SrmsContextValue['detectUnauthorisedHoarding'] = (location, wardId, sizeSqFt) => {
    const ward = WARDS.find((w) => w.id === wardId) ?? WARDS[0];
    const gmcHid = `GMC-HID-UNAUTH-${Math.floor(10 + Math.random() * 89)}`;
    const h: HoardingLicence = {
      gmcHid,
      agencyName: 'Unidentified Erector',
      location,
      zoneId: ward.zoneId,
      wardId: ward.id,
      sizeSqFt,
      type: 'Unipole',
      status: 'Unauthorised Flagged',
      expiryDate: '-',
      annualFee: 10000,
      removalCharge: 5000,
      qrCode: `GMCHID|${gmcHid}|UNAUTHORISED`,
      gisLat: 26.152,
      gisLng: 91.742,
    };
    setState((prev) => ({
      ...prev,
      hoardings: [h, ...prev.hoardings],
      auditLogs: appendAudit(prev.auditLogs, {
        entityType: 'HOARDING',
        entityId: gmcHid,
        actorId: persona?.id ?? '',
        actorName: persona?.name ?? '',
        actorRole: persona?.roleLabel ?? '',
        action: 'DETECT_UNAUTHORISED_HOARDING',
        afterState: 'Unauthorised Flagged',
        remarks: `Detected unauthorised hoarding at ${location}`,
      }),
    }));
    showToast(`Flagged unauthorised hoarding ${gmcHid} for Hoarding Cell notice.`);
  };

  const flagOrRemoveHoarding: SrmsContextValue['flagOrRemoveHoarding'] = (gmcHid, status) => {
    advanceHoardingStage(gmcHid, status, `Hoarding ${gmcHid} marked ${status}`);
  };

  const assignFieldRoute: SrmsContextValue['assignFieldRoute'] = (wardId, collectorName, targetCount) => {
    const rte = {
      id: `RTE-${wardId}-${Math.floor(10 + Math.random() * 89)}`,
      wardId,
      collectorName,
      assignedBy: persona?.name ?? 'Revenue Officer',
      targetCount,
      completedCount: 0,
      collectedAmount: 0,
      matchedByFinance: false,
      assignedAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      fieldRoutes: [rte, ...prev.fieldRoutes],
      auditLogs: appendAudit(prev.auditLogs, {
        entityType: 'PAYMENT',
        entityId: rte.id,
        actorId: persona?.id ?? '',
        actorName: persona?.name ?? '',
        actorRole: persona?.roleLabel ?? '',
        action: 'ASSIGN_COLLECTOR_ROUTE',
        afterState: `${collectorName} (${wardId})`,
        remarks: `Assigned ${targetCount} houses in ${wardId}`,
      }),
    }));
    showToast(`Assigned route ${rte.id} to ${collectorName}`);
  };

  const recordFieldVisitCollection: SrmsContextValue['recordFieldVisitCollection'] = (routeId, collectedAmount) => {
    setState((prev) => ({
      ...prev,
      fieldRoutes: prev.fieldRoutes.map((r) =>
        r.id === routeId
          ? { ...r, completedCount: r.completedCount + 1, collectedAmount: r.collectedAmount + collectedAmount }
          : r
      ),
    }));
  };

  const matchFieldRouteByFinance: SrmsContextValue['matchFieldRouteByFinance'] = (routeId) => {
    setState((prev) => ({
      ...prev,
      fieldRoutes: prev.fieldRoutes.map((r) => (r.id === routeId ? { ...r, matchedByFinance: true } : r)),
      auditLogs: appendAudit(prev.auditLogs, {
        entityType: 'PAYMENT',
        entityId: routeId,
        actorId: persona?.id ?? '',
        actorName: persona?.name ?? '',
        actorRole: persona?.roleLabel ?? '',
        action: 'FINANCE_MATCH_FIELD_ROUTE',
        afterState: 'Matched by Finance Officer',
        remarks: `Matched door-to-door daily collection report ${routeId}`,
      }),
    }));
    showToast(`Field collection report ${routeId} matched by Finance.`);
  };

  const createCallCentreTicket: SrmsContextValue['createCallCentreTicket'] = (input) => {
    const ccId = `CC-${Math.floor(1100 + Math.random() * 8899)}`;
    const cc: CallCentreTicket = {
      id: ccId,
      channel: input.channel,
      callerPhone: input.callerPhone,
      callerName: input.callerName,
      category: input.category,
      summary: input.subject,
      status: 'Active',
      agentName: persona?.name ?? 'Call Centre Agent',
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      callTickets: [cc, ...prev.callTickets],
    }));
    submitGrievance({
      channel: 'Phone / IVR',
      category: input.category,
      wardId: input.wardId,
      subject: `[${ccId}] ${input.subject}`,
      description: `Created by Call Centre Agent (${input.callerName} · ${input.callerPhone})`,
    });
  };

  const createSurveyChangeTask: SrmsContextValue['createSurveyChangeTask'] = (input) => {
    const prop = state.properties.find((p) => p.gmcPid === input.gmcPid) ?? state.properties[0];
    const id = `GIS-CHG-${Math.floor(200 + Math.random() * 799)}`;
    const task: GisChangeTask = {
      id,
      gmcPid: prop.gmcPid,
      wardId: prop.wardId,
      detectionSource: input.detectionSource,
      detectedChange: input.detectedChange,
      currentSqFt: prop.builtUpAreaSqFt,
      detectedSqFt: input.detectedSqFt,
      estimatedTaxDelta: input.estimatedTaxDelta,
      status: 'Flagged by GIS',
      detectedAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      gisTasks: [task, ...prev.gisTasks],
      auditLogs: appendAudit(prev.auditLogs, {
        entityType: 'GIS_SURVEY',
        entityId: id,
        actorId: persona?.id ?? '',
        actorName: persona?.name ?? '',
        actorRole: persona?.roleLabel ?? '',
        action: 'GIS_SURVEY_FLAG_CHANGE',
        afterState: 'Flagged by GIS',
        remarks: `${input.detectionSource}: ${input.detectedChange}`,
      }),
    }));
    showToast(`Survey task ${id} flagged for RI site verification.`);
  };

  const verifySurveySite: SrmsContextValue['verifySurveySite'] = (id) => {
    setState((prev) => ({
      ...prev,
      gisTasks: prev.gisTasks.map((t) =>
        t.id === id ? { ...t, status: 'Site Verified (RI)', siteVerifiedBy: persona?.name ?? 'Revenue Inspector' } : t
      ),
      auditLogs: appendAudit(prev.auditLogs, {
        entityType: 'GIS_SURVEY',
        entityId: id,
        actorId: persona?.id ?? '',
        actorName: persona?.name ?? '',
        actorRole: persona?.roleLabel ?? '',
        action: 'RI_VERIFY_SURVEY_SITE',
        beforeState: 'Flagged by GIS',
        afterState: 'Site Verified (RI)',
        remarks: `On-site verification completed by ${persona?.name ?? 'RI'}`,
      }),
    }));
    showToast(`Survey ${id} verified on site; sent to Assessment Officer.`);
  };

  const createSecurityAuditFinding: SrmsContextValue['createSecurityAuditFinding'] = (input) => {
    const id = `SEC-2026-${Math.floor(10 + Math.random() * 89)}`;
    const finding: SecurityAuditFinding = {
      id,
      auditCycle: 'H2 2026 (6-Monthly)',
      title: input.title,
      severity: input.severity,
      module: input.module,
      assignedTo: 'Unassigned (Pending System Admin)',
      slaDeadline: '2026-12-30',
      status: 'Open',
    };
    setState((prev) => ({
      ...prev,
      securityAudits: [finding, ...prev.securityAudits],
      auditLogs: appendAudit(prev.auditLogs, {
        entityType: 'SECURITY_AUDIT',
        entityId: id,
        actorId: persona?.id ?? '',
        actorName: persona?.name ?? '',
        actorRole: persona?.roleLabel ?? '',
        action: 'CREATE_AUDIT_FINDING',
        afterState: `Open (${input.severity})`,
        remarks: input.title,
      }),
    }));
    showToast(`Security finding ${id} logged.`);
  };

  const runAutoMatchScroll: SrmsContextValue['runAutoMatchScroll'] = () => {
    setState((prev) => ({
      ...prev,
      bankScroll: prev.bankScroll.map((s) => (s.status === 'Unmatched' ? { ...s, status: 'Matched' } : s)),
      payments: prev.payments.map((p) =>
        p.reconciliationStatus === 'Pending Scroll' ? { ...p, reconciliationStatus: 'Auto-Reconciled' } : p
      ),
      auditLogs: appendAudit(prev.auditLogs, {
        entityType: 'PAYMENT',
        entityId: 'BANK-SCROLL-AUTO',
        actorId: persona?.id ?? '',
        actorName: persona?.name ?? '',
        actorRole: persona?.roleLabel ?? '',
        action: 'SYSTEM_AUTO_MATCH_SCROLL',
        afterState: 'Matched Pending Scroll Entries',
        remarks: 'Automated bank scroll matching job executed.',
      }),
    }));
    showToast('System matched pending bank scroll entries.');
  };

  const escalateOverdueFiles: SrmsContextValue['escalateOverdueFiles'] = () => {
    const now = Date.now();
    setState((prev) => ({
      ...prev,
      holdingApps: prev.holdingApps.map((h) =>
        new Date(h.slaDeadline).getTime() < now && h.currentStage !== 'approved' ? { ...h, escalated: true } : h
      ),
      mutations: prev.mutations.map((m) =>
        new Date(m.slaDeadline).getTime() < now && m.currentStage !== 'closed' ? { ...m, escalated: true } : m
      ),
      auditLogs: appendAudit(prev.auditLogs, {
        entityType: 'FILE_TRACK',
        entityId: 'SLA-ESCALATION-SWEEP',
        actorId: persona?.id ?? '',
        actorName: persona?.name ?? '',
        actorRole: persona?.roleLabel ?? '',
        action: 'SYSTEM_ESCALATE_OVERDUE',
        afterState: 'Overdue Files Flagged',
        remarks: 'System SLA monitor escalated overdue files to supervisory role.',
      }),
    }));
    showToast('Overdue files escalated by SLA monitor.');
  };

  const reuploadDocumentItem: SrmsContextValue['reuploadDocumentItem'] = (entityType, entityId, docId) => {
    const updater = (docs: DocumentItem[]) =>
      docs.map((d) =>
        d.id === docId ? { ...d, status: 'Pending' as const, uploadedAt: new Date().toISOString(), remarks: 'Re-uploaded by applicant' } : d
      );
    setState((prev) => ({
      ...prev,
      holdingApps: entityType === 'HOLDING_APP' ? prev.holdingApps.map((a) => (a.id === entityId ? { ...a, documents: updater(a.documents) } : a)) : prev.holdingApps,
      mutations: entityType === 'MUTATION' ? prev.mutations.map((m) => (m.id === entityId ? { ...m, documents: updater(m.documents) } : m)) : prev.mutations,
      auditLogs: appendAudit(prev.auditLogs, {
        entityType,
        entityId,
        actorId: persona?.id ?? '',
        actorName: persona?.name ?? '',
        actorRole: persona?.roleLabel ?? '',
        action: 'DOC_RESUBMITTED',
        beforeState: 'Resubmission Requested',
        afterState: 'Pending',
        remarks: `Applicant re-uploaded document ${docId}`,
      }),
    }));
    showToast(`Re-uploaded ${docId} for verification.`);
  };

  const confirmAiReview: SrmsContextValue['confirmAiReview'] = (question) => {
    setState((prev) => ({
      ...prev,
      auditLogs: appendAudit(prev.auditLogs, {
        entityType: 'AI_QUERY',
        entityId: `AI-REV-${Date.now().toString().slice(-4)}`,
        actorId: persona?.id ?? '',
        actorName: persona?.name ?? '',
        actorRole: persona?.roleLabel ?? '',
        action: 'OFFICIAL_REVIEWED_AI_OUTPUT',
        afterState: 'Reviewed Before Use',
        remarks: `Official verified AI answer & sources before operational use: "${question.slice(0, 60)}"`,
      }),
    }));
    showToast('AI answer review logged before use.');
  };

  const createStubDemand: SrmsContextValue['createStubDemand'] = (input) => {
    const item: StubDemandItem = {
      id: `STB-${Date.now().toString().slice(-5)}`,
      ...input,
      status: 'Pending',
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      stubDemands: [item, ...prev.stubDemands],
      auditLogs: appendAudit(prev.auditLogs, {
        entityType: 'PAYMENT',
        entityId: item.id,
        actorId: persona?.id ?? '',
        actorName: persona?.name ?? '',
        actorRole: persona?.roleLabel ?? '',
        action: 'CREATE_STUB_DEMAND',
        afterState: `${input.head} ₹${input.amount}`,
        remarks: `[Stub] Created demand for ${input.head}`,
      }),
    }));
    showToast(`Created ${input.head} demand (Stub).`);
  };

  const requestServiceDemand: SrmsContextValue['requestServiceDemand'] = (input) => {
    const item: StubDemandItem = {
      id: `REQ-${Date.now().toString().slice(-5)}`,
      ...input,
      applicantName: persona?.name ?? 'Citizen / Business',
      amount: 0,
      status: 'Requested',
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      stubDemands: [item, ...prev.stubDemands],
      auditLogs: appendAudit(prev.auditLogs, {
        entityType: 'PAYMENT',
        entityId: item.id,
        actorId: persona?.id ?? '',
        actorName: persona?.name ?? '',
        actorRole: persona?.roleLabel ?? '',
        action: 'REQUEST_SERVICE_DEMAND',
        afterState: `${input.head} · Requested`,
        remarks: `Submitted service request for ${input.head}: ${input.description}`,
      }),
    }));
    showToast(`Submitted ${input.head} request (${item.id}). Awaiting officer fee assessment.`);
  };

  const approveServiceDemand: SrmsContextValue['approveServiceDemand'] = (id, amount) => {
    const target = state.stubDemands.find((s) => s.id === id);
    if (!target || amount <= 0) return;
    setState((prev) => ({
      ...prev,
      stubDemands: prev.stubDemands.map((s) =>
        s.id === id ? { ...s, amount, status: 'Pending' } : s
      ),
      auditLogs: appendAudit(prev.auditLogs, {
        entityType: 'PAYMENT',
        entityId: id,
        actorId: persona?.id ?? '',
        actorName: persona?.name ?? '',
        actorRole: persona?.roleLabel ?? '',
        action: 'APPROVE_SERVICE_DEMAND',
        beforeState: 'Requested',
        afterState: `Pending ₹${amount}`,
        remarks: `Assessed fee ₹${amount} for ${target.head} (${target.applicantName})`,
      }),
    }));
    pushNotif(['SMS', 'WhatsApp'], '+91 98640 11001', `Your ${target.head} request ${id} is approved. Payable amount: ₹${amount.toLocaleString()}.`);
    showToast(`Approved ${id} and raised ₹${amount.toLocaleString()} bill.`);
  };

  const payStubDemand: SrmsContextValue['payStubDemand'] = (id) => {
    const target = state.stubDemands.find((s) => s.id === id);
    if (!target) return;
    const txn = payTaxOrFee({
      gmcPid: target.gmcPid,
      amount: target.amount,
      gateway: 'UPI',
      head: target.head,
      payerName: target.applicantName,
    });
    setState((prev) => ({
      ...prev,
      stubDemands: prev.stubDemands.map((s) => (s.id === id ? { ...s, status: 'Paid', receiptNo: txn.receiptNo } : s)),
    }));
  };

  const submitGrievance: SrmsContextValue['submitGrievance'] = (input) => {
    const ward = WARDS.find((w) => w.id === input.wardId) ?? WARDS[0];
    const roleMap: Record<GrievanceTicket['category'], GrievanceTicket['assignedRole']> = {
      'Property Tax': 'assessment_officer',
      'Trade Licence': 'tl_inspector',
      SWM: 'ward_officer',
      Building: 'ward_officer',
      'Legal / Notice': 'legal_officer',
    };
    const ticket: GrievanceTicket = {
      id: `GRV-2026-${Math.floor(5200 + Math.random() * 4799)}`,
      channel: input.channel ?? 'Portal',
      category: input.category,
      citizenName: persona?.name ?? 'Citizen',
      gmcPid: input.gmcPid,
      zoneId: ward.zoneId,
      wardId: ward.id,
      subject: input.subject,
      description: input.description,
      status: 'Open',
      assignedRole: roleMap[input.category],
      slaHours: 168,
      elapsedHours: 0,
      escalated: false,
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      grievances: [ticket, ...prev.grievances],
      auditLogs: appendAudit(prev.auditLogs, {
        entityType: 'GRIEVANCE',
        entityId: ticket.id,
        actorId: persona?.id ?? '',
        actorName: persona?.name ?? '',
        actorRole: persona?.roleLabel ?? '',
        action: 'SUBMIT_GRIEVANCE',
        afterState: `Open (${ticket.assignedRole})`,
        remarks: `${input.category}: ${input.subject}`,
      }),
    }));
    showToast(`Grievance ${ticket.id} lodged (7-day SLA).`);
    return ticket;
  };

  const resolveGrievance: SrmsContextValue['resolveGrievance'] = (id, remarks, mode = 'resolve') => {
    const statusMap: Record<string, GrievanceTicket['status']> = {
      resolve: 'Resolved',
      escalate: 'Escalated',
      close: 'Closed by Citizen',
      reopen: 'Reopened',
    };
    setState((prev) => ({
      ...prev,
      grievances: prev.grievances.map((g) =>
        g.id === id
          ? {
              ...g,
              status: statusMap[mode],
              escalated: mode === 'escalate' ? true : g.escalated,
              resolutionRemarks: remarks || g.resolutionRemarks,
            }
          : g
      ),
      auditLogs: appendAudit(prev.auditLogs, {
        entityType: 'GRIEVANCE',
        entityId: id,
        actorId: persona?.id ?? '',
        actorName: persona?.name ?? '',
        actorRole: persona?.roleLabel ?? '',
        action: `GRIEVANCE_${mode.toUpperCase()}`,
        afterState: statusMap[mode],
        remarks,
      }),
    }));
    showToast(`Grievance ${id} updated to ${statusMap[mode]}.`);
  };

  const confirmGisChangeTask: SrmsContextValue['confirmGisChangeTask'] = (id, confirm) => {
    setState((prev) => {
      const task = prev.gisTasks.find((t) => t.id === id);
      if (!task) return prev;
      return {
        ...prev,
        gisTasks: prev.gisTasks.map((t) =>
          t.id === id
            ? {
                ...t,
                status: confirm ? 'Confirmed & Assessment Revised' : 'Dismissed',
                reviewedBy: persona?.name ?? 'Assessment Officer',
              }
            : t
        ),
        properties: confirm
          ? prev.properties.map((p) =>
              p.gmcPid === task.gmcPid
                ? {
                    ...p,
                    builtUpAreaSqFt: task.detectedSqFt,
                    annualTax: p.annualTax + task.estimatedTaxDelta,
                    currentDue: p.currentDue + task.estimatedTaxDelta,
                  }
                : p
            )
          : prev.properties,
        auditLogs: appendAudit(prev.auditLogs, {
          entityType: 'GIS_SURVEY',
          entityId: id,
          actorId: persona?.id ?? '',
          actorName: persona?.name ?? '',
          actorRole: persona?.roleLabel ?? '',
          action: confirm ? 'CONFIRM_GIS_REVISION' : 'DISMISS_GIS_TASK',
          beforeState: `${task.currentSqFt} sq ft`,
          afterState: confirm ? `${task.detectedSqFt} sq ft (Officer Confirmed)` : 'Dismissed',
          remarks: `Human confirmation required per Rule 1: ${task.detectedChange}`,
        }),
      };
    });
    showToast(confirm ? `Assessment revised after officer confirmation.` : `GIS change task dismissed.`);
  };

  const updateSecurityFinding: SrmsContextValue['updateSecurityFinding'] = (id, status, notes) => {
    setState((prev) => ({
      ...prev,
      securityAudits: prev.securityAudits.map((f) => (f.id === id ? { ...f, status, remediationNotes: notes } : f)),
      auditLogs: appendAudit(prev.auditLogs, {
        entityType: 'SECURITY_AUDIT',
        entityId: id,
        actorId: persona?.id ?? '',
        actorName: persona?.name ?? '',
        actorRole: persona?.roleLabel ?? '',
        action: `SECURITY_AUDIT_${status.toUpperCase().replace(/\s+/g, '_')}`,
        afterState: status,
        remarks: notes,
      }),
    }));
    showToast(`Security finding ${id} marked ${status}.`);
  };

  const retryApiLog: SrmsContextValue['retryApiLog'] = (id) => {
    setState((prev) => ({
      ...prev,
      apiLogs: prev.apiLogs.map((l) =>
        l.id === id ? { ...l, status: 'Retried OK', retryCount: l.retryCount + 1, timestamp: new Date().toISOString() } : l
      ),
      auditLogs: appendAudit(prev.auditLogs, {
        entityType: 'API_CALL',
        entityId: id,
        actorId: persona?.id ?? '',
        actorName: persona?.name ?? '',
        actorRole: persona?.roleLabel ?? '',
        action: 'API_MANUAL_RETRY',
        afterState: 'Retried OK',
        remarks: `Replayed failed external API call ${id}`,
      }),
    }));
    showToast(`API call ${id} retried successfully.`);
  };

  const saveWorkflowDefinition: SrmsContextValue['saveWorkflowDefinition'] = (def, status, remarks) => {
    setState((prev) => {
      const maxVer = prev.workflows
        .filter((w) => w.workflowId === def.workflowId)
        .reduce((m, w) => Math.max(m, w.version), 0);
      const newVerDef: WorkflowDefinition = {
        ...def,
        version: maxVer + 1,
        status,
        effectiveFrom: new Date().toISOString().slice(0, 10),
      };
      const updatedExisting = prev.workflows.map((w) =>
        status === 'PUBLISHED' && w.workflowId === def.workflowId && w.status === 'PUBLISHED'
          ? { ...w, status: 'ARCHIVED' as const }
          : w
      );
      return {
        ...prev,
        workflows: [newVerDef, ...updatedExisting],
        auditLogs: appendAudit(prev.auditLogs, {
          entityType: 'WORKFLOW_DEF',
          entityId: def.workflowId,
          actorId: persona?.id ?? '',
          actorName: persona?.name ?? '',
          actorRole: persona?.roleLabel ?? '',
          action: `WORKFLOW_${status}`,
          beforeState: `v${maxVer}`,
          afterState: `v${maxVer + 1} (${status})`,
          remarks,
        }),
      };
    });
    showToast(`Workflow "${def.name}" saved as new version (${status})!`);
  };

  const proposeMasterDataVersion: SrmsContextValue['proposeMasterDataVersion'] = (
    category,
    title,
    changelog,
    effectiveFrom,
    rules
  ) => {
    setState((prev) => {
      const existingMax = prev.masterData.filter((m) => m.category === category).reduce((max, m) => Math.max(max, m.version), 0);
      const newVer: MasterDataVersion = {
        id: `MD-${category.slice(0, 3)}-V${existingMax + 1}`,
        category,
        title,
        version: existingMax + 1,
        effectiveFrom,
        status: 'DRAFT',
        proposedBy: `${persona?.name ?? 'Data Steward'}`,
        changelog,
        rules,
      };
      return {
        ...prev,
        masterData: [newVer, ...prev.masterData],
        auditLogs: appendAudit(prev.auditLogs, {
          entityType: 'MASTER_DATA',
          entityId: newVer.id,
          actorId: persona?.id ?? '',
          actorName: persona?.name ?? '',
          actorRole: persona?.roleLabel ?? '',
          action: 'PROPOSE_MASTER_VERSION',
          afterState: `DRAFT v${newVer.version}`,
          remarks: `${title} (Effective ${effectiveFrom})`,
        }),
      };
    });
    showToast('Master Data draft proposed (requires approval before use).');
  };

  const approveOrRollbackMasterData: SrmsContextValue['approveOrRollbackMasterData'] = (id, status) => {
    setState((prev) => {
      const target = prev.masterData.find((m) => m.id === id);
      if (!target) return prev;
      return {
        ...prev,
        masterData: prev.masterData.map((m) => {
          if (m.id === id) {
            return {
              ...m,
              status,
              approvedBy: status === 'APPROVED' ? persona?.name ?? 'Approver' : m.approvedBy,
              approvedAt: status === 'APPROVED' ? new Date().toISOString().slice(0, 10) : m.approvedAt,
            };
          }
          if (status === 'APPROVED' && m.category === target.category && m.status === 'APPROVED') {
            return { ...m, status: 'ARCHIVED' };
          }
          return m;
        }),
        auditLogs: appendAudit(prev.auditLogs, {
          entityType: 'MASTER_DATA',
          entityId: id,
          actorId: persona?.id ?? '',
          actorName: persona?.name ?? '',
          actorRole: persona?.roleLabel ?? '',
          action: status === 'APPROVED' ? 'APPROVE_MASTER' : 'ARCHIVE_MASTER',
          beforeState: target.status,
          afterState: status,
          remarks: `Master data ${id} transitioned to ${status}`,
        }),
      };
    });
    showToast(`Master data ${id} marked ${status}.`);
  };

  const updateMasterDataRules: SrmsContextValue['updateMasterDataRules'] = (id, rules, effectiveFrom, changelog) => {
    setState((prev) => ({
      ...prev,
      masterData: prev.masterData.map((m) =>
        m.id === id ? { ...m, rules, effectiveFrom, changelog, version: m.version + 1 } : m
      ),
      auditLogs: appendAudit(prev.auditLogs, {
        entityType: 'MASTER_DATA',
        entityId: id,
        actorId: persona?.id ?? '',
        actorName: persona?.name ?? '',
        actorRole: persona?.roleLabel ?? '',
        action: 'UPDATE_MASTER_DATA_FIELDS',
        afterState: rules.map((r) => `${r.key}=${r.value}`).join(' | '),
        remarks: changelog || `Updated ${id} master data rules`,
      }),
    }));
    showToast(`Master Data ${id} updated & applied across demo.`);
  };

  const updateKnowledgeItemStatus: SrmsContextValue['updateKnowledgeItemStatus'] = (id, status) => {
    setState((prev) => ({
      ...prev,
      knowledgeBase: prev.knowledgeBase.map((k) =>
        k.id === id ? { ...k, status, approvedBy: status === 'PUBLISHED' ? persona?.name ?? 'Data Steward' : k.approvedBy } : k
      ),
      auditLogs: appendAudit(prev.auditLogs, {
        entityType: 'AI_QUERY',
        entityId: id,
        actorId: persona?.id ?? '',
        actorName: persona?.name ?? '',
        actorRole: persona?.roleLabel ?? '',
        action: `KB_${status}`,
        afterState: status,
        remarks: `Knowledge item ${id} marked ${status}`,
      }),
    }));
    showToast(`Knowledge item ${id} marked ${status}.`);
  };

  const addKnowledgeItem: SrmsContextValue['addKnowledgeItem'] = (title, department, sourceRef, content, keywords) => {
    const item: KnowledgeItem = {
      id: `KB-${Math.floor(100 + Math.random() * 899)}`,
      title,
      department,
      sourceRef,
      effectiveDate: new Date().toISOString().slice(0, 10),
      expiryDate: '2027-12-31',
      version: 1,
      status: 'DRAFT',
      content,
      keywords,
    };
    setState((prev) => ({
      ...prev,
      knowledgeBase: [item, ...prev.knowledgeBase],
      auditLogs: appendAudit(prev.auditLogs, {
        entityType: 'AI_QUERY',
        entityId: item.id,
        actorId: persona?.id ?? '',
        actorName: persona?.name ?? '',
        actorRole: persona?.roleLabel ?? '',
        action: 'KB_DRAFT_CREATED',
        afterState: 'DRAFT',
        remarks: `Created draft SOP: ${title}`,
      }),
    }));
    showToast(`Drafted ${item.id} (requires Knowledge Approver publish).`);
  };

  const logAiQuery: SrmsContextValue['logAiQuery'] = (question, citedIds, draftNote, meta) => {
    setState((prev) => ({
      ...prev,
      auditLogs: appendAudit(prev.auditLogs, {
        entityType: 'AI_QUERY',
        entityId: `AI-${Date.now().toString().slice(-5)}`,
        actorId: persona?.id ?? '',
        actorName: persona?.name ?? '',
        actorRole: persona?.roleLabel ?? '',
        action: meta?.refused ? 'AI_GROUNDED_REFUSAL' : draftNote ? 'AI_DRAFT_NOTE' : 'OFFICIAL_AI_QUERY',
        remarks: `Query: "${question.slice(0, 70)}" | Sources: ${citedIds.join(', ') || 'None'}${meta?.purpose ? ` | Purpose: ${meta.purpose}` : ''}${meta?.workflow ? ` | Workflow: ${meta.workflow}` : ''}${typeof meta?.latencyMs === 'number' ? ` | ${meta.latencyMs}ms` : ''}${draftNote ? ' | Draft generated for officer review' : ''}`,
      }),
    }));
  };

  const escalateAiQuery: SrmsContextValue['escalateAiQuery'] = (question, reason) => {
    setState((prev) => ({
      ...prev,
      auditLogs: appendAudit(prev.auditLogs, {
        entityType: 'AI_QUERY',
        entityId: `AI-ESC-${Date.now().toString().slice(-4)}`,
        actorId: persona?.id ?? '',
        actorName: persona?.name ?? '',
        actorRole: persona?.roleLabel ?? '',
        action: 'AI_ESCALATED_TO_OFFICER',
        remarks: `Escalated AI query "${question.slice(0, 65)}" · Reason: ${reason}`,
      }),
    }));
    showToast('AI query escalated to Senior Officer / Knowledge Approver in audit log.');
  };

  return (
    <SrmsContext.Provider
      value={{
        ...state,
        persona,
        mfaPendingPersona,
        setLang,
        t,
        scopedProperties,
        allDocuments,
        notifications,
        toast,
        clearToast,
        startLogin,
        verifyMfa,
        cancelMfa,
        switchPersonaDirect,
        logout,
        resetTesterDemoData,
        resetDemoData,
        submitHoldingApplication,
        transitionHoldingApp,
        rollbackHoldingApp,
        verifyDocumentItem,
        submitMutationCase,
        transitionMutationCase,
        rollbackMutationCase,
        mergeDuplicateProperty,
        addSubPropertyUnit,
        payTaxOrFee,
        retryFailedPayment,
        runDemandRoll,
        approveDemandRoll,
        requestDemandRevision,
        reviewDemandRevision,
        reconcileScrollItem,
        issueLegalNotice,
        updateLegalNotice,
        applyTradeLicence,
        recordTradeLicenceInspection,
        approveOrRenewTradeLicence,
        createSmartPenalty,
        remindOrEscalatePenalty,
        payPenalty,
        applyHoarding,
        advanceHoardingStage,
        detectUnauthorisedHoarding,
        flagOrRemoveHoarding,
        assignFieldRoute,
        recordFieldVisitCollection,
        matchFieldRouteByFinance,
        createCallCentreTicket,
        createSurveyChangeTask,
        verifySurveySite,
        createSecurityAuditFinding,
        runAutoMatchScroll,
        escalateOverdueFiles,
        reuploadDocumentItem,
        confirmAiReview,
        createStubDemand,
        requestServiceDemand,
        approveServiceDemand,
        payStubDemand,
        submitGrievance,
        resolveGrievance,
        confirmGisChangeTask,
        updateSecurityFinding,
        retryApiLog,
        saveWorkflowDefinition,
        proposeMasterDataVersion,
        approveOrRollbackMasterData,
        updateMasterDataRules,
        updateKnowledgeItemStatus,
        addKnowledgeItem,
        logAiQuery,
        escalateAiQuery,
      }}
    >
      {children}
    </SrmsContext.Provider>
  );
};

export function useSrms() {
  const ctx = useContext(SrmsContext);
  if (!ctx) throw new Error('useSrms must be used inside SrmsProvider');
  return ctx;
}
