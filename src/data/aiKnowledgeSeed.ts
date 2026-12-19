import { KnowledgeItem, RoleId } from '../types/srms';

export type KnowledgeDocCategory =
  | 'Act / Rule'
  | 'Policy'
  | 'Circular'
  | 'SOP'
  | 'Service Catalogue'
  | 'Manual'
  | 'Official Report';

export interface KnowledgeGovernanceMeta {
  docCategory: KnowledgeDocCategory;
  contentOwner: string;
  visibilityRoles: 'ALL_OFFICIALS' | RoleId[];
  officialSourceUrl?: string;
  rollbackReason?: string;
}

export const KNOWLEDGE_META_BY_ID: Record<string, KnowledgeGovernanceMeta> = {
  'KB-001': {
    docCategory: 'Act / Rule',
    contentOwner: 'Hemanta Goswami (Assessment Cell)',
    visibilityRoles: 'ALL_OFFICIALS',
    officialSourceUrl: 'https://gmc.assam.gov.in',
  },
  'KB-002': {
    docCategory: 'Circular',
    contentOwner: 'Nandita Deka (Mutation Cell)',
    visibilityRoles: 'ALL_OFFICIALS',
    officialSourceUrl: 'https://gmcpropertytax.com',
  },
  'KB-003': {
    docCategory: 'SOP',
    contentOwner: 'Rituraj Das (Trade Licence Cell)',
    visibilityRoles: 'ALL_OFFICIALS',
    officialSourceUrl: 'https://gmconline.in',
  },
  'KB-004': {
    docCategory: 'Official Report',
    contentOwner: 'Subhalakshmi Deka (Finance Branch)',
    visibilityRoles: 'ALL_OFFICIALS',
    officialSourceUrl: 'https://gmc.assam.gov.in',
  },
  'KB-005': {
    docCategory: 'Act / Rule',
    contentOwner: 'Adv. Dipankar Saikia (Legal Cell)',
    visibilityRoles: 'ALL_OFFICIALS',
    officialSourceUrl: 'https://gmc.assam.gov.in',
  },
  'KB-006': {
    docCategory: 'Policy',
    contentOwner: 'K. N. Hazarika, IAS (Commissioner Office)',
    visibilityRoles: 'ALL_OFFICIALS',
    officialSourceUrl: 'https://gmc.assam.gov.in',
  },
  'KB-007': {
    docCategory: 'Service Catalogue',
    contentOwner: 'Priyanka Nath (Call Centre & Citizen Services)',
    visibilityRoles: 'ALL_OFFICIALS',
    officialSourceUrl: 'https://sewasetu.assam.gov.in',
  },
  'KB-008': {
    docCategory: 'Manual',
    contentOwner: 'Pallavi Bezbaruah (Document Verification Cell)',
    visibilityRoles: 'ALL_OFFICIALS',
    officialSourceUrl: 'https://gmc.assam.gov.in',
  },
  'KB-009': {
    docCategory: 'SOP',
    contentOwner: 'Dr. Kaushik Medhi (GIS Cell)',
    visibilityRoles: 'ALL_OFFICIALS',
    officialSourceUrl: 'https://gmc.assam.gov.in',
  },
  'KB-010': {
    docCategory: 'Circular',
    contentOwner: 'Anirban Phukan (Hoarding Management Cell)',
    visibilityRoles: 'ALL_OFFICIALS',
    officialSourceUrl: 'https://gmc-guwahati.com',
  },
  'KB-011': {
    docCategory: 'Policy',
    contentOwner: 'Nikhil Bora (IT Cell & CISO)',
    visibilityRoles: ['commissioner', 'system_admin', 'legal_officer', 'data_steward'],
    officialSourceUrl: 'https://gmc.assam.gov.in',
  },
  'KB-012': {
    docCategory: 'Manual',
    contentOwner: 'Pradip Sarmah (Revenue Branch)',
    visibilityRoles: 'ALL_OFFICIALS',
    officialSourceUrl: 'https://gmc.assam.gov.in',
  },
};

export const EXTENDED_KNOWLEDGE_ITEMS: KnowledgeItem[] = [
  {
    id: 'KB-005',
    title: 'GMC Act, 1971 (Secs. 150, 163 & 189): Assessment, Inspection & Recovery Warrants',
    department: 'Legal Cell & Revenue Branch',
    sourceRef: 'GMC Act 1971 · Secs. 150, 163 & 189',
    effectiveDate: '1973-01-01',
    expiryDate: '2028-03-31',
    version: 2,
    status: 'PUBLISHED',
    approvedBy: 'Gitika Choudhury (Data Steward)',
    content:
      'Under the Guwahati Municipal Corporation Act, 1971: Section 150 governs determination of Annual Rateable Value (ARV) of lands and buildings; Section 163 empowers the Commissioner to call for returns/information and enter/inspect premises for assessment; Section 189 empowers recovery of defaulted property tax via distress warrants and attachment/sale of movable or immovable property. In SRMS, statutory notices progress through Reminder -> Demand Notice -> Show-Cause & Hearing -> Attachment/Sealing with officer e-signature.',
    keywords: ['legal', 'notice', 'recovery', 'defaulter', 'attachment', 'sealing', 'hearing', 'objection', 'act', '150', '163', '189', 'warrant'],
  },
  {
    id: 'KB-006',
    title: 'SRMS Policy: Official AI Governance, Grounding, Privacy & Human-Review Mandate',
    department: 'IT Cell & Commissioner Office',
    sourceRef: 'GMC-SRMS SOW §13 & Guiding Principle #5',
    effectiveDate: '2026-04-15',
    expiryDate: '2027-04-14',
    version: 1,
    status: 'PUBLISHED',
    approvedBy: 'Gitika Choudhury (Data Steward)',
    content:
      'Section 13 Conversational AI is restricted exclusively to active, MFA-authenticated GMC officials in English and is never exposed on public portals or WhatsApp. Responses must cite approved GMC sources with effective dates and refuse ungrounded queries. Citizen conversations and official records shall not train or fine-tune any model. AI only prepares drafts; assessments, penalties, and enforcement require human officer review.',
    keywords: ['ai', 'policy', 'privacy', 'mfa', 'masking', 'training', 'human', 'review', 'gateway', 'audit'],
  },
  {
    id: 'KB-007',
    title: 'Service Catalogue: Assam RTPS / Sewa Setu & GMC Portal Service Timelines',
    department: 'Call Centre & Citizen Services (Helpdesk: 88110-07000)',
    sourceRef: 'Assam RTPS (Sewa Setu) & GMC Citizen Services',
    effectiveDate: '2026-04-01',
    expiryDate: '2027-03-31',
    version: 3,
    status: 'PUBLISHED',
    approvedBy: 'Gitika Choudhury (Data Steward)',
    content:
      'GMC citizen services are delivered via gmc.assam.gov.in, gmcpropertytax.com, gmconline.in, and Assam Sewa Setu (RTPS) with statutory appeal rights for delays beyond notified timelines (e.g., Pet Registration 2 days; Building Permissions up to 45 days; SRMS demo targets: New Holding 15 days, Mutation 21 days, Grievance SLA 7 days / 168h). Official GMC IT Cell support: gmcitcell@gmail.com | Helpline: 88110-07000.',
    keywords: ['catalogue', 'sla', 'rtps', 'sewa', 'setu', 'call', 'centre', 'holding', 'mutation', 'grievance', 'helpline', 'days'],
  },
  {
    id: 'KB-008',
    title: 'Manual: Holding, Mutation (Pang Xomprotibortan) & Document Verification Checklist',
    department: 'Designated Verification & Mutation Cell',
    sourceRef: 'GMC Property Portal & Mutation Guidelines',
    effectiveDate: '2026-04-01',
    expiryDate: '2027-03-31',
    version: 1,
    status: 'PUBLISHED',
    approvedBy: 'Gitika Choudhury (Data Steward)',
    content:
      'While land title mutation is governed by the Assam Land and Revenue Regulation, 1886 (Dharitree/ILRMS), GMC Property Mutation (Pang Xomprotibortan) updates municipal assessment/holding records. Applicants must submit registered Sale/Gift/Succession deeds, identity proof, NOC, and up-to-date property tax clearance receipts. If auto-validation flags a deed or area discrepancy, verification officers must seek resubmission or field verification.',
    keywords: ['document', 'verification', 'deed', 'fraud', 'flag', 'eligibility', 'resubmission', 'checklist', 'scrutiny', 'pang'],
  },
  {
    id: 'KB-009',
    title: 'SOP: GIS Survey Change Detection & Unique Holding Number De-Duplication',
    department: 'GIS Cell & Assessment Branch',
    sourceRef: 'GMC-SRMS SOW §1.4 & GMC Act Sec. 163',
    effectiveDate: '2026-05-01',
    expiryDate: '2027-04-30',
    version: 1,
    status: 'PUBLISHED',
    approvedBy: 'Gitika Choudhury (Data Steward)',
    content:
      'Every property/flat/shop receives a permanent GMC-PID linked to its GMC Holding Number (mandatory prerequisite for trade licences on gmconline.in) and GIS coordinates. Under GMC Act Sec. 163 inspection powers, drone/satellite change tasks detecting unassessed extensions require Revenue Inspector site verification and Assessment Officer confirmation before tax revision.',
    keywords: ['gis', 'drone', 'survey', 'duplicate', 'merge', 'change', 'extension', 'unassessed', 'pid', 'holding'],
  },
  {
    id: 'KB-010',
    title: 'GMC Hoarding & Advertisement Bylaws: Registration, Display Rules & Spot Fines',
    department: 'Hoardings & Advertisement Branch',
    sourceRef: 'GMC Act & Hoardings Branch (gmc-guwahati.com)',
    effectiveDate: '2026-04-10',
    expiryDate: '2027-03-31',
    version: 1,
    status: 'PUBLISHED',
    approvedBy: 'Gitika Choudhury (Data Steward)',
    content:
      'All outdoor hoardings, unipoles, glow-signs, and kiosks require prior registration and fee clearance on gmc-guwahati.com, displaying the GMC permission number (GMC-HID) and agency name. Ads for tobacco, pan masala, gutkha, and alcohol are strictly banned. Unpaid renewal dues attract ~20% p.a. interest and removal; unauthorised posters/banners on public walls/poles attract a ₹5,000 anti-defacement spot fine.',
    keywords: ['hoarding', 'hid', 'advertisement', 'unipole', 'gantry', 'unauthorised', 'removal', 'defacement', '5000', '20%'],
  },
  {
    id: 'KB-011',
    title: 'Security Policy: India Data Residency, CERT-In Compliance & VAPT Access Control',
    department: 'IT Cell & Security Audit',
    sourceRef: 'GMC-SRMS SOW §6.5 & §14.1',
    effectiveDate: '2026-04-01',
    expiryDate: '2027-03-31',
    version: 2,
    status: 'PUBLISHED',
    approvedBy: 'Gitika Choudhury (Data Steward)',
    content:
      'Per SOW §14.1, all production data, backups, AI logs, and replicas shall reside in India; lower environments cannot use production personal data without masking/tokenisation. Critical VAPT findings must be remediated within SLA under CERT-In guidelines. Detailed vulnerability payloads are restricted to Commissioner, System Admin, Legal Officer, and Data Steward.',
    keywords: ['security', 'vapt', 'cert-in', 'audit', 'india', 'residency', 'encryption', 'waf', 'vulnerability'],
  },
  {
    id: 'KB-012',
    title: 'Manual: Digital File Tracking (FTN), Zone Routing & Audit-Safe Rollback',
    department: 'Revenue & Administration',
    sourceRef: 'GMC-SRMS SOW §11 (File Tracking)',
    effectiveDate: '2026-04-01',
    expiryDate: '2027-03-31',
    version: 1,
    status: 'PUBLISHED',
    approvedBy: 'Gitika Choudhury (Data Steward)',
    content:
      'Every Holding and Mutation application receives a unique File Tracking Number (FTN) routed across GMC zones (Central, East, West, South, Dispur, Lokhra / 4 Demo Zones) and wards with SLA timers. Rolling back a stage never deletes prior remarks or history; it appends an immutable rollback trail entry with timestamp, actor, and reason.',
    keywords: ['file', 'tracking', 'ftn', 'rollback', 'trail', 'stage', 'escalation', 'notesheet'],
  },
];

export interface ModelGatewayProfile {
  id: string;
  name: string;
  providerType: 'Government Cloud' | 'MeitY-Empanelled India Cloud' | 'GMC On-Premises';
  region: string;
  modelVersion: string;
  rateLimitRpm: number;
  costPer1kTokensInr: number;
  avgLatencyMs: number;
  zeroTrainingGuarantee: boolean;
  status: 'Active' | 'Standby Failover';
}

export const MODEL_GATEWAY_PROFILES: ModelGatewayProfile[] = [
  {
    id: 'GW-NIC-GOV',
    name: 'NIC Govt Cloud — Sovereign LLM Gateway',
    providerType: 'Government Cloud',
    region: 'ap-south-nic-in (Guwahati / Delhi DR)',
    modelVersion: 'Sovereign-Instruct-70B-v2.4 (Demo)',
    rateLimitRpm: 120,
    costPer1kTokensInr: 0.18,
    avgLatencyMs: 420,
    zeroTrainingGuarantee: true,
    status: 'Active',
  },
  {
    id: 'GW-MEITY-IND',
    name: 'MeitY Empanelled India Cloud Adapter',
    providerType: 'MeitY-Empanelled India Cloud',
    region: 'ap-south-1 (Mumbai / Hyderabad)',
    modelVersion: 'Indic-Civic-Pro-v1.9 (Demo)',
    rateLimitRpm: 200,
    costPer1kTokensInr: 0.24,
    avgLatencyMs: 360,
    zeroTrainingGuarantee: true,
    status: 'Standby Failover',
  },
  {
    id: 'GW-ONPREM-AIR',
    name: 'GMC Data Centre Air-Gapped Model',
    providerType: 'GMC On-Premises',
    region: 'GMC Poura Seva Bhawan Local Cluster',
    modelVersion: 'GMC-RAG-Quant-32B-v1.2 (Demo)',
    rateLimitRpm: 60,
    costPer1kTokensInr: 0.05,
    avgLatencyMs: 580,
    zeroTrainingGuarantee: true,
    status: 'Standby Failover',
  },
];

export interface PromptTemplateItem {
  id: string;
  name: string;
  version: string;
  workflow: string;
  guardrail: string;
  lastEvaluated: string;
}

export const PROMPT_INVENTORY: PromptTemplateItem[] = [
  {
    id: 'PRM-01',
    name: 'Grounded Circular & SOP Retrieval',
    version: 'v2.1',
    workflow: 'Knowledge Retrieval',
    guardrail: 'Cite sourceRef + effectiveDate; refuse if score = 0',
    lastEvaluated: '2026-12-10',
  },
  {
    id: 'PRM-02',
    name: 'Application & Document Scrutiny Assistant',
    version: 'v1.8',
    workflow: 'Application & Doc Check',
    guardrail: 'Check IGR/GIS/fraud flags; never auto-approve',
    lastEvaluated: '2026-12-10',
  },
  {
    id: 'PRM-03',
    name: 'Scoped Dues, Payment & Reconciliation Query',
    version: 'v2.0',
    workflow: 'Dues & Bank Scroll',
    guardrail: 'Filter by persona.scope; mask PII if !canViewPii',
    lastEvaluated: '2026-12-11',
  },
  {
    id: 'PRM-04',
    name: 'Official Draft Notesheet & Communication',
    version: 'v1.6',
    workflow: 'Draft Output Generation',
    guardrail: 'Watermark as DRAFT FOR OFFICER REVIEW; require confirmAiReview',
    lastEvaluated: '2026-12-11',
  },
  {
    id: 'PRM-05',
    name: 'Call Centre Agent Context Guidance (§8)',
    version: 'v1.4',
    workflow: 'Call Centre Support',
    guardrail: 'Provide SLA script + escalation path; mask restricted VAPT info',
    lastEvaluated: '2026-12-12',
  },
];
