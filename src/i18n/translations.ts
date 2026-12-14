import { LanguageCode } from '../types/srms';

export const TRANSLATIONS: Record<
  LanguageCode,
  {
    appTitle: string;
    citizenPortalTitle: string;
    citizenPortalSub: string;
    payTaxBtn: string;
    checkDuesBtn: string;
    applyHoldingBtn: string;
    applyMutationBtn: string;
    raiseGrievanceBtn: string;
    downloadNoDues: string;
    totalDueLabel: string;
    annualTaxLabel: string;
    userChargeLabel: string;
    arrearsLabel: string;
    rebateLabel: string;
    demoValueTag: string;
    whatsappGreeting: string;
    docWalletTitle: string;
    otherServicesTitle: string;
    mobileSimTitle: string;
  }
> = {
  en: {
    appTitle: 'GMC-SRMS — Guwahati Municipal Corporation',
    citizenPortalTitle: 'Citizen Seva Portal & Mobile App',
    citizenPortalSub: 'Check property tax dues, pay online, track files, manage documents & access municipal services.',
    payTaxBtn: 'Pay Now & Get QR Receipt',
    checkDuesBtn: 'Search Property / Check Dues',
    applyHoldingBtn: 'Apply New Holding No',
    applyMutationBtn: 'Apply Ownership Mutation',
    raiseGrievanceBtn: 'Raise Grievance',
    downloadNoDues: 'No-Dues Certificate (QR)',
    totalDueLabel: 'Total Payable',
    annualTaxLabel: 'Annual Tax (12% ARV)',
    userChargeLabel: 'SWM User Charge',
    arrearsLabel: 'Arrears + Late Fee',
    rebateLabel: 'Early Rebate (5%)',
    demoValueTag: 'Demo value',
    whatsappGreeting:
      'Namaskar! Welcome to GMC WhatsApp Seva Bot. Type "DUE GMC-Z1-W01-0001", "STATUS FTN-...", or "RECEIPT".',
    docWalletTitle: 'Citizen Document Wallet',
    otherServicesTitle: 'Other Municipal Charges (Labelled Stubs)',
    mobileSimTitle: 'GMC Citizen Mobile App (Simulated)',
  },
  as: {
    appTitle: 'GMC-SRMS — গুৱাহাটী পৌৰ নিগম',
    citizenPortalTitle: 'নাগৰিক সেৱা পৰ্টেল আৰু মোবাইল এপ',
    citizenPortalSub: 'গৃহকৰ পৰীক্ষা কৰক, অনলাইনত পৰিশোধ কৰক, ফাইল ট্ৰেক কৰক আৰু প্ৰমাণপত্ৰ ডাউনলোড কৰক।',
    payTaxBtn: 'এতিয়াই পৰিশোধ কৰক (QR ৰচিদ)',
    checkDuesBtn: 'সম্পত্তি বিচাৰক / বকেয়া চাওক',
    applyHoldingBtn: 'নতুন হোল্ডিং নম্বৰৰ আবেদন',
    applyMutationBtn: 'নামজাৰি (মিউটেচন) আবেদন',
    raiseGrievanceBtn: 'অভিযোগ দাখিল কৰক',
    downloadNoDues: 'বকেয়া-বিহীন প্ৰমাণপত্ৰ (QR)',
    totalDueLabel: 'মুঠ পৰিশোধযোগ্য ধন',
    annualTaxLabel: 'বাৰ্ষিক কৰ (১২% ARV)',
    userChargeLabel: 'আবৰ্জনা মাচুল (SWM)',
    arrearsLabel: 'বকেয়া + পলম মাচুল',
    rebateLabel: 'আগবতীয়া ৰেহাই (৫%)',
    demoValueTag: 'ডেমো মান',
    whatsappGreeting:
      'নমস্কাৰ! GMC হোৱাটছএপ সেৱা বটলৈ স্বাগতম। "DUE GMC-Z1-W01-0001" বা "STATUS FTN-..." লিখক।',
    docWalletTitle: 'নাগৰিক নথিপত্ৰ ৱালেট',
    otherServicesTitle: 'অন্যান্য পৌৰ মাচুল (ডেমো ষ্টাব)',
    mobileSimTitle: 'GMC নাগৰিক মোবাইল এপ (চিমুলেচন)',
  },
  hi: {
    appTitle: 'GMC-SRMS — गुवाहाटी नगर निगम',
    citizenPortalTitle: 'नागरिक सेवा पोर्टल एवं मोबाइल ऐप',
    citizenPortalSub: 'संपत्ति कर जांचें, ऑनलाइन भुगतान करें, फाइल ट्रैक करें और डिजिटल प्रमाणपत्र डाउनलोड करें।',
    payTaxBtn: 'अभी भुगतान करें (QR रसीद)',
    checkDuesBtn: 'संपत्ति खोजें / बकाया देखें',
    applyHoldingBtn: 'नया होल्डिंग नंबर आवेदन',
    applyMutationBtn: 'म्यूटेशन (नामांतरण) आवेदन',
    raiseGrievanceBtn: 'शिकायत दर्ज करें',
    downloadNoDues: 'नो-ड्यूज प्रमाणपत्र (QR)',
    totalDueLabel: 'कुल देय राशि',
    annualTaxLabel: 'वार्षिक कर (12% ARV)',
    userChargeLabel: 'SWM उपयोगकर्ता शुल्क',
    arrearsLabel: 'बकाया + विलंब शुल्क',
    rebateLabel: 'शीघ्र भुगतान छूट (5%)',
    demoValueTag: 'डेमो मान',
    whatsappGreeting:
      'नमस्कार! GMC व्हाट्सऐप सेवा बॉट में आपका स्वागत है। "DUE GMC-Z1-W01-0001" या "STATUS FTN-..." लिखें।',
    docWalletTitle: 'नागरिक दस्तावेज़ वॉलेट',
    otherServicesTitle: 'अन्य नगर शुल्क (लेबल्ड स्टब)',
    mobileSimTitle: 'GMC नागरिक मोबाइल ऐप (सिमुलेशन)',
  },
};
