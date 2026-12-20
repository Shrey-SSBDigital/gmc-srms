import { RoleId } from '../types/srms';

export interface RolePolicy {
  homeRoute: string;
  allowedRoutes: string[];
  canViewCommandDashboard: boolean;
  canApplyHolding: boolean;
  canVerifyDocs: boolean;
  canInspectAndApproveHolding: boolean;
  canMergeDuplicates: boolean;
  canApplyMutation: boolean;
  canScrutiniseMutation: boolean;
  canVerifyLandIlrms: boolean;
  canLegalReview: boolean;
  canPreviewDemand: boolean;
  canApproveDemand: boolean;
  canPayDues: boolean;
  canPayOrObjectNotice: boolean;
  canReconcileBankScroll: boolean;
  canCreateStubDemand: boolean;
  canReviewDefaultersAndNotices: boolean;
  canEnforceAttachmentOrSealing: boolean;
  canAssignFieldRoute: boolean;
  canCollectOnFieldRoute: boolean;
  canApplyTradeLicence: boolean;
  canInspectTradeLicence: boolean;
  canApproveTradeLicence: boolean;
  canIssueSmartPenalty: boolean;
  canApplyHoarding: boolean;
  canVerifyHoardingSite: boolean;
  canManageHoarding: boolean;
  canDetectUnauthorisedHoarding: boolean;
  canRaiseGisTask: boolean;
  canVerifySurveySite: boolean;
  canConfirmGisRevision: boolean;
  canSubmitGrievance: boolean;
  canCreateCallTicket: boolean;
  canResolveGrievance: boolean;
  canUseWhatsAppBot: boolean;
  canUseOfficialAi: boolean;
  canManageKnowledgeBase: boolean;
  canEditWorkflows: boolean;
  canProposeMasterData: boolean;
  canApproveMasterData: boolean;
  canViewAuditAndApi: boolean;
  canManageSecurityAudit: boolean;
}

const DEFAULT_DENY: Omit<RolePolicy, 'homeRoute' | 'allowedRoutes'> = {
  canViewCommandDashboard: false,
  canApplyHolding: false,
  canVerifyDocs: false,
  canInspectAndApproveHolding: false,
  canMergeDuplicates: false,
  canApplyMutation: false,
  canScrutiniseMutation: false,
  canVerifyLandIlrms: false,
  canLegalReview: false,
  canPreviewDemand: false,
  canApproveDemand: false,
  canPayDues: false,
  canPayOrObjectNotice: false,
  canReconcileBankScroll: false,
  canCreateStubDemand: false,
  canReviewDefaultersAndNotices: false,
  canEnforceAttachmentOrSealing: false,
  canAssignFieldRoute: false,
  canCollectOnFieldRoute: false,
  canApplyTradeLicence: false,
  canInspectTradeLicence: false,
  canApproveTradeLicence: false,
  canIssueSmartPenalty: false,
  canApplyHoarding: false,
  canVerifyHoardingSite: false,
  canManageHoarding: false,
  canDetectUnauthorisedHoarding: false,
  canRaiseGisTask: false,
  canVerifySurveySite: false,
  canConfirmGisRevision: false,
  canSubmitGrievance: false,
  canCreateCallTicket: false,
  canResolveGrievance: false,
  canUseWhatsAppBot: false,
  canUseOfficialAi: false,
  canManageKnowledgeBase: false,
  canEditWorkflows: false,
  canProposeMasterData: false,
  canApproveMasterData: false,
  canViewAuditAndApi: false,
  canManageSecurityAudit: false,
};

export const ROLE_POLICIES: Record<RoleId, RolePolicy> = {
  citizen: {
    ...DEFAULT_DENY,
    homeRoute: '/citizen',
    allowedRoutes: ['/citizen', '/properties', '/holding-apps', '/mutation', '/file-tracking', '/payments', '/other-revenues', '/legal-notices', '/grievances', '/whatsapp-bot'],
    canApplyHolding: true,
    canApplyMutation: true,
    canPayDues: true,
    canPayOrObjectNotice: true,
    canSubmitGrievance: true,
    canUseWhatsAppBot: true,
  },
  business_advertiser: {
    ...DEFAULT_DENY,
    homeRoute: '/trade-licences',
    allowedRoutes: ['/trade-licences', '/hoardings', '/payments', '/other-revenues', '/grievances', '/whatsapp-bot'],
    canPayDues: true,
    canApplyTradeLicence: true,
    canApplyHoarding: true,
    canSubmitGrievance: true,
    canUseWhatsAppBot: true,
  },
  commissioner: {
    ...DEFAULT_DENY,
    homeRoute: '/dashboard',
    allowedRoutes: [
      '/dashboard',
      '/properties',
      '/holding-apps',
      '/mutation',
      '/file-tracking',
      '/documents',
      '/demand-roll',
      '/payments',
      '/bank-reconciliation',
      '/other-revenues',
      '/recovery',
      '/legal-notices',
      '/field-collection',
      '/trade-licences',
      '/field-penalty',
      '/hoardings',
      '/grievances',
      '/call-centre',
      '/gis-survey',
      '/official-ai',
      '/master-data',
      '/audit-trail',
    ],
    canViewCommandDashboard: true,
    canApproveDemand: true,
    canInspectAndApproveHolding: true,
    canScrutiniseMutation: true,
    canReviewDefaultersAndNotices: true,
    canEnforceAttachmentOrSealing: true,
    canAssignFieldRoute: true,
    canApproveTradeLicence: true,
    canManageHoarding: true,
    canResolveGrievance: true,
    canUseOfficialAi: true,
    canApproveMasterData: true,
    canViewAuditAndApi: true,
  },
  revenue_officer: {
    ...DEFAULT_DENY,
    homeRoute: '/demand-roll',
    allowedRoutes: ['/dashboard', '/properties', '/demand-roll', '/other-revenues', '/recovery', '/legal-notices', '/field-collection', '/master-data', '/official-ai'],
    canViewCommandDashboard: true,
    canPreviewDemand: true,
    canApproveDemand: true,
    canCreateStubDemand: true,
    canReviewDefaultersAndNotices: true,
    canAssignFieldRoute: true,
    canApproveMasterData: true,
    canUseOfficialAi: true,
  },
  ward_officer: {
    ...DEFAULT_DENY,
    homeRoute: '/holding-apps',
    allowedRoutes: ['/dashboard', '/properties', '/holding-apps', '/hoardings', '/gis-survey', '/grievances', '/official-ai'],
    canViewCommandDashboard: true,
    canInspectAndApproveHolding: true,
    canVerifyHoardingSite: true,
    canVerifySurveySite: true,
    canResolveGrievance: true,
    canUseOfficialAi: true,
  },
  assessment_officer: {
    ...DEFAULT_DENY,
    homeRoute: '/gis-survey',
    allowedRoutes: ['/properties', '/mutation', '/gis-survey', '/grievances', '/official-ai'],
    canMergeDuplicates: true,
    canLegalReview: true,
    canConfirmGisRevision: true,
    canResolveGrievance: true,
    canUseOfficialAi: true,
  },
  mutation_officer: {
    ...DEFAULT_DENY,
    homeRoute: '/mutation',
    allowedRoutes: ['/mutation', '/file-tracking', '/documents', '/properties', '/official-ai'],
    canScrutiniseMutation: true,
    canUseOfficialAi: true,
  },
  circle_officer: {
    ...DEFAULT_DENY,
    homeRoute: '/mutation',
    allowedRoutes: ['/mutation', '/file-tracking', '/properties', '/official-ai'],
    canVerifyLandIlrms: true,
    canUseOfficialAi: true,
  },
  tl_inspector: {
    ...DEFAULT_DENY,
    homeRoute: '/field-penalty',
    allowedRoutes: ['/trade-licences', '/field-penalty', '/grievances', '/official-ai'],
    canApplyTradeLicence: true,
    canInspectTradeLicence: true,
    canApproveTradeLicence: true,
    canIssueSmartPenalty: true,
    canResolveGrievance: true,
    canUseOfficialAi: true,
  },
  hoarding_officer: {
    ...DEFAULT_DENY,
    homeRoute: '/hoardings',
    allowedRoutes: ['/hoardings', '/gis-survey', '/official-ai'],
    canApplyHoarding: true,
    canManageHoarding: true,
    canDetectUnauthorisedHoarding: true,
    canUseOfficialAi: true,
  },
  enforcement_officer: {
    ...DEFAULT_DENY,
    homeRoute: '/legal-notices',
    allowedRoutes: ['/legal-notices', '/field-penalty', '/hoardings', '/official-ai'],
    canEnforceAttachmentOrSealing: true,
    canManageHoarding: true,
    canUseOfficialAi: true,
  },
  legal_officer: {
    ...DEFAULT_DENY,
    homeRoute: '/legal-notices',
    allowedRoutes: ['/recovery', '/legal-notices', '/mutation', '/grievances', '/official-ai'],
    canLegalReview: true,
    canReviewDefaultersAndNotices: true,
    canResolveGrievance: true,
    canUseOfficialAi: true,
  },
  finance_officer: {
    ...DEFAULT_DENY,
    homeRoute: '/bank-reconciliation',
    allowedRoutes: ['/dashboard', '/bank-reconciliation', '/other-revenues', '/field-collection', '/official-ai'],
    canViewCommandDashboard: true,
    canReconcileBankScroll: true,
    canCreateStubDemand: true,
    canUseOfficialAi: true,
  },
  field_collector: {
    ...DEFAULT_DENY,
    homeRoute: '/field-collection',
    allowedRoutes: ['/field-collection', '/payments', '/official-ai'],
    canCollectOnFieldRoute: true,
    canPayDues: true,
    canUseOfficialAi: true,
  },
  verification_officer: {
    ...DEFAULT_DENY,
    homeRoute: '/holding-apps',
    allowedRoutes: ['/holding-apps', '/mutation', '/documents', '/official-ai'],
    canVerifyDocs: true,
    canUseOfficialAi: true,
  },
  call_centre: {
    ...DEFAULT_DENY,
    homeRoute: '/call-centre',
    allowedRoutes: ['/call-centre', '/grievances', '/properties', '/official-ai'],
    canSubmitGrievance: true,
    canCreateCallTicket: true,
    canResolveGrievance: true,
    canUseOfficialAi: true,
  },
  gis_officer: {
    ...DEFAULT_DENY,
    homeRoute: '/gis-survey',
    allowedRoutes: ['/gis-survey', '/hoardings', '/properties', '/official-ai'],
    canRaiseGisTask: true,
    canDetectUnauthorisedHoarding: true,
    canUseOfficialAi: true,
  },
  data_steward: {
    ...DEFAULT_DENY,
    homeRoute: '/master-data',
    allowedRoutes: ['/master-data', '/official-ai'],
    canProposeMasterData: true,
    canManageKnowledgeBase: true,
    canUseOfficialAi: true,
  },
  system_admin: {
    ...DEFAULT_DENY,
    homeRoute: '/workflow-builder',
    allowedRoutes: ['/dashboard', '/workflow-builder', '/audit-trail', '/api-logs', '/official-ai'],
    canViewCommandDashboard: true,
    canEditWorkflows: true,
    canViewAuditAndApi: true,
    canManageSecurityAudit: true,
    canUseOfficialAi: true,
  },
};

export function getRolePolicy(roleId: RoleId | undefined): RolePolicy {
  if (!roleId) return ROLE_POLICIES.citizen;
  return ROLE_POLICIES[roleId];
}
