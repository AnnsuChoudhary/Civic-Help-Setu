/**
 * @file niramayaGuideData.js
 * @description Structured, jurisdiction-aware data for the National Trust Niramaya
 * Health Insurance Enrolment and Claims Guide (#3702).
 *
 * Truthfulness & provenance rules:
 * - Every factual rule carries issuingAuthority, officialSourceUrl, publicationDate
 *   (or null if unprinted), effectiveDate (or null), jurisdiction, lastVerifiedAt, and status.
 * - Policy-year-sensitive rules are explicitly flagged via policyYearFlag.
 * - Never invent state-level co-contributions, local contacts, deadlines, or promise reimbursement.
 */

export const NIRAMAYA_STATUSES = Object.freeze([
  'active',
  'expired',
  'paused',
  'unavailable',
  'awaiting_verification',
]);

export const STALE_SOURCE_MAX_AGE_DAYS = 180;

export const NON_GUARANTEE_DISCLAIMER =
  'Informational guidance only. Civic Help Setu does not enrol beneficiaries, process insurance claims, or promise reimbursement. Final eligibility, claim admissibility, and reimbursement amounts are decided solely by The National Trust, the designated insurer, and the appointed TPA.';

const nationalJurisdiction = () => ({
  level: 'national',
  states: [],
  districts: [],
  localBody: null,
});

const stateJurisdiction = (stateName) => ({
  level: 'state',
  states: [stateName],
  districts: [],
  localBody: null,
});

export const NIRAMAYA_ELIGIBLE_CATEGORIES = Object.freeze([
  {
    id: 'autism',
    label: 'Autism Spectrum Disorder',
    statutoryTerm: 'Autism',
    eligible: true,
    plainLanguage:
      'Covered under Section 2(a) of the National Trust Act, 1999 with a valid UDID card or Disability Certificate.',
    translations: {
      hi: { label: 'ऑटिज़्म स्पेक्ट्रम डिसऑर्डर (ऑटिज़्म)' },
      bn: { label: 'অটিজম স্পেকট্রাম ডিসঅর্ডার (অটিজম)' },
      ta: { label: 'ஆட்டிசம் ஸ்பெக்ட்ரம் குறைபாடு (ஆட்டிசம்)' },
    },
  },
  {
    id: 'cerebral_palsy',
    label: 'Cerebral Palsy',
    statutoryTerm: 'Cerebral Palsy',
    eligible: true,
    plainLanguage:
      'Covered under Section 2(c) of the National Trust Act, 1999 with a valid UDID card or Disability Certificate.',
    translations: {
      hi: { label: 'सेरेब्रल पाल्सी (प्रमस्तिष्क पक्षाघात)' },
      bn: { label: 'সেরিব্রাল পালসি' },
      ta: { label: 'பெருமூளை வாதம் (செரிப்ரல் பால்சி)' },
    },
  },
  {
    id: 'intellectual_disability',
    label: 'Intellectual Disability',
    statutoryTerm: 'Mental Retardation (as termed in the 1999 Act)',
    eligible: true,
    plainLanguage:
      'Covered under Section 2(g) of the National Trust Act, 1999 (updated in common usage to Intellectual Disability).',
    translations: {
      hi: { label: 'बौद्धिक दिव्यांगता (इंटेलेक्चुअल डिसेबिलिटी)' },
      bn: { label: 'বুদ্ধিবৃত্তিক প্রতিবন্ধকতা' },
      ta: { label: 'அறிவுசார் குறைபாடு' },
    },
  },
  {
    id: 'multiple_disabilities',
    label: 'Multiple Disabilities (National Trust Act)',
    statutoryTerm: 'Multiple Disabilities',
    eligible: true,
    plainLanguage:
      'Covered under Section 2(h) of the National Trust Act, 1999 when combining covered developmental/intellectual conditions.',
    translations: {
      hi: { label: 'बहु-दिव्यांगता (मल्टीपल डिसेबिलिटीज़)' },
      bn: { label: 'বহু-প্রতিবন্ধকতা (মাল্টিপল ডিজঅ্যাবিলিটিজ)' },
      ta: { label: 'பலவகை குறைபாடுகள்' },
    },
  },
  {
    id: 'other_rpwd',
    label: 'Other RPwD Act 2016 Disabilities (Not under National Trust)',
    statutoryTerm: 'Outside National Trust Act, 1999',
    eligible: false,
    plainLanguage:
      'Disabilities outside the 4 National Trust categories (such as isolated locomotor, visual, or hearing impairment without multiple-disability coverage) are not eligible for Niramaya. Check Ayushman Bharat PM-JAY or State disability health schemes instead.',
    translations: {
      hi: { label: 'अन्य आरपीडब्ल्यूडी अधिनियम 2016 दिव्यांगताएं (नेशनल ट्रस्ट के अंतर्गत नहीं)' },
    },
  },
]);

export const NIRAMAYA_SCHEME_RULES = Object.freeze([
  {
    id: 'niramaya-eligibility-categories',
    category: 'eligibility',
    title: 'Eligible Disability Categories & UDID Requirement',
    summary:
      'Open to persons with Autism, Cerebral Palsy, Intellectual Disability (Mental Retardation), or Multiple Disabilities under the National Trust Act, 1999, with a valid Disability Certificate and UDID card or UDID enrolment number. No age limit and no pre-insurance medical test.',
    plainLanguage:
      'Anyone of any age with one of the 4 National Trust disabilities and a valid UDID / Disability Certificate can apply—no medical test is needed before joining.',
    status: 'active',
    issuingAuthority: 'The National Trust, Ministry of Social Justice & Empowerment, Government of India',
    officialSourceUrl: 'https://thenationaltrust.gov.in/content/scheme/niramaya.php',
    publicationDate: null,
    effectiveDate: null,
    jurisdiction: nationalJurisdiction(),
    lastVerifiedAt: '2026-12-19',
    policyYearFlag: {
      isPolicyYearSensitive: true,
      policyYearNote:
        'UDID card and UDID portal data-sharing consent are strictly enforced in current enrolment and renewal cycles.',
    },
    translations: {
      hi: {
        title: 'पात्र दिव्यांगता श्रेणियाँ और यूडीआईडी आवश्यकता',
        plainLanguage:
          'नेशनल ट्रस्ट की 4 दिव्यांगताओं में से किसी एक और वैध यूडीआईडी / दिव्यांगता प्रमाणपत्र वाले किसी भी उम्र के व्यक्ति आवेदन कर सकते हैं—शामिल होने से पहले कोई मेडिकल टेस्ट नहीं होता।',
      },
      bn: {
        title: 'যোগ্য প্রতিবন্ধকতার ধরন ও ইউডিআইডি শর্ত',
        plainLanguage:
          'ন্যাশনাল ট্রাস্টের ৪টি প্রতিবন্ধকতার যেকোনো একটি ও বৈধ ইউডিআইডি / প্রতিবন্ধী শংসাপত্র থাকলে যেকোনো বয়সের ব্যক্তি আবেদন করতে পারেন—পূর্ব-মেডিকেল পরীক্ষা লাগে না।',
      },
      ta: {
        title: 'தகுதியான குறைபாடு வகைகள் மற்றும் UDID தேவை',
        plainLanguage:
          'தேசிய அறக்கட்டளையின் 4 குறைபாடுகளில் ஒன்றும் செல்லுபடியாகும் UDID / மாற்றுத்திறனாளி சான்றிதழும் உள்ள எந்த வயதினரும் விண்ணப்பிக்கலாம்—முன் மருத்துவப் பரிசோதனை தேவையில்லை.',
      },
    },
  },
  {
    id: 'niramaya-enrolment-route',
    category: 'enrolment',
    title: 'Enrolment Route (Online Portal & Registered Organisations)',
    summary:
      'Applications are submitted online via the National Trust portal (thenationaltrust.gov.in) or through a National Trust Registered Organisation (RO) / Local Level Committee (LLC), using UDID validation and the beneficiary bank account.',
    plainLanguage:
      'You can enrol online at thenationaltrust.gov.in (after enabling UDID data-sharing consent) or get help from an authorised Registered Organisation (RO) or district Local Level Committee.',
    status: 'active',
    issuingAuthority: 'The National Trust, Ministry of Social Justice & Empowerment, Government of India',
    officialSourceUrl: 'https://thenationaltrust.gov.in/content/scheme/niramaya.php',
    publicationDate: null,
    effectiveDate: null,
    jurisdiction: nationalJurisdiction(),
    lastVerifiedAt: '2026-12-19',
    policyYearFlag: {
      isPolicyYearSensitive: true,
      policyYearNote:
        'Enrolment windows and UDID API consent checks are updated per policy year on the National Trust portal.',
    },
    translations: {
      hi: {
        title: 'नामांकन प्रक्रिया (ऑनलाइन पोर्टल और पंजीकृत संस्थाएं)',
        plainLanguage:
          'आप thenationaltrust.gov.in पर (यूडीआईडी डेटा-शेयरिंग सहमति देने के बाद) ऑनलाइन नामांकन कर सकते हैं या पंजीकृत संस्था (RO) / जिला स्थानीय स्तर समिति से मदद ले सकते हैं।',
      },
    },
  },
  {
    id: 'niramaya-premium-contribution',
    category: 'premium',
    title: 'Annual Premium / Contribution (BPL vs. APL)',
    summary:
      'Flat annual beneficiary contribution: ₹250 per year for Below Poverty Line (BPL) families and ₹500 per year for Above Poverty Line (APL) families, across all age bands.',
    plainLanguage:
      'The standard annual fee is ₹250 for BPL families and ₹500 for APL families, regardless of age. Always confirm the active fee schedule on the portal before paying.',
    status: 'active',
    issuingAuthority: 'The National Trust, Ministry of Social Justice & Empowerment, Government of India',
    officialSourceUrl: 'https://thenationaltrust.gov.in/content/scheme/niramaya.php',
    publicationDate: null,
    effectiveDate: null,
    jurisdiction: nationalJurisdiction(),
    lastVerifiedAt: '2026-12-19',
    policyYearFlag: {
      isPolicyYearSensitive: true,
      policyYearNote:
        'Policy-year fee circulars or state-level fee subsidies (if any) must be checked at renewal time; never pay unverified third-party fees.',
    },
    translations: {
      hi: {
        title: 'वार्षिक प्रीमियम / योगदान (BPL बनाम APL)',
        plainLanguage:
          'मानक वार्षिक शुल्क बीपीएल परिवारों के लिए ₹250 और एपीएल परिवारों के लिए ₹500 है (सभी आयु वर्गों के लिए समान)। भुगतान से पहले पोर्टल पर सक्रिय शुल्क अवश्य जांचें।',
      },
    },
  },
  {
    id: 'niramaya-coverage-limits',
    category: 'coverage',
    title: 'Annual Coverage Ceiling & Reimbursement Structure (Up to ₹1,00,000)',
    summary:
      'Provides health insurance cover up to ₹1,00,000 per year strictly on a reimbursement basis, split into sub-limits: Hospitalization & Surgeries (up to ₹55,000 overall), OPD including medicines/diagnostics/preventive dental (up to ₹19,000 overall), Ongoing Therapies (up to ₹20,000), and Alternative Medicine/Transportation within guidelines.',
    plainLanguage:
      'Total cover is up to ₹1 lakh per policy year as reimbursement (you pay first and claim back with original bills). Each category—hospitalization, OPD, dental, and therapies—has its own sub-limit.',
    status: 'active',
    issuingAuthority: 'The National Trust, Ministry of Social Justice & Empowerment, Government of India',
    officialSourceUrl: 'https://thenationaltrust.gov.in/content/scheme/niramaya.php',
    publicationDate: null,
    effectiveDate: null,
    jurisdiction: nationalJurisdiction(),
    lastVerifiedAt: '2026-12-19',
    policyYearFlag: {
      isPolicyYearSensitive: true,
      policyYearNote:
        'Sub-limit breakdowns (e.g., corrective surgery vs. therapy caps) can be revised by National Trust policy-year circulars.',
    },
    translations: {
      hi: {
        title: 'वार्षिक कवरेज सीमा और प्रतिपूर्ति संरचना (₹1,00,000 तक)',
        plainLanguage:
          'कुल कवरेज प्रति पॉलिसी वर्ष ₹1 लाख तक प्रतिपूर्ति (reimbursement) के रूप में है—अर्थात पहले भुगतान करें और फिर मूल बिलों के साथ क्लेम करें। अस्पताल, ओपीडी, दंत चिकित्सा और थेरेपी की अलग-अलग उप-सीमाएं हैं।',
      },
    },
  },
  {
    id: 'niramaya-exclusions-preexisting',
    category: 'exclusions',
    title: 'Pre-Existing Conditions & Scheme Exclusions',
    summary:
      'Pre-existing conditions are NOT excluded and are covered from day one. Claims outside approved National Trust benefit heads, unapproved/unrecognized medical streams, expenses above sub-limits, or claims lacking original prescriptions, bills, and diagnostic films are not admissible.',
    plainLanguage:
      'Existing conditions are covered from day one. However, claims can be rejected if bills/prescriptions are not original, treatments are outside recognized streams, or costs exceed category sub-limits.',
    status: 'active',
    issuingAuthority: 'The National Trust, Ministry of Social Justice & Empowerment, Government of India',
    officialSourceUrl: 'https://thenationaltrust.gov.in/content/scheme/niramaya.php',
    publicationDate: null,
    effectiveDate: null,
    jurisdiction: nationalJurisdiction(),
    lastVerifiedAt: '2026-12-19',
    policyYearFlag: {
      isPolicyYearSensitive: false,
      policyYearNote:
        'Core rule: pre-existing conditions are covered, while itemized admissibility follows the active policy-year benefit chart.',
    },
    translations: {
      hi: {
        title: 'पूर्व-मौजूदा स्थितियाँ और योजना के अपवाद',
        plainLanguage:
          'पहले से मौजूद स्वास्थ्य स्थितियाँ पहले दिन से कवर होती हैं। लेकिन मूल बिल/पर्चे न होने, अमान्य उपचार प्रणाली, या उप-सीमा से अधिक खर्च होने पर क्लेम अस्वीकार हो सकता है।',
      },
    },
  },
  {
    id: 'niramaya-tpa-process',
    category: 'tpa_process',
    title: 'TPA Claim Submission & Empanelled Service Process',
    summary:
      'Reimbursement claims are processed through the appointed insurer (The Oriental Insurance Company Ltd.) and TPA (Medi Assist Insurance TPA Pvt. Ltd.) via mediassisttpa.in or physical post to Medi Assist (1st Floor, Block D, Noida Sector 3, UP - 201301). Standard submission window is within 30 days of treatment/discharge. Helpline: 1800 572 9792 / 040-68213648, Email: niramaya@mediassist.in.',
    plainLanguage:
      'Niramaya is reimbursement-based (not a cashless card at private counters). Submit Claim Form Part A and original bills online at mediassisttpa.in or by post within 30 days; payouts go to the PwD bank account.',
    status: 'active',
    issuingAuthority: 'The National Trust & Medi Assist Insurance TPA Pvt. Ltd.',
    officialSourceUrl: 'https://thenationaltrust.gov.in/content/scheme/niramaya.php',
    publicationDate: null,
    effectiveDate: null,
    jurisdiction: nationalJurisdiction(),
    lastVerifiedAt: '2026-12-19',
    policyYearFlag: {
      isPolicyYearSensitive: true,
      policyYearNote:
        'Policy-year alert: Appointed insurance company, TPA partner, helpline numbers, and mailing address are subject to annual/tender renewal by The National Trust. Always verify the active TPA on thenationaltrust.gov.in before mailing original documents.',
    },
    translations: {
      hi: {
        title: 'टीपीए क्लेम सबमिशन और सेवा प्रक्रिया',
        plainLanguage:
          'निरामया प्रतिपूर्ति-आधारित है (कैशलेस नहीं)। उपचार/डिस्चार्ज के 30 दिनों के भीतर mediassisttpa.in पर ऑनलाइन या डाक द्वारा क्लेम फॉर्म पार्ट-ए और मूल बिल जमा करें।',
      },
    },
  },
  {
    id: 'niramaya-annual-renewal',
    category: 'renewal',
    title: 'Annual Renewal & UDID Data-Sharing Consent',
    summary:
      'Niramaya coverage must be renewed annually on thenationaltrust.gov.in (Existing Beneficiary Renewal) or via an authorised Registered Organisation. Beneficiaries must grant UDID data-sharing consent on the UDID portal prior to renewal.',
    plainLanguage:
      'Renew every year to avoid coverage gaps. First enable UDID data-sharing consent on the UDID portal, then renew with your Beneficiary/Application ID and download the updated E-Card.',
    status: 'active',
    issuingAuthority: 'The National Trust, Ministry of Social Justice & Empowerment, Government of India',
    officialSourceUrl: 'https://thenationaltrust.gov.in/content/scheme/niramaya.php',
    publicationDate: null,
    effectiveDate: null,
    jurisdiction: nationalJurisdiction(),
    lastVerifiedAt: '2026-12-19',
    policyYearFlag: {
      isPolicyYearSensitive: true,
      policyYearNote:
        'Policy-year renewal cutoffs and grace-period rules (if any) are announced each policy year on thenationaltrust.gov.in.',
    },
    translations: {
      hi: {
        title: 'वार्षिक नवीनीकरण और यूडीआईडी डेटा-शेयरिंग सहमति',
        plainLanguage:
          'कवरेज जारी रखने के लिए हर वर्ष नवीनीकरण करें। पहले यूडीआईडी पोर्टल पर डेटा-शेयरिंग सहमति दें, फिर लाभार्थी आईडी से नवीनीकरण कर नया ई-कार्ड डाउनलोड करें।',
      },
    },
  },
  {
    id: 'niramaya-policy-year-alt-transport',
    category: 'policy_year_changes',
    title: 'Policy-Year Circular Check: Alternative Medicine, Transport & New-Year Changes',
    summary:
      'Exact sub-limits for alternative medicine, transportation allowances, and any current-year TPA portal workflow updates are governed by the active policy-year National Trust circular and require checking the live portal notice.',
    plainLanguage:
      'Before claiming transportation or alternative medicine, or relying on last year’s sub-limits, verify the current policy-year circular on thenationaltrust.gov.in.',
    status: 'awaiting_verification',
    issuingAuthority: 'The National Trust, Ministry of Social Justice & Empowerment, Government of India',
    officialSourceUrl: 'https://thenationaltrust.gov.in/content/scheme/niramaya.php',
    publicationDate: null,
    effectiveDate: null,
    jurisdiction: nationalJurisdiction(),
    lastVerifiedAt: '2026-12-19',
    policyYearFlag: {
      isPolicyYearSensitive: true,
      policyYearNote:
        'Awaiting verification of current policy-year circular for exact alternative medicine and transport sub-limit caps.',
    },
  },
]);

export const NIRAMAYA_COVERAGE_SCHEDULE = Object.freeze([
  {
    id: 'hospitalization-surgeries',
    head: 'Hospitalization & Surgeries (Overall Sub-Limit)',
    maxLimit: 'Up to ₹55,000',
    details:
      'Includes corrective surgeries for existing/congenital disabilities (up to ₹15,000 within a ₹40,000 surgery sub-limit) and non-surgical hospitalization expenses (up to ₹15,000).',
    policyYearNote: 'Subject to active National Trust benefit chart.',
  },
  {
    id: 'opd-medicines-diagnostics',
    head: 'OPD: Medicines, Pathology, Diagnostics & Check-ups',
    maxLimit: 'Up to ₹15,000 (within ₹19,000 OPD cap)',
    details:
      'Outpatient consultations, prescribed medicines, pathology/diagnostic tests, and regular health check-ups for non-ailing beneficiaries.',
    policyYearNote: 'Original prescriptions and itemized cash memos required.',
  },
  {
    id: 'preventive-dentistry',
    head: 'Preventive Dentistry (within ₹19,000 OPD cap)',
    maxLimit: 'Up to ₹4,000',
    details: 'Preventive dental check-ups and eligible dental care under OPD limits.',
    policyYearNote: 'Verify dental procedure admissibility with TPA before high-cost work.',
  },
  {
    id: 'ongoing-therapies',
    head: 'Ongoing Therapies (Physio, Speech, Occupational, Behavioural)',
    maxLimit: 'Up to ₹20,000',
    details:
      'Therapies to reduce the impact of disability and related complications. Requires a registered medical practitioner’s prescription at least once every 6 months specifying therapy type and duration.',
    policyYearNote: '6-month prescription renewal rule is strictly checked during claim review.',
  },
  {
    id: 'alternative-transport',
    head: 'Alternative Medicine & Transportation',
    maxLimit: 'As per active policy-year circular',
    details:
      'Covered within overall National Trust guidelines; exact sub-limit caps should be confirmed from the current policy-year circular before filing.',
    policyYearNote: 'Awaiting policy-year circular confirmation for exact rupee cap.',
  },
]);

export const NIRAMAYA_CLAIM_CHECKLIST_ITEMS = Object.freeze([
  {
    id: 'claim_form_part_a',
    step: 'Fill & sign Claim Form (Part A) and practitioner section',
    detail: 'Download current Claim Form Part A from Medi Assist TPA or National Trust portal.',
    required: true,
  },
  {
    id: 'niramaya_ecard',
    step: 'Attach active Niramaya E-Card / Beneficiary ID',
    detail: 'Confirm policy dates cover the date of treatment or hospitalization.',
    required: true,
  },
  {
    id: 'udid_certificate',
    step: 'Attach UDID Card or valid Disability Certificate',
    detail: 'Keep UDID data-sharing consent enabled on the UDID portal.',
    required: true,
  },
  {
    id: 'original_prescriptions',
    step: 'Attach original doctor prescriptions (6-month rule for therapies)',
    detail:
      'For ongoing therapies, attach a doctor prescription dated within the last 6 months stating therapy type and duration.',
    required: true,
  },
  {
    id: 'original_bills_receipts',
    step: 'Attach original itemized bills, pharmacy cash memos & paid receipts',
    detail: 'Ensure receipts are countersigned by the hospital/clinic; avoid submitting photocopies of bills.',
    required: true,
  },
  {
    id: 'diagnostic_reports_films',
    step: 'Attach original diagnostic reports and imaging films',
    detail: 'Include X-ray, MRI, CT, or ultrasound films/reports where diagnostics are claimed.',
    required: false,
  },
  {
    id: 'discharge_summary',
    step: 'Attach original Hospital Discharge Summary (if hospitalized)',
    detail: 'Required for inpatient hospitalization or surgical claims.',
    required: false,
  },
  {
    id: 'bank_proof_pwd',
    step: 'Attach cancelled cheque / passbook copy of PwD bank account',
    detail: 'Reimbursement is remitted directly to the beneficiary’s (PwD) registered bank account.',
    required: true,
  },
  {
    id: 'submission_timeline',
    step: 'Submit within 30 days of treatment/discharge (keep courier & scan copies)',
    detail: 'Keep photocopies/PDF scans of every original document before posting or uploading.',
    required: true,
  },
]);

/**
 * Jurisdiction-aware facilitation, TPA, and State/UT LLC/RO verification records.
 * Unverified state-specific RO directories or state fee top-ups are transparently
 * marked `awaiting_verification` rather than invented.
 */
export const NIRAMAYA_SUPPORT_RECORDS = Object.freeze([
  {
    id: 'national-tpa-medi-assist',
    title: 'National Trust Niramaya TPA Desk — Medi Assist Insurance TPA Pvt. Ltd.',
    recordType: 'tpa_claims_desk',
    status: 'active',
    jurisdiction: nationalJurisdiction(),
    issuingAuthority: 'The National Trust & Medi Assist Insurance TPA Pvt. Ltd.',
    officialSourceUrl: 'https://thenationaltrust.gov.in/content/scheme/niramaya.php',
    portalUrl: 'https://www.mediassisttpa.in/',
    publicationDate: null,
    effectiveDate: null,
    lastVerifiedAt: '2026-12-19',
    contactSummary:
      'Toll-Free: 1800 572 9792 | Helpline: 040-68213648 / 040-68178569 | Email: niramaya@mediassist.in | Post: 1st Floor, Block D, Noida Sector 3, UP - 201301',
    plainLanguage:
      'Central claims desk for all States/UTs. File online at mediassisttpa.in or mail original bills to Noida Sector 3. Verify active TPA details on thenationaltrust.gov.in before mailing.',
  },
  {
    id: 'national-trust-enrolment-portal',
    title: 'The National Trust — Official Niramaya Enrolment & Renewal Portal',
    recordType: 'enrolment_portal',
    status: 'active',
    jurisdiction: nationalJurisdiction(),
    issuingAuthority: 'The National Trust, Ministry of Social Justice & Empowerment',
    officialSourceUrl: 'https://thenationaltrust.gov.in/content/scheme/niramaya.php',
    portalUrl: 'https://thenationaltrust.gov.in/',
    publicationDate: null,
    effectiveDate: null,
    lastVerifiedAt: '2026-12-19',
    contactSummary: 'Online portal: thenationaltrust.gov.in (requires UDID portal consent)',
    plainLanguage:
      'Primary national portal for new enrolment, annual renewal, fee payment (₹250 BPL / ₹500 APL), and downloading your Niramaya E-Card.',
  },
  {
    id: 'state-delhi-llc-ro-facilitation',
    title: 'Delhi — Local Level Committee (LLC) & Registered Organisation Facilitation',
    recordType: 'state_facilitation',
    status: 'awaiting_verification',
    jurisdiction: stateJurisdiction('Delhi'),
    issuingAuthority: 'The National Trust / Department of Social Welfare, GNCTD',
    officialSourceUrl: 'https://thenationaltrust.gov.in/',
    portalUrl: 'https://socialwelfare.delhi.gov.in/',
    publicationDate: null,
    effectiveDate: null,
    lastVerifiedAt: '2026-12-19',
    contactSummary:
      'District LLC / Registered Organisation list must be checked on thenationaltrust.gov.in for current active NGOs.',
    plainLanguage:
      'Offline enrolment help in Delhi is routed through National Trust Registered Organisations and District LLCs. Check the live RO list on the National Trust portal.',
  },
  {
    id: 'state-kerala-niramaya-facilitation',
    title: 'Kerala — State Social Justice / National Trust RO Facilitation',
    recordType: 'state_facilitation',
    status: 'awaiting_verification',
    jurisdiction: stateJurisdiction('Kerala'),
    issuingAuthority: 'The National Trust / Social Justice Department, Government of Kerala',
    officialSourceUrl: 'https://thenationaltrust.gov.in/',
    portalUrl: 'https://sjd.kerala.gov.in/',
    publicationDate: null,
    effectiveDate: null,
    lastVerifiedAt: '2026-12-19',
    contactSummary:
      'Active ROs and any state-sponsored premium assistance must be confirmed from SJD Kerala / National Trust portal.',
    plainLanguage:
      'Check the National Trust Registered Organisation directory and Kerala Social Justice Department notices for local enrolment camps or fee support.',
  },
  {
    id: 'state-tamil-nadu-niramaya-facilitation',
    title: 'Tamil Nadu — Differently Abled Welfare & National Trust RO Facilitation',
    recordType: 'state_facilitation',
    status: 'awaiting_verification',
    jurisdiction: stateJurisdiction('Tamil Nadu'),
    issuingAuthority: 'The National Trust / Welfare of Differently Abled Persons Dept, Tamil Nadu',
    officialSourceUrl: 'https://thenationaltrust.gov.in/',
    portalUrl: 'https://scd.tn.gov.in/',
    publicationDate: null,
    effectiveDate: null,
    lastVerifiedAt: '2026-12-19',
    contactSummary:
      'Verify district ROs and District Differently Abled Welfare Office facilitation on official portals.',
    plainLanguage:
      'Tamil Nadu residents can enrol online at thenationaltrust.gov.in or check active Registered Organisations via the National Trust portal.',
  },
  {
    id: 'state-maharashtra-niramaya-facilitation',
    title: 'Maharashtra — Social Justice & Special Assistance / National Trust RO Facilitation',
    recordType: 'state_facilitation',
    status: 'awaiting_verification',
    jurisdiction: stateJurisdiction('Maharashtra'),
    issuingAuthority: 'The National Trust / Commissionerate for Persons with Disabilities, Maharashtra',
    officialSourceUrl: 'https://thenationaltrust.gov.in/',
    portalUrl: 'https://sjsa.maharashtra.gov.in/',
    publicationDate: null,
    effectiveDate: null,
    lastVerifiedAt: '2026-12-19',
    contactSummary:
      'Verify active district Registered Organisations and LLCs on thenationaltrust.gov.in.',
    plainLanguage:
      'Maharashtra applicants can enrol directly online or locate an active Registered Organisation on the National Trust portal.',
  },
]);
