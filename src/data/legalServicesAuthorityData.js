/**
 * Legal Services Authority Eligibility & Free-Legal-Aid Case Progress Guide (#3810)
 *
 * Explicit domain models, multilingual content (en/hi/bn/ta), plain-language steps,
 * glossary, role-specific checklists, and realistic/edge-case fixtures.
 *
 * Guardrails:
 * - Official records are strictly separated from community-submitted observations.
 * - Never infer eligibility, deadlines, amounts, or legal outcomes without a
 *   current verified authoritative source.
 * - Unknown, unavailable, stale, and conflicting data are represented explicitly.
 * - Zero credentials or sensitive personal data (Aadhaar, PAN, phone, email, OTP, bank).
 */

import { INDIAN_STATES_AND_UTS, JURISDICTION_LEVEL_LABELS } from './jurisdictions.js';

export { INDIAN_STATES_AND_UTS, JURISDICTION_LEVEL_LABELS };

export const SCHEMA_VERSION = 1;
export const STALE_VERIFICATION_DAYS = 90;

export const SOURCE_RECORD_KIND = Object.freeze({
  OFFICIAL_RECORD: 'OFFICIAL_RECORD',
  COMMUNITY_OBSERVATION: 'COMMUNITY_OBSERVATION',
});

export const AUTHORITY_TYPES = Object.freeze({
  NALSA: {
    id: 'NALSA',
    label: 'National Legal Services Authority (NALSA)',
    shortLabel: 'NALSA',
    level: 'national',
  },
  SCLSC: {
    id: 'SCLSC',
    label: 'Supreme Court Legal Services Committee (SCLSC)',
    shortLabel: 'SCLSC',
    level: 'national',
  },
  SLSA: {
    id: 'SLSA',
    label: 'State Legal Services Authority (SLSA)',
    shortLabel: 'SLSA',
    level: 'state',
  },
  HCLSC: {
    id: 'HCLSC',
    label: 'High Court Legal Services Committee (HCLSC)',
    shortLabel: 'HCLSC',
    level: 'state',
  },
  DLSA: {
    id: 'DLSA',
    label: 'District Legal Services Authority (DLSA)',
    shortLabel: 'DLSA',
    level: 'district',
  },
  TLSC: {
    id: 'TLSC',
    label: 'Taluk Legal Services Committee (TLSC)',
    shortLabel: 'TLSC',
    level: 'local',
  },
});

export const SERVICE_CATEGORIES = Object.freeze({
  ELIGIBILITY_INCOME_CEILING: {
    id: 'ELIGIBILITY_INCOME_CEILING',
    label: 'Section 12 Eligibility & State Income Ceilings',
    plainLabel: 'Who qualifies for free legal aid',
  },
  PRE_LITIGATION_COUNSELING: {
    id: 'PRE_LITIGATION_COUNSELING',
    label: 'Pre-Litigation Advice & Front Office Help',
    plainLabel: 'Free legal advice before filing a case',
  },
  COURT_REPRESENTATION: {
    id: 'COURT_REPRESENTATION',
    label: 'Panel Advocate & Legal Aid Defense Counsel (LADC)',
    plainLabel: 'Free lawyer for court & bail matters',
  },
  LOK_ADALAT_CONCILIATION: {
    id: 'LOK_ADALAT_CONCILIATION',
    label: 'Lok Adalat & Permanent Lok Adalat',
    plainLabel: 'Fast settlement without court fees',
  },
  MEDIATION_ADR: {
    id: 'MEDIATION_ADR',
    label: 'Mediation & Alternative Dispute Resolution',
    plainLabel: 'Guided settlement between parties',
  },
  VICTIM_COMPENSATION_ASSISTANCE: {
    id: 'VICTIM_COMPENSATION_ASSISTANCE',
    label: 'Victim Compensation & Custody Legal Aid',
    plainLabel: 'Compensation help & jail legal aid clinics',
  },
});

export const VERIFICATION_STATUS = Object.freeze({
  VERIFIED: 'VERIFIED',
  STALE: 'STALE',
  UNVERIFIED: 'UNVERIFIED',
  CONFLICTING: 'CONFLICTING',
  INCOMPLETE: 'INCOMPLETE',
});

export const EFFECTIVE_LIFECYCLE_STATUS = Object.freeze({
  CURRENT: 'CURRENT',
  HISTORICAL: 'HISTORICAL',
  FUTURE_EFFECTIVE: 'FUTURE_EFFECTIVE',
  SUPERSEDED: 'SUPERSEDED',
  UNKNOWN: 'UNKNOWN',
});

export const ELIGIBILITY_ASSESSMENT_STATUS = Object.freeze({
  AUTHORITATIVE_MATCH_STATUTORY_EXEMPT: 'AUTHORITATIVE_MATCH_STATUTORY_EXEMPT',
  AUTHORITATIVE_MATCH_INCOME_WITHIN_CEILING: 'AUTHORITATIVE_MATCH_INCOME_WITHIN_CEILING',
  AUTHORITATIVE_INCOME_ABOVE_CEILING: 'AUTHORITATIVE_INCOME_ABOVE_CEILING',
  CANNOT_INFER_STALE_SOURCE: 'CANNOT_INFER_STALE_SOURCE',
  CANNOT_INFER_CONFLICTING_SOURCES: 'CANNOT_INFER_CONFLICTING_SOURCES',
  CANNOT_INFER_INCOMPLETE_RECORD: 'CANNOT_INFER_INCOMPLETE_RECORD',
  CANNOT_INFER_UNVERIFIED_SOURCE: 'CANNOT_INFER_UNVERIFIED_SOURCE',
  CANNOT_INFER_HISTORICAL_OR_SUPERSEDED: 'CANNOT_INFER_HISTORICAL_OR_SUPERSEDED',
  CANNOT_INFER_FUTURE_EFFECTIVE: 'CANNOT_INFER_FUTURE_EFFECTIVE',
  UNKNOWN_NO_AUTHORITATIVE_SOURCE: 'UNKNOWN_NO_AUTHORITATIVE_SOURCE',
  UNAVAILABLE_INCOME_OR_JURISDICTION: 'UNAVAILABLE_INCOME_OR_JURISDICTION',
});

export const SECTION_12_CATEGORIES = Object.freeze([
  {
    code: 'WOMEN_AND_CHILDREN',
    statuteSection: 'Section 12(c)',
    label: 'Woman or Child (under 18)',
    plainLabel: 'Any woman or child under 18 years',
    statutoryExempt: true,
  },
  {
    code: 'SC_OR_ST',
    statuteSection: 'Section 12(a)',
    label: 'Member of Scheduled Caste or Scheduled Tribe',
    plainLabel: 'SC or ST community member',
    statutoryExempt: true,
  },
  {
    code: 'PERSON_WITH_DISABILITY',
    statuteSection: 'Section 12(d)',
    label: 'Person with Disability (as defined under law)',
    plainLabel: 'Person with disability',
    statutoryExempt: true,
  },
  {
    code: 'PERSON_IN_CUSTODY',
    statuteSection: 'Section 12(g)',
    label: 'Person in Custody / Protective Home / Juvenile Home',
    plainLabel: 'Person in jail, custody, or protective home',
    statutoryExempt: true,
  },
  {
    code: 'INDUSTRIAL_WORKMAN',
    statuteSection: 'Section 12(e)',
    label: 'Industrial Workman',
    plainLabel: 'Factory or industrial worker',
    statutoryExempt: true,
  },
  {
    code: 'TRAFFICKING_OR_DISASTER_VICTIM',
    statuteSection: 'Section 12(b)/(f)',
    label: 'Victim of Trafficking, Begar, Mass Disaster, Ethnic Violence, or Flood/Drought',
    plainLabel: 'Victim of trafficking, disaster, or violence',
    statutoryExempt: true,
  },
  {
    code: 'INCOME_BELOW_STATE_CEILING',
    statuteSection: 'Section 12(h)',
    label: 'General Citizen within State/UT Notified Annual Income Ceiling',
    plainLabel: 'General citizen below state annual income limit',
    statutoryExempt: false,
  },
]);

export const APPLICANT_ROLES = Object.freeze({
  CITIZEN_APPLICANT: {
    id: 'CITIZEN_APPLICANT',
    label: 'Individual Applicant (Section 12 / Income Category)',
  },
  CUSTODY_FAMILY_PROXY: {
    id: 'CUSTODY_FAMILY_PROXY',
    label: 'Person in Custody / Undertrial / Family Representative',
  },
  VICTIM_SURVIVOR_WITNESS: {
    id: 'VICTIM_SURVIVOR_WITNESS',
    label: 'Victim / Survivor Seeking Compensation or Protection',
  },
  CAREGIVER_PLV_PROXY: {
    id: 'CAREGIVER_PLV_PROXY',
    label: 'Caregiver / Para-Legal Volunteer (PLV) / Proxy Helper',
  },
});

export const OBSERVATION_VISIBILITY = Object.freeze({
  PRIVATE: 'PRIVATE',
  SHARED_PENDING_MODERATION: 'SHARED_PENDING_MODERATION',
  MODERATED_PUBLIC: 'MODERATED_PUBLIC',
  REJECTED: 'REJECTED',
});

export const REVIEW_QUEUE_TYPE = Object.freeze({
  CORRECTION: 'CORRECTION',
  CONFLICT: 'CONFLICT',
  OUTDATED_ENTRY: 'OUTDATED_ENTRY',
  DUPLICATE_REPORT: 'DUPLICATE_REPORT',
});

export const REVIEW_QUEUE_STATUS = Object.freeze({
  PENDING_REVIEW: 'PENDING_REVIEW',
  RESOLVED_APPROVED: 'RESOLVED_APPROVED',
  RESOLVED_CONFLICT: 'RESOLVED_CONFLICT',
  MARKED_OUTDATED: 'MARKED_OUTDATED',
  MARKED_DUPLICATE: 'MARKED_DUPLICATE',
  DISMISSED: 'DISMISSED',
});

export const MILESTONE_TYPES = Object.freeze([
  { id: 'eligibility_checked', label: 'Checked statutory/income eligibility category' },
  { id: 'front_office_visited', label: 'Visited DLSA / TLSC / SLSA Front Office' },
  { id: 'application_submitted', label: 'Submitted free legal aid application' },
  { id: 'diary_number_logged', label: 'Received diary / application reference number' },
  { id: 'panel_advocate_assigned', label: 'Panel Advocate / LADC assigned' },
  { id: 'hearing_date_noted', label: 'Noted court / Lok Adalat hearing date' },
  { id: 'lok_adalat_referred', label: 'Matter referred to Lok Adalat / Mediation' },
  { id: 'grievance_follow_up', label: 'Submitted status follow-up / counsel change request' },
]);

export const AUTHORITATIVE_GUARDRAIL_NOTICE =
  'Authoritative Source Guardrail: Eligibility decisions, income ceilings, processing timelines, fees, and legal outcomes are NEVER inferred when a source is stale, conflicting, incomplete, unverified, historical, or unavailable. Final legal aid entitlement is determined solely by the competent Legal Services Authority (DLSA / SLSA / TLSC / SCLSC / HCLSC).';

export const PRIVACY_GUARDRAIL_NOTICE =
  'Zero-Credential Privacy Guard: Never enter Aadhaar, PAN, Voter ID, Passport, phone numbers, email addresses, bank/IFSC details, passwords, OTPs, or bearer tokens. Case milestones and unshared observations stay strictly private in your browser only when you grant consent.';

export const SUPPORTED_LSA_LANGUAGES = Object.freeze([
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिन्दी (Hindi)' },
  { code: 'bn', label: 'বাংলা (Bengali)' },
  { code: 'ta', label: 'தமிழ் (Tamil)' },
]);

export const LSA_TRANSLATIONS = Object.freeze({
  en: {
    pageTitle: 'Legal Services Authority Eligibility & Free-Legal-Aid Case Progress Guide',
    pageSubtitle:
      'Jurisdiction-aware directory of NALSA, SLSA, DLSA, and TLSC legal aid rules, application checklists, private case milestones, and verified review queues.',
    plainLanguageLabel: 'Plain Language',
    lowBandwidthLabel: 'Low-Bandwidth Mode',
    offlineBannerTitle: 'Offline Snapshot Active',
    offlineBannerBody:
      'You appear offline. Cached official fixtures, checklists, and private case timelines remain readable; verify live notifications with the authority portal before filing.',
    tabs: {
      eligibility: 'Eligibility & Rules',
      directory: 'DLSA / SLSA / TLSC Directory',
      guidance: 'Steps, Glossary & Checklists',
      timeline: 'Private Case Timeline',
      observations: 'Community Observations',
      review: 'Review Queue & Audit',
    },
    filtersTitle: 'Jurisdiction & Service Filters',
    stateLabel: 'State / Union Territory',
    districtLabel: 'District / Court Complex',
    categoryLabel: 'Service Category',
    includeNationalLabel: 'Include National (NALSA / SCLSC) rules',
    includeHistoricalLabel: 'Show historical / superseded records',
    allStatesOption: 'All States / UTs',
    allDistrictsOption: 'All Districts',
    allCategoriesOption: 'All Service Categories',
  },
  hi: {
    pageTitle: 'विधिक सेवा प्राधिकरण पात्रता और निःशुल्क कानूनी सहायता केस प्रगति मार्गदर्शिका',
    pageSubtitle:
      'NALSA, SLSA, DLSA और TLSC के अधिकारिक नियमों, निर्देशिका, आवेदन जांच-सूची और निजी केस समयरेखा का क्षेत्राधिकार-आधारित कार्यप्रवाह।',
    plainLanguageLabel: 'सरल भाषा',
    lowBandwidthLabel: 'कम-बैंडविड्थ मोड',
    offlineBannerTitle: 'ऑफ़लाइन स्नैपशॉट सक्रिय',
    offlineBannerBody:
      'आप ऑफ़लाइन प्रतीत होते हैं। सहेजे गए आधिकारिक नियम और निजी केस समयरेखा उपलब्ध हैं; आवेदन से पहले आधिकारिक पोर्टल पर पुष्टि करें।',
    tabs: {
      eligibility: 'पात्रता एवं नियम',
      directory: 'DLSA / SLSA / TLSC निर्देशिका',
      guidance: 'चरण, शब्दावली एवं जांच-सूची',
      timeline: 'निजी केस समयरेखा',
      observations: 'सामुदायिक अवलोकन',
      review: 'समीक्षा कतार एवं ऑडिट',
    },
    filtersTitle: 'क्षेत्राधिकार एवं सेवा फ़िल्टर',
    stateLabel: 'राज्य / केंद्र शासित प्रदेश',
    districtLabel: 'जिला / न्यायालय परिसर',
    categoryLabel: 'सेवा श्रेणी',
    includeNationalLabel: 'राष्ट्रीय (NALSA / SCLSC) नियम शामिल करें',
    includeHistoricalLabel: 'पुराने / निरस्त रिकॉर्ड दिखाएं',
    allStatesOption: 'सभी राज्य / केंद्र शासित प्रदेश',
    allDistrictsOption: 'सभी जिले',
    allCategoriesOption: 'सभी सेवा श्रेणियां',
  },
  bn: {
    pageTitle: 'আইনি পরিষেবা কর্তৃপক্ষ যোগ্যতা ও বিনামূল্যে আইনি সহায়তা কেস অগ্রগতি গাইড',
    pageSubtitle:
      'NALSA, SLSA, DLSA ও TLSC-এর সরকারি নিয়ম, ডিরেক্টরি, আবেদন চেকলিস্ট এবং ব্যক্তিগত কেস টাইমলাইনের এলাকাভিত্তিক নির্দেশিকা।',
    plainLanguageLabel: 'সহজ ভাষা',
    lowBandwidthLabel: 'লো-ব্যান্ডউইথ মোড',
    offlineBannerTitle: 'অফলাইন স্ন্যাপশট সক্রিয়',
    offlineBannerBody:
      'আপনি অফলাইনে আছেন। সংরক্ষিত সরকারি নিয়ম ও ব্যক্তিগত টাইমলাইন দেখা যাবে; আবেদনের আগে সরকারি পোর্টালে যাচাই করুন।',
    tabs: {
      eligibility: 'যোগ্যতা ও নিয়ম',
      directory: 'DLSA / SLSA / TLSC ডিরেক্টরি',
      guidance: 'ধাপ, শব্দকোষ ও চেকলিস্ট',
      timeline: 'ব্যক্তিগত কেস টাইমলাইন',
      observations: 'সম্প্রদায়ের পর্যবেক্ষণ',
      review: 'পর্যালোচনা সারি ও অডিট',
    },
    filtersTitle: 'এলাকা ও পরিষেবা ফিল্টার',
    stateLabel: 'রাজ্য / কেন্দ্রশাসিত অঞ্চল',
    districtLabel: 'জেলা / আদালত চত্বর',
    categoryLabel: 'পরিষেবা বিভাগ',
    includeNationalLabel: 'জাতীয় (NALSA / SCLSC) নিয়ম অন্তর্ভুক্ত করুন',
    includeHistoricalLabel: 'পুরানো / বাতিল রেকর্ড দেখান',
    allStatesOption: 'সব রাজ্য / কেন্দ্রশাসিত অঞ্চল',
    allDistrictsOption: 'সব জেলা',
    allCategoriesOption: 'সব পরিষেবা বিভাগ',
  },
  ta: {
    pageTitle: 'சட்டப் பணிகள் ஆணைக்குழு தகுதி மற்றும் இலவச சட்ட உதவி வழக்கு வழிகாட்டி',
    pageSubtitle:
      'NALSA, SLSA, DLSA மற்றும் TLSC அதிகாரப்பூர்வ விதிகள், முகவரிகள், விண்ணப்ப சரிபார்ப்புப் பட்டியல் மற்றும் தனிப்பட்ட வழக்கு காலவரிசை.',
    plainLanguageLabel: 'எளிய மொழி',
    lowBandwidthLabel: 'குறைந்த அலைவரிசை முறை',
    offlineBannerTitle: 'ஆஃப்லைன் நிலை செயலில் உள்ளது',
    offlineBannerBody:
      'நீங்கள் ஆஃப்லைனில் உள்ளீர்கள். சேமிக்கப்பட்ட அதிகாரப்பூர்வ விதிகள் மற்றும் தனிப்பட்ட வழக்கு விவரங்களைப் பார்க்கலாம்; விண்ணப்பிக்கும் முன் அதிகாரப்பூர்வ தளத்தில் சரிபார்க்கவும்.',
    tabs: {
      eligibility: 'தகுதி மற்றும் விதிகள்',
      directory: 'DLSA / SLSA / TLSC பட்டியல்',
      guidance: 'படிகள், சொற்களஞ்சியம் & பட்டியல்',
      timeline: 'தனிப்பட்ட வழக்கு காலவரிசை',
      observations: 'சமூக அவதானிப்புகள்',
      review: 'மதிப்பாய்வு வரிசை & தணிக்கை',
    },
    filtersTitle: 'அதிகார வரம்பு & சேவை வடிகட்டிகள்',
    stateLabel: 'மாநிலம் / யூனியன் பிரதேசம்',
    districtLabel: 'மாவட்டம் / நீதிமன்ற வளாகம்',
    categoryLabel: 'சேவை வகை',
    includeNationalLabel: 'தேசிய (NALSA / SCLSC) விதிகளைச் சேர்க்கவும்',
    includeHistoricalLabel: 'பழைய / மாற்றப்பட்ட பதிவுகளைக் காட்டு',
    allStatesOption: 'அனைத்து மாநிலங்கள் / யூ.பி.',
    allDistrictsOption: 'அனைத்து மாவட்டங்கள்',
    allCategoriesOption: 'அனைத்து சேவை வகைகள்',
  },
});

export const PLAIN_LANGUAGE_STEPS = Object.freeze([
  {
    stepNumber: 1,
    id: 'check-statutory-or-income',
    title: 'Check Section 12 Statutory or State Income Category',
    plainSummary:
      'Check if you belong to a category that gets free legal aid without an income test (women, children, SC/ST, disability, custody, industrial workers, trafficking/disaster victims) or fall within your State SLSA annual income limit.',
    translations: {
      hi: 'जांचें कि आप धारा 12 की आय-मुक्त श्रेणी में आते हैं या राज्य के वार्षिक आय सीमा नियम के भीतर हैं।',
      bn: 'আপনি ধারা ১২-এর আয়-মুক্ত বিভাগে পড়েন কি না অথবা রাজ্যের বার্ষিক আয়সীমার মধ্যে আছেন কি না দেখুন।',
      ta: 'பிரிவு 12 வருமான விலக்கு வகையிலோ அல்லது மாநில ஆண்டு வருமான வரம்பிற்குள்ளோ வருகிறீர்களா எனச் சரிபார்க்கவும்.',
    },
  },
  {
    stepNumber: 2,
    id: 'locate-authority',
    title: 'Find the Right Authority (TLSC / DLSA / HCLSC / SLSA / SCLSC)',
    plainSummary:
      'Match the office to the court level: Taluk court matters go to TLSC, District court matters go to DLSA, High Court matters go to HCLSC, and Supreme Court matters go to SCLSC. Call 15100 for free routing help.',
    translations: {
      hi: 'अदालत के स्तर के अनुसार सही कार्यालय चुनें: तालुका (TLSC), जिला (DLSA), उच्च न्यायालय (HCLSC) या सर्वोच्च न्यायालय (SCLSC)। 15100 पर कॉल करें।',
      bn: 'আদালতের স্তর অনুযায়ী সঠিক অফিস খুঁজুন: তালুক (TLSC), জেলা (DLSA), হাইকোর্ট (HCLSC) বা সুপ্রিম কোর্ট (SCLSC)। সহায়তার জন্য 15100 নম্বরে কল করুন।',
      ta: 'நீதிமன்ற நிலைக்கு ஏற்ப அலுவலகத்தைக் கண்டறியவும்: தாலுகா (TLSC), மாவட்டம் (DLSA), உயர்நீதிமன்றம் (HCLSC) அல்லது உச்சநீதிமன்றம் (SCLSC). 15100-ஐ அழைக்கவும்.',
    },
  },
  {
    stepNumber: 3,
    id: 'gather-supporting-records',
    title: 'Prepare Application & Eligibility Proof (Never Share Passwords/OTPs)',
    plainSummary:
      'Keep a short factual summary of your dispute or case number, plus the relevant proof (such as category certificate, disability certificate, custody note, or self-declaration/income certificate where required by the SLSA).',
    translations: {
      hi: 'अपने मामले का संक्षिप्त विवरण और पात्रता प्रमाण (श्रेणी प्रमाणपत्र, आय स्व-घोषणा/प्रमाणपत्र आदि) तैयार रखें।',
      bn: 'মামলার সংক্ষিপ্ত বিবরণ ও যোগ্যতার প্রমাণ (বিভাগ সনদ, আয়ের স্ব-ঘোষণা/সনদ ইত্যাদি) প্রস্তুত রাখুন।',
      ta: 'உங்கள் வழக்கின் சுருக்கமான விவரம் மற்றும் தகுதிச் சான்றுகளை (சாதி/மாற்றுத்திறன்/வருமானச் சான்று போன்றவை) தயாராக வைக்கவும்.',
    },
  },
  {
    stepNumber: 4,
    id: 'submit-front-office-or-lsams',
    title: 'Submit via Front Office, Jail Clinic, or Official NALSA LSAMS Portal',
    plainSummary:
      'Apply in person at the DLSA/TLSC Front Office (with help from a Para-Legal Volunteer if needed), or online through the official NALSA Legal Services Management System (LSAMS) portal. Collect a diary/reference number.',
    translations: {
      hi: 'DLSA/TLSC फ्रंट ऑफिस या आधिकारिक NALSA LSAMS पोर्टल पर आवेदन जमा करें और डायरी/संदर्भ संख्या प्राप्त करें।',
      bn: 'DLSA/TLSC ফ্রন্ট অফিসে বা সরকারি NALSA LSAMS পোর্টালে আবেদন জমা দিন এবং ডায়েরি/রেফারেন্স নম্বর সংগ্রহ করুন।',
      ta: 'DLSA/TLSC முன் அலுவலகம் அல்லது அதிகாரப்பூர்வ NALSA LSAMS இணையதளத்தில் விண்ணப்பித்து, நாட்குறிப்பு/குறிப்பு எண்ணைப் பெறுங்கள்.',
    },
  },
  {
    stepNumber: 5,
    id: 'track-counsel-assignment',
    title: 'Track Scrutiny, Panel Advocate / LADC Assignment & Hearings',
    plainSummary:
      'Log only masked diary numbers and milestone dates in your private timeline. Once the Member Secretary approves, note the assigned Panel Advocate or Legal Aid Defense Counsel (LADC) and upcoming dates.',
    translations: {
      hi: 'अपनी निजी समयरेखा में केवल मास्क की गई डायरी संख्या और पैनल अधिवक्ता/LADC नियुक्ति की तिथियां दर्ज करें।',
      bn: 'আপনার ব্যক্তিগত টাইমলাইনে কেবল মাস্ক করা ডায়েরি নম্বর ও প্যানেল আইনজীবী/LADC নিয়োগের তারিখ লিখুন।',
      ta: 'உங்கள் தனிப்பட்ட காலவரிசையில் மறைக்கப்பட்ட குறிப்பு எண் மற்றும் வழக்கறிஞர் நியமனத் தேதிகளை மட்டும் பதிவு செய்யவும்.',
    },
  },
  {
    stepNumber: 6,
    id: 'escalate-or-review',
    title: 'Request Counsel Review or File Grievance if Unattended',
    plainSummary:
      'Free legal aid carries no court fee or advocate fee from the applicant. If counsel is unresponsive or a case stalls, write to the DLSA Chairperson/Member Secretary or escalate via SLSA / NALSA helpline 15100.',
    translations: {
      hi: 'निःशुल्क कानूनी सहायता में आवेदक से कोई शुल्क नहीं लिया जाता। देरी या समस्या होने पर DLSA सचिव/अध्यक्ष या 15100 पर संपर्क करें।',
      bn: 'বিনামূল্যে আইনি সহায়তায় আবেদনকারীর কোনো ফি লাগে না। বিলম্ব হলে DLSA সচিব/সভাপতি বা 15100-এ জানান।',
      ta: 'இலவச சட்ட உதவிக்கு விண்ணப்பதாரரிடம் கட்டணம் வசூலிக்கப்படாது. தாமதம் ஏற்பட்டால் DLSA செயலாளர் அல்லது 15100-ஐத் தொடர்பு கொள்ளவும்.',
    },
  },
]);

export const LEGAL_AID_GLOSSARY = Object.freeze([
  {
    term: 'NALSA',
    plainTerm: 'National Legal Services Authority',
    definition:
      'Apex statutory body constituted under the Legal Services Authorities Act, 1987 to frame nationwide free legal aid policies, Lok Adalat guidelines, and toll-free helpline 15100.',
  },
  {
    term: 'SLSA',
    plainTerm: 'State Legal Services Authority',
    definition:
      'State-level statutory authority headed by the Chief Justice of the High Court (Patron-in-Chief) that notifies state income ceilings and coordinates DLSAs.',
  },
  {
    term: 'DLSA',
    plainTerm: 'District Legal Services Authority',
    definition:
      'District court complex authority chaired by the District Judge, with a Member Secretary who scrutinizes legal aid applications and assigns Panel Advocates.',
  },
  {
    term: 'TLSC',
    plainTerm: 'Taluk Legal Services Committee',
    definition:
      'Sub-division / taluk court legal services committee handling local legal aid applications, Front Office clinics, and Taluk Lok Adalats.',
  },
  {
    term: 'Section 12 (LSA Act, 1987)',
    plainTerm: 'Statutory Eligibility Criteria',
    definition:
      'Lists categories entitled to free legal services: women and children, SC/ST members, persons with disabilities, persons in custody, industrial workmen, disaster/trafficking victims, and persons below state income limits.',
  },
  {
    term: 'Front Office',
    plainTerm: 'Legal Aid Help Desk',
    definition:
      'Walk-in counter inside court complexes staffed by Para-Legal Volunteers (PLVs) and retainer lawyers to assist applicants with forms, advice, and status checks.',
  },
  {
    term: 'Panel Advocate / LADC',
    plainTerm: 'Assigned Free Lawyer',
    definition:
      'Empaneled civil/criminal advocate or full-time Legal Aid Defense Counsel (LADC) appointed by DLSA/SLSA at state expense; applicants must not be charged private fees.',
  },
  {
    term: 'Para-Legal Volunteer (PLV)',
    plainTerm: 'Trained Community Legal Helper',
    definition:
      'Trained non-lawyer volunteer assisting citizens at Front Offices, police stations, and rural legal literacy clinics to draft simple applications.',
  },
  {
    term: 'Lok Adalat',
    plainTerm: 'People’s Settlement Court',
    definition:
      'Alternative dispute resolution forum under the LSA Act, 1987 where compoundable disputes are settled amicably with no court fee and a binding award.',
  },
  {
    term: 'Diary / Reference Number',
    plainTerm: 'Application Tracking Number',
    definition:
      'Acknowledgement number issued at submission (Front Office or LSAMS) used to follow up on scrutiny and counsel allotment without sharing sensitive identity numbers.',
  },
]);

export const ROLE_CHECKLISTS = Object.freeze({
  CITIZEN_APPLICANT: [
    {
      id: 'cit-1',
      text: 'Verify whether you fall under Section 12(a)–(g) (income-exempt) or Section 12(h) (State SLSA income limit).',
    },
    {
      id: 'cit-2',
      text: 'Identify the matching TLSC, DLSA, HCLSC, or SCLSC based on where the case is or will be filed.',
    },
    {
      id: 'cit-3',
      text: 'Write a 1-page chronological summary of key dates and documents (keep Aadhaar/PAN/OTP out of shared drafts).',
    },
    {
      id: 'cit-4',
      text: 'Prepare category certificate or income affidavit/certificate as specified by the current SLSA rule.',
    },
    {
      id: 'cit-5',
      text: 'Collect a stamped acknowledgement or LSAMS diary number upon submission.',
    },
  ],
  CUSTODY_FAMILY_PROXY: [
    {
      id: 'cus-1',
      text: 'Confirm the prisoner/detainee status under Section 12(g) (no income ceiling applies for custody matters).',
    },
    {
      id: 'cus-2',
      text: 'Ask for the Jail Legal Aid Clinic or District Legal Aid Defense Counsel (LADC) duty roster.',
    },
    {
      id: 'cus-3',
      text: 'Note FIR/case number, police station, and remand court name without recording sensitive IDs in public forms.',
    },
    {
      id: 'cus-4',
      text: 'Verify whether a bail or remand counsel has already been appointed before filing a duplicate request.',
    },
  ],
  VICTIM_SURVIVOR_WITNESS: [
    {
      id: 'vic-1',
      text: 'Verify Section 12(b)/(c)/(f) eligibility (women, children, trafficking/violence/disaster survivors are income-exempt).',
    },
    {
      id: 'vic-2',
      text: 'Ask the DLSA Front Office about both free legal representation and State Victim Compensation Scheme application.',
    },
    {
      id: 'vic-3',
      text: 'Keep copies of FIR/medical/order numbers securely offline; log only masked references in the private timeline.',
    },
    {
      id: 'vic-4',
      text: 'Request privacy-sensitive or in-camera assistance through the DLSA Panel Advocate where applicable.',
    },
  ],
  CAREGIVER_PLV_PROXY: [
    {
      id: 'plv-1',
      text: 'Verify the applicant’s state and court level before citing any income ceiling or office hours.',
    },
    {
      id: 'plv-2',
      text: 'Flag any outdated, conflicting, or broken official portal links in the Review Queue before advising the applicant.',
    },
    {
      id: 'plv-3',
      text: 'Explain clearly in plain language that only the DLSA/SLSA Member Secretary grants final approval.',
    },
    {
      id: 'plv-4',
      text: 'Ensure the applicant keeps their own copy of the stamped receipt and masked chronology.',
    },
  ],
});

/**
 * Official Eligibility Rules & Income Ceilings (STRICTLY OFFICIAL_RECORD fixtures).
 * Reference date for fixture calibration: 2026-12-19.
 */
export const OFFICIAL_ELIGIBILITY_RULES = Object.freeze([
  {
    id: 'rule-nalsa-sec12-exempt',
    recordKind: SOURCE_RECORD_KIND.OFFICIAL_RECORD,
    title: 'Legal Services Authorities Act, 1987 — Section 12(a)–(g) Means-Test-Exempt Categories',
    plainTitle: 'National free legal aid categories with no income limit',
    statuteSection: 'Section 12(a)–(g), Legal Services Authorities Act, 1987',
    statutoryExempt: true,
    applicableCategoryCodes: [
      'WOMEN_AND_CHILDREN',
      'SC_OR_ST',
      'PERSON_WITH_DISABILITY',
      'PERSON_IN_CUSTODY',
      'INDUSTRIAL_WORKMAN',
      'TRAFFICKING_OR_DISASTER_VICTIM',
    ],
    incomeCeilingInr: null,
    incomeCeilingStatus: 'NOT_APPLICABLE_EXEMPT',
    feeAmountInr: 0,
    processingTimelineDays: null,
    processingTimelineStatus: 'UNKNOWN',
    authority: {
      authorityType: 'NALSA',
      name: 'National Legal Services Authority (NALSA)',
      code: 'NALSA-HQ',
      statutoryMandate: 'Legal Services Authorities Act, 1987 (Central Act 39 of 1987)',
      officeLevel: 'National',
      applicationChannel: 'DLSA / TLSC / HCLSC / SCLSC Front Office or LSAMS Portal',
      helpline: '15100',
    },
    geography: {
      jurisdictionLevel: 'national',
      jurisdictionCode: 'IN',
      state: 'National (All States & UTs)',
      district: null,
      taluk: null,
    },
    serviceCategory: 'ELIGIBILITY_INCOME_CEILING',
    effectivePeriod: {
      publicationDate: '1995-11-09',
      effectiveFrom: '1995-11-09',
      effectiveTo: null,
      lastVerifiedAt: '2026-11-28',
      supersededBy: null,
      supersedes: null,
    },
    source: {
      sourceTitle: 'NALSA Eligibility & Section 12 Statutory Framework',
      officialUrl: 'https://nalsa.gov.in/',
      secondaryOfficialUrl: 'https://www.indiacode.nic.in/',
      gazetteOrCircularRef: 'Act 39 of 1987, Section 12',
      conflictNote: null,
      missingFields: [],
    },
    verificationStatus: VERIFICATION_STATUS.VERIFIED,
    notes:
      'Applies nationwide across all DLSAs, SLSAs, TLSCs, HCLSCs, and SCLSC. No income test applies to Section 12(a)–(g) categories; final verification rests with the Member Secretary.',
  },
  {
    id: 'rule-dl-slsa-income-2026',
    recordKind: SOURCE_RECORD_KIND.OFFICIAL_RECORD,
    title: 'Delhi State Legal Services Authority (DSLSA) — General Annual Income Ceiling',
    plainTitle: 'Delhi annual income limit for free legal aid (General Category)',
    statuteSection: 'Section 12(h), LSA Act 1987 r/w Delhi Legal Services Authorities Rules',
    statutoryExempt: false,
    applicableCategoryCodes: ['INCOME_BELOW_STATE_CEILING'],
    incomeCeilingInr: 300000,
    incomeCeilingStatus: 'SPECIFIED',
    feeAmountInr: 0,
    processingTimelineDays: null,
    processingTimelineStatus: 'UNAVAILABLE',
    authority: {
      authorityType: 'SLSA',
      name: 'Delhi State Legal Services Authority (DSLSA)',
      code: 'SLSA-DL',
      statutoryMandate: 'Delhi Legal Services Authorities Rules (Section 12(h))',
      officeLevel: 'State / UT',
      applicationChannel: 'DSLSA / District DLSA Front Office or NALSA LSAMS Portal',
      helpline: '1516 / 15100',
    },
    geography: {
      jurisdictionLevel: 'state',
      jurisdictionCode: 'IN-DL',
      state: 'Delhi',
      district: null,
      taluk: null,
    },
    serviceCategory: 'ELIGIBILITY_INCOME_CEILING',
    effectivePeriod: {
      publicationDate: '2024-03-15',
      effectiveFrom: '2024-04-01',
      effectiveTo: null,
      lastVerifiedAt: '2026-12-01',
      supersededBy: null,
      supersedes: null,
    },
    source: {
      sourceTitle: 'DSLSA Free Legal Services Eligibility Notification',
      officialUrl: 'https://dslsa.org/',
      gazetteOrCircularRef: 'DSLSA/Eligibility/2024/Sec12(h)',
      conflictNote: null,
      missingFields: [],
    },
    verificationStatus: VERIFICATION_STATUS.VERIFIED,
    notes:
      'General Section 12(h) ceiling notified for NCT of Delhi. Exact turnaround days vary by urgency (e.g., custody/bail vs civil) and are marked UNAVAILABLE as a single fixed SLA.',
  },
  {
    id: 'rule-mh-slsa-income-2026',
    recordKind: SOURCE_RECORD_KIND.OFFICIAL_RECORD,
    title: 'Maharashtra State Legal Services Authority (MSLSA) — General Annual Income Ceiling',
    plainTitle: 'Maharashtra annual income limit for free legal aid (General Category)',
    statuteSection: 'Section 12(h), LSA Act 1987 r/w Maharashtra State Legal Services Rules',
    statutoryExempt: false,
    applicableCategoryCodes: ['INCOME_BELOW_STATE_CEILING'],
    incomeCeilingInr: 300000,
    incomeCeilingStatus: 'SPECIFIED',
    feeAmountInr: 0,
    processingTimelineDays: null,
    processingTimelineStatus: 'UNAVAILABLE',
    authority: {
      authorityType: 'SLSA',
      name: 'Maharashtra State Legal Services Authority (MSLSA)',
      code: 'SLSA-MH',
      statutoryMandate: 'Maharashtra State Legal Services Authorities Rules',
      officeLevel: 'State / UT',
      applicationChannel: 'MSLSA / District DLSA / TLSC Front Office or LSAMS',
      helpline: '15100',
    },
    geography: {
      jurisdictionLevel: 'state',
      jurisdictionCode: 'IN-MH',
      state: 'Maharashtra',
      district: null,
      taluk: null,
    },
    serviceCategory: 'ELIGIBILITY_INCOME_CEILING',
    effectivePeriod: {
      publicationDate: '2024-02-01',
      effectiveFrom: '2024-02-01',
      effectiveTo: null,
      lastVerifiedAt: '2026-11-20',
      supersededBy: null,
      supersedes: null,
    },
    source: {
      sourceTitle: 'Maharashtra SLSA Legal Aid Eligibility Criteria',
      officialUrl: 'https://legalservices.maharashtra.gov.in/',
      gazetteOrCircularRef: 'MSLSA/Sec12(h)/2024',
      conflictNote: null,
      missingFields: [],
    },
    verificationStatus: VERIFICATION_STATUS.VERIFIED,
    notes: 'Verified current Maharashtra Section 12(h) ceiling.',
  },
  {
    id: 'rule-tn-slsa-income-2021-historical',
    recordKind: SOURCE_RECORD_KIND.OFFICIAL_RECORD,
    title: 'Tamil Nadu State Legal Services Authority (TNSLSA) — Prior 2021 Income Ceiling (Superseded)',
    plainTitle: 'Tamil Nadu older 2021 income limit (replaced by newer rule)',
    statuteSection: 'Section 12(h), LSA Act 1987 r/w Tamil Nadu Rules (2021)',
    statutoryExempt: false,
    applicableCategoryCodes: ['INCOME_BELOW_STATE_CEILING'],
    incomeCeilingInr: 100000,
    incomeCeilingStatus: 'SPECIFIED',
    feeAmountInr: 0,
    processingTimelineDays: null,
    processingTimelineStatus: 'UNAVAILABLE',
    authority: {
      authorityType: 'SLSA',
      name: 'Tamil Nadu State Legal Services Authority (TNSLSA)',
      code: 'SLSA-TN',
      statutoryMandate: 'Tamil Nadu State Legal Services Authority Rules',
      officeLevel: 'State / UT',
      applicationChannel: 'TNSLSA / DLSA / TLSC',
      helpline: '15100',
    },
    geography: {
      jurisdictionLevel: 'state',
      jurisdictionCode: 'IN-TN',
      state: 'Tamil Nadu',
      district: null,
      taluk: null,
    },
    serviceCategory: 'ELIGIBILITY_INCOME_CEILING',
    effectivePeriod: {
      publicationDate: '2021-01-10',
      effectiveFrom: '2021-01-10',
      effectiveTo: '2024-06-30',
      lastVerifiedAt: '2026-11-15',
      supersededBy: 'rule-tn-slsa-income-2026',
      supersedes: null,
    },
    source: {
      sourceTitle: 'TNSLSA Archive Circular (2021)',
      officialUrl: 'https://www.tnlegalservices.tn.gov.in/',
      gazetteOrCircularRef: 'TNSLSA/2021/12H-OLD',
      conflictNote: null,
      missingFields: [],
    },
    verificationStatus: VERIFICATION_STATUS.VERIFIED,
    notes: 'Historical record preserved for audit; must not be used for current applications.',
  },
  {
    id: 'rule-tn-slsa-income-2026',
    recordKind: SOURCE_RECORD_KIND.OFFICIAL_RECORD,
    title: 'Tamil Nadu State Legal Services Authority (TNSLSA) — Current Annual Income Ceiling',
    plainTitle: 'Tamil Nadu current annual income limit for free legal aid',
    statuteSection: 'Section 12(h), LSA Act 1987 r/w Tamil Nadu SLSA Notification',
    statutoryExempt: false,
    applicableCategoryCodes: ['INCOME_BELOW_STATE_CEILING'],
    incomeCeilingInr: 300000,
    incomeCeilingStatus: 'SPECIFIED',
    feeAmountInr: 0,
    processingTimelineDays: null,
    processingTimelineStatus: 'UNAVAILABLE',
    authority: {
      authorityType: 'SLSA',
      name: 'Tamil Nadu State Legal Services Authority (TNSLSA)',
      code: 'SLSA-TN',
      statutoryMandate: 'Tamil Nadu State Legal Services Authority Rules',
      officeLevel: 'State / UT',
      applicationChannel: 'TNSLSA / DLSA / TLSC Front Office or LSAMS',
      helpline: '15100',
    },
    geography: {
      jurisdictionLevel: 'state',
      jurisdictionCode: 'IN-TN',
      state: 'Tamil Nadu',
      district: null,
      taluk: null,
    },
    serviceCategory: 'ELIGIBILITY_INCOME_CEILING',
    effectivePeriod: {
      publicationDate: '2024-07-01',
      effectiveFrom: '2024-07-01',
      effectiveTo: null,
      lastVerifiedAt: '2026-12-05',
      supersededBy: null,
      supersedes: 'rule-tn-slsa-income-2021-historical',
    },
    source: {
      sourceTitle: 'TNSLSA Official Eligibility Guidelines',
      officialUrl: 'https://www.tnlegalservices.tn.gov.in/',
      gazetteOrCircularRef: 'TNSLSA/2024/12H-REV',
      conflictNote: null,
      missingFields: [],
    },
    verificationStatus: VERIFICATION_STATUS.VERIFIED,
    notes: 'Current verified Tamil Nadu Section 12(h) ceiling.',
  },
  {
    id: 'rule-ka-slsa-income-stale',
    recordKind: SOURCE_RECORD_KIND.OFFICIAL_RECORD,
    title: 'Karnataka State Legal Services Authority (KSLSA) — Annual Income Ceiling (Needs Re-Verification)',
    plainTitle: 'Karnataka annual income limit (source needs fresh verification)',
    statuteSection: 'Section 12(h), LSA Act 1987 r/w Karnataka SLSA Rules',
    statutoryExempt: false,
    applicableCategoryCodes: ['INCOME_BELOW_STATE_CEILING'],
    incomeCeilingInr: 300000,
    incomeCeilingStatus: 'SPECIFIED',
    feeAmountInr: 0,
    processingTimelineDays: null,
    processingTimelineStatus: 'UNKNOWN',
    authority: {
      authorityType: 'SLSA',
      name: 'Karnataka State Legal Services Authority (KSLSA)',
      code: 'SLSA-KA',
      statutoryMandate: 'Karnataka State Legal Services Authorities Rules',
      officeLevel: 'State / UT',
      applicationChannel: 'KSLSA / DLSA / TLSC Front Office',
      helpline: '15100',
    },
    geography: {
      jurisdictionLevel: 'state',
      jurisdictionCode: 'IN-KA',
      state: 'Karnataka',
      district: null,
      taluk: null,
    },
    serviceCategory: 'ELIGIBILITY_INCOME_CEILING',
    effectivePeriod: {
      publicationDate: '2023-08-12',
      effectiveFrom: '2023-08-12',
      effectiveTo: null,
      lastVerifiedAt: '2026-04-10',
      supersededBy: null,
      supersedes: null,
    },
    source: {
      sourceTitle: 'Karnataka SLSA Eligibility Page (Last checked > 90 days ago)',
      officialUrl: 'https://kslsa.kar.nic.in/',
      gazetteOrCircularRef: 'KSLSA/Sec12(h)/2023',
      conflictNote: null,
      missingFields: [],
    },
    verificationStatus: VERIFICATION_STATUS.VERIFIED,
    notes:
      'Fixture testing stale verification (> 90 days since 2026-04-10). System must flag STALE and refuse to infer current eligibility.',
  },
  {
    id: 'rule-up-slsa-income-conflicting',
    recordKind: SOURCE_RECORD_KIND.OFFICIAL_RECORD,
    title: 'Uttar Pradesh State Legal Services Authority (UPSLSA) — Conflicting Circulars Flagged',
    plainTitle: 'Uttar Pradesh income limit (two official notices disagree — needs review)',
    statuteSection: 'Section 12(h), LSA Act 1987 r/w UP SLSA Rules',
    statutoryExempt: false,
    applicableCategoryCodes: ['INCOME_BELOW_STATE_CEILING'],
    incomeCeilingInr: null,
    incomeCeilingStatus: 'CONFLICTING',
    feeAmountInr: null,
    processingTimelineDays: null,
    processingTimelineStatus: 'UNKNOWN',
    authority: {
      authorityType: 'SLSA',
      name: 'Uttar Pradesh State Legal Services Authority (UPSLSA)',
      code: 'SLSA-UP',
      statutoryMandate: 'UP State Legal Services Authority Rules',
      officeLevel: 'State / UT',
      applicationChannel: 'UPSLSA / DLSA Front Office',
      helpline: '15100',
    },
    geography: {
      jurisdictionLevel: 'state',
      jurisdictionCode: 'IN-UP',
      state: 'Uttar Pradesh',
      district: null,
      taluk: null,
    },
    serviceCategory: 'ELIGIBILITY_INCOME_CEILING',
    effectivePeriod: {
      publicationDate: '2025-05-14',
      effectiveFrom: '2025-05-14',
      effectiveTo: null,
      lastVerifiedAt: '2026-12-08',
      supersededBy: null,
      supersedes: null,
    },
    source: {
      sourceTitle: 'UPSLSA Portal & District Notice Conflict',
      officialUrl: 'https://upslsa.up.nic.in/',
      gazetteOrCircularRef: 'UPSLSA/2025/Sec12H-CONFLICT',
      conflictNote:
        'State portal FAQ cites Rs. 3,00,000 while a district circular notice cites Rs. 1,00,000 pending gazette reconciliation. Verify directly with UPSLSA/DLSA.',
      missingFields: [],
    },
    verificationStatus: VERIFICATION_STATUS.CONFLICTING,
    notes:
      'Fixture testing CONFLICTING sources. System must refuse to infer income ceiling or eligibility.',
  },
  {
    id: 'rule-br-slsa-income-incomplete',
    recordKind: SOURCE_RECORD_KIND.OFFICIAL_RECORD,
    title: 'Bihar State Legal Services Authority (BSLSA) — Incomplete Source Metadata',
    plainTitle: 'Bihar income limit (missing verified official circular URL)',
    statuteSection: 'Section 12(h), LSA Act 1987',
    statutoryExempt: false,
    applicableCategoryCodes: ['INCOME_BELOW_STATE_CEILING'],
    incomeCeilingInr: null,
    incomeCeilingStatus: 'UNKNOWN',
    feeAmountInr: null,
    processingTimelineDays: null,
    processingTimelineStatus: 'UNAVAILABLE',
    authority: {
      authorityType: 'SLSA',
      name: 'Bihar State Legal Services Authority (BSLSA)',
      code: 'SLSA-BR',
      statutoryMandate: 'Bihar State Legal Services Authority Rules',
      officeLevel: 'State / UT',
      applicationChannel: 'BSLSA / District DLSA Front Office',
      helpline: '15100',
    },
    geography: {
      jurisdictionLevel: 'state',
      jurisdictionCode: 'IN-BR',
      state: 'Bihar',
      district: null,
      taluk: null,
    },
    serviceCategory: 'ELIGIBILITY_INCOME_CEILING',
    effectivePeriod: {
      publicationDate: null,
      effectiveFrom: null,
      effectiveTo: null,
      lastVerifiedAt: null,
      supersededBy: null,
      supersedes: null,
    },
    source: {
      sourceTitle: 'BSLSA Income Ceiling (Official Gazette PDF Pending Upload)',
      officialUrl: '',
      gazetteOrCircularRef: 'UNKNOWN',
      conflictNote: null,
      missingFields: ['officialUrl', 'effectiveFrom', 'incomeCeilingInr', 'lastVerifiedAt'],
    },
    verificationStatus: VERIFICATION_STATUS.INCOMPLETE,
    notes:
      'Fixture testing INCOMPLETE record. System must display UNKNOWN/UNAVAILABLE and refuse to infer eligibility or ceiling.',
  },
  {
    id: 'rule-wb-slsa-future-2027',
    recordKind: SOURCE_RECORD_KIND.OFFICIAL_RECORD,
    title: 'West Bengal State Legal Services Authority (WBSLSA) — Upcoming Draft Revision',
    plainTitle: 'West Bengal upcoming legal aid revision (not yet in force)',
    statuteSection: 'Section 12(h), LSA Act 1987 (Proposed 2027 Revision)',
    statutoryExempt: false,
    applicableCategoryCodes: ['INCOME_BELOW_STATE_CEILING'],
    incomeCeilingInr: 400000,
    incomeCeilingStatus: 'SPECIFIED',
    feeAmountInr: 0,
    processingTimelineDays: null,
    processingTimelineStatus: 'UNAVAILABLE',
    authority: {
      authorityType: 'SLSA',
      name: 'West Bengal State Legal Services Authority (WBSLSA)',
      code: 'SLSA-WB',
      statutoryMandate: 'West Bengal SLSA Draft Notification',
      officeLevel: 'State / UT',
      applicationChannel: 'WBSLSA / DLSA Front Office',
      helpline: '15100',
    },
    geography: {
      jurisdictionLevel: 'state',
      jurisdictionCode: 'IN-WB',
      state: 'West Bengal',
      district: null,
      taluk: null,
    },
    serviceCategory: 'ELIGIBILITY_INCOME_CEILING',
    effectivePeriod: {
      publicationDate: '2026-12-01',
      effectiveFrom: '2027-04-01',
      effectiveTo: null,
      lastVerifiedAt: '2026-12-10',
      supersededBy: null,
      supersedes: null,
    },
    source: {
      sourceTitle: 'WBSLSA Prospective Revision Notice',
      officialUrl: 'https://wbslsa.bangla.gov.in/',
      gazetteOrCircularRef: 'WBSLSA/2026/FUTURE-DRAFT',
      conflictNote: null,
      missingFields: [],
    },
    verificationStatus: VERIFICATION_STATUS.VERIFIED,
    notes:
      'Fixture testing FUTURE_EFFECTIVE rule (effective 2027-04-01). Must not be applied to current 2026 eligibility checks.',
  },
]);

/**
 * Official DLSA / SLSA / TLSC / NALSA Directory Fixtures (STRICTLY OFFICIAL_RECORD).
 */
export const OFFICIAL_DIRECTORY_ENTRIES = Object.freeze([
  {
    id: 'dir-nalsa-hq',
    recordKind: SOURCE_RECORD_KIND.OFFICIAL_RECORD,
    authority: {
      authorityType: 'NALSA',
      name: 'National Legal Services Authority (NALSA) & LSAMS Portal',
      code: 'NALSA-HQ',
      statutoryMandate: 'Legal Services Authorities Act, 1987',
      officeLevel: 'National',
      applicationChannel: 'Online LSAMS Portal & Toll-Free Helpline 15100',
      helpline: '15100',
    },
    geography: {
      jurisdictionLevel: 'national',
      jurisdictionCode: 'IN',
      state: 'National (All States & UTs)',
      district: 'New Delhi (National HQ)',
      taluk: null,
    },
    serviceCategories: [
      'ELIGIBILITY_INCOME_CEILING',
      'PRE_LITIGATION_COUNSELING',
      'COURT_REPRESENTATION',
      'LOK_ADALAT_CONCILIATION',
    ],
    address: 'Jaisalmer House, 26 Man Singh Road, New Delhi',
    officeHours: 'Monday–Friday, 09:30–18:00 (Helpline 15100)',
    frontOfficeAvailable: true,
    accessibilityNotes: 'Online LSAMS portal supports screen-reader navigation; toll-free 15100 routing.',
    effectivePeriod: {
      publicationDate: '2024-01-15',
      effectiveFrom: '2024-01-15',
      effectiveTo: null,
      lastVerifiedAt: '2026-12-10',
      supersededBy: null,
      supersedes: null,
    },
    source: {
      sourceTitle: 'NALSA Official Portal & LSAMS Application System',
      officialUrl: 'https://nalsa.gov.in/lsams/',
      conflictNote: null,
      missingFields: [],
    },
    verificationStatus: VERIFICATION_STATUS.VERIFIED,
  },
  {
    id: 'dir-dl-dslsa-hq',
    recordKind: SOURCE_RECORD_KIND.OFFICIAL_RECORD,
    authority: {
      authorityType: 'SLSA',
      name: 'Delhi State Legal Services Authority (DSLSA)',
      code: 'SLSA-DL',
      statutoryMandate: 'Section 6, Legal Services Authorities Act, 1987',
      officeLevel: 'State / UT',
      applicationChannel: 'Central Office & District Court Front Offices',
      helpline: '1516',
    },
    geography: {
      jurisdictionLevel: 'state',
      jurisdictionCode: 'IN-DL',
      state: 'Delhi',
      district: 'Central Delhi',
      taluk: null,
    },
    serviceCategories: [
      'ELIGIBILITY_INCOME_CEILING',
      'PRE_LITIGATION_COUNSELING',
      'COURT_REPRESENTATION',
      'VICTIM_COMPENSATION_ASSISTANCE',
      'LOK_ADALAT_CONCILIATION',
    ],
    address: 'Rouse Avenue Court Complex, Deen Dayal Upadhyaya Marg, New Delhi',
    officeHours: 'Court working days, 10:00–17:00',
    frontOfficeAvailable: true,
    accessibilityNotes: 'Lift access and Front Office PLV desk available at court complex.',
    effectivePeriod: {
      publicationDate: '2025-01-10',
      effectiveFrom: '2025-01-10',
      effectiveTo: null,
      lastVerifiedAt: '2026-12-01',
      supersededBy: null,
      supersedes: null,
    },
    source: {
      sourceTitle: 'DSLSA Official Contact Directory',
      officialUrl: 'https://dslsa.org/contact-us/',
      conflictNote: null,
      missingFields: [],
    },
    verificationStatus: VERIFICATION_STATUS.VERIFIED,
  },
  {
    id: 'dir-dl-central-dlsa',
    recordKind: SOURCE_RECORD_KIND.OFFICIAL_RECORD,
    authority: {
      authorityType: 'DLSA',
      name: 'DLSA Central District (Tis Hazari Courts)',
      code: 'DLSA-DL-CENTRAL',
      statutoryMandate: 'Section 9, Legal Services Authorities Act, 1987',
      officeLevel: 'District',
      applicationChannel: 'Front Office Counter, Tis Hazari Court Complex',
      helpline: '1516',
    },
    geography: {
      jurisdictionLevel: 'district',
      jurisdictionCode: 'IN-DL-CD',
      state: 'Delhi',
      district: 'Central Delhi',
      taluk: null,
    },
    serviceCategories: [
      'PRE_LITIGATION_COUNSELING',
      'COURT_REPRESENTATION',
      'LOK_ADALAT_CONCILIATION',
      'MEDIATION_ADR',
    ],
    address: 'Room 287, 2nd Floor, Tis Hazari Courts, Delhi',
    officeHours: 'Court working days, 10:00–17:00',
    frontOfficeAvailable: true,
    accessibilityNotes: 'Ground-floor ramp to main building; elevator to 2nd floor.',
    effectivePeriod: {
      publicationDate: '2025-02-01',
      effectiveFrom: '2025-02-01',
      effectiveTo: null,
      lastVerifiedAt: '2026-12-03',
      supersededBy: null,
      supersedes: null,
    },
    source: {
      sourceTitle: 'DSLSA District Authorities Directory',
      officialUrl: 'https://dslsa.org/central-district/',
      conflictNote: null,
      missingFields: [],
    },
    verificationStatus: VERIFICATION_STATUS.VERIFIED,
  },
  {
    id: 'dir-mh-pune-dlsa',
    recordKind: SOURCE_RECORD_KIND.OFFICIAL_RECORD,
    authority: {
      authorityType: 'DLSA',
      name: 'District Legal Services Authority, Pune',
      code: 'DLSA-MH-PUNE',
      statutoryMandate: 'Section 9, Legal Services Authorities Act, 1987',
      officeLevel: 'District',
      applicationChannel: 'District Court Front Office, Shivajinagar',
      helpline: '15100',
    },
    geography: {
      jurisdictionLevel: 'district',
      jurisdictionCode: 'IN-MH-PU',
      state: 'Maharashtra',
      district: 'Pune',
      taluk: null,
    },
    serviceCategories: [
      'ELIGIBILITY_INCOME_CEILING',
      'COURT_REPRESENTATION',
      'LOK_ADALAT_CONCILIATION',
      'MEDIATION_ADR',
      'VICTIM_COMPENSATION_ASSISTANCE',
    ],
    address: 'District & Sessions Court Building, Shivajinagar, Pune',
    officeHours: 'Monday–Saturday (except 2nd/4th Saturday), 10:30–17:30',
    frontOfficeAvailable: true,
    accessibilityNotes: 'Ground-floor legal aid desk near main court gate.',
    effectivePeriod: {
      publicationDate: '2025-03-01',
      effectiveFrom: '2025-03-01',
      effectiveTo: null,
      lastVerifiedAt: '2026-11-25',
      supersededBy: null,
      supersedes: null,
    },
    source: {
      sourceTitle: 'Maharashtra SLSA District Directory',
      officialUrl: 'https://legalservices.maharashtra.gov.in/',
      conflictNote: null,
      missingFields: [],
    },
    verificationStatus: VERIFICATION_STATUS.VERIFIED,
  },
  {
    id: 'dir-mh-baramati-tlsc',
    recordKind: SOURCE_RECORD_KIND.OFFICIAL_RECORD,
    authority: {
      authorityType: 'TLSC',
      name: 'Taluk Legal Services Committee (TLSC), Baramati',
      code: 'TLSC-MH-BARAMATI',
      statutoryMandate: 'Section 11A, Legal Services Authorities Act, 1987',
      officeLevel: 'Local / Taluk',
      applicationChannel: 'Civil & Criminal Court Complex, Baramati',
      helpline: '15100',
    },
    geography: {
      jurisdictionLevel: 'local',
      jurisdictionCode: 'IN-MH-PU-BARAMATI',
      state: 'Maharashtra',
      district: 'Pune',
      taluk: 'Baramati',
    },
    serviceCategories: [
      'PRE_LITIGATION_COUNSELING',
      'COURT_REPRESENTATION',
      'LOK_ADALAT_CONCILIATION',
    ],
    address: 'Taluk Court Premises, Baramati, District Pune',
    officeHours: 'Court working days, 10:30–17:30',
    frontOfficeAvailable: true,
    accessibilityNotes: 'PLV assistance desk at Taluk Court entrance.',
    effectivePeriod: {
      publicationDate: '2025-04-12',
      effectiveFrom: '2025-04-12',
      effectiveTo: null,
      lastVerifiedAt: '2026-11-26',
      supersededBy: null,
      supersedes: null,
    },
    source: {
      sourceTitle: 'Pune District Court TLSC Listing',
      officialUrl: 'https://pune.dcourts.gov.in/',
      conflictNote: null,
      missingFields: [],
    },
    verificationStatus: VERIFICATION_STATUS.VERIFIED,
  },
  {
    id: 'dir-tn-chennai-dlsa',
    recordKind: SOURCE_RECORD_KIND.OFFICIAL_RECORD,
    authority: {
      authorityType: 'DLSA',
      name: 'District Legal Services Authority, Chennai',
      code: 'DLSA-TN-CHENNAI',
      statutoryMandate: 'Section 9, Legal Services Authorities Act, 1987',
      officeLevel: 'District',
      applicationChannel: 'High Court Campus Legal Aid Building',
      helpline: '15100',
    },
    geography: {
      jurisdictionLevel: 'district',
      jurisdictionCode: 'IN-TN-CH',
      state: 'Tamil Nadu',
      district: 'Chennai',
      taluk: null,
    },
    serviceCategories: [
      'ELIGIBILITY_INCOME_CEILING',
      'PRE_LITIGATION_COUNSELING',
      'COURT_REPRESENTATION',
      'MEDIATION_ADR',
    ],
    address: 'ADR Centre Building, High Court Campus, Chennai',
    officeHours: 'Monday–Friday, 10:00–17:45',
    frontOfficeAvailable: true,
    accessibilityNotes: 'Accessible ground-floor reception at ADR Centre.',
    effectivePeriod: {
      publicationDate: '2025-06-01',
      effectiveFrom: '2025-06-01',
      effectiveTo: null,
      lastVerifiedAt: '2026-12-05',
      supersededBy: null,
      supersedes: null,
    },
    source: {
      sourceTitle: 'TNSLSA Chennai DLSA Directory',
      officialUrl: 'https://www.tnlegalservices.tn.gov.in/',
      conflictNote: null,
      missingFields: [],
    },
    verificationStatus: VERIFICATION_STATUS.VERIFIED,
  },
  {
    id: 'dir-ka-bengaluru-dlsa-stale',
    recordKind: SOURCE_RECORD_KIND.OFFICIAL_RECORD,
    authority: {
      authorityType: 'DLSA',
      name: 'DLSA Bengaluru Urban (Needs Fresh Verification)',
      code: 'DLSA-KA-BLR',
      statutoryMandate: 'Section 9, Legal Services Authorities Act, 1987',
      officeLevel: 'District',
      applicationChannel: 'City Civil Court Complex, Bengaluru',
      helpline: '15100',
    },
    geography: {
      jurisdictionLevel: 'district',
      jurisdictionCode: 'IN-KA-BLR',
      state: 'Karnataka',
      district: 'Bengaluru Urban',
      taluk: null,
    },
    serviceCategories: ['COURT_REPRESENTATION', 'LOK_ADALAT_CONCILIATION'],
    address: 'ADR Building, City Civil Court Complex, Bengaluru',
    officeHours: 'Court working days (confirm current hours via KSLSA)',
    frontOfficeAvailable: true,
    accessibilityNotes: 'UNKNOWN (pending fresh verification)',
    effectivePeriod: {
      publicationDate: '2024-05-01',
      effectiveFrom: '2024-05-01',
      effectiveTo: null,
      lastVerifiedAt: '2026-04-12',
      supersededBy: null,
      supersedes: null,
    },
    source: {
      sourceTitle: 'KSLSA District Contact Listing',
      officialUrl: 'https://kslsa.kar.nic.in/',
      conflictNote: null,
      missingFields: [],
    },
    verificationStatus: VERIFICATION_STATUS.VERIFIED,
  },
  {
    id: 'dir-up-lucknow-dlsa-conflicting',
    recordKind: SOURCE_RECORD_KIND.OFFICIAL_RECORD,
    authority: {
      authorityType: 'DLSA',
      name: 'DLSA Lucknow (Room / Desk Relocation Conflict)',
      code: 'DLSA-UP-LKO',
      statutoryMandate: 'Section 9, Legal Services Authorities Act, 1987',
      officeLevel: 'District',
      applicationChannel: 'District Court Complex, Kaiserbagh, Lucknow',
      helpline: '15100',
    },
    geography: {
      jurisdictionLevel: 'district',
      jurisdictionCode: 'IN-UP-LKO',
      state: 'Uttar Pradesh',
      district: 'Lucknow',
      taluk: null,
    },
    serviceCategories: ['PRE_LITIGATION_COUNSELING', 'COURT_REPRESENTATION'],
    address: 'CONFLICTING: ADR Bhawan Ground Floor vs. Old Collectorate Annex',
    officeHours: 'UNAVAILABLE (confirm current desk timing at court gate)',
    frontOfficeAvailable: true,
    accessibilityNotes: 'CONFLICTING reports on ground-floor relocation.',
    effectivePeriod: {
      publicationDate: '2025-07-01',
      effectiveFrom: '2025-07-01',
      effectiveTo: null,
      lastVerifiedAt: '2026-12-06',
      supersededBy: null,
      supersedes: null,
    },
    source: {
      sourceTitle: 'Lucknow District Court & UPSLSA Listings',
      officialUrl: 'https://lucknow.dcourts.gov.in/',
      conflictNote:
        'District portal and state listing cite different building wings for Front Office intake.',
      missingFields: [],
    },
    verificationStatus: VERIFICATION_STATUS.CONFLICTING,
  },
  {
    id: 'dir-br-patna-dlsa-incomplete',
    recordKind: SOURCE_RECORD_KIND.OFFICIAL_RECORD,
    authority: {
      authorityType: 'DLSA',
      name: 'DLSA Patna (Incomplete Official Metadata)',
      code: 'DLSA-BR-PAT',
      statutoryMandate: 'Section 9, Legal Services Authorities Act, 1987',
      officeLevel: 'District',
      applicationChannel: 'Civil Court Campus, Patna',
      helpline: '15100',
    },
    geography: {
      jurisdictionLevel: 'district',
      jurisdictionCode: 'IN-BR-PAT',
      state: 'Bihar',
      district: 'Patna',
      taluk: null,
    },
    serviceCategories: ['COURT_REPRESENTATION'],
    address: 'Civil Court Campus, Patna (exact room UNKNOWN)',
    officeHours: 'UNKNOWN',
    frontOfficeAvailable: null,
    accessibilityNotes: 'UNAVAILABLE',
    effectivePeriod: {
      publicationDate: null,
      effectiveFrom: null,
      effectiveTo: null,
      lastVerifiedAt: null,
      supersededBy: null,
      supersedes: null,
    },
    source: {
      sourceTitle: 'BSLSA Patna Directory (Pending Official URL Verification)',
      officialUrl: '',
      conflictNote: null,
      missingFields: ['officialUrl', 'effectiveFrom', 'officeHours', 'lastVerifiedAt'],
    },
    verificationStatus: VERIFICATION_STATUS.INCOMPLETE,
  },
]);

/**
 * Community Observations Fixtures (STRICTLY COMMUNITY_OBSERVATION — never authoritative).
 */
export const COMMUNITY_OBSERVATION_FIXTURES = Object.freeze([
  {
    id: 'obs-dl-tis-hazari-ramp',
    recordKind: SOURCE_RECORD_KIND.COMMUNITY_OBSERVATION,
    targetId: 'dir-dl-central-dlsa',
    state: 'Delhi',
    district: 'Central Delhi',
    category: 'ACCESSIBILITY_AND_QUEUE',
    title: 'Front Office PLV desk signage near Gate 2',
    notes:
      'Observed directional board toward Room 287 and wheelchair ramp access open during morning session.',
    visibility: OBSERVATION_VISIBILITY.MODERATED_PUBLIC,
    createdBy: 'citizen-demo-1',
    createdAt: '2026-12-04T10:30:00+05:30',
    moderatedBy: 'mod-civic-1',
    moderatedAt: '2026-12-04T15:00:00+05:30',
    moderationRationale: 'Non-PII factual accessibility observation approved for public display.',
  },
  {
    id: 'obs-mh-pune-private-sample',
    recordKind: SOURCE_RECORD_KIND.COMMUNITY_OBSERVATION,
    targetId: 'dir-mh-pune-dlsa',
    state: 'Maharashtra',
    district: 'Pune',
    category: 'COUNTER_WAIT_TIME',
    title: 'Private reminder on Shivajinagar court token counter',
    notes: 'Token counter opens before 11:00; kept private in personal workspace.',
    visibility: OBSERVATION_VISIBILITY.PRIVATE,
    createdBy: 'guest',
    createdAt: '2026-12-09T11:15:00+05:30',
    moderatedBy: null,
    moderatedAt: null,
    moderationRationale: null,
  },
]);

/**
 * Initial Human Review Queue Fixtures.
 */
export const REVIEW_QUEUE_FIXTURES = Object.freeze([
  {
    id: 'rq-lsa-001',
    targetId: 'rule-up-slsa-income-conflicting',
    targetKind: 'ELIGIBILITY_RULE',
    reportType: REVIEW_QUEUE_TYPE.CONFLICT,
    status: REVIEW_QUEUE_STATUS.PENDING_REVIEW,
    summary: 'UPSLSA portal FAQ shows Rs. 3,00,000 while district notice shows Rs. 1,00,000.',
    conflictingClaim: 'Two official UP legal aid pages list different Section 12(h) ceilings.',
    evidenceUrl: 'https://upslsa.up.nic.in/',
    submittedBy: 'plv-reviewer-1',
    submittedAt: '2026-12-08T14:20:00+05:30',
    duplicateCount: 1,
    resolvedBy: null,
    resolvedAt: null,
    resolutionNotes: null,
  },
  {
    id: 'rq-lsa-002',
    targetId: 'rule-ka-slsa-income-stale',
    targetKind: 'ELIGIBILITY_RULE',
    reportType: REVIEW_QUEUE_TYPE.OUTDATED_ENTRY,
    status: REVIEW_QUEUE_STATUS.PENDING_REVIEW,
    summary: 'KSLSA rule last verified on 2026-04-10 (> 90 days ago); needs fresh check.',
    conflictingClaim: null,
    evidenceUrl: 'https://kslsa.kar.nic.in/',
    submittedBy: 'citizen-audit-2',
    submittedAt: '2026-12-12T09:45:00+05:30',
    duplicateCount: 1,
    resolvedBy: null,
    resolvedAt: null,
    resolutionNotes: null,
  },
]);
