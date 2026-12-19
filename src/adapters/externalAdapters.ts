import { ExplainableRiskFactor, MasterDataVersion, Property, RevenueHead } from '../types/srms';

export interface NotificationDispatchResult {
  id: string;
  channel: 'WhatsApp' | 'SMS' | 'Email' | 'Push';
  recipient: string;
  template: string;
  status: 'Delivered (Mock)';
  timestamp: string;
}

export const PaymentGatewayAdapter = {
  initiatePayment(params: {
    amount: number;
    gateway: 'UPI' | 'Net Banking' | 'Card' | 'Field POS';
    gmcPid: string;
    head: RevenueHead;
    simulateOutcome?: 'Success' | 'Failed' | 'Pending';
  }) {
    const rand = Math.floor(100000 + Math.random() * 900000);
    const prefix =
      params.gateway === 'UPI'
        ? 'UPI'
        : params.gateway === 'Net Banking'
          ? 'NBK'
          : params.gateway === 'Card'
            ? 'CRD'
            : 'POS';
    const status = params.simulateOutcome ?? 'Success';
    return {
      gatewayRef: `${prefix}-GHY-${rand}`,
      receiptNo: `GMC-RCPT-2026-${rand}`,
      qrCode: `GMCQR|${params.gmcPid}|${params.head}|INR${params.amount}|${prefix}${rand}`,
      status,
      timestamp: new Date().toISOString(),
    };
  },
};

export const DharitreeIlrmsAdapter = {
  verifyOwnership(holdingNo: string, ownerName: string) {
    const isMismatch = ownerName.toLowerCase().includes('dispute') || holdingNo.endsWith('9');
    return {
      source: 'Dharitree (ILRMS Assam)',
      dagNo: `DAG-${Math.floor(100 + Math.random() * 899)}`,
      pattaNo: `PATTA-${Math.floor(10 + Math.random() * 89)}`,
      recordedOwner: isMismatch ? `${ownerName} (Heir Record Mismatch)` : ownerName,
      status: (isMismatch ? 'Mismatch' : 'Verified') as 'Verified' | 'Mismatch',
      checkedAt: new Date().toISOString(),
    };
  },
};

export const IgrAssamAdapter = {
  verifyDeed(deedRef: string) {
    const matched = !deedRef.toUpperCase().includes('UNVERIFIED');
    return {
      source: 'IGR Assam / Registration Dept',
      deedRef,
      subRegistrarOffice: 'Metro Registration Office (Mock)',
      registeredDate: '2026-02-14',
      matched,
      stampDutyPaid: matched,
    };
  },
};

export const GisParcelAdapter = {
  verifyCoordinates(wardId: string, address: string) {
    const wardNum = parseInt(wardId.replace(/\D/g, ''), 10) || 1;
    const baseLat = 26.135 + (wardNum % 6) * 0.011;
    const baseLng = 91.685 + (wardNum % 5) * 0.014;
    return {
      source: 'GMC GIS Cell Spatial Engine',
      parcelId: `GIS-W${String(wardNum).padStart(2, '0')}-${Math.floor(1000 + Math.random() * 8999)}`,
      lat: Number(baseLat.toFixed(5)),
      lng: Number(baseLng.toFixed(5)),
      roadBufferMatched: true,
      addressChecked: address,
    };
  },
};

export const ESignAdapter = {
  signDocument(officerName: string, roleLabel: string, docRef: string) {
    const hash = Math.random().toString(36).substring(2, 10).toUpperCase();
    return {
      eSignRef: `ESIGN-GMC-${hash}`,
      signer: `${officerName} (${roleLabel})`,
      docRef,
      signedAt: new Date().toISOString(),
      provider: 'Mock e-Sign CA',
    };
  },
};

export const NotificationAdapter = {
  dispatch(
    channels: ('WhatsApp' | 'SMS' | 'Email' | 'Push')[],
    recipient: string,
    template: string
  ): NotificationDispatchResult[] {
    return channels.map((ch) => ({
      id: `NTF-${Math.random().toString(36).substring(2, 8).toUpperCase()}`,
      channel: ch,
      recipient,
      template,
      status: 'Delivered (Mock)',
      timestamp: new Date().toISOString(),
    }));
  },
};

/**
 * Exact Demo Formula per Working Assumptions:
 * ARV = builtUpArea * monthlyRate * 12 * usageFactor * constructionFactor * ageFactor
 * Road Category monthly rate: A = 4, B = 3, C = 2
 * Usage factor: residential = 1.0, commercial = 2.0, industrial = 1.5
 * Construction factor: RCC = 1.0, semi-pucca = 0.8, kutcha = 0.6
 * Age factor: <10 yrs = 1.0, 10-25 yrs = 0.9, >25 yrs = 0.8
 * Annual tax = 12% of ARV; SWM user charge = 600 / year
 */
export function calculateArvAndTax(
  params: {
    builtUpAreaSqFt: number;
    usageType: Property['usageType'];
    constructionType: Property['constructionType'];
    roadCategory: Property['roadCategory'];
    buildingAgeYears: number;
  },
  arvMaster?: MasterDataVersion
) {
  const rateMap: Record<Property['roadCategory'], number> = { A: 4, B: 3, C: 2 };
  const usageMap: Record<Property['usageType'], number> = {
    residential: 1.0,
    commercial: 2.0,
    industrial: 1.5,
  };
  const constMap: Record<Property['constructionType'], number> = {
    RCC: 1.0,
    'semi-pucca': 0.8,
    kutcha: 0.6,
  };
  const ageFactor = params.buildingAgeYears < 10 ? 1.0 : params.buildingAgeYears <= 25 ? 0.9 : 0.8;
  const roadARule = arvMaster?.rules.find((r) => r.key === 'ROAD_A_RATE');
  const parsedRoadA = roadARule ? parseFloat(roadARule.value.replace(/[^0-9.]/g, '')) : NaN;
  const effectiveRateMap: Record<Property['roadCategory'], number> = {
    ...rateMap,
    A: !Number.isNaN(parsedRoadA) && parsedRoadA > 0 ? parsedRoadA : rateMap.A,
  };
  const monthlyRate = effectiveRateMap[params.roadCategory];
  const usageFactor = usageMap[params.usageType];
  const constructionFactor = constMap[params.constructionType];
  const versionBump = !roadARule && arvMaster ? 1 + (arvMaster.version - 1) * 0.05 : 1;

  const annualArv = Math.round(
    params.builtUpAreaSqFt * monthlyRate * 12 * usageFactor * constructionFactor * ageFactor * versionBump
  );
  const annualTax = Math.round(annualArv * 0.12);
  const swmCharge = 600;
  return {
    annualArv,
    annualTax,
    swmCharge,
    breakdown: {
      monthlyRate,
      usageFactor,
      constructionFactor,
      ageFactor,
    },
  };
}

export function computeExplainableRiskScore(arrears: number, ageingDays: number, usageType: Property['usageType']) {
  const factors: ExplainableRiskFactor[] = [];
  const arrearPts = Math.min(45, Math.round(arrears / 800));
  factors.push({
    factor: 'Outstanding Arrears Magnitude',
    points: arrearPts,
    detail: `₹${arrears.toLocaleString('en-IN')} overdue`,
  });
  const agePts = ageingDays > 365 ? 35 : ageingDays > 180 ? 25 : 12;
  factors.push({
    factor: 'Arrears Ageing Bucket',
    points: agePts,
    detail: `${ageingDays} days past due`,
  });
  const usagePts = usageType === 'commercial' ? 15 : usageType === 'industrial' ? 12 : 6;
  factors.push({
    factor: 'Property Usage Category',
    points: usagePts,
    detail: `${usageType} assessment tier`,
  });
  const total = Math.min(99, arrearPts + agePts + usagePts);
  return { total, factors };
}

export function maskPhone(phone: string, canViewPii: boolean): string {
  if (canViewPii) return phone;
  return phone.replace(/(\+91\s?\d{2})\d{4}(\d{4})/, '$1****$2');
}

export function maskEmail(email: string, canViewPii: boolean): string {
  if (canViewPii) return email;
  const [user, domain] = email.split('@');
  if (!domain) return '***';
  return `${user.slice(0, 2)}***@${domain}`;
}
