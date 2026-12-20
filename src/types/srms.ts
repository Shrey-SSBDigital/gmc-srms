export type RoleId =
  | 'citizen'
  | 'business_advertiser'
  | 'commissioner'
  | 'revenue_officer'
  | 'ward_officer'
  | 'assessment_officer'
  | 'mutation_officer'
  | 'circle_officer'
  | 'tl_inspector'
  | 'hoarding_officer'
  | 'enforcement_officer'
  | 'legal_officer'
  | 'finance_officer'
  | 'field_collector'
  | 'verification_officer'
  | 'call_centre'
  | 'gis_officer'
  | 'data_steward'
  | 'system_admin';

export type LanguageCode = 'en' | 'as' | 'hi';

export interface Persona {
  id: string;
  username: string;
  password: string;
  mfaCode: string;
  name: string;
  roleId: RoleId;
  roleLabel: string;
  department: string;
  scope: 'self' | 'ward' | 'zone' | 'circle' | 'route' | 'queue' | 'domain' | 'city' | 'system';
  zoneId?: string;
  wardIds?: string[];
  mfaRequired: boolean;
  canViewPii: boolean;
  responsibilities: string[];
  neededData: string[];
  badge: string;
}

export interface Zone {
  id: string;
  name: string;
  code: string;
  targetLakhs: number;
  collectedLakhs: number;
}

export interface Ward {
  id: string;
  number: number;
  name: string;
  zoneId: string;
  roadDefault: 'A' | 'B' | 'C';
  targetLakhs: number;
  collectedLakhs: number;
  slaCompliancePct: number;
  coveragePct: number;
}

export interface OwnershipRecord {
  ownerName: string;
  ownerPhone: string;
  effectiveFrom: string;
  effectiveTo?: string;
  mutationRef?: string;
}

export interface SubProperty {
  id: string;
  gmcPid: string;
  unitLabel: string;
  floor: string;
  usage: 'residential' | 'commercial' | 'industrial';
  areaSqFt: number;
  ownerName: string;
  annualTax: number;
}

export interface Property {
  gmcPid: string;
  holdingNo: string | null;
  legacyHoldingNo?: string;
  duplicateFlag?: boolean;
  duplicateCandidatePid?: string;
  zoneId: string;
  wardId: string;
  locality: string;
  roadCategory: 'A' | 'B' | 'C';
  address: string;
  gisLat: number;
  gisLng: number;
  ownerName: string;
  ownerPhone: string;
  ownerEmail: string;
  ownerHistory: OwnershipRecord[];
  usageType: 'residential' | 'commercial' | 'industrial';
  constructionType: 'RCC' | 'semi-pucca' | 'kutcha';
  builtUpAreaSqFt: number;
  floors: number;
  buildingAgeYears: number;
  isApartmentParent?: boolean;
  annualArv: number;
  annualTax: number;
  swmCharge: number;
  arrears: number;
  currentDue: number;
  rebateEligible: boolean;
  penaltyDue: number;
  status: 'Verified' | 'Pending Verification' | 'Disputed';
  lastPaidDate?: string;
  subProperties?: SubProperty[];
}

export type RevenueHead =
  | 'Property Tax'
  | 'SWM User Charge'
  | 'Trade Licence'
  | 'Smart Penalty'
  | 'Mutation Fee'
  | 'Hoarding Licence'
  | 'Parking Fee'
  | 'Municipal Asset Rent'
  | 'Telecom RoW'
  | 'Building Charge';

export interface StubDemandItem {
  id: string;
  head: 'SWM User Charge' | 'Parking Fee' | 'Municipal Asset Rent' | 'Telecom RoW' | 'Building Charge';
  gmcPid: string;
  applicantName: string;
  wardId: string;
  description: string;
  amount: number;
  status: 'Requested' | 'Pending' | 'Paid';
  receiptNo?: string;
  createdAt: string;
}

export type WorkflowAction =
  | 'forward'
  | 'approve'
  | 'reject'
  | 'return'
  | 'request_resubmission'
  | 'escalate'
  | 'rollback'
  | 'close';

export interface WorkflowStage {
  id: string;
  label: string;
  type?: 'start' | 'end' | 'step';
  role?: RoleId | 'applicant';
  department?: string;
  routingRule?: 'by_ward' | 'by_zone' | 'city_wide';
  slaHours?: number;
  actions?: WorkflowAction[];
  requires?: string[];
  condition?: string;
  onEnter?: string[];
}

export interface WorkflowTransition {
  from: string;
  to: string;
  action: WorkflowAction;
  when?: string;
}

export interface WorkflowDefinition {
  workflowId: string;
  name: string;
  version: number;
  effectiveFrom: string;
  status: 'DRAFT' | 'APPROVED' | 'PUBLISHED' | 'ARCHIVED';
  appliesTo: {
    zones: string[];
    wards: string[];
    caseTypes: string[];
  };
  stages: WorkflowStage[];
  transitions: WorkflowTransition[];
  escalation: { afterHours: number; toRole: RoleId }[];
  audit: boolean;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  entityType:
    | 'AUTH'
    | 'HOLDING_APP'
    | 'MUTATION'
    | 'FILE_TRACK'
    | 'PAYMENT'
    | 'PENALTY'
    | 'NOTICE'
    | 'GRIEVANCE'
    | 'HOARDING'
    | 'TRADE_LICENCE'
    | 'GIS_SURVEY'
    | 'SECURITY_AUDIT'
    | 'WORKFLOW_DEF'
    | 'MASTER_DATA'
    | 'AI_QUERY'
    | 'API_CALL';
  entityId: string;
  fileTrackingNo?: string;
  actorId: string;
  actorName: string;
  actorRole: string;
  action: string;
  beforeState?: string;
  afterState?: string;
  remarks: string;
  eSignRef?: string;
}

export interface DocumentItem {
  id: string;
  name: string;
  docType: string;
  tags: string[];
  linkedEntityId: string;
  gmcPid?: string;
  uploadedBy: string;
  uploadedAt: string;
  retentionYears: number;
  status: 'Pending' | 'Verified' | 'Rejected' | 'Resubmission Requested';
  remarks?: string;
  autoValidationFlag?: string;
  eSignRef?: string;
  qrVerifyCode: string;
}

export interface HoldingApplication {
  id: string;
  fileTrackingNo: string;
  workflowId: string;
  workflowVersion: number;
  applicantName: string;
  applicantPhone: string;
  zoneId: string;
  wardId: string;
  roadCategory: 'A' | 'B' | 'C';
  address: string;
  usageType: Property['usageType'];
  constructionType: Property['constructionType'];
  builtUpAreaSqFt: number;
  floors: number;
  buildingAgeYears: number;
  estimatedArv: number;
  estimatedAnnualTax: number;
  fraudAdvisoryFlag?: string;
  gisVerified: boolean;
  igrMatched: boolean;
  currentStage: string;
  assignedOfficer: string;
  slaDeadline: string;
  escalated: boolean;
  generatedHoldingNo?: string;
  generatedGmcPid?: string;
  documents: DocumentItem[];
  createdAt: string;
  stageHistory: { stage: string; action: string; by: string; at: string; remarks: string }[];
}

export interface MutationCase {
  id: string;
  fileTrackingNo: string;
  workflowId: string;
  workflowVersion: number;
  gmcPid: string;
  holdingNo: string;
  zoneId: string;
  wardId: string;
  transferType: 'sale' | 'gift' | 'inheritance' | 'partition' | 'lease' | 'succession';
  previousOwner: string;
  newOwner: string;
  newOwnerPhone: string;
  effectiveDate: string;
  disputed: boolean;
  dharitreeStatus: 'Verified' | 'Pending' | 'Mismatch';
  igrDeedRef: string;
  igrMatched: boolean;
  mutationFee: number;
  feePaid: boolean;
  currentStage: string;
  assignedOfficer: string;
  slaDeadline: string;
  escalated: boolean;
  certificateQr?: string;
  documents: DocumentItem[];
  createdAt: string;
  stageHistory: { stage: string; action: string; by: string; at: string; remarks: string }[];
}

export interface PaymentTransaction {
  id: string;
  receiptNo: string;
  qrCode: string;
  gmcPid: string;
  holdingNo?: string;
  payerName: string;
  zoneId: string;
  wardId: string;
  revenueHead: RevenueHead;
  amount: number;
  gateway: 'UPI' | 'Net Banking' | 'Card' | 'Field POS';
  gatewayRef: string;
  status: 'Success' | 'Failed' | 'Pending' | 'Refunded';
  reconciliationStatus: 'Auto-Reconciled' | 'Pending Scroll' | 'Exception / Mismatch' | 'Adjusted';
  timestamp: string;
}

export interface BankScrollEntry {
  id: string;
  scrollDate: string;
  bankName: string;
  gatewayRef: string;
  amount: number;
  head: RevenueHead;
  status: 'Matched' | 'Unmatched' | 'Amount Mismatch';
  matchedReceiptNo?: string;
}

export interface ExplainableRiskFactor {
  factor: string;
  points: number;
  detail: string;
}

export interface LegalNoticeCase {
  id: string;
  noticeNo: string;
  gmcPid: string;
  ownerName: string;
  zoneId: string;
  wardId: string;
  revenueCategory: RevenueHead;
  legalProvision: string;
  noticeType: 'Reminder' | 'Demand Notice' | 'Show-Cause' | 'Attachment / Recovery' | 'Sealing Order';
  arrearsAmount: number;
  riskScore: number;
  riskFactors: ExplainableRiskFactor[];
  ageingDays: number;
  eSignRef?: string;
  proofOfService?: string;
  objectionFiled?: string;
  hearingDate?: string;
  speakingOrder?: string;
  appealStatus: 'None' | 'Objection Filed' | 'Hearing Scheduled' | 'Speaking Order Issued' | 'Appeal / Settlement';
  paymentPlan?: string;
  issuedAt: string;
}

export interface TradeLicence {
  tlNo: string;
  gmcPid: string;
  businessName: string;
  ownerName: string;
  ownerPhone: string;
  category: string;
  zoneId: string;
  wardId: string;
  status: 'Pending Inspection' | 'Inspected' | 'Valid' | 'Expired' | 'Suspended' | 'Not Found';
  inspectedBy?: string;
  expiryDate: string;
  daysOverdue: number;
  annualFee: number;
  gisLat: number;
  gisLng: number;
  riskTier: 'Low' | 'Medium' | 'High';
  qrCode: string;
}

export interface PenaltyCase {
  penaltyRefNo: string;
  tlNo?: string;
  gmcPid?: string;
  establishmentName: string;
  ownerName: string;
  zoneId: string;
  wardId: string;
  violationCode: string;
  violationLabel: string;
  systemCalculatedPenalty: number;
  approvedPenalty: number;
  inspectorName: string;
  gpsCoords: string;
  photoTimestamp: string;
  photoWatermarked: boolean;
  remarks: string;
  eSignedNoticeRef: string;
  ownerAckStatus: 'Digital Signature' | 'Refused (Photo Evidence)' | 'Pending';
  paymentStatus: 'Paid' | 'Unpaid';
  reminderCount?: number;
  escalatedToEnforcement?: boolean;
  enforcementAction?: string;
  createdAt: string;
}

export interface HoardingLicence {
  gmcHid: string;
  agencyName: string;
  location: string;
  zoneId: string;
  wardId: string;
  sizeSqFt: number;
  type: 'Unipole' | 'Gantry' | 'Digital LED' | 'Rooftop';
  status:
    | 'Pending Site Check'
    | 'Site Verified'
    | 'Fee Paid'
    | 'Active'
    | 'Expired'
    | 'Cancelled'
    | 'Unauthorised Flagged'
    | 'Notice Issued'
    | 'Removed';
  expiryDate: string;
  annualFee: number;
  removalCharge?: number;
  lastInspectedAt?: string;
  qrCode: string;
  gisLat: number;
  gisLng: number;
}

export interface GrievanceTicket {
  id: string;
  channel: 'Portal' | 'Mobile App' | 'WhatsApp' | 'Phone / IVR';
  category: 'Property Tax' | 'Trade Licence' | 'SWM' | 'Building' | 'Legal / Notice';
  citizenName: string;
  gmcPid?: string;
  zoneId: string;
  wardId: string;
  subject: string;
  description: string;
  status: 'Open' | 'In Review' | 'Hearing Scheduled' | 'Resolved' | 'Closed by Citizen' | 'Reopened' | 'Escalated';
  assignedRole: RoleId;
  slaHours: number;
  elapsedHours: number;
  escalated: boolean;
  resolutionRemarks?: string;
  createdAt: string;
}

export interface CallCentreTicket {
  id: string;
  channel: 'IVR / Phone' | 'WhatsApp' | 'Email' | 'SMS';
  callerPhone: string;
  callerName: string;
  category: string;
  summary: string;
  status: 'Active' | 'Escalated' | 'Resolved';
  agentName: string;
  createdAt: string;
}

export interface GisChangeTask {
  id: string;
  gmcPid: string;
  wardId: string;
  detectionSource: 'Drone Ortho 2026' | 'Satellite Change Layer' | 'Field Survey';
  detectedChange: string;
  currentSqFt: number;
  detectedSqFt: number;
  estimatedTaxDelta: number;
  status: 'Flagged by GIS' | 'Site Verified (RI)' | 'Pending Officer Confirmation' | 'Confirmed & Assessment Revised' | 'Dismissed';
  siteVerifiedBy?: string;
  reviewedBy?: string;
  detectedAt: string;
}

export interface SecurityAuditFinding {
  id: string;
  auditCycle: string;
  title: string;
  severity: 'Critical' | 'High' | 'Medium' | 'Low';
  module: string;
  assignedTo: string;
  slaDeadline: string;
  status: 'Open' | 'Assigned' | 'Remediated' | 'Retested & Closed';
  remediationNotes?: string;
}

export interface FieldRouteAssignment {
  id: string;
  wardId: string;
  collectorName: string;
  assignedBy: string;
  targetCount: number;
  completedCount: number;
  collectedAmount: number;
  matchedByFinance: boolean;
  assignedAt: string;
}

export interface ApiIntegrationLog {
  id: string;
  system: 'Dharitree (ILRMS)' | 'IGR Assam' | 'GMDA Portal' | 'Payment Gateway' | 'WhatsApp Business' | 'SMS Gateway' | 'IVR Telephony';
  endpoint: string;
  direction: 'Outbound' | 'Inbound';
  status: '200 OK' | '502 Timeout' | '422 Validation' | 'Retried OK';
  latencyMs: number;
  consentRef: string;
  timestamp: string;
  retryCount: number;
}

export interface MasterDataVersion {
  id: string;
  category: 'ARV_RATES' | 'PENALTY_MATRIX' | 'REBATE_LATE_FEE' | 'SLA_RULES' | 'TRADE_FEES';
  title: string;
  version: number;
  effectiveFrom: string;
  status: 'APPROVED' | 'DRAFT' | 'ARCHIVED';
  proposedBy: string;
  approvedBy?: string;
  approvedAt?: string;
  changelog: string;
  rules: { key: string; label: string; value: string; isDemoValue?: boolean }[];
}

export interface KnowledgeItem {
  id: string;
  title: string;
  department: string;
  sourceRef: string;
  effectiveDate: string;
  expiryDate: string;
  version: number;
  status: 'PUBLISHED' | 'DRAFT' | 'ROLLED_BACK';
  approvedBy?: string;
  content: string;
  keywords: string[];
}

export interface DemandRollBatch {
  id: string;
  financialYear: string;
  zoneScope: string;
  eligibleHoldings: number;
  demandGeneratedCount: number;
  totalTaxDemandLakhs: number;
  swmMergedLakhs: number;
  rebatesAppliedLakhs: number;
  surchargeRatePct?: number;
  surchargeLakhs?: number;
  noticesDispatched?: number;
  status: 'Draft (Awaiting Approval)' | 'Approved & Published';
  generatedAt: string;
  generatedBy: string;
  approvedBy?: string;
}

export interface DemandRevisionRequest {
  id: string;
  gmcPid: string;
  ownerName: string;
  wardId: string;
  currentDue: number;
  adjustmentType: 'Rebate / Waiver' | 'Arrear Correction' | 'Surcharge / Penalty' | 'Assessment Revision';
  deltaAmount: number;
  revisedDue: number;
  reason: string;
  status: 'Pending Approval' | 'Approved' | 'Rejected';
  requestedBy: string;
  requestedAt: string;
  reviewedBy?: string;
  reviewedAt?: string;
  reviewRemarks?: string;
}
