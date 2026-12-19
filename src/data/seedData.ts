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
  LegalNoticeCase,
  MasterDataVersion,
  MutationCase,
  PaymentTransaction,
  PenaltyCase,
  Persona,
  Property,
  SecurityAuditFinding,
  StubDemandItem,
  TradeLicence,
  Ward,
  WorkflowDefinition,
  Zone,
} from '../types/srms';
import { calculateArvAndTax, computeExplainableRiskScore } from '../adapters/externalAdapters';
import { EXTENDED_KNOWLEDGE_ITEMS } from './aiKnowledgeSeed';

export const PERSONAS: Persona[] = [
  {
    id: 'usr-citizen',
    username: 'citizen@demo.gmc',
    password: 'demo-user-123',
    mfaCode: '000000',
    name: 'Aarav Mahanta',
    roleId: 'citizen',
    roleLabel: 'Citizen / Owner',
    department: 'External — Citizen Portal & App',
    scope: 'self',
    wardIds: ['W-01'],
    mfaRequired: false,
    canViewPii: true,
    badge: 'External',
    responsibilities: [
      'Apply for new Holding Number (W1) & Ownership Mutation (W4)',
      'Self-assess property, pay taxes/user charges & download QR receipts',
      'Track files, file objections, raise grievances & use WhatsApp bot',
    ],
    neededData: ['Own GMC-PID properties', 'Demand bills & QR receipts', 'Document wallet & file statuses'],
  },
  {
    id: 'usr-citizen-2',
    username: 'citizen2@demo.gmc',
    password: 'demo-user-123',
    mfaCode: '000000',
    name: 'Vikram Talukdar',
    roleId: 'citizen',
    roleLabel: 'Citizen / Owner (Ward 4)',
    department: 'External — Citizen Portal & App',
    scope: 'self',
    wardIds: ['W-04'],
    mfaRequired: false,
    canViewPii: true,
    badge: 'External',
    responsibilities: [
      'Apply for Holding Number (W1) & Ownership Mutation (W4)',
      'Own property GMC-EVZ-W04-0016 & legal notice NTC-2026-301',
      'Pay taxes, raise grievances & download QR receipts',
    ],
    neededData: ['Own property GMC-EVZ-W04-0016', 'Own legal notice NTC-2026-301', 'Own receipts & grievances'],
  },
  {
    id: 'usr-business',
    username: 'business@demo.gmc',
    password: 'demo-user-123',
    mfaCode: '000000',
    name: 'Meera Agarwal (Kamrupa Traders)',
    roleId: 'business_advertiser',
    roleLabel: 'Business / Advertiser (Ward 4)',
    department: 'External — Trade & Hoarding',
    scope: 'self',
    wardIds: ['W-04'],
    mfaRequired: false,
    canViewPii: true,
    badge: 'External',
    responsibilities: [
      'Manage Kamrupa Traders trade & hoarding licences',
      'View trade licences, hoarding licences & penalties',
    ],
    neededData: ['Own trade licences', 'Own hoarding GMC-HID records', 'Penalty notices'],
  },
  {
    id: 'usr-business-2',
    username: 'business2@demo.gmc',
    password: 'demo-user-123',
    mfaCode: '000000',
    name: 'Rohan Das (Brahmaputra Mart)',
    roleId: 'business_advertiser',
    roleLabel: 'Business / Advertiser (Ward 1)',
    department: 'External — Trade & Hoarding',
    scope: 'self',
    wardIds: ['W-01'],
    mfaRequired: false,
    canViewPii: true,
    badge: 'External',
    responsibilities: [
      'Apply for & renew Trade Licences (W6) and Hoarding Licences (W8)',
      'Linked to shop UNLIC-SHOP-001 for licence & penalty flows',
      'View & pay smart penalty notices online',
    ],
    neededData: ['UNLIC-SHOP-001 & own TL applications', 'Own hoarding applications', 'Penalty notices & payments'],
  },
  {
    id: 'usr-commissioner',
    username: 'commissioner@demo.gmc',
    password: 'demo-user-123',
    mfaCode: '482910',
    name: 'K. N. Hazarika, IAS',
    roleId: 'commissioner',
    roleLabel: 'Commissioner / Addl. Commissioner',
    department: 'Leadership',
    scope: 'city',
    mfaRequired: true,
    canViewPii: true,
    badge: 'City Leadership + AI',
    responsibilities: [
      'Monitor city-wide KPI targets, ward rankings & SLA breaches',
      'Final escalations, policy oversight & Officials-Only AI assistant',
    ],
    neededData: ['All 4 zones / 12 wards', 'Revenue targets & audit trail', 'Escalation queue'],
  },
  {
    id: 'usr-revenue',
    username: 'revenue@demo.gmc',
    password: 'demo-user-123',
    mfaCode: '112233',
    name: 'Pradip Sarmah',
    roleId: 'revenue_officer',
    roleLabel: 'Revenue Officer',
    department: 'Revenue Branch',
    scope: 'zone',
    zoneId: 'Z-NORTH',
    wardIds: ['W-01', 'W-02', 'W-03'],
    mfaRequired: true,
    canViewPii: true,
    badge: 'City / Zone',
    responsibilities: [
      'Preview & approve annual demand rolls (W2)',
      'Manage rebates, arrears & revenue branch approvals',
    ],
    neededData: ['Zone demand rolls', 'Rebate & late fee masters', 'Arrear ageing summary'],
  },
  {
    id: 'usr-ward',
    username: 'ward@demo.gmc',
    password: 'demo-user-123',
    mfaCode: '223344',
    name: 'Dr. Barnali Baruah',
    roleId: 'ward_officer',
    roleLabel: 'Ward Officer / Revenue Inspector',
    department: 'Ward Offices',
    scope: 'ward',
    zoneId: 'Z-NORTH',
    wardIds: ['W-01', 'W-02'],
    mfaRequired: true,
    canViewPii: true,
    badge: 'Ward Approval',
    responsibilities: [
      'Conduct field inspections and approve/reject Holding applications (W1)',
      'Generate GMC-PID, Holding Number & initial tax demand',
    ],
    neededData: ['Ward 01–02 properties', 'Pending holding inspections', 'Ward SLA queue'],
  },
  {
    id: 'usr-assessment',
    username: 'assessment@demo.gmc',
    password: 'demo-user-123',
    mfaCode: '334455',
    name: 'Hemanta Goswami',
    roleId: 'assessment_officer',
    roleLabel: 'Assessment Officer',
    department: 'Assessment',
    scope: 'zone',
    zoneId: 'Z-NORTH',
    wardIds: ['W-01', 'W-02', 'W-03'],
    mfaRequired: true,
    canViewPii: true,
    badge: 'Zone Assessment',
    responsibilities: [
      'Review ARV assessments, revisions & GIS change-detection updates (W12)',
      'Never auto-revise: confirm every property area/usage change',
    ],
    neededData: ['ARV factor masters', 'GIS change tasks', 'Duplicate/merge candidates'],
  },
  {
    id: 'usr-mutation',
    username: 'mutation@demo.gmc',
    password: 'demo-user-123',
    mfaCode: '445566',
    name: 'Nandita Deka',
    roleId: 'mutation_officer',
    roleLabel: 'Mutation Officer',
    department: 'Mutation Cell',
    scope: 'zone',
    zoneId: 'Z-NORTH',
    wardIds: ['W-01', 'W-02', 'W-03'],
    mfaRequired: true,
    canViewPii: true,
    badge: 'Zone Mutation',
    responsibilities: [
      'Scrutinise mutation applications, schedule hearings & issue orders (W4)',
      'Update effective-dated ownership history without overwriting past owners',
    ],
    neededData: ['Mutation queue', 'IGR Assam deeds', 'File tracking & rollback logs'],
  },
  {
    id: 'usr-circle',
    username: 'circle@demo.gmc',
    password: 'demo-user-123',
    mfaCode: '556677',
    name: 'Bhabesh Kalita',
    roleId: 'circle_officer',
    roleLabel: 'Circle Officer',
    department: 'Circle Office',
    scope: 'circle',
    zoneId: 'Z-NORTH',
    wardIds: ['W-01', 'W-02', 'W-03'],
    mfaRequired: true,
    canViewPii: false,
    badge: 'Circle Land Check',
    responsibilities: [
      'Verify land ownership records against Dharitree (ILRMS)',
      'Flag ownership mismatches or heir disputes to Legal Cell',
    ],
    neededData: ['Dharitree ILRMS responses', 'Patta/Dag records', 'Mutation field tasks'],
  },
  {
    id: 'usr-tl',
    username: 'tl@demo.gmc',
    password: 'demo-user-123',
    mfaCode: '667788',
    name: 'Rituraj Das',
    roleId: 'tl_inspector',
    roleLabel: 'TL Inspector / Officer',
    department: 'Trade Licence Cell',
    scope: 'ward',
    zoneId: 'Z-EAST',
    wardIds: ['W-04', 'W-05', 'W-06'],
    mfaRequired: true,
    canViewPii: true,
    badge: 'Ward TL & Penalty',
    responsibilities: [
      'Approve trade licence applications/renewals (W6)',
      'Conduct mobile inspections & issue GPS/photo Smart Penalties (W7)',
    ],
    neededData: ['Trade licence registry', 'Penalty matrix master', 'Mobile evidence queue'],
  },
  {
    id: 'usr-hoarding',
    username: 'hoarding@demo.gmc',
    password: 'demo-user-123',
    mfaCode: '778899',
    name: 'Anirban Phukan',
    roleId: 'hoarding_officer',
    roleLabel: 'Hoarding Officer',
    department: 'Hoarding Cell',
    scope: 'city',
    mfaRequired: true,
    canViewPii: false,
    badge: 'City Hoardings',
    responsibilities: [
      'Manage outdoor advertising registry, GMC-HIDs & QR tags (W8)',
      'Flag unauthorised hoardings for penalty & removal charges',
    ],
    neededData: ['25 GMC-HID hoardings', 'GIS hoarding map', 'Unauthorised hoarding cases'],
  },
  {
    id: 'usr-enforcement',
    username: 'enforcement@demo.gmc',
    password: 'demo-user-123',
    mfaCode: '889900',
    name: 'Maj. (Retd.) Utpal Bora',
    roleId: 'enforcement_officer',
    roleLabel: 'Enforcement Officer',
    department: 'Enforcement Wing',
    scope: 'zone',
    zoneId: 'Z-EAST',
    wardIds: ['W-04', 'W-05', 'W-06'],
    mfaRequired: true,
    canViewPii: false,
    badge: 'Zone Enforcement',
    responsibilities: [
      'Execute sealing, attachment & recovery actions after legal approval (W5, W6)',
      'Remove unauthorised hoardings with field evidence',
    ],
    neededData: ['Approved attachment orders', 'Sealing queue', 'Unauthorised hoardings'],
  },
  {
    id: 'usr-legal',
    username: 'legal@demo.gmc',
    password: 'demo-user-123',
    mfaCode: '990011',
    name: 'Adv. Dipankar Saikia',
    roleId: 'legal_officer',
    roleLabel: 'Legal Officer',
    department: 'Legal Cell',
    scope: 'city',
    mfaRequired: true,
    canViewPii: true,
    badge: 'City Legal',
    responsibilities: [
      'Issue e-signed demand/show-cause notices, manage hearings & speaking orders (W5)',
      'Review disputed mutations & court cases routed by workflow engine',
    ],
    neededData: ['Defaulter legal cases', 'Disputed mutations', 'Hearing calendar'],
  },
  {
    id: 'usr-finance',
    username: 'finance@demo.gmc',
    password: 'demo-user-123',
    mfaCode: '102030',
    name: 'Subhalakshmi Deka',
    roleId: 'finance_officer',
    roleLabel: 'Finance Officer',
    department: 'Finance / Accounts',
    scope: 'city',
    mfaRequired: true,
    canViewPii: false,
    badge: 'City Reconciliation',
    responsibilities: [
      'Import bank scrolls, auto-reconcile receipts & clear exceptions (W3)',
      'Manage refunds, adjustments & head-wise revenue MIS',
    ],
    neededData: ['Payment ledger', 'Bank scroll entries', 'Exception queue & MIS'],
  },
  {
    id: 'usr-collector',
    username: 'collector@demo.gmc',
    password: 'demo-user-123',
    mfaCode: '203040',
    name: 'Bikash Rabha',
    roleId: 'field_collector',
    roleLabel: 'Field Collector',
    department: 'Manpower Team',
    scope: 'route',
    zoneId: 'Z-NORTH',
    wardIds: ['W-01'],
    mfaRequired: true,
    canViewPii: true,
    badge: 'Assigned Route',
    responsibilities: [
      'Visit assigned defaulter route with geo/time evidence (W11)',
      'Collect door-to-door payments with instant QR receipt or serve notice',
    ],
    neededData: ['Assigned Ward 01 route', 'Daily collection summary', 'Notice service log'],
  },
  {
    id: 'usr-verifier',
    username: 'verifier@demo.gmc',
    password: 'demo-user-123',
    mfaCode: '304050',
    name: 'Pallavi Bezbaruah',
    roleId: 'verification_officer',
    roleLabel: 'Verification Officer',
    department: 'Designated Verification',
    scope: 'queue',
    mfaRequired: true,
    canViewPii: true,
    badge: 'Assigned Queue',
    responsibilities: [
      'Review uploaded deeds, ID proofs & plans (W10)',
      'Approve, reject or request re-submission with remarks',
    ],
    neededData: ['Pending document queue', 'Auto-flag alerts', 'Document retention metadata'],
  },
  {
    id: 'usr-callcentre',
    username: 'callcentre@demo.gmc',
    password: 'demo-user-123',
    mfaCode: '405060',
    name: 'Priyanka Nath',
    roleId: 'call_centre',
    roleLabel: 'Call Centre Agent / Supervisor',
    department: 'Call Centre',
    scope: 'city',
    mfaRequired: true,
    canViewPii: true,
    badge: 'City Support',
    responsibilities: [
      'Handle IVR/phone/WhatsApp tickets & monitor grievance SLAs (W9)',
      'Search approved knowledge base & escalate overdue grievances',
    ],
    neededData: ['50 grievance tickets', 'IVR interaction log', 'SLA escalation alerts'],
  },
  {
    id: 'usr-gis',
    username: 'gis@demo.gmc',
    password: 'demo-user-123',
    mfaCode: '506070',
    name: 'Dr. Kaushik Medhi',
    roleId: 'gis_officer',
    roleLabel: 'GIS Officer',
    department: 'GIS Cell',
    scope: 'city',
    mfaRequired: true,
    canViewPii: false,
    badge: 'City Spatial',
    responsibilities: [
      'Manage parcel layers, geo-tagging & duplicate parcel detection',
      'Raise change-detection verification tasks for Assessment Officer (W12)',
    ],
    neededData: ['300 parcel coordinates', 'Drone/satellite change tasks', 'Hoarding & TL pins'],
  },
  {
    id: 'usr-steward',
    username: 'steward@demo.gmc',
    password: 'demo-user-123',
    mfaCode: '607080',
    name: 'Gitika Choudhury',
    roleId: 'data_steward',
    roleLabel: 'Data Steward / Knowledge Approver',
    department: 'Domain Departments',
    scope: 'domain',
    mfaRequired: true,
    canViewPii: false,
    badge: 'Masters & AI KB',
    responsibilities: [
      'Maintain versioned, effective-dated ARV, fee, penalty & SLA masters',
      'Approve and publish Official AI knowledge base documents',
    ],
    neededData: ['Master data versions', 'AI knowledge drafts', 'Effective-date schedules'],
  },
  {
    id: 'usr-admin',
    username: 'admin@demo.gmc',
    password: 'demo-user-123',
    mfaCode: '708090',
    name: 'Nikhil Bora',
    roleId: 'system_admin',
    roleLabel: 'System Admin / Security Auditor',
    department: 'IT Cell',
    scope: 'system',
    mfaRequired: true,
    canViewPii: true,
    badge: 'System & Audit',
    responsibilities: [
      'Build & publish versioned no-code workflows (§5)',
      'Monitor API platform, immutable audit logs & 6-monthly security audits (W13)',
    ],
    neededData: ['Workflow definitions', 'Audit log & API logs', 'Security audit findings'],
  },
];

// 4 Fictional Zones & 12 Fictional Wards (§10)
export const ZONES: Zone[] = [
  { id: 'Z-NORTH', name: 'North Riverfront Zone', code: 'NRZ', targetLakhs: 3400, collectedLakhs: 3180 },
  { id: 'Z-EAST', name: 'East Valley Zone', code: 'EVZ', targetLakhs: 4100, collectedLakhs: 3820 },
  { id: 'Z-SOUTH', name: 'South Ridge Zone', code: 'SRZ', targetLakhs: 2950, collectedLakhs: 2690 },
  { id: 'Z-WEST', name: 'West Gateway Zone', code: 'WGZ', targetLakhs: 3250, collectedLakhs: 2995 },
];

export const WARDS: Ward[] = [
  { id: 'W-01', number: 1, name: 'Uzanbazar Heights', zoneId: 'Z-NORTH', roadDefault: 'A', targetLakhs: 1200, collectedLakhs: 1140, slaCompliancePct: 95, coveragePct: 99.6 },
  { id: 'W-02', number: 2, name: 'Lachit Enclave', zoneId: 'Z-NORTH', roadDefault: 'B', targetLakhs: 1120, collectedLakhs: 1045, slaCompliancePct: 93, coveragePct: 99.1 },
  { id: 'W-03', number: 3, name: 'Kharghuli Terrace', zoneId: 'Z-NORTH', roadDefault: 'C', targetLakhs: 1080, collectedLakhs: 995, slaCompliancePct: 91, coveragePct: 98.9 },
  { id: 'W-04', number: 4, name: 'Narakasur Market', zoneId: 'Z-EAST', roadDefault: 'A', targetLakhs: 1450, collectedLakhs: 1365, slaCompliancePct: 94, coveragePct: 99.5 },
  { id: 'W-05', number: 5, name: 'Srimanta Nagar', zoneId: 'Z-EAST', roadDefault: 'B', targetLakhs: 1350, collectedLakhs: 1255, slaCompliancePct: 92, coveragePct: 99.2 },
  { id: 'W-06', number: 6, name: 'Basistha Greens', zoneId: 'Z-EAST', roadDefault: 'B', targetLakhs: 1300, collectedLakhs: 1200, slaCompliancePct: 90, coveragePct: 98.8 },
  { id: 'W-07', number: 7, name: 'Kahalipara Ridge', zoneId: 'Z-SOUTH', roadDefault: 'B', targetLakhs: 1020, collectedLakhs: 935, slaCompliancePct: 91, coveragePct: 99.0 },
  { id: 'W-08', number: 8, name: 'Lalganesh Park', zoneId: 'Z-SOUTH', roadDefault: 'C', targetLakhs: 980, collectedLakhs: 895, slaCompliancePct: 89, coveragePct: 98.6 },
  { id: 'W-09', number: 9, name: 'Lokhra Springs', zoneId: 'Z-SOUTH', roadDefault: 'C', targetLakhs: 950, collectedLakhs: 860, slaCompliancePct: 90, coveragePct: 99.1 },
  { id: 'W-10', number: 10, name: 'Bharalu Crossing', zoneId: 'Z-WEST', roadDefault: 'A', targetLakhs: 1180, collectedLakhs: 1105, slaCompliancePct: 94, coveragePct: 99.4 },
  { id: 'W-11', number: 11, name: 'Pandu Crest', zoneId: 'Z-WEST', roadDefault: 'B', targetLakhs: 1060, collectedLakhs: 970, slaCompliancePct: 92, coveragePct: 99.0 },
  { id: 'W-12', number: 12, name: 'Tetelia Meadows', zoneId: 'Z-WEST', roadDefault: 'C', targetLakhs: 1010, collectedLakhs: 920, slaCompliancePct: 91, coveragePct: 98.7 },
];

const FIRST_NAMES = [
  'Aarav', 'Bhavna', 'Chandan', 'Debjani', 'Emon', 'Farhan', 'Gitanjali', 'Hrishikesh',
  'Indrani', 'Jyoti', 'Kamal', 'Lakhimi', 'Manash', 'Niharika', 'Partha', 'Raktim',
  'Sangeeta', 'Tridib', 'Udayan', 'Vikram',
];
const LAST_NAMES = [
  'Mahanta', 'Kalita', 'Baruah', 'Goswami', 'Deka', 'Saikia', 'Bora', 'Talukdar',
  'Medhi', 'Choudhury', 'Hazarika', 'Phukan', 'Kakati', 'Sarmah', 'Das',
];

const USAGES: Property['usageType'][] = ['residential', 'residential', 'commercial', 'industrial'];
const CONSTRUCTIONS: Property['constructionType'][] = ['RCC', 'RCC', 'semi-pucca', 'kutcha'];

export function generateSeedProperties(count = 300): Property[] {
  const list: Property[] = [];
  for (let i = 0; i < count; i++) {
    const ward = WARDS[i % WARDS.length];
    const zone = ZONES.find((z) => z.id === ward.zoneId)!;
    const seq = String(i + 1).padStart(4, '0');
    const gmcPid = `GMC-${zone.code}-W${String(ward.number).padStart(2, '0')}-${seq}`;
    const isHero = i === 0;
    const ownerName = isHero
      ? 'Aarav Mahanta'
      : i === 15
        ? 'Vikram Talukdar'
        : i === 18
          ? 'Indrani Medhi'
          : `${FIRST_NAMES[(i * 5) % FIRST_NAMES.length]} ${LAST_NAMES[(i * 7) % LAST_NAMES.length]}`;
    const usageType = isHero ? 'residential' : USAGES[i % USAGES.length];
    const constructionType = isHero ? 'RCC' : CONSTRUCTIONS[i % CONSTRUCTIONS.length];
    const roadCategory = isHero ? 'A' : (['A', 'B', 'C'] as const)[i % 3];
    const builtUpAreaSqFt = isHero ? 1800 : 850 + ((i * 149) % 3200);
    const buildingAgeYears = isHero ? 6 : 2 + ((i * 4) % 30);
    const isApartmentParent = !isHero && i % 10 === 0;

    const { annualArv, annualTax, swmCharge } = calculateArvAndTax({
      builtUpAreaSqFt,
      usageType,
      constructionType,
      roadCategory,
      buildingAgeYears,
    });

    const isDefaulter = isHero ? true : i % 3 === 0;
    const arrears = isHero ? 12400 : isDefaulter ? Math.round(annualTax * (0.7 + (i % 3) * 0.5)) : 0;
    const lateFee = Math.round(arrears * 0.01 * (2 + (i % 8))); // 1% of arrears per month (Demo value)
    const currentDue = isHero ? annualTax + swmCharge + arrears + lateFee : i % 2 === 0 && !isDefaulter ? 0 : annualTax + swmCharge + arrears + lateFee;
    const isPendingHold = i % 43 === 0 && !isHero;
    const duplicateFlag = i === 14 || i === 55 || i === 112;

    const baseLat = 26.13 + (ward.number % 4) * 0.014 + (i % 15) * 0.0005;
    const baseLng = 91.68 + (ward.number - 1) * 0.011 + (i % 13) * 0.0006;

    const subProperties = isApartmentParent
      ? [
          {
            id: `${gmcPid}-F101`,
            gmcPid: `${gmcPid}-U01`,
            unitLabel: 'Flat 101 (1st Floor)',
            floor: '1st',
            usage: 'residential' as const,
            areaSqFt: 1120,
            ownerName: `${FIRST_NAMES[(i + 1) % FIRST_NAMES.length]} ${LAST_NAMES[(i + 2) % LAST_NAMES.length]}`,
            annualTax: Math.round(annualTax * 0.32),
          },
          {
            id: `${gmcPid}-F202`,
            gmcPid: `${gmcPid}-U02`,
            unitLabel: 'Flat 202 (2nd Floor)',
            floor: '2nd',
            usage: 'residential' as const,
            areaSqFt: 1240,
            ownerName: `${FIRST_NAMES[(i + 3) % FIRST_NAMES.length]} ${LAST_NAMES[(i + 4) % LAST_NAMES.length]}`,
            annualTax: Math.round(annualTax * 0.35),
          },
        ]
      : undefined;

    list.push({
      gmcPid,
      holdingNo: isPendingHold ? null : `HLD-${String(ward.number).padStart(2, '0')}-${10100 + i}`,
      legacyHoldingNo: `LEG-GMC-${5000 + i}`,
      duplicateFlag,
      duplicateCandidatePid: duplicateFlag ? `GMC-${zone.code}-W${String(ward.number).padStart(2, '0')}-000${(i % 4) + 1}` : undefined,
      zoneId: ward.zoneId,
      wardId: ward.id,
      locality: `${ward.name} Sector ${(i % 4) + 1}`,
      roadCategory,
      address: `Plot ${(i % 78) + 10}, ${ward.name} Road ${roadCategory}, Guwahati`,
      gisLat: Number(baseLat.toFixed(5)),
      gisLng: Number(baseLng.toFixed(5)),
      ownerName,
      ownerPhone: `+91 98640 ${String(10000 + ((i * 79) % 89999)).padStart(5, '0')}`,
      ownerEmail: `${ownerName.toLowerCase().replace(/[^a-z]/g, '.')}@demo.gmc`,
      ownerHistory: [
        {
          ownerName,
          ownerPhone: `+91 98640 ${String(10000 + ((i * 79) % 89999)).padStart(5, '0')}`,
          effectiveFrom: '2022-04-01',
        },
      ],
      usageType,
      constructionType,
      builtUpAreaSqFt,
      floors: isApartmentParent ? 4 : 1 + (i % 3),
      buildingAgeYears,
      isApartmentParent,
      annualArv,
      annualTax,
      swmCharge,
      arrears,
      currentDue,
      rebateEligible: currentDue > 0 && arrears === 0,
      penaltyDue: lateFee,
      status: isPendingHold ? 'Pending Verification' : i % 31 === 0 ? 'Disputed' : 'Verified',
      lastPaidDate: currentDue === 0 ? '2026-06-18' : '2025-03-11',
      subProperties,
    });
  }
  return list;
}

const hoursFromNow = (h: number) => new Date(Date.now() + h * 3600 * 1000).toISOString();
const hoursAgo = (h: number) => new Date(Date.now() - h * 3600 * 1000).toISOString();

export const INITIAL_WORKFLOWS: WorkflowDefinition[] = [
  {
    workflowId: 'holding_v1',
    name: 'W1 · New Holding Number',
    version: 1,
    effectiveFrom: '2026-04-01',
    status: 'PUBLISHED',
    appliesTo: { zones: ['*'], wards: ['*'], caseTypes: ['new_holding'] },
    stages: [
      { id: 'submitted', label: 'Citizen Applied & ARV Preview', type: 'start', role: 'applicant', department: 'External', routingRule: 'by_ward', slaHours: 24 },
      {
        id: 'doc_verification',
        label: 'Document Verification (W10)',
        type: 'step',
        role: 'verification_officer',
        department: 'Designated Verification',
        routingRule: 'by_ward',
        slaHours: 72,
        requires: ['ownership_deed', 'property_photo'],
        actions: ['forward', 'request_resubmission', 'reject'],
      },
      {
        id: 'gis_field_inspection',
        label: 'GIS / IGR Check & Field Visit',
        type: 'step',
        role: 'ward_officer',
        department: 'Ward Offices',
        routingRule: 'by_ward',
        slaHours: 144,
        requires: ['gis_match', 'field_visit'],
        actions: ['forward', 'return', 'escalate'],
      },
      {
        id: 'ward_approval',
        label: 'Ward Officer Final Approval',
        type: 'step',
        role: 'ward_officer',
        department: 'Ward Offices',
        routingRule: 'by_ward',
        slaHours: 120,
        requires: ['e_signature'],
        actions: ['approve', 'reject', 'return'],
      },
      {
        id: 'approved',
        label: 'GMC-PID, Holding No & Demand Issued',
        type: 'end',
        onEnter: ['generate_gmc_pid', 'generate_holding_no', 'raise_demand', 'notify_citizen'],
      },
      { id: 'rejected', label: 'Rejected (With Order)', type: 'end' },
    ],
    transitions: [
      { from: 'submitted', to: 'doc_verification', action: 'forward' },
      { from: 'doc_verification', to: 'gis_field_inspection', action: 'forward' },
      { from: 'doc_verification', to: 'rejected', action: 'reject' },
      { from: 'gis_field_inspection', to: 'ward_approval', action: 'forward' },
      { from: 'gis_field_inspection', to: 'doc_verification', action: 'return' },
      { from: 'ward_approval', to: 'approved', action: 'approve' },
      { from: 'ward_approval', to: 'rejected', action: 'reject' },
      { from: 'ward_approval', to: 'gis_field_inspection', action: 'return' },
    ],
    escalation: [{ afterHours: 360, toRole: 'commissioner' }],
    audit: true,
  },
  {
    workflowId: 'mutation_v1',
    name: 'W4 · Ownership Mutation',
    version: 1,
    effectiveFrom: '2026-04-01',
    status: 'PUBLISHED',
    appliesTo: { zones: ['*'], wards: ['*'], caseTypes: ['sale', 'gift', 'inheritance', 'partition', 'lease', 'succession'] },
    stages: [
      { id: 'submitted', label: 'Mutation Applied (₹500 Fee)', type: 'start', role: 'applicant', department: 'External', routingRule: 'by_ward', slaHours: 24 },
      {
        id: 'scrutiny',
        label: 'Mutation Cell Scrutiny',
        type: 'step',
        role: 'mutation_officer',
        department: 'Mutation Cell',
        routingRule: 'by_zone',
        slaHours: 168,
        actions: ['forward', 'request_resubmission', 'reject'],
      },
      {
        id: 'land_field_check',
        label: 'Dharitree / IGR & Field Check',
        type: 'step',
        role: 'circle_officer',
        department: 'Circle Office',
        routingRule: 'by_zone',
        slaHours: 240,
        actions: ['forward', 'return'],
      },
      {
        id: 'legal_review',
        label: 'Legal Cell Hearing & Objections',
        type: 'step',
        role: 'legal_officer',
        department: 'Legal Cell',
        routingRule: 'city_wide',
        condition: 'case.disputed == true',
        slaHours: 192,
        actions: ['forward', 'reject'],
      },
      {
        id: 'approval',
        label: 'Final Order & e-Sign',
        type: 'step',
        role: 'mutation_officer',
        department: 'Mutation Cell',
        routingRule: 'by_zone',
        slaHours: 96,
        requires: ['e_signature'],
        actions: ['approve', 'reject', 'return'],
      },
      {
        id: 'closed',
        label: 'Ownership Updated & QR Certificate Issued',
        type: 'end',
        onEnter: ['effective_dated_ownership', 'revised_demand', 'issue_qr_certificate'],
      },
      { id: 'rejected', label: 'Mutation Rejected', type: 'end' },
    ],
    transitions: [
      { from: 'submitted', to: 'scrutiny', action: 'forward' },
      { from: 'scrutiny', to: 'land_field_check', action: 'forward' },
      { from: 'scrutiny', to: 'rejected', action: 'reject' },
      { from: 'land_field_check', to: 'legal_review', action: 'forward', when: 'case.disputed' },
      { from: 'land_field_check', to: 'approval', action: 'forward', when: '!case.disputed' },
      { from: 'land_field_check', to: 'scrutiny', action: 'return' },
      { from: 'legal_review', to: 'approval', action: 'forward' },
      { from: 'legal_review', to: 'rejected', action: 'reject' },
      { from: 'approval', to: 'closed', action: 'approve' },
      { from: 'approval', to: 'rejected', action: 'reject' },
      { from: 'approval', to: 'land_field_check', action: 'return' },
    ],
    escalation: [{ afterHours: 720, toRole: 'commissioner' }],
    audit: true,
  },
];

export const INITIAL_HOLDING_APPS: HoldingApplication[] = [
  {
    id: 'HAPP-2026-0101',
    fileTrackingNo: 'FTN-HLD-2026-1001',
    workflowId: 'holding_v1',
    workflowVersion: 1,
    applicantName: 'Aarav Mahanta',
    applicantPhone: '+91 98640 11001',
    zoneId: 'Z-NORTH',
    wardId: 'W-01',
    roadCategory: 'A',
    address: 'Plot 88, Uzanbazar Heights Sector 2, Guwahati',
    usageType: 'residential',
    constructionType: 'RCC',
    builtUpAreaSqFt: 1500,
    floors: 2,
    buildingAgeYears: 3,
    estimatedArv: 72000,
    estimatedAnnualTax: 8640,
    gisVerified: true,
    igrMatched: true,
    currentStage: 'doc_verification',
    assignedOfficer: 'Pallavi Bezbaruah',
    slaDeadline: hoursFromNow(60),
    escalated: false,
    documents: [
      {
        id: 'DOC-H101-1',
        name: 'Sale_Deed_Uzanbazar_2026.pdf',
        docType: 'Ownership Deed',
        tags: ['holding', 'deed', 'W-01'],
        linkedEntityId: 'HAPP-2026-0101',
        uploadedBy: 'Aarav Mahanta',
        uploadedAt: hoursAgo(12),
        retentionYears: 30,
        status: 'Pending',
        qrVerifyCode: 'DOCQR-H101-1',
      },
      {
        id: 'DOC-H101-2',
        name: 'Front_Elevation_Photo.jpg',
        docType: 'Building Photo',
        tags: ['holding', 'photo', 'W-01'],
        linkedEntityId: 'HAPP-2026-0101',
        uploadedBy: 'Aarav Mahanta',
        uploadedAt: hoursAgo(12),
        retentionYears: 10,
        status: 'Pending',
        qrVerifyCode: 'DOCQR-H101-2',
      },
    ],
    createdAt: hoursAgo(12),
    stageHistory: [
      { stage: 'submitted', action: 'forward', by: 'Aarav Mahanta (Citizen)', at: hoursAgo(12), remarks: 'New Holding application filed with ARV preview ₹8,640/yr' },
    ],
  },
  {
    id: 'HAPP-2026-0102',
    fileTrackingNo: 'FTN-HLD-2026-1002',
    workflowId: 'holding_v1',
    workflowVersion: 1,
    applicantName: 'Kamrupa Arcade Pvt Ltd',
    applicantPhone: '+91 94350 77812',
    zoneId: 'Z-EAST',
    wardId: 'W-04',
    roadCategory: 'A',
    address: 'Plot 12, Narakasur Market Road A, Guwahati',
    usageType: 'commercial',
    constructionType: 'RCC',
    builtUpAreaSqFt: 4200,
    floors: 3,
    buildingAgeYears: 4,
    estimatedArv: 403200,
    estimatedAnnualTax: 48384,
    fraudAdvisoryFlag: 'ADVISORY: Declared built-up area (4,200 sq ft) is 28% smaller than GIS rooftop layer (5,840 sq ft). Requires human field inspection.',
    gisVerified: false,
    igrMatched: true,
    currentStage: 'gis_field_inspection',
    assignedOfficer: 'Dr. Barnali Baruah',
    slaDeadline: hoursFromNow(-14),
    escalated: true,
    documents: [
      {
        id: 'DOC-H102-1',
        name: 'Lease_Deed_Narakasur.pdf',
        docType: 'Ownership Deed',
        tags: ['holding', 'commercial'],
        linkedEntityId: 'HAPP-2026-0102',
        uploadedBy: 'Kamrupa Arcade Pvt Ltd',
        uploadedAt: hoursAgo(390),
        retentionYears: 30,
        status: 'Verified',
        qrVerifyCode: 'DOCQR-H102-1',
      },
    ],
    createdAt: hoursAgo(390),
    stageHistory: [
      { stage: 'submitted', action: 'forward', by: 'Kamrupa Arcade Pvt Ltd', at: hoursAgo(390), remarks: 'Commercial application filed' },
      { stage: 'doc_verification', action: 'forward', by: 'Pallavi Bezbaruah', at: hoursAgo(320), remarks: 'Deeds checked; GIS footprint mismatch flagged for Ward inspection' },
    ],
  },
];

export function generateSeedMutations(props: Property[], count = 30): MutationCase[] {
  const wf = INITIAL_WORKFLOWS[1];
  const types: MutationCase['transferType'][] = ['sale', 'gift', 'inheritance', 'partition', 'lease', 'succession'];
  const stages = ['scrutiny', 'land_field_check', 'legal_review', 'approval', 'closed'];
  const cases: MutationCase[] = [];
  let overdueMutations = 0;

  for (let i = 0; i < count; i++) {
    const prop = props[(i * 7) % props.length];
    const isHero = i === 0;
    const disputed = isHero ? false : i % 6 === 0;
    const stage = isHero ? 'approval' : disputed ? 'legal_review' : stages[(i + 1) % stages.length];
    const isClosed = stage === 'closed';
    const isOverdue = !isHero && !isClosed && overdueMutations < 19;
    if (isOverdue) overdueMutations += 1;
    const transferType = isHero ? 'sale' : types[i % types.length];
    const newOwner = isHero
      ? 'Aarav Mahanta & Ritu Mahanta'
      : `${FIRST_NAMES[(i + 5) % FIRST_NAMES.length]} ${LAST_NAMES[(i + 9) % LAST_NAMES.length]}`;

    cases.push({
      id: `MUT-2026-${String(201 + i).padStart(4, '0')}`,
      fileTrackingNo: `FTN-MUT-2026-${String(2001 + i)}`,
      workflowId: wf.workflowId,
      workflowVersion: wf.version,
      gmcPid: prop.gmcPid,
      holdingNo: prop.holdingNo ?? 'HLD-PENDING',
      zoneId: prop.zoneId,
      wardId: prop.wardId,
      transferType,
      previousOwner: prop.ownerName,
      newOwner,
      newOwnerPhone: `+91 98641 ${String(10000 + i * 111).padStart(5, '0')}`,
      effectiveDate: '2026-12-10',
      disputed,
      dharitreeStatus: disputed ? 'Mismatch' : 'Verified',
      igrDeedRef: `IGR-GHY-2026-${81000 + i}`,
      igrMatched: !disputed,
      mutationFee: 500,
      feePaid: true,
      currentStage: stage,
      assignedOfficer: stage === 'legal_review' ? 'Adv. Dipankar Saikia' : stage === 'land_field_check' ? 'Bhabesh Kalita' : 'Nandita Deka',
      slaDeadline: isOverdue ? hoursFromNow(-36) : hoursFromNow(180),
      escalated: isOverdue,
      certificateQr: isClosed ? `GMCMUT|MUT-2026-${String(201 + i).padStart(4, '0')}|${prop.gmcPid}` : undefined,
      documents: [
        {
          id: `MDOC-${i}-1`,
          name: `Transfer_Deed_${i + 1}.pdf`,
          docType: 'Registered Deed',
          tags: ['mutation', transferType],
          linkedEntityId: `MUT-2026-${String(201 + i).padStart(4, '0')}`,
          gmcPid: prop.gmcPid,
          uploadedBy: newOwner,
          uploadedAt: hoursAgo(72),
          retentionYears: 30,
          status: 'Verified',
          qrVerifyCode: `DOCQR-M${i}-1`,
        },
      ],
      createdAt: hoursAgo(96 + i * 4),
      stageHistory: [
        { stage: 'submitted', action: 'forward', by: newOwner, at: hoursAgo(96 + i * 4), remarks: `Applied for ${transferType} mutation (Fee ₹500 paid)` },
        ...(stage !== 'scrutiny'
          ? [{ stage: 'scrutiny', action: 'forward', by: 'Nandita Deka (Mutation Officer)', at: hoursAgo(48), remarks: 'Documents scrutinised; sent to Circle/ILRMS check' }]
          : []),
      ],
    });
  }
  return cases;
}

export function generateSeedTradeLicences(props: Property[], count = 40): TradeLicence[] {
  const categories = ['Retail General', 'Restaurant & Cafe', 'Pharmacy & Clinic', 'Wholesale Depot', 'Hardware & Electronics'];
  const fees = [1000, 2500, 3000, 5000, 2000];
  const statuses: TradeLicence['status'][] = ['Valid', 'Valid', 'Expired', 'Suspended', 'Not Found'];
  const list: TradeLicence[] = [];

  for (let i = 0; i < count; i++) {
    const prop = props[(i * 6 + 3) % props.length];
    const catIdx = i % categories.length;
    const status = i === 0 ? 'Not Found' : i === 1 ? 'Expired' : i === 2 ? 'Suspended' : statuses[i % statuses.length];
    const daysOverdue = status === 'Expired' ? 15 + (i % 90) : 0;
    const tlNo = status === 'Not Found' ? `UNLIC-SHOP-${String(i + 1).padStart(3, '0')}` : `TL-GMC-2026-${String(1001 + i)}`;

    list.push({
      tlNo,
      gmcPid: prop.gmcPid,
      businessName:
        i === 0
          ? 'Brahmaputra Corner Store (Unlicensed)'
          : i === 1
            ? 'Narakasur Spice Kitchen'
            : `${WARD_SHOP_PREFIX[i % WARD_SHOP_PREFIX.length]} ${categories[catIdx].split(' ')[0]}`,
      ownerName: i === 0 ? 'Rohan Das' : prop.ownerName,
      ownerPhone: prop.ownerPhone,
      category: categories[catIdx],
      zoneId: prop.zoneId,
      wardId: prop.wardId,
      status,
      expiryDate: status === 'Valid' ? '2027-03-31' : status === 'Not Found' ? '-' : '2026-08-31',
      daysOverdue,
      annualFee: fees[catIdx],
      gisLat: prop.gisLat,
      gisLng: prop.gisLng,
      riskTier: status === 'Valid' ? 'Low' : 'High',
      qrCode: `GMCTL|${tlNo}|${status}`,
    });
  }
  return list;
}

const WARD_SHOP_PREFIX = ['Kamrupa', 'Dispur', 'Lachit', 'Pragjyotish', 'Uzanbazar', 'Brahmaputra', 'Narakasur', 'Basistha'];

export function generateSeedHoardings(count = 25): HoardingLicence[] {
  const agencies = ['Northeast Outdoor Media', 'Kamrupa SkyAds Pvt Ltd', 'Pragati Signage Co', 'Urban Glow Digital'];
  const types: HoardingLicence['type'][] = ['Unipole', 'Gantry', 'Digital LED', 'Rooftop'];
  const list: HoardingLicence[] = [];

  for (let i = 0; i < count; i++) {
    const ward = WARDS[i % WARDS.length];
    const status: HoardingLicence['status'] = i % 7 === 0 ? 'Unauthorised Flagged' : i % 5 === 0 ? 'Expired' : 'Active';
    const gmcHid = status === 'Unauthorised Flagged' ? `GMC-HID-UNAUTH-${String(i + 1).padStart(2, '0')}` : `GMC-HID-2026-${String(101 + i)}`;
    list.push({
      gmcHid,
      agencyName: status === 'Unauthorised Flagged' ? 'Unidentified Erector' : agencies[i % agencies.length],
      location: `${ward.name} Junction ${i + 1}`,
      zoneId: ward.zoneId,
      wardId: ward.id,
      sizeSqFt: 200 + (i % 4) * 100,
      type: types[i % types.length],
      status,
      expiryDate: status === 'Active' ? '2027-03-31' : status === 'Expired' ? '2026-06-30' : '-',
      annualFee: 24000 + (i % 4) * 12000,
      removalCharge: status === 'Unauthorised Flagged' ? 5000 : undefined,
      qrCode: `GMCHID|${gmcHid}|${status}`,
      gisLat: 26.14 + (i % 6) * 0.009,
      gisLng: 91.71 + (i % 5) * 0.013,
    });
  }
  return list;
}

export function generateSeedGrievances(props: Property[], count = 50): GrievanceTicket[] {
  const channels: GrievanceTicket['channel'][] = ['Portal', 'Mobile App', 'WhatsApp', 'Phone / IVR'];
  const categories: GrievanceTicket['category'][] = ['Property Tax', 'Trade Licence', 'SWM', 'Building', 'Legal / Notice'];
  const subjects = [
    'Incorrect built-up area on annual demand notice',
    'Trade licence renewal receipt pending verification',
    'Door-to-door SWM collection irregular in lane',
    'Request hearing date for property tax objection',
    'Double payment debit awaiting bank scroll refund',
  ];
  const roleMap: Record<GrievanceTicket['category'], GrievanceTicket['assignedRole']> = {
    'Property Tax': 'assessment_officer',
    'Trade Licence': 'tl_inspector',
    SWM: 'ward_officer',
    Building: 'ward_officer',
    'Legal / Notice': 'legal_officer',
  };

  const list: GrievanceTicket[] = [];
  for (let i = 0; i < count; i++) {
    const prop = props[(i * 5) % props.length];
    const cat = categories[i % categories.length];
    const isResolved = i % 3 === 0;
    const isEscalated = !isResolved && i % 11 === 0; // ~90%+ within SLA
    const elapsedHours = isEscalated ? 190 : 18 + (i % 110);

    list.push({
      id: `GRV-2026-${String(5001 + i)}`,
      channel: channels[i % channels.length],
      category: cat,
      citizenName: prop.ownerName,
      gmcPid: prop.gmcPid,
      zoneId: prop.zoneId,
      wardId: prop.wardId,
      subject: subjects[i % subjects.length],
      description: `Citizen reported ${subjects[i % subjects.length].toLowerCase()} for ${prop.gmcPid}.`,
      status: isResolved ? 'Closed by Citizen' : isEscalated ? 'Escalated' : i % 4 === 1 ? 'Resolved' : 'In Review',
      assignedRole: roleMap[cat],
      slaHours: 168, // 7 days (Demo value)
      elapsedHours,
      escalated: isEscalated,
      resolutionRemarks: isResolved || i % 4 === 1 ? 'Verified and updated records; citizen notified.' : undefined,
      createdAt: hoursAgo(elapsedHours),
    });
  }
  return list;
}

export const INITIAL_PAYMENTS: PaymentTransaction[] = [
  {
    id: 'PAY-1001',
    receiptNo: 'GMC-RCPT-2026-481201',
    qrCode: 'GMCQR|GMC-NRZ-W01-0003|Property Tax|INR7512|UPI481201',
    gmcPid: 'GMC-NRZ-W01-0003',
    holdingNo: 'HLD-01-10102',
    payerName: 'Chandan Baruah',
    zoneId: 'Z-NORTH',
    wardId: 'W-01',
    revenueHead: 'Property Tax',
    amount: 7512,
    gateway: 'UPI',
    gatewayRef: 'UPI-GHY-481201',
    status: 'Success',
    reconciliationStatus: 'Auto-Reconciled',
    timestamp: hoursAgo(8),
  },
  {
    id: 'PAY-1002',
    receiptNo: 'GMC-RCPT-2026-481202',
    qrCode: 'GMCQR|GMC-EVZ-W04-0004|Trade Licence|INR2500|NBK481202',
    gmcPid: 'GMC-EVZ-W04-0004',
    holdingNo: 'HLD-04-10103',
    payerName: 'Meera Agarwal',
    zoneId: 'Z-EAST',
    wardId: 'W-04',
    revenueHead: 'Trade Licence',
    amount: 2500,
    gateway: 'Net Banking',
    gatewayRef: 'NBK-GHY-481202',
    status: 'Success',
    reconciliationStatus: 'Pending Scroll',
    timestamp: hoursAgo(3),
  },
  {
    id: 'PAY-1003',
    receiptNo: 'GMC-RCPT-2026-481203',
    qrCode: 'GMCQR|GMC-WGZ-W10-0010|Hoarding Licence|INR24000|CRD481203',
    gmcPid: 'GMC-WGZ-W10-0010',
    payerName: 'Northeast Outdoor Media',
    zoneId: 'Z-WEST',
    wardId: 'W-10',
    revenueHead: 'Hoarding Licence',
    amount: 24000,
    gateway: 'Card',
    gatewayRef: 'CRD-GHY-481203',
    status: 'Success',
    reconciliationStatus: 'Exception / Mismatch',
    timestamp: hoursAgo(18),
  },
];

export const INITIAL_BANK_SCROLL: BankScrollEntry[] = [
  { id: 'SCR-01', scrollDate: '2026-12-14', bankName: 'SBI Municipal Pool A/C', gatewayRef: 'UPI-GHY-481201', amount: 7512, head: 'Property Tax', status: 'Matched', matchedReceiptNo: 'GMC-RCPT-2026-481201' },
  { id: 'SCR-02', scrollDate: '2026-12-14', bankName: 'HDFC Treasury Gateway', gatewayRef: 'NBK-GHY-481202', amount: 2500, head: 'Trade Licence', status: 'Unmatched' },
  { id: 'SCR-03', scrollDate: '2026-12-13', bankName: 'Axis Card Settlement', gatewayRef: 'CRD-GHY-481203', amount: 23500, head: 'Hoarding Licence', status: 'Amount Mismatch', matchedReceiptNo: 'GMC-RCPT-2026-481203' },
];

export const INITIAL_NOTICES: LegalNoticeCase[] = (() => {
  const r1 = computeExplainableRiskScore(42500, 410, 'commercial');
  const r2 = computeExplainableRiskScore(19800, 220, 'residential');
  return [
    {
      id: 'NTC-2026-301',
      noticeNo: 'GMC/LEG/NTC/2026/301',
      gmcPid: 'GMC-EVZ-W04-0016',
      ownerName: 'Vikram Talukdar',
      zoneId: 'Z-EAST',
      wardId: 'W-04',
      revenueCategory: 'Property Tax',
      legalProvision: 'GMC Act Sec. 184 (Demand Notice)',
      noticeType: 'Demand Notice',
      arrearsAmount: 42500,
      riskScore: r1.total,
      riskFactors: r1.factors,
      ageingDays: 410,
      eSignRef: 'ESIGN-GMC-91A2B4',
      proofOfService: 'WhatsApp Delivered + SpeedPost',
      objectionFiled: 'Disputing commercial classification on 2nd floor.',
      hearingDate: '2026-12-21 11:00 AM',
      appealStatus: 'Hearing Scheduled',
      issuedAt: hoursAgo(96),
    },
    {
      id: 'NTC-2026-302',
      noticeNo: 'GMC/LEG/NTC/2026/302',
      gmcPid: 'GMC-SRZ-W07-0019',
      ownerName: 'Indrani Medhi',
      zoneId: 'Z-SOUTH',
      wardId: 'W-07',
      revenueCategory: 'Property Tax',
      legalProvision: 'GMC Act Sec. 189 (Show-Cause)',
      noticeType: 'Show-Cause',
      arrearsAmount: 19800,
      riskScore: r2.total,
      riskFactors: r2.factors,
      ageingDays: 220,
      eSignRef: 'ESIGN-GMC-55C1D2',
      proofOfService: 'Served by Field Collector (Geo-Tagged)',
      appealStatus: 'Objection Filed',
      objectionFiled: 'Requested 3-installment payment plan.',
      issuedAt: hoursAgo(48),
    },
  ];
})();

export const INITIAL_PENALTIES: PenaltyCase[] = [
  {
    penaltyRefNo: 'PNL-GMC-2026-7701',
    tlNo: 'TL-GMC-2026-1002',
    gmcPid: 'GMC-EVZ-W05-0009',
    establishmentName: 'Narakasur Spice Kitchen',
    ownerName: 'Jyoti Deka',
    zoneId: 'Z-EAST',
    wardId: 'W-05',
    violationCode: 'TL-EXPIRED',
    violationLabel: 'Expired Trade Licence (₹2,000 + ₹50/day × 16 days)',
    systemCalculatedPenalty: 2800,
    approvedPenalty: 2800,
    inspectorName: 'Rituraj Das',
    gpsCoords: '26.16120° N, 91.75110° E',
    photoTimestamp: hoursAgo(18),
    photoWatermarked: true,
    remarks: 'Operating kitchen with expired licence; owner signed digitally.',
    eSignedNoticeRef: 'ESIGN-GMC-PNL7701',
    ownerAckStatus: 'Digital Signature',
    paymentStatus: 'Unpaid',
    createdAt: hoursAgo(18),
  },
];

export const INITIAL_STUB_DEMANDS: StubDemandItem[] = [
  { id: 'STB-SWM-01', head: 'SWM User Charge', gmcPid: 'GMC-NRZ-W01-0001', applicantName: 'Aarav Mahanta', wardId: 'W-01', description: 'Annual Household SWM User Charge (FY 26-27)', amount: 600, status: 'Pending', createdAt: hoursAgo(72) },
  { id: 'STB-PRK-01', head: 'Parking Fee', gmcPid: 'GMC-EVZ-W04-0004', applicantName: 'Meera Agarwal', wardId: 'W-04', description: 'Monthly Designated Commercial Parking Pass', amount: 1500, status: 'Pending', createdAt: hoursAgo(48) },
  { id: 'STB-AST-01', head: 'Municipal Asset Rent', gmcPid: 'GMC-WGZ-W10-0010', applicantName: 'Northeast Outdoor Media', wardId: 'W-10', description: 'GMC Market Stall #14 Monthly Rent', amount: 4500, status: 'Paid', receiptNo: 'GMC-RCPT-2026-481090', createdAt: hoursAgo(120) },
  { id: 'STB-ROW-01', head: 'Telecom RoW', gmcPid: 'GMC-EVZ-W04-0012', applicantName: 'Assam FiberNet Ltd', wardId: 'W-04', description: 'Optical Fibre Trenching RoW (250m)', amount: 18500, status: 'Pending', createdAt: hoursAgo(24) },
  { id: 'STB-BLD-01', head: 'Building Charge', gmcPid: 'GMC-NRZ-W02-0002', applicantName: 'Bhavna Kalita', wardId: 'W-02', description: 'Building Plan Scrutiny & Permit Fee', amount: 6200, status: 'Pending', createdAt: hoursAgo(12) },
];

export const INITIAL_GIS_TASKS: GisChangeTask[] = [
  {
    id: 'GIS-CHG-101',
    gmcPid: 'GMC-NRZ-W01-0005',
    wardId: 'W-01',
    detectionSource: 'Drone Ortho 2026',
    detectedChange: 'Additional 2nd floor RCC extension detected (+850 sq ft)',
    currentSqFt: 1400,
    detectedSqFt: 2250,
    estimatedTaxDelta: 4896,
    status: 'Site Verified (RI)',
    siteVerifiedBy: 'Dr. Barnali Baruah (Ward / RI)',
    detectedAt: hoursAgo(30),
  },
  {
    id: 'GIS-CHG-102',
    gmcPid: 'GMC-EVZ-W04-0010',
    wardId: 'W-04',
    detectionSource: 'Satellite Change Layer',
    detectedChange: 'Residential plot converted to commercial shopfront',
    currentSqFt: 1600,
    detectedSqFt: 1600,
    estimatedTaxDelta: 6912,
    status: 'Flagged by GIS',
    detectedAt: hoursAgo(50),
  },
];

export const INITIAL_FIELD_ROUTES: FieldRouteAssignment[] = [
  {
    id: 'RTE-W01-01',
    wardId: 'W-01',
    collectorName: 'Bikash Rabha',
    assignedBy: 'Pradip Sarmah (Revenue Officer)',
    targetCount: 15,
    completedCount: 6,
    collectedAmount: 18400,
    matchedByFinance: false,
    assignedAt: hoursAgo(6),
  },
];

export const INITIAL_SECURITY_AUDITS: SecurityAuditFinding[] = [
  {
    id: 'SEC-2026-01',
    auditCycle: 'H2 2026 VAPT (6-Monthly)',
    title: 'Mask citizen phone/email on Ward/Circle read views without PII flag',
    severity: 'High',
    module: 'Property Master & RBAC',
    assignedTo: 'Nikhil Bora (IT Cell)',
    slaDeadline: '2026-12-20',
    status: 'Retested & Closed',
    remediationNotes: 'Implemented role-based PII masking in externalAdapters.ts and UI tables.',
  },
  {
    id: 'SEC-2026-02',
    auditCycle: 'H2 2026 VAPT (6-Monthly)',
    title: 'Ensure Officials-Only AI rejects non-MFA or citizen sessions',
    severity: 'Critical',
    module: 'Official AI Assistant',
    assignedTo: 'Nikhil Bora (IT Cell)',
    slaDeadline: '2026-12-18',
    status: 'Retested & Closed',
    remediationNotes: 'MFA gate enforced in OfficialAiModule; 0 critical findings past SLA.',
  },
  {
    id: 'SEC-2026-03',
    auditCycle: 'H2 2026 VAPT (6-Monthly)',
    title: 'Add retry backoff logging for IGR Assam webhook timeouts',
    severity: 'Medium',
    module: 'API Platform',
    assignedTo: 'IT Cell Integration Team',
    slaDeadline: '2026-12-28',
    status: 'Open',
  },
];

export const INITIAL_API_LOGS: ApiIntegrationLog[] = [
  { id: 'API-901', system: 'Dharitree (ILRMS)', endpoint: '/v1/ilrms/patta-verify', direction: 'Outbound', status: '200 OK', latencyMs: 312, consentRef: 'CNS-MUT-2041', timestamp: hoursAgo(1), retryCount: 0 },
  { id: 'API-902', system: 'IGR Assam', endpoint: '/v1/igr/deed-check', direction: 'Outbound', status: '502 Timeout', latencyMs: 5002, consentRef: 'CNS-MUT-2042', timestamp: hoursAgo(2), retryCount: 1 },
  { id: 'API-903', system: 'Payment Gateway', endpoint: '/v2/pg/upi-webhook', direction: 'Inbound', status: '200 OK', latencyMs: 145, consentRef: 'CNS-PAY-481201', timestamp: hoursAgo(3), retryCount: 0 },
  { id: 'API-904', system: 'WhatsApp Business', endpoint: '/v1/wa/send-receipt', direction: 'Outbound', status: '200 OK', latencyMs: 228, consentRef: 'CNS-WA-101', timestamp: hoursAgo(4), retryCount: 0 },
  { id: 'API-905', system: 'GMDA Portal', endpoint: '/v1/gmda/building-permit', direction: 'Outbound', status: 'Retried OK', latencyMs: 640, consentRef: 'CNS-BLD-01', timestamp: hoursAgo(6), retryCount: 2 },
];

export const INITIAL_MASTER_DATA: MasterDataVersion[] = [
  {
    id: 'MD-ARV-V1',
    category: 'ARV_RATES',
    title: 'ARV Road Rates, Usage, Construction & Age Factors',
    version: 1,
    effectiveFrom: '2026-04-01',
    status: 'APPROVED',
    proposedBy: 'Data Steward (Revenue)',
    approvedBy: 'K. N. Hazarika, IAS',
    approvedAt: '2026-03-25',
    changelog: 'Baseline ARV formula: Area × Rate × 12 × Usage × Construction × Age; Tax 12% ARV.',
    rules: [
      { key: 'ROAD_RATES', label: 'Monthly Rate (A / B / C)', value: '₹4 / ₹3 / ₹2 per sq ft', isDemoValue: true },
      { key: 'USAGE_FACTORS', label: 'Usage (Res / Com / Ind)', value: '1.0 / 2.0 / 1.5', isDemoValue: true },
      { key: 'CONST_FACTORS', label: 'Construction (RCC / Semi / Kutcha)', value: '1.0 / 0.8 / 0.6', isDemoValue: true },
      { key: 'AGE_FACTORS', label: 'Age (<10 / 10-25 / >25 yrs)', value: '1.0 / 0.9 / 0.8', isDemoValue: true },
      { key: 'TAX_SWM', label: 'Tax & SWM User Charge', value: '12% of ARV + ₹600/yr', isDemoValue: true },
    ],
  },
  {
    id: 'MD-PNL-V1',
    category: 'PENALTY_MATRIX',
    title: 'Trade Licence, Hoarding & Mutation Fee Matrix',
    version: 1,
    effectiveFrom: '2026-04-01',
    status: 'APPROVED',
    proposedBy: 'Data Steward (TL & Hoarding)',
    approvedBy: 'K. N. Hazarika, IAS',
    approvedAt: '2026-03-25',
    changelog: 'Standardised penalties and fees across TL, Hoarding, and Mutation.',
    rules: [
      { key: 'TL_NONE', label: 'No Trade Licence', value: '₹5,000', isDemoValue: true },
      { key: 'TL_EXP', label: 'Expired Trade Licence', value: '₹2,000 + ₹50/day', isDemoValue: true },
      { key: 'TL_SUSP', label: 'Suspended but Operating', value: '₹10,000', isDemoValue: true },
      { key: 'HRD_UNAUTH', label: 'Unauthorised Hoarding', value: '₹10,000 + removal charge', isDemoValue: true },
      { key: 'MUT_TL_FEE', label: 'Mutation Fee / TL Fee Range', value: '₹500 / ₹1,000–₹5,000', isDemoValue: true },
    ],
  },
  {
    id: 'MD-REB-V1',
    category: 'REBATE_LATE_FEE',
    title: 'Early Rebate & Late Payment Fee Schedule',
    version: 1,
    effectiveFrom: '2026-04-01',
    status: 'APPROVED',
    proposedBy: 'Revenue Branch',
    approvedBy: 'K. N. Hazarika, IAS',
    approvedAt: '2026-03-25',
    changelog: 'Rebate 5% and late fee 1% per month on arrears.',
    rules: [
      { key: 'EARLY_REBATE', label: 'Early Payment Rebate', value: '5% on Annual Tax', isDemoValue: true },
      { key: 'LATE_FEE', label: 'Late Fee on Arrears', value: '1% per month', isDemoValue: true },
    ],
  },
  {
    id: 'MD-SLA-V1',
    category: 'SLA_RULES',
    title: 'Service Level Agreement (SLA) Timers',
    version: 1,
    effectiveFrom: '2026-04-01',
    status: 'APPROVED',
    proposedBy: 'IT Cell',
    approvedBy: 'K. N. Hazarika, IAS',
    approvedAt: '2026-03-25',
    changelog: 'Configurable SLA thresholds across core workflows.',
    rules: [
      { key: 'SLA_HOLDING', label: 'New Holding Number', value: '15 days (360h)', isDemoValue: true },
      { key: 'SLA_MUTATION', label: 'Mutation of Holding', value: '30 days (720h)', isDemoValue: true },
      { key: 'SLA_TL_GRV', label: 'Trade Licence / Grievance', value: '7 days (168h)', isDemoValue: true },
      { key: 'SLA_DOC', label: 'Document Verification', value: '3 days (72h)', isDemoValue: true },
    ],
  },
  {
    id: 'MD-PRK-V1',
    category: 'PARKING_CATEGORIES' as MasterDataVersion['category'],
    title: 'Parking Site Categories & Municipal User Fee Schedule',
    version: 1,
    effectiveFrom: '2026-04-01',
    status: 'APPROVED',
    proposedBy: 'Revenue Branch',
    approvedBy: 'K. N. Hazarika, IAS',
    approvedAt: '2026-03-25',
    changelog: 'Parking site category rates for commercial & municipal lots.',
    rules: [
      { key: 'PRK_2W', label: 'Two-Wheeler (Zone A / B)', value: '₹10 / ₹5 per slot', isDemoValue: true },
      { key: 'PRK_4W', label: 'Car / LMV (Zone A / B)', value: '₹30 / ₹20 per slot', isDemoValue: true },
      { key: 'PRK_COM', label: 'Commercial / Heavy Vehicle', value: '₹80 per slot', isDemoValue: true },
    ],
  },
];

export const INITIAL_KNOWLEDGE_BASE: KnowledgeItem[] = [
  {
    id: 'KB-001',
    title: 'SOP: ARV Property Tax Formula, GMC Act Sec. 150 & Human Approval Rule',
    department: 'Assessment & Revenue Branch',
    sourceRef: 'GMC Act 1971 (Sec. 150) · GMC/REV/SOP-2026/01',
    effectiveDate: '2026-04-01',
    expiryDate: '2027-03-31',
    version: 2,
    status: 'PUBLISHED',
    approvedBy: 'Gitika Choudhury (Data Steward)',
    content:
      'Per GMC Act 1971 Sec. 150 and gmcpropertytax.com assessment norms, ARV is computed in SRMS as Built-up Area × Monthly Rate (A ₹4, B ₹3, C ₹2) × 12 × Usage (Res 1.0, Com 2.0, Ind 1.5) × Construction (RCC 1.0, Semi-pucca 0.8, Kutcha 0.6) × Age (<10y 1.0, 10–25y 0.9, >25y 0.8). Annual tax is 12% of ARV plus ₹600 SWM charge (Demo values). Every assessment revision or GIS change task must be confirmed by an officer.',
    keywords: ['arv', 'tax', 'formula', 'road', 'usage', 'construction', 'age', 'human', 'gis', '150', 'gmcpropertytax'],
  },
  {
    id: 'KB-002',
    title: 'SOP: Mutation (Pang Xomprotibortan), Rollback & Effective-Dated History',
    department: 'Mutation Cell & Legal Cell',
    sourceRef: 'GMC/MUT/CIR-2026/04 · Pang Xomprotibortan',
    effectiveDate: '2026-04-01',
    expiryDate: '2027-03-31',
    version: 2,
    status: 'PUBLISHED',
    approvedBy: 'Gitika Choudhury (Data Steward)',
    content:
      'GMC Property Mutation (Pang Xomprotibortan) fee is ₹500 (Demo value). Circle Officer checks Dharitree (ILRMS) and IGR Assam. Disputed properties or ownership mismatches route to Legal Cell for hearing. Rolling back a file adds a new immutable audit entry and never deletes history. Approved mutations append an effective-dated ownership record without overwriting prior owners.',
    keywords: ['mutation', 'rollback', 'dharitree', 'igr', 'disputed', 'legal', 'ownership', 'history', 'pang', 'xomprotibortan'],
  },
  {
    id: 'KB-003',
    title: 'SOP: Trade Licence (gmconline.in), Hoardings (gmc-guwahati.com) & Penalties',
    department: 'Trade Licence & Hoarding Cell',
    sourceRef: 'GMC/TL/SOP-2026/07 · gmconline.in / gmc-guwahati.com',
    effectiveDate: '2026-04-01',
    expiryDate: '2027-03-31',
    version: 2,
    status: 'PUBLISHED',
    approvedBy: 'Gitika Choudhury (Data Steward)',
    content:
      'Trade Licences are issued on gmconline.in against a valid GMC Holding No; Hoardings are regulated via gmc-guwahati.com. Demo penalties: No trade licence ₹5,000; Expired ₹2,000 + ₹50/day; Suspended but operating ₹10,000; Unauthorised hoarding ₹10,000 + removal charge (20% p.a. interest on overdue renewals; ₹5,000 anti-defacement spot fine). Inspectors must record GPS, timestamp, watermarked photo, and officer confirmation before issuing e-signed notices.',
    keywords: ['trade', 'penalty', 'hoarding', 'expired', 'suspended', 'evidence', 'gps', 'photo', 'gmconline', 'gmc-guwahati'],
  },
  {
    id: 'KB-004',
    title: 'SOP: Payment Reconciliation & SLA Targets',
    department: 'Finance & Call Centre',
    sourceRef: 'GMC/FIN/MEMO-2026/02',
    effectiveDate: '2026-04-01',
    expiryDate: '2027-03-31',
    version: 1,
    status: 'PUBLISHED',
    approvedBy: 'Gitika Choudhury (Data Steward)',
    content:
      'KPI targets: ≥99% demand coverage of verified holdings, ≥99.5% auto-reconciliation within 1 working day, ≥90% grievances resolved within SLA (7 days), ≥99.9% availability, and 0 critical vulnerabilities past remediation SLA.',
    keywords: ['reconciliation', 'kpi', 'target', '99.5', '99%', 'grievance', 'sla', 'vulnerability'],
  },
  ...EXTENDED_KNOWLEDGE_ITEMS,
];

export const INITIAL_CALL_CENTRE: CallCentreTicket[] = [
  { id: 'CC-1041', channel: 'IVR / Phone', callerPhone: '+91 98640 11001', callerName: 'Aarav Mahanta', category: 'Holding Application', summary: 'Asked about FTN-HLD-2026-1001 verification SLA (15 days demo value).', status: 'Resolved', agentName: 'Priyanka Nath', createdAt: hoursAgo(6) },
  { id: 'CC-1042', channel: 'WhatsApp', callerPhone: '+91 94350 77812', callerName: 'Meera Agarwal', category: 'Trade Licence Renewal', summary: 'Requested payment link for TL-GMC-2026-1002.', status: 'Active', agentName: 'Priyanka Nath', createdAt: hoursAgo(2) },
];

export const INITIAL_DEMAND_BATCHES: DemandRollBatch[] = [
  {
    id: 'ROLL-FY2627-ALL',
    financialYear: 'FY 2026-27',
    zoneScope: 'All 4 Zones (12 Wards)',
    eligibleHoldings: 294,
    demandGeneratedCount: 292,
    totalTaxDemandLakhs: 118.4,
    swmMergedLakhs: 1.75,
    rebatesAppliedLakhs: 4.1,
    surchargeRatePct: 0,
    surchargeLakhs: 0,
    noticesDispatched: 292,
    status: 'Approved & Published',
    generatedAt: '2026-04-02 09:30 IST',
    generatedBy: 'Pradip Sarmah (Revenue Officer)',
    approvedBy: 'K. N. Hazarika, IAS',
  },
];

export const INITIAL_DEMAND_REVISIONS: DemandRevisionRequest[] = [
  {
    id: 'REV-2026-101',
    gmcPid: 'GMC-NRZ-W01-0001',
    ownerName: 'Aarav Mahanta',
    wardId: 'W-01',
    currentDue: 9240,
    adjustmentType: 'Rebate / Waiver',
    deltaAmount: -600,
    revisedDue: 8640,
    reason: 'Early self-assessment rebate reconciliation adjustment.',
    status: 'Pending Approval',
    requestedBy: 'Pradip Sarmah (Revenue Officer)',
    requestedAt: '2026-12-12 11:20 IST',
  },
];

export const INITIAL_AUDIT_LOGS: AuditLogEntry[] = [
  {
    id: 'AUD-1001',
    timestamp: hoursAgo(32),
    entityType: 'GIS_SURVEY',
    entityId: 'GIS-CHG-101',
    actorId: 'usr-gis',
    actorName: 'Dr. Kaushik Medhi',
    actorRole: 'GIS Officer',
    action: 'RAISE_CHANGE_TASK',
    beforeState: '1400 sq ft',
    afterState: '2250 sq ft (Pending Confirmation)',
    remarks: 'Drone ortho detected +850 sq ft extension; sent to Assessment Officer for human confirmation.',
  },
  {
    id: 'AUD-1002',
    timestamp: hoursAgo(18),
    entityType: 'PENALTY',
    entityId: 'PNL-GMC-2026-7701',
    actorId: 'usr-tl',
    actorName: 'Rituraj Das',
    actorRole: 'TL Inspector / Officer',
    action: 'ISSUE_PENALTY_NOTICE',
    beforeState: 'Expired (16 days)',
    afterState: 'Notice Issued ₹2,800',
    remarks: 'Matrix penalty confirmed with GPS + watermarked photo.',
    eSignRef: 'ESIGN-GMC-PNL7701',
  },
  {
    id: 'AUD-1003',
    timestamp: hoursAgo(8),
    entityType: 'PAYMENT',
    entityId: 'PAY-1001',
    actorId: 'usr-citizen',
    actorName: 'Chandan Baruah',
    actorRole: 'Citizen / Owner',
    action: 'PAYMENT_SUCCESS',
    beforeState: 'Due ₹7,512',
    afterState: 'Paid ₹7,512 (Auto-Reconciled)',
    remarks: 'QR receipt GMC-RCPT-2026-481201 issued via UPI.',
  },
];
