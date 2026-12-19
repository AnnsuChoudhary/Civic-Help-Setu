/**
 * Land Mutation Delay and Revenue Record Correction Case Planner (#3808)
 *
 * Reusable data model, Central/State/Local rule layering, official source metadata,
 * inheritance/sale/partition/map checklists, plain-language glossary, multilingual copy
 * (en/hi/bn/ta), and realistic edge-case fixtures (missing data, changed rules,
 * stale links, conflicting rules, and state variations).
 *
 * Guardrails:
 * - No eligibility, deadline, fee, or benefit amount is surfaced without a dated,
 *   verified official source.
 * - Unknown, incomplete, stale, changed, or conflicting rules are explicitly marked
 *   for human verification.
 * - Informational guidance only: clearly separated from official portal submission
 *   and legal advice.
 * - Zero credentials or unnecessary identity data: never requests OTPs, passwords,
 *   Aadhaar, PAN, phone numbers, email addresses, or bank details.
 */

import { INDIAN_STATES_AND_UTS, JURISDICTION_LEVEL_LABELS } from './jurisdictions.js';

export { INDIAN_STATES_AND_UTS, JURISDICTION_LEVEL_LABELS };

export const SCHEMA_VERSION = 1;

export const RULE_SCOPE_TIER = Object.freeze({
  CENTRAL: 'CENTRAL',
  STATE: 'STATE',
  LOCAL: 'LOCAL',
});

export const CASE_CLASSIFICATION = Object.freeze({
  UNDISPUTED_MUTATION: {
    id: 'UNDISPUTED_MUTATION',
    label: 'Uncontested Land Mutation (Aavivadit Dakhil-Kharij / Ferfar)',
    plainLabel: 'Routine name transfer in revenue records with no ownership objection',
    competentForum: 'Tehsildar / Naib Tehsildar / Circle Officer / Talathi-Circle Officer',
  },
  CONTESTED_MUTATION: {
    id: 'CONTESTED_MUTATION',
    label: 'Contested Land Mutation (Vivadit / Objection Filed)',
    plainLabel: 'Name transfer where an objection, rival heir, or stay notice has been raised',
    competentForum: 'Revenue Court (Tehsildar / Naib Tehsildar / Circle Officer) -> First Appeal (SDM / RDO / DCLR)',
  },
  MAP_CORRECTION: {
    id: 'MAP_CORRECTION',
    label: 'Revenue Map / Area / Boundary Correction (Naksha / FMB / Tippan)',
    plainLabel: 'Parcel shape, area, or survey boundary mismatch between physical land and revenue map',
    competentForum: 'Survey & Settlement / Land Records Office / District Inspector of Land Records / Collector (Map Correction)',
  },
  TITLE_DISPUTE: {
    id: 'TITLE_DISPUTE',
    label: 'Substantive Title / Ownership Dispute (Outside Revenue Court)',
    plainLabel: 'Dispute over who legally owns the land, forged deeds, or contested wills requiring civil court adjudication',
    competentForum: 'Competent Civil Court (plus Legal Services Authority if eligible for free legal aid)',
  },
});

export const MUTATION_PATHWAYS = Object.freeze({
  SALE_TRANSFER: {
    id: 'SALE_TRANSFER',
    label: 'Registered Sale / Gift / Exchange Deed',
    plainLabel: 'Transfer after buying or receiving property via registered deed',
  },
  INHERITANCE_SUCCESSION: {
    id: 'INHERITANCE_SUCCESSION',
    label: 'Inheritance / Succession (Wirasat / Varasai / Fauti)',
    plainLabel: 'Transfer to legal heirs after demise of recorded landholder',
  },
  PARTITION_CO_SHARER: {
    id: 'PARTITION_CO_SHARER',
    label: 'Co-Sharer Partition (Batwara / Mutual Division)',
    plainLabel: 'Dividing joint family or shared khata land into separate shares',
  },
  COURT_DECREE_ACQUISITION: {
    id: 'COURT_DECREE_ACQUISITION',
    label: 'Civil Court Decree / Statutory Acquisition Order',
    plainLabel: 'Updating revenue entries to reflect a final court decree or acquisition award',
  },
  MAP_BOUNDARY_CORRECTION: {
    id: 'MAP_BOUNDARY_CORRECTION',
    label: 'Map / Area / Survey Boundary Correction',
    plainLabel: 'Correcting parcel area, survey boundary, or Bhu-Naksha / FMB discrepancy',
  },
  TITLE_DISPUTE_SCREENING: {
    id: 'TITLE_DISPUTE_SCREENING',
    label: 'Title Dispute & Civil Court Referral Screening',
    plainLabel: 'Screening ownership disputes that revenue mutation officers cannot decide',
  },
});

export const VERIFICATION_STATUS = Object.freeze({
  VERIFIED: 'VERIFIED',
  STALE: 'STALE',
  CONFLICTING: 'CONFLICTING',
  INCOMPLETE: 'INCOMPLETE',
  UNVERIFIED: 'UNVERIFIED',
});

export const EFFECTIVE_LIFECYCLE_STATUS = Object.freeze({
  CURRENT: 'CURRENT',
  CHANGED_SUPERSEDED: 'CHANGED_SUPERSEDED',
  FUTURE_EFFECTIVE: 'FUTURE_EFFECTIVE',
  HISTORICAL: 'HISTORICAL',
  UNKNOWN: 'UNKNOWN',
});

export const LINK_HEALTH_STATUS = Object.freeze({
  ACTIVE: 'ACTIVE',
  STALE_LINK: 'STALE_LINK',
  UNREACHABLE: 'UNREACHABLE',
  UNKNOWN: 'UNKNOWN',
});

export const MILESTONE_TYPES = Object.freeze([
  'APPLICATION_SUBMITTED',
  'NOTICE_RECEIVED',
  'RESPONSE_SUBMITTED',
  'HEARING_SCHEDULED',
  'ORDER_PASSED',
  'APPEAL_FILED',
  'MAP_SURVEY_INSPECTION',
]);

export const REVIEW_QUEUE_TYPE = Object.freeze({
  CORRECTION: 'CORRECTION',
  CONFLICT: 'CONFLICT',
  STALE_SOURCE: 'STALE_SOURCE',
  BROKEN_LINK: 'BROKEN_LINK',
  MISSING_RULE: 'MISSING_RULE',
});

export const REVIEW_QUEUE_STATUS = Object.freeze({
  PENDING_REVIEW: 'PENDING_REVIEW',
  UNDER_REVIEW: 'UNDER_REVIEW',
  RESOLVED_ACCEPTED: 'RESOLVED_ACCEPTED',
  RESOLVED_REJECTED: 'RESOLVED_REJECTED',
});

export const STALE_VERIFICATION_DAYS = 90;
export const EXPIRING_SOON_DAYS = 75;

export const AUTHORITATIVE_GUARDRAIL_NOTICE =
  'Informational guidance only: This planner does NOT submit applications to any government revenue portal and does NOT provide legal advice. Mutation records are fiscal/revenue entries and do not establish legal title. Eligibility, deadlines, and fees are shown only when backed by a dated, verified official source.';

export const PRIVACY_GUARDRAIL_NOTICE =
  'Privacy protection: Private case notes and manual milestone logs stay on your device only after explicit opt-in consent. Never enter OTPs, portal passwords, Aadhaar, PAN, Voter ID, phone numbers, email addresses, or bank account details.';

export const SUPPORTED_PLANNER_LANGUAGES = Object.freeze([
  { code: 'en', label: 'English', nativeLabel: 'English' },
  { code: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी' },
  { code: 'bn', label: 'Bengali', nativeLabel: 'বাংলা' },
  { code: 'ta', label: 'Tamil', nativeLabel: 'தமிழ்' },
]);

export const PLANNER_TRANSLATIONS = Object.freeze({
  en: {
    title: 'Land Mutation Delay & Revenue Record Correction Case Planner',
    subtitle:
      'Distinguish mutation, map correction, and title disputes; review Central, State, and Local rules with dated official sources; prepare document checklists; and track notices, hearings, and appeals privately.',
    plainToggle: 'Plain-Language Mode',
    lowBandwidthToggle: 'Low-Bandwidth Mode',
    printButton: 'Print Case Summary',
    exportMdButton: 'Download Summary (.md)',
    exportJsonButton: 'Download Case Data (.json)',
    offlineBadge: 'Offline Mode (cached reference rules active)',
    onlineBadge: 'Online',
    tabs: {
      triage: '1. Classify & Journey',
      rules: '2. Rules & Office Routing',
      checklist: '3. Document Checklists',
      tracker: '4. Notices & Appeal Tracker',
      summary: '5. Printable Case Summary',
      glossary_review: '6. Glossary & Human Review',
    },
    consentPrompt:
      'Save private case notes, application references, notices, responses, and appeal milestones locally on this device (requires explicit consent; never stores OTPs or Aadhaar/PAN).',
    grantConsent: 'Enable Local Private Save',
    revokeConsent: 'Withdraw Consent & Purge Data',
    humanVerificationBanner:
      'Human verification required: One or more rules for this selection are missing, stale, changed, or conflicting. Unverified deadlines and fees are intentionally hidden.',
  },
  hi: {
    title: 'भूमि दाखिल-खारिज (म्यूटेशन) विलंब और राजस्व अभिलेख सुधार केस प्लानर',
    subtitle:
      'दाखिल-खारिज, नक्शा सुधार और स्वामित्व (टाइटल) विवाद में अंतर समझें; केंद्र, राज्य और स्थानीय नियम दिनांकित आधिकारिक स्रोत के साथ देखें; दस्तावेज़ सूची बनाएं और नोटिस, सुनवाई व अपील ट्रैक करें।',
    plainToggle: 'सरल भाषा मोड',
    lowBandwidthToggle: 'कम-बैंडविड्थ मोड',
    printButton: 'केस सारांश प्रिंट करें',
    exportMdButton: 'सारांश डाउनलोड (.md)',
    exportJsonButton: 'केस डेटा डाउनलोड (.json)',
    offlineBadge: 'ऑफ़लाइन मोड (सहेजे गए नियम सक्रिय)',
    onlineBadge: 'ऑनलाइन',
    tabs: {
      triage: '1. वर्गीकरण और चरण',
      rules: '2. नियम और कार्यालय रूटिंग',
      checklist: '3. दस्तावेज़ जांच सूची',
      tracker: '4. नोटिस और अपील ट्रैकर',
      summary: '5. प्रिंट करने योग्य सारांश',
      glossary_review: '6. शब्दावली और समीक्षा कतार',
    },
    consentPrompt:
      'निजी केस नोट्स, आवेदन संदर्भ, नोटिस और अपील चरण केवल इस डिवाइस पर सहेजें (सहमति आवश्यक; OTP या आधार/पैन कभी सहेजा नहीं जाता)।',
    grantConsent: 'लोकल निजी सेव सक्षम करें',
    revokeConsent: 'सहमति वापस लें और डेटा मिटाएं',
    humanVerificationBanner:
      'मानव सत्यापन आवश्यक: इस चयन के कुछ नियम अधूरे, पुराने, बदले हुए या परस्पर विरोधी हैं। असत्यापित समय-सीमा और शुल्क छिपाए गए हैं।',
  },
  bn: {
    title: 'জমি নামজারি (মিউটেশন) বিলম্ব ও রাজস্ব রেকর্ড সংশোধন কেস প্ল্যানার',
    subtitle:
      'নামজারি, নকশা সংশোধন এবং স্বত্ব (টাইটেল) বিরোধের পার্থক্য বুঝুন; তারিখযুক্ত সরকারি উৎসসহ কেন্দ্র, রাজ্য ও স্থানীয় নিয়ম দেখুন; নথির তালিকা তৈরি করুন ও নোটিশ-শুনানি-আপিল ট্র্যাক করুন।',
    plainToggle: 'সহজ ভাষা মোড',
    lowBandwidthToggle: 'লো-ব্যান্ডউইথ মোড',
    printButton: 'কেস সারাংশ প্রিন্ট করুন',
    exportMdButton: 'সারাংশ ডাউনলোড (.md)',
    exportJsonButton: 'কেস ডেটা ডাউনলোড (.json)',
    offlineBadge: 'অফলাইন মোড (সংরক্ষিত নিয়ম সক্রিয়)',
    onlineBadge: 'অনলাইন',
    tabs: {
      triage: '1. শ্রেণিবিন্যাস ও ধাপ',
      rules: '2. নিয়ম ও অফিস রাউটিং',
      checklist: '3. নথির চেকলিস্ট',
      tracker: '4. নোটিশ ও আপিল ট্র্যাকার',
      summary: '5. প্রিন্টযোগ্য সারাংশ',
      glossary_review: '6. শব্দকোষ ও মানব পর্যালোচনা',
    },
    consentPrompt:
      'ব্যক্তিগত কেস নোট, আবেদন নম্বর, নোটিশ ও আপিল ধাপ শুধুমাত্র এই ডিভাইসে সংরক্ষণ করুন (সম্মতি প্রয়োজন; OTP বা আধার/প্যান নয়)।',
    grantConsent: 'লোকাল প্রাইভেট সেভ চালু করুন',
    revokeConsent: 'সম্মতি প্রত্যাহার ও ডেটা মুছুন',
    humanVerificationBanner:
      'মানব যাচাইকরণ প্রয়োজন: এই নির্বাচনের কিছু নিয়ম অনুপস্থিত, পুরানো, পরিবর্তিত বা পরস্পরবিরোধী। অযাচাইকৃত সময়সীমা ও ফি গোপন রাখা হয়েছে।',
  },
  ta: {
    title: 'நில பட்டா மாற்றம் (மியூட்டேஷன்) தாமதம் & வருவாய் ஆவண திருத்த வழிகாட்டி',
    subtitle:
      'பட்டா மாற்றம், வரைபட திருத்தம் மற்றும் உரிமை தகராறு ஆகியவற்றை வேறுபடுத்துங்கள்; மத்திய, மாநில மற்றும் உள்ளூர் விதிகளை அதிகாரப்பூர்வ ஆதார தேதியுடன் பாருங்கள்; ஆவணப் பட்டியல் மற்றும் மேல்முறையீட்டை கண்காணியுங்கள்.',
    plainToggle: 'எளிய மொழி முறை',
    lowBandwidthToggle: 'குறைந்த அலைவரிசை முறை',
    printButton: 'வழக்கு சுருக்கத்தை அச்சிடு',
    exportMdButton: 'சுருக்கம் பதிவிறக்கு (.md)',
    exportJsonButton: 'தரவு பதிவிறக்கு (.json)',
    offlineBadge: 'ஆஃப்லைன் முறை (சேமிக்கப்பட்ட விதிகள் செயலில்)',
    onlineBadge: 'ஆன்லைன்',
    tabs: {
      triage: '1. வகைப்படுத்தல் & படிநிலைகள்',
      rules: '2. விதிகள் & அலுவலக வழித்தடம்',
      checklist: '3. ஆவண சரிபார்ப்பு பட்டியல்',
      tracker: '4. அறிவிப்பு & மேல்முறையீடு',
      summary: '5. அச்சிடக்கூடிய சுருக்கம்',
      glossary_review: '6. சொற்களஞ்சியம் & மனித மதிப்பாய்வு',
    },
    consentPrompt:
      'தனிப்பட்ட வழக்கு குறிப்புகள், விண்ணப்ப எண்கள் மற்றும் மேல்முறையீட்டு நிலைகளை இந்த சாதனத்தில் மட்டும் சேமிக்கவும் (ஒப்புதல் தேவை; OTP அல்லது ஆதார்/பான் சேமிக்கப்படாது).',
    grantConsent: 'உள்ளூர் தனிப்பட்ட சேமிப்பை இயக்கு',
    revokeConsent: 'ஒப்புதலை திரும்பப் பெற்று தரவை அழி',
    humanVerificationBanner:
      'மனித சரிபார்ப்பு தேவை: தேர்ந்தெடுக்கப்பட்ட சில விதிகள் விடுபட்டுள்ளன, காலாவதியானவை, மாற்றப்பட்டவை அல்லது முரண்படுகின்றன. சரிபார்க்கப்படாத காலக்கெடு மற்றும் கட்டணங்கள் மறைக்கப்பட்டுள்ளன.',
  },
});

export const USER_JOURNEY_STEPS = Object.freeze([
  {
    stepNumber: 1,
    id: 'classify-issue',
    title: 'Distinguish Mutation, Map Correction, or Title Dispute',
    plainSummary:
      'Confirm whether you need a revenue name update (mutation), a parcel shape/area correction (map correction), or a civil court title decision (title dispute).',
  },
  {
    stepNumber: 2,
    id: 'select-jurisdiction',
    title: 'Select State, District & Acquisition Pathway',
    plainSummary:
      'Pick your State/UT, District (optional), and pathway (Sale, Inheritance, Partition, Court Decree, or Map Correction).',
  },
  {
    stepNumber: 3,
    id: 'inspect-layered-rules',
    title: 'Inspect Central, State & Local Rules and Source Freshness',
    plainSummary:
      'Review separated Central, State, and Local rules, check effective and last-verified dates, and heed any stale, changed, conflicting, or missing-rule warnings.',
  },
  {
    stepNumber: 4,
    id: 'prepare-checklist',
    title: 'Gather Pathway-Specific Documents',
    plainSummary:
      'Use the tailored Sale, Inheritance, Partition, or Map Correction checklist before visiting the revenue office or official state portal.',
  },
  {
    stepNumber: 5,
    id: 'route-to-office',
    title: 'Verify Receiving Office & Appeal Hierarchy',
    plainSummary:
      'Identify the competent Tehsildar/Circle Officer/Talathi/Survey office and the First & Second Appellate authority if delayed or rejected.',
  },
  {
    stepNumber: 6,
    id: 'track-milestones',
    title: 'Log Application Reference, Notices, Responses & Appeals',
    plainSummary:
      'Manually track your portal reference ID, proclamation (Istihar) notice date, written objections/responses, hearing dates, and appeal deadlines.',
  },
  {
    stepNumber: 7,
    id: 'print-summary',
    title: 'Generate Printable Case Summary & Flag Outdated Rules',
    plainSummary:
      'Print or download a clean chronology for office visits or legal-aid consultations, and submit corrections if any rule or link looks outdated.',
  },
]);

export const LAND_MUTATION_GLOSSARY = Object.freeze([
  {
    term: 'Mutation (Dakhil-Kharij / Ferfar / Namantaran)',
    plainMeaning:
      'Updating the government land revenue register to record a new holder for land tax and administrative purposes after sale, inheritance, partition, or court decree.',
    caution: 'Mutation does NOT create or extinguish legal ownership (title).',
  },
  {
    term: 'Title vs. Revenue Entry',
    plainMeaning:
      'Title is legal ownership proven by registered deeds, succession law, or a civil court decree. A revenue entry (Khatauni/7-12/Patta) only records possession and revenue liability.',
    caution: 'Revenue officers cannot declare a registered sale deed void or settle complex title fraud.',
  },
  {
    term: 'Record of Rights (RoR / Khatauni / 7-12 / Jamabandi / Patta)',
    plainMeaning:
      'The official state register listing landholders, survey/khasra numbers, land area, share fractions, and crop/encumbrance remarks.',
    caution: 'Names and formats differ by state; verify the official state portal extract.',
  },
  {
    term: 'Khasra / Gat / Survey Number',
    plainMeaning:
      'The unique plot identifier assigned to a parcel of land in the village revenue map and register.',
    caution: 'Sub-division (bata/hissa) numbers must match both the deed and village map.',
  },
  {
    term: 'Istihar / Public Proclamation Notice',
    plainMeaning:
      'A statutory notice issued after a mutation request inviting objections from co-sharers or interested persons within a fixed waiting window.',
    caution: 'Wait-period days vary by state statute and must be verified from a dated rule.',
  },
  {
    term: 'Aavivadit vs. Vivadit (Uncontested vs. Contested)',
    plainMeaning:
      'Uncontested cases have no objections and can be decided summarily; contested cases receive an objection and move to a revenue court hearing.',
    caution: 'Keep copies of every written reply and receipt when a case turns contested.',
  },
  {
    term: 'Naksha / Bhu-Naksha / FMB / Tippan',
    plainMeaning:
      'The official village cadastral map and field measurement sketch showing parcel boundaries and area.',
    caution: 'Boundary or area errors require a map correction / demarcation proceeding, not routine mutation.',
  },
  {
    term: 'J-Slip / Auto-Mutation Transmission',
    plainMeaning:
      'Electronic or paper intimation sent from the Sub-Registrar Office (SRO) to the Tehsil/Circle revenue office immediately after a deed is registered.',
    caution: 'Even with auto-mutation, applicants should confirm the case number in the revenue portal.',
  },
  {
    term: 'First Appeal (SDM / SDO / RDO / DCLR)',
    plainMeaning:
      'Formal statutory appeal against a mutation order or prolonged refusal, filed before the Sub-Divisional Magistrate / Revenue Divisional Officer / DCLR.',
    caution: 'Track the order date and certified-copy receipt date to protect appeal limitation.',
  },
  {
    term: 'Lekhpal / Patwari / Talathi / VAO',
    plainMeaning:
      'The village-level revenue field official who inspects possession, serves proclamation notices, and submits a factual verification report.',
    caution: 'Ask for the official report/diary date in the case record rather than relying on verbal updates.',
  },
]);

export const TRIAGE_QUESTIONS = Object.freeze([
  {
    id: 'hasOwnershipOrDeedDispute',
    question: 'Is someone challenging the legal validity of the sale/gift deed, claiming a forged deed, or disputing a Will/title?',
    yesHint: 'Points toward a Title Dispute (Civil Court jurisdiction) rather than routine revenue mutation.',
  },
  {
    id: 'hasBoundaryOrAreaMismatch',
    question: 'Is the main issue an error in plot shape, boundary line, or recorded area on the village map (Naksha / FMB / Tippan)?',
    yesHint: 'Points toward Map / Boundary Correction (Survey & Land Records / Section 30/24 equivalent).',
  },
  {
    id: 'hasObjectionOrRivalClaim',
    question: 'Has a co-sharer, neighbour, or relative filed a formal objection in the mutation proceeding?',
    yesHint: 'Converts an uncontested mutation into a Contested Mutation (Vivadit) requiring notice reply & hearing.',
  },
  {
    id: 'hasPendingCivilSuit',
    question: 'Is there already an active Civil Court suit or stay injunction affecting this plot?',
    yesHint: 'Revenue courts typically stay or defer mutation on disputed title matters subject to civil court orders.',
  },
]);

export const PATHWAY_CHECKLISTS = Object.freeze({
  SALE_TRANSFER: [
    {
      id: 'sale-1',
      title: 'Certified copy of Registered Sale / Gift / Exchange Deed',
      scopeTier: RULE_SCOPE_TIER.CENTRAL,
      required: true,
      plainNote: 'Includes Sub-Registrar registration number, date, and schedule of property.',
      sourceRuleId: 'central-title-vs-mutation-sc',
    },
    {
      id: 'sale-2',
      title: 'Latest Record of Rights (Khatauni / 7-12 / Patta / Jamabandi) extract',
      scopeTier: RULE_SCOPE_TIER.STATE,
      required: true,
      plainNote: 'Confirms seller’s recorded khata/survey number and share before transfer.',
      sourceRuleId: 'state-up-mutation-rc2006',
    },
    {
      id: 'sale-3',
      title: 'J-Slip / SRO Intimation or Portal Application Acknowledgement',
      scopeTier: RULE_SCOPE_TIER.STATE,
      required: true,
      plainNote: 'Track the auto-mutation or manual filing reference generated after registration.',
      sourceRuleId: 'state-mh-mutation-mlrc1966',
    },
    {
      id: 'sale-4',
      title: 'Up-to-date Land Revenue / Khajana Tax Receipt & Affidavit (non-prohibited land)',
      scopeTier: RULE_SCOPE_TIER.LOCAL,
      required: false,
      plainNote: 'Some tehsils/circles ask for latest land revenue receipt and ceiling/SC-ST transfer declaration.',
      sourceRuleId: 'local-up-lucknow-tehsil',
    },
  ],
  INHERITANCE_SUCCESSION: [
    {
      id: 'inh-1',
      title: 'Official Death Certificate of recorded landholder',
      scopeTier: RULE_SCOPE_TIER.CENTRAL,
      required: true,
      plainNote: 'Issued by the Registrar of Births & Deaths (municipal or gram panchayat).',
      sourceRuleId: 'central-succession-principles',
    },
    {
      id: 'inh-2',
      title: 'Legal Heir / Surviving Member Certificate & Family Pedigree (Vanshavali)',
      scopeTier: RULE_SCOPE_TIER.STATE,
      required: true,
      plainNote: 'Establishes all natural legal heirs; omitting an heir commonly triggers objections.',
      sourceRuleId: 'state-up-inheritance-rc2006',
    },
    {
      id: 'inh-3',
      title: 'Recorded Khatauni / 7-12 / Patta / Khatian copy of deceased holder',
      scopeTier: RULE_SCOPE_TIER.STATE,
      required: true,
      plainNote: 'Needed to map exact shares across all survey/khasra plots.',
      sourceRuleId: 'state-bihar-mutation-2011',
    },
    {
      id: 'inh-4',
      title: 'Registered Will / Probate / Court Declaration (only if claiming via Will)',
      scopeTier: RULE_SCOPE_TIER.CENTRAL,
      required: false,
      plainNote: 'Disputed Wills usually require civil court/probate adjudication before mutation.',
      sourceRuleId: 'central-succession-principles',
    },
  ],
  PARTITION_CO_SHARER: [
    {
      id: 'part-1',
      title: 'Joint Khata / Record of Rights showing all co-sharers and fractional shares',
      scopeTier: RULE_SCOPE_TIER.STATE,
      required: true,
      plainNote: 'Every recorded co-sharer must be notified in partition proceedings.',
      sourceRuleId: 'state-up-mutation-rc2006',
    },
    {
      id: 'part-2',
      title: 'Proposed Site / Field Division Sketch (Kurra / Fard) & No-Objection Consent (if mutual)',
      scopeTier: RULE_SCOPE_TIER.LOCAL,
      required: true,
      plainNote: 'Mutual family partition requires signed consent; contested partition follows statutory hearing.',
      sourceRuleId: 'local-up-lucknow-tehsil',
    },
  ],
  COURT_DECREE_ACQUISITION: [
    {
      id: 'dec-1',
      title: 'Certified copy of Civil Court Judgment & Final Decree (plus non-stay confirmation)',
      scopeTier: RULE_SCOPE_TIER.CENTRAL,
      required: true,
      plainNote: 'Revenue office verifies decree finality and whether any appellate stay is operating.',
      sourceRuleId: 'central-title-vs-mutation-sc',
    },
    {
      id: 'dec-2',
      title: 'Application before Tehsildar / Circle Officer referencing Decree Case Number',
      scopeTier: RULE_SCOPE_TIER.STATE,
      required: true,
      plainNote: 'Mutation enforces the decree into revenue records.',
      sourceRuleId: 'state-bihar-mutation-2011',
    },
  ],
  MAP_BOUNDARY_CORRECTION: [
    {
      id: 'map-1',
      title: 'Certified Village Cadastral Map (Bhu-Naksha / FMB / Tippan) extract',
      scopeTier: RULE_SCOPE_TIER.CENTRAL,
      required: true,
      plainNote: 'Shows the disputed boundary line or area currently recorded.',
      sourceRuleId: 'central-dilrmp-bhunaksha',
    },
    {
      id: 'map-2',
      title: 'Base Settlement Map / Old Bandobast Extract & Registered Title Deed Schedule',
      scopeTier: RULE_SCOPE_TIER.STATE,
      required: true,
      plainNote: 'Needed to prove clerical/survey mismatch against historical settlement dimensions.',
      sourceRuleId: 'state-up-map-correction-rc2006',
    },
    {
      id: 'map-3',
      title: 'Adjoining Plot Holders’ Notice List for Demarcation / Measurement',
      scopeTier: RULE_SCOPE_TIER.LOCAL,
      required: true,
      plainNote: 'Neighbouring khatadars must be notified before field re-measurement.',
      sourceRuleId: 'local-up-lucknow-tehsil',
    },
  ],
  TITLE_DISPUTE_SCREENING: [
    {
      id: 'title-1',
      title: 'Chronology of Deeds, Prior RoR Extracts, and Any Revenue Stay Orders',
      scopeTier: RULE_SCOPE_TIER.CENTRAL,
      required: true,
      plainNote: 'Helps civil counsel or Legal Services Authority (DLSA) evaluate a title or cancellation suit.',
      sourceRuleId: 'central-title-vs-mutation-sc',
    },
    {
      id: 'title-2',
      title: 'Copy of Objections Filed in Revenue Court (showing rival title claim)',
      scopeTier: RULE_SCOPE_TIER.STATE,
      required: false,
      plainNote: 'Documents why the matter exceeds summary revenue jurisdiction.',
      sourceRuleId: 'state-mh-mutation-mlrc1966',
    },
  ],
});

/**
 * Rule fixtures separated strictly into CENTRAL, STATE, and LOCAL tiers.
 * Includes verified current rules PLUS explicit test cases for:
 * - CHANGED_SUPERSEDED rules (with replacement pointers)
 * - STALE verification (> 90 days) & STALE_LINK / UNREACHABLE URLs
 * - CONFLICTING rules (e.g. Maharashtra Nagpur circular conflict)
 * - INCOMPLETE rules (missing fee/deadline citation)
 * - State variations (UP, Maharashtra, Bihar, Tamil Nadu, West Bengal)
 */
export const RULE_FIXTURES = Object.freeze([
  // ---------------- CENTRAL RULES ----------------
  {
    id: 'central-title-vs-mutation-sc',
    scopeTier: RULE_SCOPE_TIER.CENTRAL,
    category: 'CLASSIFICATION',
    pathway: 'ALL',
    caseClassification: 'TITLE_DISPUTE',
    title: 'Mutation is Fiscal Only & Does Not Confer Legal Title',
    ruleSummary:
      'Under settled Supreme Court jurisprudence (e.g., Sawarni v. Inder Kaur; Bhimabai Mahadeo Kambekar v. Arthur Import & Export Co.), mutation entries in revenue records are purely for fiscal/revenue collection and do not create, confer, or extinguish title.',
    plainSummary:
      'Getting your name in the land tax register (mutation) does not replace a valid sale deed or settle ownership fights; serious ownership disputes belong in Civil Court.',
    authority: {
      name: 'Supreme Court of India / Central Civil Jurisprudence',
      code: 'CENTRAL-SC-MUTATION',
      level: 'national',
      department: 'Department of Land Resources / Civil Judiciary Principles',
      officeRole: 'Competent Civil Court (for title declarations) vs. Revenue Officer (for fiscal entry)',
      statutoryMandate: 'Transfer of Property Act, 1882; Specific Relief Act, 1963; Registration Act, 1908',
      portalName: 'eCourts Services / India Code',
      portalUrl: 'https://www.indiacode.nic.in/',
    },
    geography: {
      jurisdictionLevel: 'national',
      jurisdictionCode: 'IN-CENTRAL',
      state: 'All India',
      district: null,
      tehsilOrTaluk: null,
    },
    effectivePeriod: {
      effectiveDate: '1996-09-02',
      lastVerifiedAt: '2026-11-28',
      expiresAt: '2027-11-28',
      supersededBy: null,
      supersedes: null,
    },
    officialSource: {
      title: 'India Code — Transfer of Property Act, 1882 & Registration Act, 1908',
      citation: 'Central Statutes & Supreme Court Fiscal Mutation Doctrine',
      publisher: 'Legislative Department, Ministry of Law and Justice',
      url: 'https://www.indiacode.nic.in/',
      linkHealth: LINK_HEALTH_STATUS.ACTIVE,
      lastCheckedAt: '2026-11-28',
    },
    verificationStatus: VERIFICATION_STATUS.VERIFIED,
    lifecycleStatus: EFFECTIVE_LIFECYCLE_STATUS.CURRENT,
    timelineDays: null,
    feeInfo: null,
    appealForum: 'Civil Court / High Court for substantive title decrees',
    appealWindowDays: null,
    noticesSequence: ['Summary mutation stayed or subject to Civil Court decree if title suit is pending'],
    conflictsWith: [],
  },
  {
    id: 'central-succession-principles',
    scopeTier: RULE_SCOPE_TIER.CENTRAL,
    category: 'CHECKLIST_RULE',
    pathway: 'INHERITANCE_SUCCESSION',
    caseClassification: 'UNDISPUTED_MUTATION',
    title: 'Central Succession & Probate Boundary for Inheritance Claims',
    ruleSummary:
      'While agricultural land succession may follow state tenure rules (e.g., state revenue codes), non-agricultural inheritance and testamentary probate requirements derive from the Hindu Succession Act, 1956 / Indian Succession Act, 1925.',
    plainSummary:
      'Uncontested inheritance uses death and legal-heir proofs; contested Wills may require court probate before revenue officers update records.',
    authority: {
      name: 'Ministry of Law and Justice (Central Succession Statutes)',
      code: 'CENTRAL-SUCCESSION',
      level: 'national',
      department: 'Legislative Department',
      officeRole: 'District / Civil Court (for Probate/Succession Certificate) & Revenue Officer (for undisputed succession)',
      statutoryMandate: 'Hindu Succession Act, 1956; Indian Succession Act, 1925',
      portalName: 'India Code',
      portalUrl: 'https://www.indiacode.nic.in/',
    },
    geography: {
      jurisdictionLevel: 'national',
      jurisdictionCode: 'IN-CENTRAL',
      state: 'All India',
      district: null,
      tehsilOrTaluk: null,
    },
    effectivePeriod: {
      effectiveDate: '2005-09-09',
      lastVerifiedAt: '2026-11-20',
      expiresAt: '2027-11-20',
      supersededBy: null,
      supersedes: null,
    },
    officialSource: {
      title: 'India Code — Succession Statutes Portal',
      citation: 'Act 30 of 1956 / Act 39 of 1925',
      publisher: 'Government of India',
      url: 'https://www.indiacode.nic.in/',
      linkHealth: LINK_HEALTH_STATUS.ACTIVE,
      lastCheckedAt: '2026-11-20',
    },
    verificationStatus: VERIFICATION_STATUS.VERIFIED,
    lifecycleStatus: EFFECTIVE_LIFECYCLE_STATUS.CURRENT,
    timelineDays: null,
    feeInfo: null,
    appealForum: 'Appellate Civil / Probate Court for succession orders',
    appealWindowDays: null,
    noticesSequence: ['Death certificate verification', 'Public notice to natural heirs'],
    conflictsWith: [],
  },
  {
    id: 'central-dilrmp-legacy-guideline',
    scopeTier: RULE_SCOPE_TIER.CENTRAL,
    category: 'OFFICE_ROUTING',
    pathway: 'MAP_BOUNDARY_CORRECTION',
    caseClassification: 'MAP_CORRECTION',
    title: 'Legacy NLRMP Manual Cadastral Map Digitisation Circular (Superseded)',
    ruleSummary:
      'Legacy 2008 National Land Records Modernization Programme manual paper-map amendment guidance; superseded by updated DILRMP Bhu-Naksha & ULPIN (Bhu-Aadhaar) integration norms.',
    plainSummary:
      'Old 2008 paper-map circular — replaced by current DILRMP digital Bhu-Naksha rules.',
    authority: {
      name: 'Department of Land Resources (DoLR)',
      code: 'CENTRAL-DOLR-LEGACY',
      level: 'national',
      department: 'Ministry of Rural Development',
      officeRole: 'State Survey & Settlement / Revenue Directorate',
      statutoryMandate: 'NLRMP Guidelines (Legacy 2008)',
      portalName: 'DoLR Portal',
      portalUrl: 'https://dolr.gov.in/',
    },
    geography: {
      jurisdictionLevel: 'national',
      jurisdictionCode: 'IN-CENTRAL',
      state: 'All India',
      district: null,
      tehsilOrTaluk: null,
    },
    effectivePeriod: {
      effectiveDate: '2008-08-21',
      lastVerifiedAt: '2026-11-15',
      expiresAt: '2024-03-31',
      supersededBy: 'central-dilrmp-bhunaksha',
      supersedes: null,
    },
    officialSource: {
      title: 'DoLR — Legacy NLRMP Guidelines',
      citation: 'NLRMP 2008 Archive',
      publisher: 'Department of Land Resources',
      url: 'https://dolr.gov.in/',
      linkHealth: LINK_HEALTH_STATUS.ACTIVE,
      lastCheckedAt: '2026-11-15',
    },
    verificationStatus: VERIFICATION_STATUS.VERIFIED,
    lifecycleStatus: EFFECTIVE_LIFECYCLE_STATUS.CHANGED_SUPERSEDED,
    timelineDays: null,
    feeInfo: null,
    appealForum: null,
    appealWindowDays: null,
    noticesSequence: [],
    conflictsWith: [],
  },
  {
    id: 'central-dilrmp-bhunaksha',
    scopeTier: RULE_SCOPE_TIER.CENTRAL,
    category: 'OFFICE_ROUTING',
    pathway: 'MAP_BOUNDARY_CORRECTION',
    caseClassification: 'MAP_CORRECTION',
    title: 'DILRMP Bhu-Naksha & Cadastral Map Linkage Framework (Current)',
    ruleSummary:
      'Current Digital India Land Records Modernization Programme (DILRMP) framework linking textual Record of Rights (RoR) with geo-referenced Bhu-Naksha cadastral maps and ULPIN; map correction orders remain governed by state land revenue codes.',
    plainSummary:
      'Map mismatches must be corrected through your State Survey/Collectorate process so digital Bhu-Naksha and textual records match.',
    authority: {
      name: 'Department of Land Resources (DoLR)',
      code: 'CENTRAL-DOLR-DILRMP',
      level: 'national',
      department: 'Ministry of Rural Development',
      officeRole: 'State Survey & Settlement / Collectorate Map Correction Authority',
      statutoryMandate: 'DILRMP & ULPIN Technical Operational Framework',
      portalName: 'DILRMP MIS / DoLR',
      portalUrl: 'https://dilrmp.gov.in/',
    },
    geography: {
      jurisdictionLevel: 'national',
      jurisdictionCode: 'IN-CENTRAL',
      state: 'All India',
      district: null,
      tehsilOrTaluk: null,
    },
    effectivePeriod: {
      effectiveDate: '2024-04-01',
      lastVerifiedAt: '2026-12-01',
      expiresAt: '2027-12-01',
      supersededBy: null,
      supersedes: 'central-dilrmp-legacy-guideline',
    },
    officialSource: {
      title: 'DILRMP — Digital India Land Records Modernization Programme',
      citation: 'DoLR DILRMP Operational Framework',
      publisher: 'Department of Land Resources, Government of India',
      url: 'https://dilrmp.gov.in/',
      linkHealth: LINK_HEALTH_STATUS.ACTIVE,
      lastCheckedAt: '2026-12-01',
    },
    verificationStatus: VERIFICATION_STATUS.VERIFIED,
    lifecycleStatus: EFFECTIVE_LIFECYCLE_STATUS.CURRENT,
    timelineDays: null,
    feeInfo: null,
    appealForum: 'Respective State Revenue Appellate Authority as notified under State Code',
    appealWindowDays: null,
    noticesSequence: ['Cadastral map comparison', 'Field survey notice to adjacent parcel holders'],
    conflictsWith: [],
  },

  // ---------------- STATE RULES: UTTAR PRADESH ----------------
  {
    id: 'state-up-mutation-rc2006',
    scopeTier: RULE_SCOPE_TIER.STATE,
    category: 'TIMELINE_NOTICE',
    pathway: 'SALE_TRANSFER',
    caseClassification: 'UNDISPUTED_MUTATION',
    title: 'UP Revenue Code 2006 — Mutation Filing, Proclamation & Disposal (Sec 34–35)',
    ruleSummary:
      'Under Sections 34 & 35 of the Uttar Pradesh Revenue Code, 2006 and UP Revenue Code Rules, 2016 (Rule 34), a 35-day statutory proclamation (Istihar) notice is issued; uncontested mutations are targeted for disposal within 45 days and contested cases within 90 days.',
    plainSummary:
      'In Uttar Pradesh, after a registered sale/transfer is transmitted to the Tehsil (RCCMS), a 35-day public objection notice (Istihar) runs before the Tehsildar/Naib Tehsildar passes the mutation order.',
    authority: {
      name: 'Board of Revenue, Uttar Pradesh (Tehsildar / Naib Tehsildar Court)',
      code: 'UP-BOR-RC2006',
      level: 'state',
      department: 'Department of Revenue, Government of Uttar Pradesh',
      officeRole: 'Naib Tehsildar / Tehsildar (Original) -> SDM (First Appeal u/s 35(2)) -> Commissioner / Board of Revenue (Revision)',
      statutoryMandate: 'Uttar Pradesh Revenue Code, 2006 (Sections 34, 35, 210) & Rules 2016',
      portalName: 'UP Bhulekh / RCCMS (vaad.up.nic.in)',
      portalUrl: 'https://vaad.up.nic.in/',
    },
    geography: {
      jurisdictionLevel: 'state',
      jurisdictionCode: 'IN-UP',
      state: 'Uttar Pradesh',
      district: null,
      tehsilOrTaluk: null,
    },
    effectivePeriod: {
      effectiveDate: '2016-02-11',
      lastVerifiedAt: '2026-12-02',
      expiresAt: '2027-12-02',
      supersededBy: null,
      supersedes: null,
    },
    officialSource: {
      title: 'Uttar Pradesh Revenue Code, 2006 & UP RCCMS Portal',
      citation: 'UP Act 8 of 2012 (Sections 34, 35) & UP Revenue Code Rules, 2016',
      publisher: 'Board of Revenue, Uttar Pradesh',
      url: 'https://vaad.up.nic.in/',
      linkHealth: LINK_HEALTH_STATUS.ACTIVE,
      lastCheckedAt: '2026-12-02',
    },
    verificationStatus: VERIFICATION_STATUS.VERIFIED,
    lifecycleStatus: EFFECTIVE_LIFECYCLE_STATUS.CURRENT,
    timelineDays: {
      proclamationNoticeDays: 35,
      uncontestedDisposalTargetDays: 45,
      contestedDisposalTargetDays: 90,
    },
    feeInfo: 'Verify exact court-fee / process-fee stamp schedule on UP RCCMS / Tehsil counter (no static private fee inferred).',
    appealForum: 'Sub-Divisional Officer (SDM) under Section 35(2) UP Revenue Code, 2006',
    appealWindowDays: 30,
    noticesSequence: [
      'SRO J-Slip / RCCMS Case Registration',
      '35-Day Istihar Proclamation Notice',
      'Objection Hearing (if contested) before Naib Tehsildar/Tehsildar',
      'Final Mutation Order & Khatauni Amaldaramad',
      'First Appeal to SDM within 30 days of order',
    ],
    conflictsWith: [],
  },
  {
    id: 'state-up-inheritance-rc2006',
    scopeTier: RULE_SCOPE_TIER.STATE,
    category: 'OFFICE_ROUTING',
    pathway: 'INHERITANCE_SUCCESSION',
    caseClassification: 'UNDISPUTED_MUTATION',
    title: 'UP Revenue Code 2006 — Undisputed Succession (Wirasat) u/s 33',
    ruleSummary:
      'Under Section 33 of the UP Revenue Code, 2006, undisputed succession (Wirasat) applications are processed by the Revenue Inspector / Lekhpal through the e-Sathi / Varasat portal with field verification before Khatauni entry.',
    plainSummary:
      'In UP, undisputed inheritance (Wirasat) is verified by the Lekhpal and Revenue Inspector and recorded in the Khatauni; any dispute moves to the Tehsildar.',
    authority: {
      name: 'Board of Revenue, Uttar Pradesh (Revenue Inspector / Tehsildar)',
      code: 'UP-BOR-SEC33',
      level: 'state',
      department: 'Department of Revenue, Government of Uttar Pradesh',
      officeRole: 'Lekhpal / Revenue Inspector (Undisputed u/s 33) -> Tehsildar (Contested u/s 35)',
      statutoryMandate: 'Uttar Pradesh Revenue Code, 2006 (Section 33)',
      portalName: 'UP Varasat / Vaad Portal',
      portalUrl: 'https://vaad.up.nic.in/',
    },
    geography: {
      jurisdictionLevel: 'state',
      jurisdictionCode: 'IN-UP',
      state: 'Uttar Pradesh',
      district: null,
      tehsilOrTaluk: null,
    },
    effectivePeriod: {
      effectiveDate: '2016-02-11',
      lastVerifiedAt: '2026-11-30',
      expiresAt: '2027-11-30',
      supersededBy: null,
      supersedes: null,
    },
    officialSource: {
      title: 'UP Revenue Code, 2006 — Section 33 Succession Procedure',
      citation: 'Section 33, UP Revenue Code 2006',
      publisher: 'Board of Revenue, Uttar Pradesh',
      url: 'https://vaad.up.nic.in/',
      linkHealth: LINK_HEALTH_STATUS.ACTIVE,
      lastCheckedAt: '2026-11-30',
    },
    verificationStatus: VERIFICATION_STATUS.VERIFIED,
    lifecycleStatus: EFFECTIVE_LIFECYCLE_STATUS.CURRENT,
    timelineDays: {
      proclamationNoticeDays: 15,
      uncontestedDisposalTargetDays: 45,
      contestedDisposalTargetDays: 90,
    },
    feeInfo: 'Online Varasat filing has zero portal application fee; verify any copy/stamp charges on official portal.',
    appealForum: 'Tehsildar / SDM under UP Revenue Code, 2006',
    appealWindowDays: 30,
    noticesSequence: [
      'Varasat Application & Death Certificate Upload',
      'Lekhpal Inquiry & Gram Panchayat Verification',
      'Revenue Inspector Order (if undisputed) or Transfer to Tehsildar (if disputed)',
    ],
    conflictsWith: [],
  },
  {
    id: 'state-up-map-correction-rc2006',
    scopeTier: RULE_SCOPE_TIER.STATE,
    category: 'OFFICE_ROUTING',
    pathway: 'MAP_BOUNDARY_CORRECTION',
    caseClassification: 'MAP_CORRECTION',
    title: 'UP Revenue Code 2006 — Map & Record Correction (Sec 30 & Sec 38)',
    ruleSummary:
      'Under Section 30 (maintenance and correction of village map/field book) and Section 38 (correction of error and omission) of the UP Revenue Code, 2006, map corrections lie before the Collector / Additional Collector based on Revenue Inspector & Tehsildar report.',
    plainSummary:
      'In UP, village map (Naksha) area or boundary corrections go to the District Collector / Additional Collector under Section 30/38—not routine mutation.',
    authority: {
      name: 'District Collector / Additional Collector (Revenue), Uttar Pradesh',
      code: 'UP-COLLECTOR-SEC30',
      level: 'state',
      department: 'Department of Revenue, Uttar Pradesh',
      officeRole: 'Collector / Additional Collector (Sec 30/38) -> Commissioner (Appeal)',
      statutoryMandate: 'UP Revenue Code, 2006 (Sections 30, 38)',
      portalName: 'UP Bhulekh / UP Bhu-Naksha / RCCMS',
      portalUrl: 'https://upbhunaksha.gov.in/',
    },
    geography: {
      jurisdictionLevel: 'state',
      jurisdictionCode: 'IN-UP',
      state: 'Uttar Pradesh',
      district: null,
      tehsilOrTaluk: null,
    },
    effectivePeriod: {
      effectiveDate: '2016-02-11',
      lastVerifiedAt: '2026-11-25',
      expiresAt: '2027-11-25',
      supersededBy: null,
      supersedes: null,
    },
    officialSource: {
      title: 'UP Bhu-Naksha & UP Revenue Code Sections 30/38',
      citation: 'Sections 30 & 38, UP Revenue Code 2006',
      publisher: 'Board of Revenue, Uttar Pradesh',
      url: 'https://upbhunaksha.gov.in/',
      linkHealth: LINK_HEALTH_STATUS.ACTIVE,
      lastCheckedAt: '2026-11-25',
    },
    verificationStatus: VERIFICATION_STATUS.VERIFIED,
    lifecycleStatus: EFFECTIVE_LIFECYCLE_STATUS.CURRENT,
    timelineDays: {
      proclamationNoticeDays: 15,
      uncontestedDisposalTargetDays: 90,
      contestedDisposalTargetDays: null,
    },
    feeInfo: 'Verify court-fee stamp and survey demarcation fee at District Collectorate / RCCMS.',
    appealForum: 'Divisional Commissioner (under Sec 38(4) UP Revenue Code, 2006)',
    appealWindowDays: 30,
    noticesSequence: [
      'Application u/s 30/38 before Collector',
      'Tehsildar & Revenue Inspector Survey Report',
      'Notice to Adjoining Tenure Holders',
      'Collector Map Correction Order',
    ],
    conflictsWith: [],
  },

  // ---------------- LOCAL RULES: UP DISTRICTS (Including Stale & Broken Link fixture) ----------------
  {
    id: 'local-up-lucknow-tehsil',
    scopeTier: RULE_SCOPE_TIER.LOCAL,
    category: 'OFFICE_ROUTING',
    pathway: 'ALL',
    caseClassification: 'UNDISPUTED_MUTATION',
    title: 'Lucknow District — Tehsil Sadar / Mohanlalganj RCCMS Hearing Roster',
    ruleSummary:
      'In Lucknow District, mutation files transmitted via SRO J-Slip are listed on the Tehsil RCCMS cause list; applicants submit certified deed copies and affidavit at the Tehsil Mutating Clerk counter prior to Lekhpal report.',
    plainSummary:
      'In Lucknow, verify your RCCMS case number on the Tehsil cause list and submit hard-copy deed sets to the Tehsil clerk when called.',
    authority: {
      name: 'Tehsildar Court & Collectorate Record Room, Lucknow',
      code: 'UP-LKO-TEHSIL',
      level: 'local',
      department: 'Lucknow District Revenue Administration',
      officeRole: 'Tehsildar / Naib Tehsildar Court & Lekhpal Circle Desk',
      statutoryMandate: 'UP Revenue Code Rules 2016 — District Cause List Procedure',
      portalName: 'Lucknow District Official Portal',
      portalUrl: 'https://lucknow.nic.in/',
    },
    geography: {
      jurisdictionLevel: 'district',
      jurisdictionCode: 'IN-UP-LKO',
      state: 'Uttar Pradesh',
      district: 'Lucknow',
      tehsilOrTaluk: 'Lucknow Sadar',
    },
    effectivePeriod: {
      effectiveDate: '2025-04-01',
      lastVerifiedAt: '2026-12-05',
      expiresAt: '2027-12-05',
      supersededBy: null,
      supersedes: null,
    },
    officialSource: {
      title: 'Lucknow District Administration — Revenue & Tehsil Directory',
      citation: 'Lucknow Collectorate Revenue Roster',
      publisher: 'District Administration, Lucknow (NIC)',
      url: 'https://lucknow.nic.in/',
      linkHealth: LINK_HEALTH_STATUS.ACTIVE,
      lastCheckedAt: '2026-12-05',
    },
    verificationStatus: VERIFICATION_STATUS.VERIFIED,
    lifecycleStatus: EFFECTIVE_LIFECYCLE_STATUS.CURRENT,
    timelineDays: null,
    feeInfo: null,
    appealForum: 'SDM Sadar / Mohanlalganj, Lucknow',
    appealWindowDays: null,
    noticesSequence: ['Check Tehsil RCCMS Cause List', 'Confirm Lekhpal report upload date'],
    conflictsWith: [],
  },
  {
    id: 'local-up-varanasi-stale-link',
    scopeTier: RULE_SCOPE_TIER.LOCAL,
    category: 'OFFICE_ROUTING',
    pathway: 'ALL',
    caseClassification: 'UNDISPUTED_MUTATION',
    title: 'Varanasi District — Legacy Tehsil Counter Schedule (Stale Verification & Broken Link)',
    ruleSummary:
      'Local tehsil camp-court schedule for Varanasi Sadar/Pindra; source verification is older than 90 days and the deep link returned 404 during last link audit.',
    plainSummary:
      'Warning: This Varanasi local procedure link and verification date are stale. Verify directly at the Tehsil office before relying on dates.',
    authority: {
      name: 'Tehsildar Office, Varanasi (Unverified Local Circular)',
      code: 'UP-VNS-TEHSIL-STALE',
      level: 'local',
      department: 'Varanasi District Revenue Administration',
      officeRole: 'Tehsildar / Naib Tehsildar Desk',
      statutoryMandate: 'Local District Circular (Needs Re-verification)',
      portalName: 'Varanasi Legacy Revenue Link',
      portalUrl: 'https://varanasi.nic.in/legacy-mutation-camp-2024',
    },
    geography: {
      jurisdictionLevel: 'district',
      jurisdictionCode: 'IN-UP-VNS',
      state: 'Uttar Pradesh',
      district: 'Varanasi',
      tehsilOrTaluk: 'Varanasi Sadar',
    },
    effectivePeriod: {
      effectiveDate: '2024-01-15',
      lastVerifiedAt: '2026-06-01',
      expiresAt: '2026-09-01',
      supersededBy: null,
      supersedes: null,
    },
    officialSource: {
      title: 'Varanasi Legacy Mutation Camp Circular',
      citation: 'District Revenue Memo (Unconfirmed Link)',
      publisher: 'District Administration, Varanasi',
      url: 'https://varanasi.nic.in/legacy-mutation-camp-2024',
      linkHealth: LINK_HEALTH_STATUS.STALE_LINK,
      lastCheckedAt: '2026-12-10',
    },
    verificationStatus: VERIFICATION_STATUS.STALE,
    lifecycleStatus: EFFECTIVE_LIFECYCLE_STATUS.CURRENT,
    timelineDays: {
      proclamationNoticeDays: 35,
      uncontestedDisposalTargetDays: 30,
      contestedDisposalTargetDays: null,
    },
    feeInfo: 'Rs. 100 local camp fee (unverified — must not be surfaced)',
    appealForum: 'SDM Varanasi Sadar',
    appealWindowDays: 30,
    noticesSequence: ['Unverified local camp schedule'],
    conflictsWith: [],
  },

  // ---------------- STATE RULES: MAHARASHTRA (Includes Conflict fixture) ----------------
  {
    id: 'state-mh-mutation-mlrc1966',
    scopeTier: RULE_SCOPE_TIER.STATE,
    category: 'TIMELINE_NOTICE',
    pathway: 'SALE_TRANSFER',
    caseClassification: 'UNDISPUTED_MUTATION',
    title: 'Maharashtra Land Revenue Code 1966 — e-Ferfar & Notice Form 9 (Sec 149–150)',
    ruleSummary:
      'Under Sections 149 and 150 of the Maharashtra Land Revenue Code, 1966, acquisition of rights triggers an e-Ferfar entry by the Talathi, issuance of statutory Notice Form 9 allowing 15 days for objections, and certification by the Circle Officer.',
    plainSummary:
      'In Maharashtra, registered deeds flow into e-Ferfar; the Talathi issues Notice Form 9 giving 15 days for objections before the Circle Officer certifies the 7/12 entry.',
    authority: {
      name: 'Revenue & Forest Department, Maharashtra (Talathi & Circle Officer / Mandal Adhikari)',
      code: 'MH-MLRC-1966',
      level: 'state',
      department: 'Settlement Commissioner & Director of Land Records, Pune',
      officeRole: 'Talathi (Entry) -> Circle Officer (Certification) -> Sub-Divisional Officer (First Appeal u/s 247)',
      statutoryMandate: 'Maharashtra Land Revenue Code, 1966 (Sections 149, 150, 247)',
      portalName: 'Mahabhulekh / Aaple Sarkar e-Ferfar',
      portalUrl: 'https://bhulekh.mahabhumi.gov.in/',
    },
    geography: {
      jurisdictionLevel: 'state',
      jurisdictionCode: 'IN-MH',
      state: 'Maharashtra',
      district: null,
      tehsilOrTaluk: null,
    },
    effectivePeriod: {
      effectiveDate: '1966-08-15',
      lastVerifiedAt: '2026-12-03',
      expiresAt: '2027-12-03',
      supersededBy: null,
      supersedes: null,
    },
    officialSource: {
      title: 'Mahabhulekh & Maharashtra Land Revenue Code, 1966 (Sec 149–150)',
      citation: 'Maharashtra Act XLI of 1966 (Sections 149, 150, 247)',
      publisher: 'Government of Maharashtra, Revenue Department',
      url: 'https://bhulekh.mahabhumi.gov.in/',
      linkHealth: LINK_HEALTH_STATUS.ACTIVE,
      lastCheckedAt: '2026-12-03',
    },
    verificationStatus: VERIFICATION_STATUS.VERIFIED,
    lifecycleStatus: EFFECTIVE_LIFECYCLE_STATUS.CURRENT,
    timelineDays: {
      proclamationNoticeDays: 15,
      uncontestedDisposalTargetDays: 30,
      contestedDisposalTargetDays: 90,
    },
    feeInfo: 'Verify official e-Ferfar / MahaOnline certified 7/12 copy fee on Mahabhulekh.',
    appealForum: 'Sub-Divisional Officer (SDO) u/s 247 MLRC 1966',
    appealWindowDays: 60,
    noticesSequence: [
      'SRO Registration -> Auto e-Ferfar Mutation Number',
      'Talathi Notice in Form 9 (15-day objection period)',
      'Circle Officer Certification (or Takrar / Contested Register if objected)',
      'First Appeal to SDO within 60 days of order',
    ],
    conflictsWith: [],
  },
  {
    id: 'local-mh-nagpur-conflict-a',
    scopeTier: RULE_SCOPE_TIER.LOCAL,
    category: 'TIMELINE_NOTICE',
    pathway: 'MAP_BOUNDARY_CORRECTION',
    caseClassification: 'MAP_CORRECTION',
    title: 'Nagpur District — TILR / DILR Demarcation Notice Window (Source A: 15 days)',
    ruleSummary:
      'Local Nagpur Taluka Inspector of Land Records (TILR) notice circular citing a 15-day advance measurement notice before boundary correction survey.',
    plainSummary:
      'Conflicting source A states a 15-day advance survey notice for Nagpur map/boundary measurement.',
    authority: {
      name: 'Taluka Inspector of Land Records (TILR), Nagpur',
      code: 'MH-NGP-TILR-A',
      level: 'local',
      department: 'Land Records Department, Nagpur',
      officeRole: 'TILR / Deputy Superintendent of Land Records',
      statutoryMandate: 'MLRC Survey & Boundary Rules (Circular A)',
      portalName: 'Mahabhulekh Land Records',
      portalUrl: 'https://mahabhumi.gov.in/',
    },
    geography: {
      jurisdictionLevel: 'district',
      jurisdictionCode: 'IN-MH-NGP',
      state: 'Maharashtra',
      district: 'Nagpur',
      tehsilOrTaluk: 'Nagpur Urban/Rural',
    },
    effectivePeriod: {
      effectiveDate: '2025-05-01',
      lastVerifiedAt: '2026-12-01',
      expiresAt: '2027-12-01',
      supersededBy: null,
      supersedes: null,
    },
    officialSource: {
      title: 'Mahabhumi — TILR Measurement Procedure Notice A',
      citation: 'Nagpur TILR Circular A',
      publisher: 'Land Records Department, Maharashtra',
      url: 'https://mahabhumi.gov.in/',
      linkHealth: LINK_HEALTH_STATUS.ACTIVE,
      lastCheckedAt: '2026-12-01',
    },
    verificationStatus: VERIFICATION_STATUS.CONFLICTING,
    lifecycleStatus: EFFECTIVE_LIFECYCLE_STATUS.CURRENT,
    timelineDays: {
      proclamationNoticeDays: 15,
      uncontestedDisposalTargetDays: 60,
      contestedDisposalTargetDays: null,
    },
    feeInfo: 'Conflicting mojini fee schedule — requires human verification',
    appealForum: 'District Superintendent of Land Records (DSLR), Nagpur',
    appealWindowDays: 60,
    noticesSequence: ['Conflicting notice window requires human verification'],
    conflictsWith: ['local-mh-nagpur-conflict-b'],
  },
  {
    id: 'local-mh-nagpur-conflict-b',
    scopeTier: RULE_SCOPE_TIER.LOCAL,
    category: 'TIMELINE_NOTICE',
    pathway: 'MAP_BOUNDARY_CORRECTION',
    caseClassification: 'MAP_CORRECTION',
    title: 'Nagpur District — Collectorate Map Correction Circular (Source B: 30 days)',
    ruleSummary:
      'Alternative Nagpur District Land Records note citing a 30-day notice window and different mojini scheduling priority; conflicts with Circular A.',
    plainSummary:
      'Conflicting source B states a 30-day notice window for Nagpur map/boundary measurement.',
    authority: {
      name: 'District Superintendent of Land Records (DSLR), Nagpur',
      code: 'MH-NGP-DSLR-B',
      level: 'local',
      department: 'Land Records Department, Nagpur',
      officeRole: 'DSLR / Collectorate Survey Wing',
      statutoryMandate: 'MLRC Survey & Boundary Rules (Circular B)',
      portalName: 'Nagpur District Portal',
      portalUrl: 'https://nagpur.gov.in/',
    },
    geography: {
      jurisdictionLevel: 'district',
      jurisdictionCode: 'IN-MH-NGP',
      state: 'Maharashtra',
      district: 'Nagpur',
      tehsilOrTaluk: 'Nagpur Urban/Rural',
    },
    effectivePeriod: {
      effectiveDate: '2025-07-01',
      lastVerifiedAt: '2026-12-01',
      expiresAt: '2027-12-01',
      supersededBy: null,
      supersedes: null,
    },
    officialSource: {
      title: 'Nagpur District Portal — Land Records Circular B',
      citation: 'Nagpur DSLR Circular B',
      publisher: 'District Administration, Nagpur',
      url: 'https://nagpur.gov.in/',
      linkHealth: LINK_HEALTH_STATUS.ACTIVE,
      lastCheckedAt: '2026-12-01',
    },
    verificationStatus: VERIFICATION_STATUS.CONFLICTING,
    lifecycleStatus: EFFECTIVE_LIFECYCLE_STATUS.CURRENT,
    timelineDays: {
      proclamationNoticeDays: 30,
      uncontestedDisposalTargetDays: 90,
      contestedDisposalTargetDays: null,
    },
    feeInfo: 'Conflicting mojini fee schedule — requires human verification',
    appealForum: 'Deputy Director of Land Records, Nagpur Division',
    appealWindowDays: 60,
    noticesSequence: ['Conflicting notice window requires human verification'],
    conflictsWith: ['local-mh-nagpur-conflict-a'],
  },

  // ---------------- STATE RULES: BIHAR ----------------
  {
    id: 'state-bihar-mutation-2011',
    scopeTier: RULE_SCOPE_TIER.STATE,
    category: 'TIMELINE_NOTICE',
    pathway: 'ALL',
    caseClassification: 'UNDISPUTED_MUTATION',
    title: 'Bihar Land Mutation Act 2011 — Circle Officer & DCLR Appeal Timeline',
    ruleSummary:
      'Under the Bihar Land Mutation Act, 2011 and Bihar Bhumi online workflow, Circle Officer (Anchal Adhikari) receives applications, issues a 14-day public notice, disposes uncontested cases in 35 working days (75 working days if objected), with First Appeal to DCLR within 30 days.',
    plainSummary:
      'In Bihar, file online via Bihar Bhumi to the Circle Officer (Anchal Adhikari); objections go to hearing, and appeals go to the Deputy Collector Land Reforms (DCLR) within 30 days.',
    authority: {
      name: 'Revenue & Land Reforms Department, Bihar (Circle Officer / DCLR)',
      code: 'BR-LMA-2011',
      level: 'state',
      department: 'Department of Revenue and Land Reforms, Bihar',
      officeRole: 'Circle Officer (Anchal Adhikari) -> DCLR (First Appeal u/s 7) -> Additional Collector / Collector (Revision u/s 8)',
      statutoryMandate: 'Bihar Land Mutation Act, 2011 (Sections 3–8)',
      portalName: 'Bihar Bhumi (biharbhumi.bihar.gov.in)',
      portalUrl: 'https://biharbhumi.bihar.gov.in/',
    },
    geography: {
      jurisdictionLevel: 'state',
      jurisdictionCode: 'IN-BR',
      state: 'Bihar',
      district: null,
      tehsilOrTaluk: null,
    },
    effectivePeriod: {
      effectiveDate: '2012-01-01',
      lastVerifiedAt: '2026-12-04',
      expiresAt: '2027-12-04',
      supersededBy: null,
      supersedes: null,
    },
    officialSource: {
      title: 'Bihar Bhumi — Online Mutation & Bihar Land Mutation Act, 2011',
      citation: 'Bihar Act 23 of 2011 (Sections 3–8)',
      publisher: 'Department of Revenue & Land Reforms, Government of Bihar',
      url: 'https://biharbhumi.bihar.gov.in/',
      linkHealth: LINK_HEALTH_STATUS.ACTIVE,
      lastCheckedAt: '2026-12-04',
    },
    verificationStatus: VERIFICATION_STATUS.VERIFIED,
    lifecycleStatus: EFFECTIVE_LIFECYCLE_STATUS.CURRENT,
    timelineDays: {
      proclamationNoticeDays: 14,
      uncontestedDisposalTargetDays: 35,
      contestedDisposalTargetDays: 75,
    },
    feeInfo: 'Verify official online mutation service / certified copy charge on Bihar Bhumi portal.',
    appealForum: 'Deputy Collector Land Reforms (DCLR) u/s 7 Bihar Land Mutation Act, 2011',
    appealWindowDays: 30,
    noticesSequence: [
      'Online Application on Bihar Bhumi & Halka Karamchari Report',
      'Circle Inspector Verification & 14-Day Notice',
      'Circle Officer Mutation Order / Rejection',
      'First Appeal to DCLR within 30 days',
    ],
    conflictsWith: [],
  },

  // ---------------- STATE RULES: TAMIL NADU (Changed/Superseded + Current pair) ----------------
  {
    id: 'state-tn-patta-legacy-1984',
    scopeTier: RULE_SCOPE_TIER.STATE,
    category: 'OFFICE_ROUTING',
    pathway: 'SALE_TRANSFER',
    caseClassification: 'UNDISPUTED_MUTATION',
    title: 'Tamil Nadu Legacy Taluk Paper Patta Transfer Form (Superseded)',
    ruleSummary:
      'Legacy manual Taluk counter paper patta transfer intake superseded by Tamil Nilam / e-Sevai online Patta Transfer integration.',
    plainSummary:
      'Old manual Taluk patta form — replaced by online Tamil Nilam / e-Sevai workflow.',
    authority: {
      name: 'Revenue Administration & Disaster Management, Tamil Nadu',
      code: 'TN-PATTA-LEGACY',
      level: 'state',
      department: 'Commissionerate of Survey and Settlement',
      officeRole: 'Tahsildar',
      statutoryMandate: 'Tamil Nadu Patta Pass Book Rules, 1987 (Pre-e-Sevai)',
      portalName: 'Tamil Nilam',
      portalUrl: 'https://eservices.tn.gov.in/',
    },
    geography: {
      jurisdictionLevel: 'state',
      jurisdictionCode: 'IN-TN',
      state: 'Tamil Nadu',
      district: null,
      tehsilOrTaluk: null,
    },
    effectivePeriod: {
      effectiveDate: '1987-01-01',
      lastVerifiedAt: '2026-11-20',
      expiresAt: '2023-12-31',
      supersededBy: 'state-tn-patta-tamilnilam',
      supersedes: null,
    },
    officialSource: {
      title: 'Tamil Nadu e-Services Patta Portal Archive',
      citation: 'TN Patta Pass Book Rules 1987 (Legacy Filing)',
      publisher: 'Government of Tamil Nadu',
      url: 'https://eservices.tn.gov.in/',
      linkHealth: LINK_HEALTH_STATUS.ACTIVE,
      lastCheckedAt: '2026-11-20',
    },
    verificationStatus: VERIFICATION_STATUS.VERIFIED,
    lifecycleStatus: EFFECTIVE_LIFECYCLE_STATUS.CHANGED_SUPERSEDED,
    timelineDays: null,
    feeInfo: null,
    appealForum: null,
    appealWindowDays: null,
    noticesSequence: [],
    conflictsWith: [],
  },
  {
    id: 'state-tn-patta-tamilnilam',
    scopeTier: RULE_SCOPE_TIER.STATE,
    category: 'TIMELINE_NOTICE',
    pathway: 'ALL',
    caseClassification: 'UNDISPUTED_MUTATION',
    title: 'Tamil Nadu Patta Transfer & FMB Sub-Division (Tamil Nilam / e-Sevai)',
    ruleSummary:
      'Under the Tamil Nadu Patta Pass Book Act, 1983 and Tamil Nilam e-Sevai workflow, Tahsildar (or Zonal Deputy Tahsildar for non-subdivision) handles Patta Transfer, with First Appeal to the Revenue Divisional Officer (RDO) within 30 days and Revision to the District Revenue Officer (DRO).',
    plainSummary:
      'In Tamil Nadu, Patta Transfer (with or without FMB sub-division) is routed via e-Sevai/Tamil Nilam to the Tahsildar, with appeals to the RDO within 30 days.',
    authority: {
      name: 'Department of Revenue & Survey, Tamil Nadu (Tahsildar / RDO)',
      code: 'TN-PATTA-1983',
      level: 'state',
      department: 'Commissionerate of Revenue Administration & Survey',
      officeRole: 'VAO / Firka Surveyor -> Zonal Deputy Tahsildar / Tahsildar -> RDO (Appeal u/s 12) -> DRO (Revision u/s 13)',
      statutoryMandate: 'Tamil Nadu Patta Pass Book Act, 1983 (Sections 10, 12, 13)',
      portalName: 'Tamil Nadu e-Services (eservices.tn.gov.in)',
      portalUrl: 'https://eservices.tn.gov.in/',
    },
    geography: {
      jurisdictionLevel: 'state',
      jurisdictionCode: 'IN-TN',
      state: 'Tamil Nadu',
      district: null,
      tehsilOrTaluk: null,
    },
    effectivePeriod: {
      effectiveDate: '2024-01-01',
      lastVerifiedAt: '2026-12-06',
      expiresAt: '2027-12-06',
      supersededBy: null,
      supersedes: 'state-tn-patta-legacy-1984',
    },
    officialSource: {
      title: 'Tamil Nadu Patta Pass Book Act, 1983 & Tamil Nilam e-Services',
      citation: 'TN Act 4 of 1986 (Sections 10, 12, 13)',
      publisher: 'Government of Tamil Nadu',
      url: 'https://eservices.tn.gov.in/',
      linkHealth: LINK_HEALTH_STATUS.ACTIVE,
      lastCheckedAt: '2026-12-06',
    },
    verificationStatus: VERIFICATION_STATUS.VERIFIED,
    lifecycleStatus: EFFECTIVE_LIFECYCLE_STATUS.CURRENT,
    timelineDays: {
      proclamationNoticeDays: 15,
      uncontestedDisposalTargetDays: 30,
      contestedDisposalTargetDays: null,
    },
    feeInfo: 'Verify official e-Sevai / sub-division survey fee receipt at e-Sevai portal.',
    appealForum: 'Revenue Divisional Officer (RDO) u/s 12 Tamil Nadu Patta Pass Book Act, 1983',
    appealWindowDays: 30,
    noticesSequence: [
      'e-Sevai / SRO Auto-Patta Application Reference',
      'VAO & Firka Surveyor Field Verification (FMB sub-division if partial plot)',
      'Tahsildar / Zonal Deputy Tahsildar Patta Order',
      'First Appeal to RDO within 30 days',
    ],
    conflictsWith: [],
  },

  // ---------------- STATE RULES: WEST BENGAL (Incomplete fee/timeline source fixture) ----------------
  {
    id: 'state-wb-mutation-incomplete',
    scopeTier: RULE_SCOPE_TIER.STATE,
    category: 'TIMELINE_NOTICE',
    pathway: 'ALL',
    caseClassification: 'UNDISPUTED_MUTATION',
    title: 'West Bengal Land Reforms Act 1955 — BL&LRO Mutation Routing (Partial Citation)',
    ruleSummary:
      'Under Section 50 of the West Bengal Land Reforms Act, 1955 and Banglarbhumi workflow, the Block Land & Land Reforms Officer (BL&LRO) handles Khatian mutation and DL&LRO hears appeals; current district fee & exact statutory hearing day-limits require verification against latest Banglarbhumi circular.',
    plainSummary:
      'In West Bengal, mutation goes to the BL&LRO via Banglarbhumi; exact fee and hearing timelines are marked incomplete pending verified circular citation.',
    authority: {
      name: 'Land & Land Reforms Department, West Bengal (BL&LRO)',
      code: 'WB-BLLRO-SEC50',
      level: 'state',
      department: 'Land & Land Reforms and Refugee Relief & Rehabilitation Dept.',
      officeRole: 'BL&LRO (Original) -> DL&LRO (Appeal u/s 54 WBLR Act)',
      statutoryMandate: 'West Bengal Land Reforms Act, 1955 (Sections 50, 54)',
      portalName: 'Banglarbhumi',
      portalUrl: 'https://banglarbhumi.gov.in/',
    },
    geography: {
      jurisdictionLevel: 'state',
      jurisdictionCode: 'IN-WB',
      state: 'West Bengal',
      district: null,
      tehsilOrTaluk: null,
    },
    effectivePeriod: {
      effectiveDate: '1956-03-30',
      lastVerifiedAt: '2026-12-01',
      expiresAt: null,
      supersededBy: null,
      supersedes: null,
    },
    officialSource: {
      title: 'Banglarbhumi Portal — Section 50 WBLR Act',
      citation: 'WBLR Act 1955 (Fee circular date incomplete)',
      publisher: 'Government of West Bengal',
      url: 'https://banglarbhumi.gov.in/',
      linkHealth: LINK_HEALTH_STATUS.ACTIVE,
      lastCheckedAt: '2026-12-01',
    },
    verificationStatus: VERIFICATION_STATUS.INCOMPLETE,
    lifecycleStatus: EFFECTIVE_LIFECYCLE_STATUS.CURRENT,
    timelineDays: {
      proclamationNoticeDays: 15,
      uncontestedDisposalTargetDays: 30,
      contestedDisposalTargetDays: null,
    },
    feeInfo: 'Unverified conversion/processing fee slab',
    appealForum: 'District Land & Land Reforms Officer (DL&LRO) u/s 54',
    appealWindowDays: 30,
    noticesSequence: ['BL&LRO Hearing Notice'],
    conflictsWith: [],
  },
]);

export const REVIEW_QUEUE_FIXTURES = Object.freeze([
  {
    id: 'rev-3808-1',
    type: REVIEW_QUEUE_TYPE.CONFLICT,
    status: REVIEW_QUEUE_STATUS.PENDING_REVIEW,
    targetRuleId: 'local-mh-nagpur-conflict-a',
    state: 'Maharashtra',
    district: 'Nagpur',
    summary: 'Conflicting 15-day vs 30-day survey notice period between Nagpur TILR and DSLR circulars.',
    submittedByRole: 'citizen',
    submittedAt: '2026-12-10T10:15:00+05:30',
    auditHistory: [
      {
        at: '2026-12-10T10:15:00+05:30',
        actorRole: 'citizen',
        action: 'FLAGGED_CONFLICT',
        rationale: 'Two local circulars show different advance notice days for boundary survey.',
      },
    ],
  },
  {
    id: 'rev-3808-2',
    type: REVIEW_QUEUE_TYPE.BROKEN_LINK,
    status: REVIEW_QUEUE_STATUS.PENDING_REVIEW,
    targetRuleId: 'local-up-varanasi-stale-link',
    state: 'Uttar Pradesh',
    district: 'Varanasi',
    summary: 'Varanasi legacy mutation camp URL returned 404 and last-verified date exceeded 90 days.',
    submittedByRole: 'reviewer',
    submittedAt: '2026-12-11T14:20:00+05:30',
    auditHistory: [
      {
        at: '2026-12-11T14:20:00+05:30',
        actorRole: 'reviewer',
        action: 'FLAGGED_STALE_LINK',
        rationale: 'Automated link check flagged stale verification > 90 days and broken deep link.',
      },
    ],
  },
]);
