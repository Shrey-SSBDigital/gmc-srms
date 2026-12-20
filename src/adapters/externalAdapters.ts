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

export function parseMasterNumbersList(value: string | undefined): number[] {
  if (!value) return [];
  const matches = value.replace(/,/g, '').match(/\d+(?:\.\d+)?/g);
  return matches ? matches.map(Number).filter((n) => !Number.isNaN(n)) : [];
}

export function getMasterNumbers(masterData: MasterDataVersion[]) {
  const arv = masterData.find((m) => m.category === 'ARV_RATES' && m.status === 'APPROVED');
  const pnl = masterData.find((m) => m.category === 'PENALTY_MATRIX' && m.status === 'APPROVED');
  const reb = masterData.find((m) => m.category === 'REBATE_LATE_FEE' && m.status === 'APPROVED');

  const ruleVal = (m: MasterDataVersion | undefined, key: string) => m?.rules.find((r) => r.key === key)?.value;

  const roadNums = parseMasterNumbersList(ruleVal(arv, 'ROAD_RATES'));
  const roadANums = parseMasterNumbersList(ruleVal(arv, 'ROAD_A_RATE'));
  const usageNums = parseMasterNumbersList(ruleVal(arv, 'USAGE_FACTORS'));
  const constNums = parseMasterNumbersList(ruleVal(arv, 'CONST_FACTORS'));
  const ageNums = parseMasterNumbersList(ruleVal(arv, 'AGE_FACTORS'));
  const taxSwmNums = parseMasterNumbersList(ruleVal(arv, 'TAX_SWM'));

  const tlNoneNums = parseMasterNumbersList(ruleVal(pnl, 'TL_NONE'));
  const tlExpNums = parseMasterNumbersList(ruleVal(pnl, 'TL_EXP'));
  const tlSuspNums = parseMasterNumbersList(ruleVal(pnl, 'TL_SUSP'));
  const hrdUnauthNums = parseMasterNumbersList(ruleVal(pnl, 'HRD_UNAUTH'));
  const mutFeeNums = parseMasterNumbersList(ruleVal(pnl, 'MUT_TL_FEE'));

  const rebateNums = parseMasterNumbersList(ruleVal(reb, 'EARLY_REBATE'));
  const lateFeeNums = parseMasterNumbersList(ruleVal(reb, 'LATE_FEE'));

  return {
    roadRates: {
      A: roadANums[0] ?? roadNums[0] ?? 4,
      B: roadNums[1] ?? 3,
      C: roadNums[2] ?? 2,
    },
    usageFactors: {
      residential: usageNums[0] ?? 1.0,
      commercial: usageNums[1] ?? 2.0,
      industrial: usageNums[2] ?? 1.5,
    },
    constFactors: {
      RCC: constNums[0] ?? 1.0,
      'semi-pucca': constNums[1] ?? 0.8,
      kutcha: constNums[2] ?? 0.6,
    },
    ageFactors: {
      lt10: ageNums[0] ?? 1.0,
      y10to25: ageNums[1] ?? 0.9,
      gt25: ageNums[2] ?? 0.8,
    },
    taxPct: (taxSwmNums[0] ?? 12) / 100,
    swmCharge: taxSwmNums[1] ?? 600,
    tlNonePenalty: tlNoneNums[0] ?? 5000,
    tlExpiredBase: tlExpNums[0] ?? 2000,
    tlExpiredPerDay: tlExpNums[1] ?? 50,
    tlSuspendedPenalty: tlSuspNums[0] ?? 10000,
    hoardingUnauthPenalty: hrdUnauthNums[0] ?? 10000,
    mutationFee: mutFeeNums[0] ?? 500,
    earlyRebatePct: (rebateNums[0] ?? 5) / 100,
    lateFeePct: (lateFeeNums[0] ?? 1) / 100,
  };
}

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
  const nums = getMasterNumbers(arvMaster ? [arvMaster] : []);
  const ageFactor =
    params.buildingAgeYears < 10
      ? nums.ageFactors.lt10
      : params.buildingAgeYears <= 25
        ? nums.ageFactors.y10to25
        : nums.ageFactors.gt25;

  const monthlyRate = nums.roadRates[params.roadCategory];
  const usageFactor = nums.usageFactors[params.usageType];
  const constructionFactor = nums.constFactors[params.constructionType];

  const annualArv = Math.round(
    params.builtUpAreaSqFt * monthlyRate * 12 * usageFactor * constructionFactor * ageFactor
  );
  const annualTax = Math.round(annualArv * nums.taxPct);
  const swmCharge = nums.swmCharge;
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
