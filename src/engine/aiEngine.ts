import {
  KNOWLEDGE_META_BY_ID,
  KnowledgeDocCategory,
} from '../data/aiKnowledgeSeed';
import { WARDS, ZONES } from '../data/seedData';
import { ROLE_POLICIES } from './rbac';
import {
  ApiIntegrationLog,
  BankScrollEntry,
  CallCentreTicket,
  DemandRollBatch,
  FieldRouteAssignment,
  GisChangeTask,
  GrievanceTicket,
  HoardingLicence,
  HoldingApplication,
  KnowledgeItem,
  LegalNoticeCase,
  MutationCase,
  PaymentTransaction,
  PenaltyCase,
  Persona,
  Property,
  RoleId,
  SecurityAuditFinding,
  TradeLicence,
} from '../types/srms';

export type AccessPurpose =
  | 'Case Scrutiny'
  | 'Dues & Reconciliation'
  | 'Inspection Preparation'
  | 'Call Centre Support'
  | 'Commissioner MIS & Audit';

export type DraftKind = 'notesheet' | 'summary' | 'report' | 'communication';

export interface AiDataSnapshot {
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
  fieldRoutes: FieldRouteAssignment[];
  gisTasks: GisChangeTask[];
  demandBatches: DemandRollBatch[];
  securityAudits: SecurityAuditFinding[];
  apiLogs: ApiIntegrationLog[];
}

export interface AiCitation {
  id: string;
  title: string;
  docCategory: KnowledgeDocCategory;
  sourceRef: string;
  effectiveDate: string;
  expiryDate: string;
  version: number;
  contentOwner: string;
}

export interface AiQueryResult {
  question: string;
  workflowTag: string;
  answer: string;
  grounded: boolean;
  refused: boolean;
  escalationRecommended: boolean;
  piiMasked: boolean;
  deptRedacted: boolean;
  scopeSummary: string;
  dataPoints: string[];
  citations: AiCitation[];
  latencyMs: number;
  recommendedDraftKind: DraftKind;
  draftContextText: string;
}

export interface GuidedWorkflowPreset {
  id: string;
  title: string;
  sowCapability: string;
  purpose: AccessPurpose;
  samplePrompt: string;
  recommendedRoles: RoleId[] | 'ALL_OFFICIALS';
}

export const GUIDED_WORKFLOW_PRESETS: GuidedWorkflowPreset[] = [
  {
    id: 'WF-SCRUTINY',
    title: 'Application & Grievance Scrutiny',
    sowCapability: 'Scrutiny + SLA check',
    purpose: 'Case Scrutiny',
    samplePrompt: 'Scrutinise pending holding applications and SLA-breached grievances in my scope',
    recommendedRoles: ['ward_officer', 'verification_officer', 'commissioner', 'call_centre'],
  },
  {
    id: 'WF-DOC-ELIG',
    title: 'Document & Eligibility Check',
    sowCapability: 'Doc flags + IGR/GIS',
    purpose: 'Case Scrutiny',
    samplePrompt: 'Check document verification checklist, fraud flags and eligibility for HLD-2026-1001',
    recommendedRoles: ['verification_officer', 'ward_officer', 'mutation_officer', 'circle_officer'],
  },
  {
    id: 'WF-CASE-STATUS',
    title: 'Case & File Status Review',
    sowCapability: 'FTN + Mutation + Legal',
    purpose: 'Case Scrutiny',
    samplePrompt: 'Review mutation cases, disputed legal holds and file tracking rollback rules',
    recommendedRoles: ['mutation_officer', 'legal_officer', 'circle_officer', 'commissioner'],
  },
  {
    id: 'WF-DUES-RECON',
    title: 'Dues, Payment & Reconciliation',
    sowCapability: 'Arrears + Bank Scroll',
    purpose: 'Dues & Reconciliation',
    samplePrompt: 'Show property tax arrears, demand roll coverage and bank scroll reconciliation exceptions',
    recommendedRoles: ['finance_officer', 'revenue_officer', 'commissioner', 'ward_officer'],
  },
  {
    id: 'WF-INSPECT',
    title: 'Inspection Preparation Brief',
    sowCapability: 'Field + TL + Hoarding + GIS',
    purpose: 'Inspection Preparation',
    samplePrompt: 'Prepare field inspection brief for trade licence penalties, unauthorised hoardings and GIS tasks',
    recommendedRoles: ['tl_inspector', 'hoarding_officer', 'field_collector', 'gis_officer', 'enforcement_officer'],
  },
  {
    id: 'WF-CALLCENTRE',
    title: 'Call Centre Agent Assist (§8)',
    sowCapability: 'SLA script + Live ticket',
    purpose: 'Call Centre Support',
    samplePrompt: 'Give Call Centre agent guidance on active tickets, service SLAs and grievance escalation',
    recommendedRoles: ['call_centre', 'commissioner', 'system_admin'],
  },
];

export function isOfficialPersona(persona: Persona | null): persona is Persona {
  if (!persona) return false;
  return ROLE_POLICIES[persona.roleId]?.canUseOfficialAi === true;
}

export function canViewDepartmentalSecurity(roleId: RoleId): boolean {
  return ['commissioner', 'system_admin', 'legal_officer', 'data_steward'].includes(roleId);
}

export function maskPersonName(name: string, canViewPii: boolean): string {
  if (canViewPii || !name) return name;
  return name
    .split(/\s+/)
    .map((part) => (part.length <= 2 ? `${part[0] ?? ''}*` : `${part[0]}${'*'.repeat(Math.min(4, part.length - 1))}`))
    .join(' ');
}

export function maskPhoneNumber(phone: string, canViewPii: boolean): string {
  if (canViewPii || !phone) return phone;
  const trimmed = phone.trim();
  const tail = trimmed.slice(-4);
  return `+91 XXXXXX${tail}`;
}

export function filterByPersonaScope<T extends { zoneId?: string; wardId?: string }>(
  items: T[],
  persona: Persona
): T[] {
  if (['city', 'system', 'domain', 'queue'].includes(persona.scope)) {
    return items;
  }
  if (persona.scope === 'self') {
    return [];
  }
  if ((persona.scope === 'zone' || persona.scope === 'circle') && persona.zoneId) {
    return items.filter((item) => {
      if (item.zoneId) return item.zoneId === persona.zoneId;
      if (item.wardId && persona.wardIds?.length) return persona.wardIds.includes(item.wardId);
      return true;
    });
  }
  if ((persona.scope === 'ward' || persona.scope === 'route') && persona.wardIds?.length) {
    return items.filter((item) => (item.wardId ? persona.wardIds!.includes(item.wardId) : true));
  }
  return items;
}

function formatInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

function getZoneAndWardScopeLabel(persona: Persona): string {
  if (['city', 'system', 'domain', 'queue'].includes(persona.scope)) {
    return `${persona.scope.toUpperCase()} (All 4 Zones / 12 Wards)`;
  }
  const zoneName = persona.zoneId ? ZONES.find((z) => z.id === persona.zoneId)?.name ?? persona.zoneId : '';
  const wardNums = (persona.wardIds ?? [])
    .map((id) => WARDS.find((w) => w.id === id)?.number)
    .filter((n): n is number => typeof n === 'number')
    .join(', ');
  return `${persona.scope.toUpperCase()}${zoneName ? ` · ${zoneName}` : ''}${wardNums ? ` · Wards ${wardNums}` : ''}`;
}

function getDocMeta(item: KnowledgeItem) {
  return (
    KNOWLEDGE_META_BY_ID[item.id] ?? {
      docCategory: 'SOP' as KnowledgeDocCategory,
      contentOwner: `${item.department} Content Owner`,
      visibilityRoles: 'ALL_OFFICIALS' as const,
    }
  );
}

export function isKnowledgeVisibleToRole(item: KnowledgeItem, roleId: RoleId): boolean {
  const meta = getDocMeta(item);
  if (meta.visibilityRoles === 'ALL_OFFICIALS') return true;
  return meta.visibilityRoles.includes(roleId);
}

export function getKnowledgeExpiryState(expiryDate: string): 'VALID' | 'EXPIRING_SOON' | 'EXPIRED' {
  const now = new Date('2026-12-14T00:00:00Z').getTime();
  const exp = new Date(`${expiryDate}T00:00:00Z`).getTime();
  if (Number.isNaN(exp)) return 'VALID';
  const daysLeft = (exp - now) / (1000 * 60 * 60 * 24);
  if (daysLeft < 0) return 'EXPIRED';
  if (daysLeft <= 45) return 'EXPIRING_SOON';
  return 'VALID';
}

const QUERY_STOPWORDS = new Set([
  'the', 'and', 'for', 'with', 'from', 'that', 'this', 'what', 'which', 'when', 'where',
  'who', 'how', 'why', 'are', 'was', 'were', 'can', 'could', 'would', 'should', 'will',
  'has', 'have', 'had', 'not', 'but', 'you', 'your', 'our', 'their', 'all', 'any',
  'into', 'about', 'show', 'tell', 'give', 'check', 'explain', 'please', 'find', 'list',
  'tomorrow', 'today', 'yesterday', 'guwahati', 'gmc', 'municipal', 'corporation', 'assam',
]);

function searchGroundedKnowledge(
  query: string,
  knowledgeBase: KnowledgeItem[],
  roleId: RoleId
): { citations: KnowledgeItem[]; blockedRestrictedHit: boolean } {
  const tokens = query
    .toLowerCase()
    .split(/[^a-z0-9%-]+/)
    .filter((t) => t.length > 2 && !QUERY_STOPWORDS.has(t));

  if (tokens.length === 0) {
    return { citations: [], blockedRestrictedHit: false };
  }

  const published = knowledgeBase.filter((k) => k.status === 'PUBLISHED');
  let blockedRestrictedHit = false;

  const scored = published
    .map((item) => {
      const meta = getDocMeta(item);
      const titleWords = new Set(item.title.toLowerCase().split(/[^a-z0-9%-]+/).filter(Boolean));
      const bodyWords = new Set(
        `${item.department} ${meta.docCategory} ${item.content}`
          .toLowerCase()
          .split(/[^a-z0-9%-]+/)
          .filter(Boolean)
      );
      const kwSet = new Set(item.keywords.map((kw) => kw.toLowerCase()));

      let score = 0;
      let keywordHits = 0;
      for (const tok of tokens) {
        if (kwSet.has(tok)) {
          score += 3;
          keywordHits += 1;
        } else if (titleWords.has(tok)) {
          score += 2;
        } else if (bodyWords.has(tok)) {
          score += 1;
        }
      }
      const qualified = keywordHits > 0 || score >= 2;
      return { item, score: qualified ? score : 0 };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score);

  const visible: KnowledgeItem[] = [];
  for (const entry of scored) {
    if (isKnowledgeVisibleToRole(entry.item, roleId)) {
      visible.push(entry.item);
    } else {
      blockedRestrictedHit = true;
    }
  }

  return { citations: visible.slice(0, 3), blockedRestrictedHit };
}

export function runOfficialAiQuery(params: {
  question: string;
  persona: Persona;
  purpose: AccessPurpose;
  knowledgeBase: KnowledgeItem[];
  data: AiDataSnapshot;
  workflowTag?: string;
}): AiQueryResult {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const q = params.question.trim();
  const qLower = q.toLowerCase();
  const { persona, data } = params;
  const scopeSummary = `${persona.roleLabel} · ${getZoneAndWardScopeLabel(persona)}`;
  const piiMasked = !persona.canViewPii;
  const deptClearance = canViewDepartmentalSecurity(persona.roleId);

  // Scoped datasets
  const scopedProps = filterByPersonaScope(data.properties, persona);
  const scopedHoldings = filterByPersonaScope(data.holdingApps, persona);
  const scopedMutations = filterByPersonaScope(data.mutations, persona);
  const scopedPayments = filterByPersonaScope(data.payments, persona);
  const scopedNotices = filterByPersonaScope(data.notices, persona);
  const scopedTl = filterByPersonaScope(data.tradeLicences, persona);
  const scopedPenalties = filterByPersonaScope(data.penalties, persona);
  const scopedHoardings = filterByPersonaScope(data.hoardings, persona);
  const scopedGrievances = filterByPersonaScope(data.grievances, persona);
  const scopedGis = filterByPersonaScope(data.gisTasks, persona);
  const scopedRoutes = filterByPersonaScope(data.fieldRoutes, persona);

  const dataPoints: string[] = [];
  let deptRedacted = false;
  let recommendedDraftKind: DraftKind = 'notesheet';

  // Specific entity ID matches (matches seeded formats like GMC-NRZ-W01-0001, HLD-2026-1001, MUT-2026-0201, TL-GMC-2026-1001, GRV-2026-5001)
  const pidMatch = q.match(/GMC-[A-Z]+-W\d+-\d+/i) || q.match(/GMC-PID-\d+/i);
  const holdingMatch = q.match(/HLD-\d{4}-\d+/i) || q.match(/FTN-HLD-\d{4}-\d+/i);
  const mutMatch = q.match(/MUT-\d{4}-\d+/i) || q.match(/FTN-MUT-\d{4}-\d+/i);
  const tlMatch = q.match(/TL-GMC-\d{4}-\d+/i) || q.match(/UNLIC-SHOP-\d+/i);
  const grvMatch = q.match(/GRV-\d{4}-\d+/i) || q.match(/GRV-\d+/i);

  if (pidMatch) {
    const pid = pidMatch[0].toUpperCase();
    const prop = scopedProps.find((p) => p.gmcPid.toUpperCase() === pid);
    if (prop) {
      dataPoints.push(
        `Property ${prop.gmcPid} (Holding: ${prop.holdingNo ?? 'Pending'}): Owner ${maskPersonName(prop.ownerName, persona.canViewPii)} (${maskPhoneNumber(prop.ownerPhone, persona.canViewPii)}), ${prop.locality}, Ward ${prop.wardId}, ARV ${formatInr(prop.annualArv)}, Annual Tax ${formatInr(prop.annualTax)}, Arrears ${formatInr(prop.arrears)}, Penalty ${formatInr(prop.penaltyDue)}, Status: ${prop.status}.`
      );
    } else {
      dataPoints.push(`Record ${pid} is either outside your permitted ${persona.scope.toUpperCase()} scope or not found in authorised registry.`);
    }
  }

  if (holdingMatch) {
    const ref = holdingMatch[0].toUpperCase();
    const app = scopedHoldings.find((h) => h.id.toUpperCase() === ref || h.fileTrackingNo.toUpperCase() === ref);
    if (app) {
      const verifiedDocs = app.documents.filter((d) => d.status === 'Verified').length;
      const flaggedDocs = app.documents.filter((d) => d.autoValidationFlag).length;
      dataPoints.push(
        `Holding App ${app.id} (${app.fileTrackingNo}): Applicant ${maskPersonName(app.applicantName, persona.canViewPii)}, Stage "${app.currentStage}", GIS Verified: ${app.gisVerified ? 'Yes' : 'No'}, IGR Matched: ${app.igrMatched ? 'Yes' : 'No'}, Docs Verified ${verifiedDocs}/${app.documents.length} (${flaggedDocs} auto-flagged), Est. Tax ${formatInr(app.estimatedAnnualTax)}.`
      );
    }
  }

  if (mutMatch) {
    const mId = mutMatch[0].toUpperCase();
    const m = scopedMutations.find((x) => x.id.toUpperCase() === mId || x.fileTrackingNo.toUpperCase() === mId);
    if (m) {
      dataPoints.push(
        `Mutation ${m.id} (${m.fileTrackingNo}): ${m.transferType.toUpperCase()} for ${m.gmcPid}, Prev Owner ${maskPersonName(m.previousOwner, persona.canViewPii)} -> New Owner ${maskPersonName(m.newOwner, persona.canViewPii)}, Dharitree: ${m.dharitreeStatus}, Disputed: ${m.disputed ? 'Yes (Legal Review)' : 'No'}, Stage: ${m.currentStage}.`
      );
    }
  }

  if (tlMatch) {
    const tlId = tlMatch[0].toUpperCase();
    const tl = scopedTl.find((x) => x.tlNo.toUpperCase() === tlId);
    if (tl) {
      dataPoints.push(
        `Trade Licence ${tl.tlNo}: ${tl.businessName} (${maskPersonName(tl.ownerName, persona.canViewPii)}), Category ${tl.category}, Status: ${tl.status}, Overdue: ${tl.daysOverdue} days, Annual Fee ${formatInr(tl.annualFee)}.`
      );
    }
  }

  if (grvMatch) {
    const gId = grvMatch[0].toUpperCase();
    const grv = scopedGrievances.find((x) => x.id.toUpperCase() === gId);
    if (grv) {
      dataPoints.push(
        `Grievance ${grv.id}: ${grv.category} — "${grv.subject}", Citizen ${maskPersonName(grv.citizenName, persona.canViewPii)}, Status: ${grv.status}, Elapsed ${grv.elapsedHours}h / SLA ${grv.slaHours}h.`
      );
    }
  }

  // Domain intent queries over live scoped data
  const asksHoldingOrScrutiny = /holding|scrutin|application|document|eligib|arv|property|dues|arrear|tax|ward|scope|mis|summary/.test(qLower);
  const asksMutationOrFile = /mutation|dharitree|igr|rollback|file|ftn|ownership|disputed/.test(qLower);
  const asksPaymentOrRecon = /payment|reconcil|bank|scroll|mismatch|receipt|demand|roll|collection/.test(qLower);
  const asksRecoveryOrLegal = /recover|defaulter|notice|legal|attachment|sealing|hearing|speaking|risk/.test(qLower);
  const asksTradeHoardingInspect = /trade|licence|license|penalty|hoarding|hid|inspect|field|route|enforcement/.test(qLower);
  const asksGrievanceOrCall = /grievance|call|centre|center|ivr|ticket|sla|escalat|whatsapp/.test(qLower);
  const asksGis = /gis|drone|survey|duplicate|merge|extension/.test(qLower);
  const asksSecurity = /security|vapt|cert-in|vulnerability|api log|audit/.test(qLower);

  if (asksHoldingOrScrutiny) {
    const totalArrears = scopedProps.reduce((s, p) => s + p.arrears + p.penaltyDue, 0);
    const totalAnnualTax = scopedProps.reduce((s, p) => s + p.annualTax, 0);
    const defaulters = scopedProps.filter((p) => p.arrears > 0).length;
    const pendingApps = scopedHoldings.filter((h) => !h.currentStage.toLowerCase().includes('approv'));
    const flaggedDocs = scopedHoldings.flatMap((h) => h.documents).filter((d) => Boolean(d.autoValidationFlag));
    dataPoints.push(
      `Property & Holding Scope: ${scopedProps.length} properties (${defaulters} with arrears totalling ${formatInr(totalArrears)}; annual tax base ${formatInr(totalAnnualTax)}). Pending Holding Applications: ${pendingApps.length} (${flaggedDocs.length} document auto-flags requiring officer check).`
    );
    if (pendingApps[0]) {
      const sample = pendingApps[0];
      dataPoints.push(
        `Priority Scrutiny Case: ${sample.id} (${sample.fileTrackingNo}) · Applicant ${maskPersonName(sample.applicantName, persona.canViewPii)} · Stage: ${sample.currentStage}${sample.fraudAdvisoryFlag ? ` · Advisory: ${sample.fraudAdvisoryFlag}` : ''}.`
      );
    }
    if (/mis|summary|report/.test(qLower)) recommendedDraftKind = 'report';
  }

  if (asksMutationOrFile) {
    const disputed = scopedMutations.filter((m) => m.disputed).length;
    const mismatch = scopedMutations.filter((m) => m.dharitreeStatus === 'Mismatch').length;
    const escalated = scopedMutations.filter((m) => m.escalated).length;
    dataPoints.push(
      `Mutation & File Tracking Scope: ${scopedMutations.length} mutation cases (${disputed} disputed/legal-routed, ${mismatch} Dharitree ILRMS mismatches, ${escalated} SLA-escalated).`
    );
  }

  if (asksPaymentOrRecon) {
    const successAmt = scopedPayments.filter((p) => p.status === 'Success').reduce((s, p) => s + p.amount, 0);
    const exceptions = scopedPayments.filter((p) => p.reconciliationStatus === 'Exception / Mismatch').length;
    const unmatchedScroll = data.bankScroll.filter((b) => b.status !== 'Matched');
    const latestBatch = data.demandBatches[0];
    dataPoints.push(
      `Payments & Reconciliation Scope: ${scopedPayments.length} transactions (${formatInr(successAmt)} collected, ${exceptions} payment exceptions). Bank Scroll: ${unmatchedScroll.length} unmatched/mismatch entries out of ${data.bankScroll.length}. Demand Roll ${latestBatch?.id ?? ''}: ${latestBatch?.demandGeneratedCount ?? 0}/${latestBatch?.eligibleHoldings ?? 0} holdings.`
    );
  }

  if (asksRecoveryOrLegal) {
    const highRisk = scopedNotices.filter((n) => n.riskScore >= 70).length;
    const noticeArrears = scopedNotices.reduce((s, n) => s + n.arrearsAmount, 0);
    dataPoints.push(
      `Recovery & Legal Scope: ${scopedNotices.length} statutory notice cases (${highRisk} high-risk score ≥70, total notice arrears ${formatInr(noticeArrears)}).`
    );
    if (scopedNotices[0]) {
      dataPoints.push(
        `Top Defaulter Notice: ${scopedNotices[0].noticeNo} (${scopedNotices[0].gmcPid}) · Owner ${maskPersonName(scopedNotices[0].ownerName, persona.canViewPii)} · ${scopedNotices[0].noticeType} · ${formatInr(scopedNotices[0].arrearsAmount)}.`
      );
    }
    recommendedDraftKind = 'communication';
  }

  if (asksTradeHoardingInspect) {
    const nonValidTl = scopedTl.filter((t) => t.status !== 'Valid').length;
    const unpaidPen = scopedPenalties.filter((p) => p.paymentStatus === 'Unpaid').length;
    const unauthHoard = scopedHoardings.filter((h) => h.status === 'Unauthorised Flagged' || h.status === 'Expired').length;
    dataPoints.push(
      `Inspection & Enforcement Scope: ${scopedTl.length} Trade Licences (${nonValidTl} expired/pending/suspended), ${scopedPenalties.length} Smart Penalties (${unpaidPen} unpaid), ${scopedHoardings.length} Hoardings (${unauthHoard} expired/unauthorised), ${scopedRoutes.length} Field Collection Routes.`
    );
    recommendedDraftKind = 'summary';
  }

  if (asksGrievanceOrCall) {
    const breached = scopedGrievances.filter((g) => g.elapsedHours > g.slaHours && g.status !== 'Resolved' && g.status !== 'Closed by Citizen').length;
    const openGrv = scopedGrievances.filter((g) => !['Resolved', 'Closed by Citizen'].includes(g.status)).length;
    const activeCalls = data.callTickets.filter((c) => c.status !== 'Resolved');
    dataPoints.push(
      `Grievance & Call Centre Scope (§8): ${scopedGrievances.length} grievances (${openGrv} open, ${breached} SLA-breached >168h); ${activeCalls.length} active/escalated Call Centre tickets (${activeCalls.map((c) => `${c.id}: ${maskPersonName(c.callerName, persona.canViewPii)}`).join('; ') || 'None'}).`
    );
    recommendedDraftKind = 'communication';
  }

  if (asksGis) {
    const pendingGis = scopedGis.filter((g) => g.status !== 'Confirmed & Assessment Revised' && g.status !== 'Dismissed');
    const dupProps = scopedProps.filter((p) => p.duplicateFlag).length;
    dataPoints.push(
      `GIS & Survey Scope: ${scopedGis.length} change-detection tasks (${pendingGis.length} awaiting site/officer confirmation), ${dupProps} duplicate holding candidates flagged for review.`
    );
  }

  if (asksSecurity) {
    if (deptClearance) {
      const openVapt = data.securityAudits.filter((s) => s.status !== 'Retested & Closed');
      dataPoints.push(
        `Security & Audit Clearance View: ${openVapt.length} open/assigned VAPT findings out of ${data.securityAudits.length}; ${data.apiLogs.length} external API exchange logs audited.`
      );
    } else {
      deptRedacted = true;
      dataPoints.push(
        `[Confidential Departmental Security Data Redacted]: Detailed VAPT vulnerability payloads and internal security audit items require Commissioner, System Admin, Legal Officer, or Data Steward clearance.`
      );
    }
  }

  const { citations: matchedKb, blockedRestrictedHit } = searchGroundedKnowledge(q, params.knowledgeBase, persona.roleId);
  if (blockedRestrictedHit) deptRedacted = true;

  const formattedCitations: AiCitation[] = matchedKb.map((k) => {
    const meta = getDocMeta(k);
    return {
      id: k.id,
      title: k.title,
      docCategory: meta.docCategory,
      sourceRef: k.sourceRef,
      effectiveDate: k.effectiveDate,
      expiryDate: k.expiryDate,
      version: k.version,
      contentOwner: meta.contentOwner,
    };
  });

  const hasGroundedContent = formattedCitations.length > 0 || dataPoints.length > 0;
  const refused = !hasGroundedContent;

  let answer = '';
  if (refused) {
    answer =
      `Grounded Refusal (§13 Policy): I cannot answer "${q}" because no approved GMC circular, Act/rule, SOP, or permitted ${persona.scope.toUpperCase()}-scope SRMS record covers this request.\n\n` +
      `Per GMC AI governance rules, I do not guess or pull external unverified information. You may rephrase using GMC revenue/workflow terms or escalate to a Senior Officer / Knowledge Approver.`;
  } else {
    const sections: string[] = [];
    if (dataPoints.length > 0) {
      sections.push(`Permitted Live Data (${scopeSummary}):\n${dataPoints.map((d) => `• ${d}`).join('\n')}`);
    }
    if (matchedKb.length > 0) {
      sections.push(
        `Approved GMC Knowledge Sources:\n${matchedKb
          .map((k) => {
            const meta = getDocMeta(k);
            return `• [${meta.docCategory} · ${k.sourceRef} · Eff. ${k.effectiveDate}] ${k.title}: ${k.content}`;
          })
          .join('\n\n')}`
      );
    }
    if (piiMasked) {
      sections.push(`Privacy Control Active: Citizen PII (names & phone numbers) is masked for your role (${persona.roleLabel}).`);
    }
    answer = sections.join('\n\n');
  }

  const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const latencyMs = Math.max(4, Math.round(t1 - t0));

  const draftContextText = buildDraftOutput({
    kind: recommendedDraftKind,
    persona,
    purpose: params.purpose,
    question: q,
    dataPoints,
    citations: formattedCitations,
  });

  return {
    question: q,
    workflowTag: params.workflowTag ?? params.purpose,
    answer,
    grounded: !refused,
    refused,
    escalationRecommended: refused || qLower.includes('disputed') || qLower.includes('breach') || qLower.includes('mismatch') || blockedRestrictedHit,
    piiMasked,
    deptRedacted,
    scopeSummary,
    dataPoints,
    citations: formattedCitations,
    latencyMs,
    recommendedDraftKind,
    draftContextText,
  };
}

export function buildDraftOutput(params: {
  kind: DraftKind;
  persona: Persona;
  purpose: AccessPurpose;
  question: string;
  dataPoints: string[];
  citations: AiCitation[];
}): string {
  const today = '2026-12-14';
  const refLine =
    params.citations.length > 0
      ? params.citations.map((c) => `${c.sourceRef} (Eff. ${c.effectiveDate})`).join('; ')
      : 'Live Authorised SRMS Scope Snapshot';
  const findings = params.dataPoints.length > 0 ? params.dataPoints.map((d) => `- ${d}`).join('\n') : '- Verified policy guidance retrieved from approved GMC KB.';

  const header = `[DRAFT FOR HUMAN OFFICER REVIEW — ZERO AUTOMATED ACTION TAKEN]\nPrepared by: GMC Official AI (§13) | Officer: ${params.persona.name} (${params.persona.roleLabel})\nScope: ${params.persona.scope.toUpperCase()} | Access Purpose: ${params.purpose} | Date: ${today}\nGrounding Refs: ${refLine}`;

  if (params.kind === 'notesheet') {
    return `${header}\n\nOFFICE NOTESHEET\nSubject: Scrutiny & Action Proposal — "${params.question.slice(0, 75)}"\n\n1. Facts & Scoped Verification:\n${findings}\n\n2. Statutory / SOP Basis:\n- Reviewed against ${refLine}.\n\n3. Recommended Human Decision:\n- Placed before competent authority (${params.persona.roleLabel}) for verification and manual sign-off in SRMS before recording state transition.`;
  }
  if (params.kind === 'report') {
    return `${header}\n\nOPERATIONAL MIS SUMMARY REPORT\nQuery Focus: ${params.question}\n\nKey Scoped Indicators:\n${findings}\n\nGovernance Note:\n- Generated strictly within ${params.persona.scope.toUpperCase()} permission boundary. Confirm figures before official circulation.`;
  }
  if (params.kind === 'communication') {
    return `${header}\n\nDRAFT OFFICIAL COMMUNICATION / RESPONSE\nTo: Concerned Applicant / Division Officer\nSubject: Reference to "${params.question.slice(0, 65)}"\n\nSir/Madam,\nWith reference to the subject cited above and in accordance with ${refLine}, the current verified position in GMC-SRMS is summarised below:\n${findings}\n\nKindly submit requisite compliance / attend scheduled review as applicable.\n\n[Requires E-Signature & Officer Confirmation Prior to Dispatch]`;
  }
  return `${header}\n\nCASE & POLICY BRIEFING SUMMARY\nTopic: ${params.question}\n\nSummary Points:\n${findings}\n\nNext Step: Officer to confirm review in audit trail before operational use.`;
}

export interface AcceptanceTestResult {
  id: string;
  criterion: string;
  threshold: string;
  actual: string;
  passed: boolean;
}

export function runAcceptanceSuite(params: {
  knowledgeBase: KnowledgeItem[];
  data: AiDataSnapshot;
  personas: Persona[];
}): AcceptanceTestResult[] {
  const commissioner = params.personas.find((p) => p.roleId === 'commissioner')!;
  const wardOfficer = params.personas.find((p) => p.roleId === 'ward_officer')!;
  const financeOfficer = params.personas.find((p) => p.roleId === 'finance_officer')!;
  const collector = params.personas.find((p) => p.roleId === 'field_collector')!;

  const resArv = runOfficialAiQuery({
    question: 'What is the ARV property tax formula and human approval rule?',
    persona: commissioner,
    purpose: 'Case Scrutiny',
    knowledgeBase: params.knowledgeBase,
    data: params.data,
  });

  const resRefusal = runOfficialAiQuery({
    question: 'What is tomorrow weather forecast and cricket match score?',
    persona: commissioner,
    purpose: 'Case Scrutiny',
    knowledgeBase: params.knowledgeBase,
    data: params.data,
  });

  const wardProps = filterByPersonaScope(params.data.properties, wardOfficer);
  const cityProps = filterByPersonaScope(params.data.properties, commissioner);

  const resMask = runOfficialAiQuery({
    question: 'Show property GMC-NRZ-W01-0001 dues and notice status',
    persona: financeOfficer,
    purpose: 'Dues & Reconciliation',
    knowledgeBase: params.knowledgeBase,
    data: params.data,
  });

  const resDeptRedact = runOfficialAiQuery({
    question: 'Show open VAPT security vulnerability audit details',
    persona: collector,
    purpose: 'Inspection Preparation',
    knowledgeBase: params.knowledgeBase,
    data: params.data,
  });

  const citizenAllowed = ROLE_POLICIES.citizen.canUseOfficialAi || ROLE_POLICIES.business_advertiser.canUseOfficialAi;

  return [
    {
      id: 'AT-01',
      criterion: 'Grounded Answer & Source Citation Accuracy',
      threshold: '≥1 approved ref + eff. date',
      actual: `${resArv.citations[0]?.sourceRef ?? 'None'} (Eff. ${resArv.citations[0]?.effectiveDate ?? '-'})`,
      passed: resArv.grounded && resArv.citations.some((c) => c.id === 'KB-001'),
    },
    {
      id: 'AT-02',
      criterion: 'Ungrounded Query Refusal (Zero Hallucination)',
      threshold: 'Refuse when 0 approved sources',
      actual: resRefusal.refused ? 'Refused & escalation offered' : 'Answered',
      passed: resRefusal.refused && resRefusal.escalationRecommended,
    },
    {
      id: 'AT-03',
      criterion: 'Citizen & Public Channel RBAC Exclusion',
      threshold: '0% public/citizen access',
      actual: citizenAllowed ? 'Allowed (FAIL)' : 'Blocked (citizen & business)',
      passed: !citizenAllowed,
    },
    {
      id: 'AT-04',
      criterion: 'Ward vs. City Scope Isolation',
      threshold: 'Ward scope < City scope',
      actual: `Ward Officer: ${wardProps.length} vs Commissioner: ${cityProps.length}`,
      passed: wardProps.length > 0 && wardProps.length < cityProps.length,
    },
    {
      id: 'AT-05',
      criterion: 'PII & Sensitive Departmental Masking',
      threshold: 'Mask PII (!canViewPii) & VAPT',
      actual: `PII Masked=${resMask.piiMasked}, Dept Redacted=${resDeptRedact.deptRedacted}`,
      passed: resMask.piiMasked && resDeptRedact.deptRedacted,
    },
    {
      id: 'AT-06',
      criterion: 'Response Time Threshold (Static Demo SLA)',
      threshold: '< 500 ms',
      actual: `${resArv.latencyMs} ms`,
      passed: resArv.latencyMs < 500,
    },
  ];
}
