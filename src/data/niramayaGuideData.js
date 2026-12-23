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
    sourceId: 'niramaya-eligibility-categories',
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
    sourceId: 'niramaya-eligibility-categories',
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
    sourceId: 'niramaya-eligibility-categories',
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
    sourceId: 'niramaya-eligibility-categories',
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
    sourceId: 'niramaya-eligibility-categories',
    translations: {
      hi: { label: 'अन्य आरपीडब्ल्यूडी अधिनियम 2016 दिव्यांगताएं (नेशनल ट्रस्ट के अंतर्गत नहीं)' },
    },
  },
]);

// Reading the document does not establish that its terms apply to a particular card.
const trust = 'https://thenationaltrust.in';
const terms = 'https://cdnbbsr.s3waas.gov.in/s3300891a62162b960cf02ce3827bb363c/uploads/2025/12/202512191727137408.pdf';
const authority = 'The National Trust, Ministry of Social Justice and Empowerment';
const checked = '2026-12-23';

function source(officialSourceUrl, status = 'active') {
  return {
    issuingAuthority: authority,
    officialSourceUrl,
    jurisdiction: nationalJurisdiction(),
    publicationDate: null,
    effectiveDate: null,
    lastVerifiedAt: checked,
    status,
  };
}

function rule(id, category, title, plainLanguage, url, status) {
  return {
    ...source(url, status),
    id, category, title, plainLanguage, summary: plainLanguage,
    policyYearFlag: {
      isPolicyYearSensitive: true,
      policyYearNote: 'Confirm the terms for the dates on your health card. The current policy year is unverified.',
    },
  };
}

export const NIRAMAYA_SCHEME_RULES = Object.freeze([
  {
    ...rule('niramaya-eligibility-categories', 'eligibility', 'Eligible Disability Categories',
      'The scheme lists autism, cerebral palsy, intellectual disability and multiple disabilities. The Trust confirms whether the classification applies.',
      trust + '/content/innerpage/schemes.php'),
    translations: {
      hi: { title: 'पात्र दिव्यांगता श्रेणियाँ', plainLanguage: 'योजना में ऑटिज़्म, सेरेब्रल पाल्सी, बौद्धिक दिव्यांगता और बहुदिव्यांगता शामिल हैं। पात्रता की पुष्टि राष्ट्रीय न्यास करता है।' },
      bn: { title: 'প্রযোজ্য প্রতিবন্ধকতা', plainLanguage: 'অটিজম, সেরিব্রাল পালসি, বৌদ্ধিক প্রতিবন্ধকতা ও একাধিক প্রতিবন্ধকতা তালিকাভুক্ত। জাতীয় ট্রাস্ট যোগ্যতা নিশ্চিত করে।' },
      ta: { title: 'தகுதி வகைகள்', plainLanguage: 'ஆட்டிசம், பெருமூளை வாதம், அறிவுசார் குறைபாடு மற்றும் பல்வகை மாற்றுத்திறன்கள் பட்டியலில் உள்ளன. தேசிய அறக்கட்டளை தகுதியை உறுதிப்படுத்தும்.' },
    },
  },
  rule('niramaya-enrolment-route', 'enrolment', 'How to apply',
    'Use the Trust portal or ask a registered organisation, National Institute or Composite Regional Centre. The terms require a UDID card. Only children under seven may use a UDID enrolment number with a disability certificate instead. Provide beneficiary banking and contact details only through the official process.',
    terms + '#page=2'),
  rule('niramaya-premium-contribution', 'premium', 'Current contribution unconfirmed',
    'Check the amount for your enrolment or renewal with the Trust before paying. State assistance varies.',
    terms + '#page=2', 'awaiting_verification'),
  rule('niramaya-coverage-limits', 'coverage', 'Reimbursement and limits',
    'The published chart describes reimbursement up to ₹1,00,000 per person across all sections. Section limits are part of that total. Confirm the applicable chart before treatment.',
    terms + '#page=9'),
  rule('niramaya-exclusions-preexisting', 'exclusions', 'Check exclusions',
    'The terms list exclusions including vaccination and certain cosmetic procedures. Exceptions may apply. Ask the insurer about the exact treatment and any pre-existing condition.',
    terms + '#page=3'),
  rule('niramaya-tpa-process', 'tpa_process', 'Provider and claim checks',
    'Ask the third-party administrator (TPA) to confirm the hospital or clinic meets the policy standards. A current empanelled list is unverified. Do not assume cashless care. The document specifies filing within 30 days of hospital discharge or the last outpatient consultation, with a separate cutoff 30 days after cover ends for treatment during cover. Check both limits immediately.',
    terms + '#page=3'),
  rule('niramaya-annual-renewal', 'renewal', 'Renewal window unverified',
    'The linked renewal notice refers to 2025–26. Ask the Trust for the current window and fee, then check the new card dates before relying on cover.',
    trust + '/auth/renew_gen.php', 'awaiting_verification'),
  rule('niramaya-policy-year-alt-transport', 'policy_year_changes', 'Closed cycle 2024–25',
    'The Trust closed this cycle. Its announced reopening date for 2025–26 does not establish current availability.',
    trust + '/auth/beneficiary_ind.php', 'expired'),
]);

export const NIRAMAYA_COVERAGE_SCHEDULE = Object.freeze([
  ['hospitalization-surgeries', 'Hospital care', '₹55,000', 'Surgery up to ₹40,000 with further restrictions. Non-surgical care up to ₹15,000.'],
  ['opd-medicines-diagnostics', 'Outpatient care', '₹19,000', 'Treatment, medicines and tests up to ₹15,000. Preventive dental care up to ₹4,000.'],
  ['ongoing-therapies', 'Ongoing therapy', '₹20,000', 'Check prescription and duration requirements.'],
  ['ayush', 'AYUSH', '₹4,000', 'Confirm eligible treatment.'],
  ['transport', 'Transport', '₹2,000', 'Keep original transport bills.'],
].map(([id, head, maxLimit, details]) => ({
  id, head, maxLimit, details, sourceId: 'niramaya-coverage-limits',
})));

export const NIRAMAYA_CLAIM_CHECKLIST_ITEMS = Object.freeze([
  ['claim_form_part_a', 'Claim form', 'Confirm the current form, signature and claimed amount.'],
  ['niramaya_ecard', 'Health card', 'Compare treatment dates with the period of cover.'],
  ['udid_certificate', 'Disability documents', 'Check which UDID and certificate copies apply.'],
  ['original_prescriptions', 'Prescriptions', 'For ongoing therapy the chart specifies a doctor’s prescription at least every six months with type and duration.'],
  ['original_bills_receipts', 'Original bills and receipts', 'Include itemised charges and transport receipts where relevant.'],
  ['diagnostic_reports_films', 'Investigation records', 'Keep original reports, referrals and imaging films.'],
  ['discharge_summary', 'Hospital records', 'Check discharge papers and surgeon certificates if applicable.'],
  ['bank_proof_pwd', 'Beneficiary bank proof', 'Confirm passbook copy requirements with the administrator. Never enter account details here.'],
  ['submission_timeline', 'Confirm filing arrangements', 'Verify the current administrator, submission address and deadlines. Keep copies and an acknowledgement.'],
].map(([id, step, detail]) => ({ id, step, detail, sourceId: 'national-tpa-medi-assist' })));

export const NIRAMAYA_SUPPORT_RECORDS = Object.freeze([
  {
    ...source(terms + '#page=6'),
    id: 'national-tpa-medi-assist',
    title: 'Claim documents and administrator',
    plainLanguage: 'The document names Medi Assist. Confirm the current administrator and nearest office before sending originals.',
    contactSummary: 'See the claim evidence list and benefit chart in the terms.',
  },
  {
    ...source(trust + '/content/innerpage/office-address-and-location-map.php'),
    id: 'national-trust-enrolment-portal',
    title: 'National Trust support',
    plainLanguage: 'Use the official contact page to verify enrolment, renewal or claims arrangements.',
    contactSummary: 'Look for Niramaya and health card support.',
  },
  {
    ...source('https://sjd.kerala.gov.in/scheme-info.php?scheme_id=NjY%3D'),
    id: 'state-kerala-niramaya-facilitation',
    title: 'Kerala premium assistance',
    issuingAuthority: 'Social Justice Department, Government of Kerala',
    jurisdiction: stateJurisdiction('Kerala'),
    plainLanguage: 'Kerala describes premium assistance for enrolment and renewal. The page lists ₹250 for BPL and ₹500 for APL. These are state references, not a current payment quote.',
    contactSummary: 'Confirm support and any personal contribution with the department.',
  },
]);
