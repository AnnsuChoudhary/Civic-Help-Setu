/**
 * Multilingual UI strings (`en`, `hi`, `bn`, `ta`), plain-language journey steps,
 * and contextual terminology for Issue #3836:
 * Clinical Establishment Registration and Public Facility Disclosure Explorer.
 *
 * Official statutory notifications remain in English and are clearly flagged via
 * `getServiceFallbackStatus`.
 */

export const EXPLORER_LOCALES = {
  en: {
    title: 'Clinical Establishment Registration & Public Facility Disclosure Explorer',
    subtitle:
      'Explore state registry links, facility categories, provisional/permanent status, public disclosure checks, and duplicate resolution with verified official timestamps.',
    plainToggle: 'Plain Language',
    standardLabel: 'Standard',
    lowBandwidth: 'Low-Bandwidth Mode',
    standardView: 'Standard View',
    offlineBanner:
      'Offline / low-bandwidth mode active: using embedded verified registry snapshots. Private checklist progress stays on your device.',
    nonGuarantee:
      'No eligibility, fee waiver, inspection outcome, legal decision, or live bed/service availability is guaranteed or fabricated.',
    nonClinical:
      'Non-clinical boundary: Administrative registration is NOT a clinical quality rating or endorsement. Consult a qualified clinician or dial 112/108 for medical care.',
    privacyNote:
      'Privacy-by-default: Never enter OTPs, passwords, Aadhaar, ABHA, PAN, phone numbers, emails, patient diagnoses, or upload medical documents.',
    tabs: {
      registry: 'State Registries & Facility Explorer',
      verify: 'Disclosure Check & Duplicate Resolution',
      journey: 'Plain-Language Journey & Glossary',
      progress: 'Private Progress & Printable Summary',
      reports: 'User Reports, Review Queue & Audit History',
    },
    filters: {
      state: 'Jurisdiction / State',
      authority: 'Registering Authority',
      year: 'Registry / Scheme Year',
      status: 'Source & Status',
      search: 'Search facility, registration ID, or act',
      reset: 'Reset Filters',
      all: 'All',
    },
    badges: {
      current: 'Verified Current Source',
      changed: 'Updated / Superseded Notice',
      expired: 'Expired Window',
      stale: 'Stale Check — Re-verify',
      broken_link: 'Broken / Unavailable Portal',
      unverified: 'Unverified Timestamp',
      conflicting: 'Conflicting Official Rules',
      missing: 'Missing Portal Data',
      unavailable: 'Service Unavailable',
    },
  },
  hi: {
    title: 'क्लिनिकल एस्टैब्लिशमेंट पंजीकरण और सार्वजनिक सुविधा प्रकटीकरण एक्सप्लोरर',
    subtitle:
      'सत्यापित सरकारी समयचिह्नों के साथ राज्य रजिस्ट्री लिंक, सुविधा श्रेणी, अस्थायी/स्थायी पंजीकरण स्थिति, दर-प्रकटीकरण और डुप्लिकेट समाधान देखें।',
    plainToggle: 'सरल भाषा',
    standardLabel: 'मानक',
    lowBandwidth: 'लो-बैंडविड्थ मोड',
    standardView: 'सामान्य दृश्य',
    offlineBanner:
      'ऑफ़लाइन / लो-बैंडविड्थ मोड सक्रिय: एम्बेडेड सत्यापित रजिस्ट्री स्नैपशॉट दिखाए जा रहे हैं। आपकी निजी प्रगति आपके डिवाइस पर ही रहती है।',
    nonGuarantee:
      'किसी पात्रता, शुल्क छूट, निरीक्षण परिणाम, कानूनी निर्णय या लाइव बेड उपलब्धता की गारंटी नहीं दी जाती।',
    nonClinical:
      'गैर-चिकित्सीय सीमा: प्रशासनिक पंजीकरण किसी अस्पताल की चिकित्सीय गुणवत्ता की रेटिंग या सिफारिश नहीं है। आपात स्थिति में 112/108 डायल करें।',
    privacyNote:
      'डिफ़ॉल्ट गोपनीयता: OTP, पासवर्ड, आधार, ABHA, पैन, फोन, ईमेल, मरीज का निदान या दस्तावेज़ अपलोड न करें।',
    tabs: {
      registry: 'राज्य रजिस्ट्री व सुविधा एक्सप्लोरर',
      verify: 'प्रकटीकरण जाँच व डुप्लिकेट समाधान',
      journey: 'चरणबद्ध प्रक्रिया, सूची व शब्दावली',
      progress: 'निजी प्रगति व प्रिंट योग्य सार',
      reports: 'रिपोर्ट, सत्यापन कतार व इतिहास',
    },
    filters: {
      state: 'क्षेत्राधिकार / राज्य',
      authority: 'पंजीकरण प्राधिकरण',
      year: 'योजना / रजिस्ट्री वर्ष',
      status: 'स्रोत स्थिति',
      search: 'सुविधा, पंजीकरण संख्या या अधिनियम खोजें',
      reset: 'फ़िल्टर रीसेट करें',
      all: 'सभी',
    },
    badges: {
      current: 'सत्यापित वर्तमान स्रोत',
      changed: 'संशोधित / अद्यतन सूचना',
      expired: 'समाप्त अवधि',
      stale: 'पुरानी जाँच / पुनः सत्यापन आवश्यक',
      broken_link: 'टूटा / अनुपलब्ध पोर्टल',
      unverified: 'असत्यापित समयचिह्न',
      conflicting: 'परस्पर विरोधी नियम',
      missing: 'अनुपलब्ध पोर्टल डेटा',
      unavailable: 'सेवा अनुपलब्ध',
    },
  },
  bn: {
    title: 'ক্লিনিক্যাল এস্টাব্লিশমেন্ট নিবন্ধন ও পাবলিক ডিসক্লোজার এক্সপ্লোরার',
    subtitle:
      'যাচাইকৃত সরকারি সময়চিহ্নসহ রাজ্য রেজিস্ট্রি লিঙ্ক, প্রতিষ্ঠানের ধরন, অস্থায়ী/স্থায়ী নিবন্ধন অবস্থা, মূল্য-তালিকা প্রদর্শন এবং ডুপ্লিকেট যাচাই দেখুন।',
    plainToggle: 'সহজ ভাষা',
    standardLabel: 'মান',
    lowBandwidth: 'লো-ব্যান্ডউইথ মোড',
    standardView: 'সাধারণ দৃশ্য',
    offlineBanner:
      'অফলাইন / লো-ব্যান্ডউইথ মোড সক্রিয়: সংরক্ষিত যাচাইকৃত রেজিস্ট্রি স্ন্যাপশট দেখানো হচ্ছে। ব্যক্তিগত অগ্রগতি আপনার ডিভাইসেই থাকে।',
    nonGuarantee:
      'কোনো যোগ্যতা, ফি ছাড়, আইনি ফলাফল বা লাইভ বেড প্রাপ্যতার নিশ্চয়তা দেওয়া হয় না।',
    nonClinical:
      'চিকিৎসা-বহির্ভূত সীমা: নিবন্ধন তথ্য কোনো চিকিৎসার মান বা হাসপাতাল সুপারিশ নয়। জরুরি অবস্থায় চিকিৎসকের পরামর্শ নিন বা ১১২/১০৮ নম্বরে কল করুন।',
    privacyNote:
      'ডিফল্ট গোপনীয়তা: OTP, পাসওয়ার্ড, আধার, ABHA, প্যান, ফোন, ইমেল বা রোগীর নথি লিখবেন না।',
    tabs: {
      registry: 'রাজ্য রেজিস্ট্রি ও সুবিধা এক্সপ্লোরার',
      verify: 'ডিসক্লোজার যাচাই ও ডুপ্লিকেট সমাধান',
      journey: 'ধাপ, চেকলিস্ট ও পরিভাষা',
      progress: 'ব্যক্তিগত অগ্রগতি ও প্রিন্ট সারাংশ',
      reports: 'রিপোর্ট, যাচাই সারি ও ইতিহাস',
    },
    filters: {
      state: 'এখতিয়ার / রাজ্য',
      authority: 'নিবন্ধন কর্তৃপক্ষ',
      year: 'নিবন্ধন / স্কিম বছর',
      status: 'উৎসের অবস্থা',
      search: 'প্রতিষ্ঠান, নিবন্ধন নম্বর বা আইন খুঁজুন',
      reset: 'ফিল্টার রিসেট',
      all: 'সব',
    },
    badges: {
      current: 'যাচাইকৃত বর্তমান উৎস',
      changed: 'হালনাগাদ / সংশোধিত বিজ্ঞপ্তি',
      expired: 'মেয়াদোত্তীর্ণ',
      stale: 'পুরোনো যাচাই — পুনরায় দেখুন',
      broken_link: 'অচল / অনুপলব্ধ পোর্টাল',
      unverified: 'অযাচাইকৃত সময়চিহ্ন',
      conflicting: 'পরস্পরবিরোধী নিয়ম',
      missing: 'পোর্টাল তথ্য অনুপস্থিত',
      unavailable: 'পরিষেবা অনুপলব্ধ',
    },
  },
  ta: {
    title: 'மருத்துவ நிறுவன பதிவு மற்றும் பொது வெளிப்படைத்தன்மை ஆய்வாளர்',
    subtitle:
      'சரிபார்க்கப்பட்ட அரசு நேரமுத்திரைகளுடன் மாநிலப் பதிவேடு இணைப்புகள், நிறுவன வகை, தற்காலிக/நிரந்தர நிலை மற்றும் நகல் பதிவு தீர்வுகளைப் பார்க்கவும்.',
    plainToggle: 'எளிய மொழி',
    standardLabel: 'தரநிலை',
    lowBandwidth: 'குறைந்த அலைவரிசை முறை',
    standardView: 'சாதாரண காட்சி',
    offlineBanner:
      'ஆஃப்லைன் / குறைந்த அலைவரிசை முறை: சரிபார்க்கப்பட்ட பதிவேடு தரவு காட்டப்படுகிறது. உங்கள் தனிப்பட்ட முன்னேற்றம் உங்கள் சாதனத்திலேயே இருக்கும்.',
    nonGuarantee:
      'தகுதி, கட்டண விலக்கு, சட்ட முடிவு அல்லது நேரடி படுக்கை இருப்புக்கு எந்த உத்தரவாதமும் அளிக்கப்படவில்லை.',
    nonClinical:
      'மருத்துவம் சாரா எல்லை: பதிவு நிலை மருத்துவத் தர மதிப்பீடு அல்லது பரிந்துரை அல்ல. அவசர நிலைக்கு 112/108 அழைக்கவும்.',
    privacyNote:
      'இயல்புநிலை தனியுரிமை: OTP, கடவுச்சொல், ஆதார், ABHA, PAN, தொலைபேசி, மின்னஞ்சல் அல்லது நோயாளி விவரங்களை உள்ளிடாதீர்கள்.',
    tabs: {
      registry: 'மாநில பதிவேடுகள் & நிறுவன ஆய்வாளர்',
      verify: 'வெளிப்படைத்தன்மை & நகல் பதிவு சரிபார்ப்பு',
      journey: 'எளிய வழிகாட்டி & சொற்களஞ்சியம்',
      progress: 'தனிப்பட்ட முன்னேற்றம் & அச்சுச் சுருக்கம்',
      reports: 'புகார்கள், சரிபார்ப்பு வரிசை & வரலாறு',
    },
    filters: {
      state: 'அதிகார வரம்பு / மாநிலம்',
      authority: 'பதிவு ஆணையம்',
      year: 'பதிவு / திட்ட ஆண்டு',
      status: 'ஆதார நிலை',
      search: 'நிறுவனம், பதிவு எண் அல்லது சட்டம் தேடுக',
      reset: 'வடிகட்டிகளை மீட்டமை',
      all: 'அனைத்தும்',
    },
    badges: {
      current: 'சரிபார்க்கப்பட்ட தற்போதைய ஆதாரம்',
      changed: 'புதுப்பிக்கப்பட்ட அறிவிப்பு',
      expired: 'காலாவதியான பதிவு',
      stale: 'பழைய சரிபார்ப்பு — மீண்டும் சரிபார்க்கவும்',
      broken_link: 'கிடைக்காத / முறிந்த இணைப்பு',
      unverified: 'சரிபார்க்கப்படாத நேரமுத்திரை',
      conflicting: 'முரண்படும் விதிகள்',
      missing: 'தகவல் இல்லை',
      unavailable: 'சேவை கிடைக்கவில்லை',
    },
  },
};

export function getExplorerLocale(code = 'en') {
  return EXPLORER_LOCALES[code] || EXPLORER_LOCALES.en;
}

export const JOURNEY_STEPS = [
  {
    id: 'identify_applicable_act',
    plainTitle: '1. Check which law applies in your State or UT',
    standardTitle: '1. Identify Central CEA 2010 Adoption vs. State Clinical Establishment Act',
    plainText:
      'Not every state uses the Central Clinical Establishments Act, 2010. States like West Bengal, Maharashtra, Tamil Nadu, and Delhi use their own State Acts.',
    standardText:
      'Confirm whether the State/UT has adopted the Clinical Establishments (Registration and Regulation) Act, 2010 under Article 252(1) or enforces an independent State Act and local registering authority.',
  },
  {
    id: 'check_category_and_status',
    plainTitle: '2. Confirm category and Provisional vs. Permanent status',
    standardTitle: '2. Verify Facility Category, Ownership, and Provisional/Permanent Registration Validity',
    plainText:
      'Check if the registration is for a clinic, hospital, maternity home, pathology lab, or AYUSH centre, and whether a 1-year provisional certificate has expired.',
    standardText:
      'Cross-verify registration ID, facility category, system of medicine, sanctioned bed count (without assuming live vacancy), and validity dates under Sections 15 and 24 of CEA 2010 or State rules.',
  },
  {
    id: 'inspect_public_disclosures',
    plainTitle: '3. Look for posted registration certificate and rate chart',
    standardTitle: '3. Audit Mandatory Public Facility Disclosures (Rule 9 / State Transparency Rules)',
    plainText:
      'Registered clinics and hospitals are generally expected to display their registration paper, room/test rates in local language & English, and district health contact details.',
    standardText:
      'Verify display of the registration certificate, standardized fee/tariff schedule under Rule 9 / Section 12(2)(o), and the District Registering Authority (CMO/DM) grievance contact.',
  },
  {
    id: 'resolve_duplicates_or_gaps',
    plainTitle: '4. Check for duplicate entries or missing online records',
    standardTitle: '4. Resolve Duplicate Registry Records, Superseded Notices & Portal Gaps',
    plainText:
      'If a hospital appears twice or is missing online, it may be a renewal update or portal sync gap—not automatic proof that it is illegal.',
    standardText:
      'Inspect supersession (corrects) chains, compare conflicting state vs. district records side-by-side without guessing a winner, and confirm missing entries with the District Registering Authority.',
  },
  {
    id: 'prepare_evidence_summary',
    plainTitle: '5. Keep your checklist and print a private summary',
    standardTitle: '5. Complete Disclosure Checklist & Export Printable Evidence/Request Summary',
    plainText:
      'Tick the steps you checked and print or download a plain-text summary. Never type patient names, diagnoses, phone numbers, or Aadhaar.',
    standardText:
      'Use memory-only mode or opt-in device-local storage to generate a sanitized summary carrying jurisdiction, registry year, effective dates, and official source provenance.',
  },
  {
    id: 'contact_official_registry',
    plainTitle: '6. Verify or report corrections on the official health portal',
    standardTitle: '6. Submit Source Correction or Contact District Registering Authority (External)',
    plainText:
      'User reports on this site go to a human review queue and do not change government websites. File formal corrections directly with the CMO/DRA or state health portal.',
    standardText:
      'Queue non-identifying directory discrepancy reports for human verification or contact the official State Council / District Registering Authority directly.',
  },
];

export const CONTEXTUAL_TERMINOLOGY = [
  {
    term: 'CEA 2010 (Clinical Establishments Act, 2010)',
    plain: 'A Central law for registering clinics, labs, and hospitals—only active in states/UTs that opted in.',
    standard: 'Central statutory framework providing registration, minimum standards, and rate-display obligations for clinical establishments in adopted States and Union Territories.',
  },
  {
    term: 'District Registering Authority (DRA)',
    plain: 'The district-level panel (District Magistrate + Chief Medical Officer) that issues certificates and handles registration complaints.',
    standard: 'Statutory district authority constituted under Section 10 of CEA 2010 (chaired by District Collector/DM with CMO as Member Secretary) empowered to grant registration and inspect records.',
  },
  {
    term: 'Provisional vs. Permanent Registration',
    plain: 'Provisional is a short 1-year starter certificate; Permanent lasts 5 years after meeting minimum standards.',
    standard: 'Provisional registration (Section 15, valid 12 months) is granted prior to standards inspection; Permanent registration (Section 24, valid 5 years) follows inspection and compliance.',
  },
  {
    term: 'Public Facility Disclosure',
    plain: 'Publicly posted facts every visitor can see—certificate, rate list, bed count, and office contact—not a quality score.',
    standard: 'Mandatory public display of registration status, category, sanctioned capacity, standardized rate cards (Rule 9 / State Acts), and grievance authority details.',
  },
  {
    term: 'Duplicate Resolution & Conflict',
    plain: 'When two portals or entries list the same hospital with different numbers or statuses—we show both instead of guessing.',
    standard: 'Explicit flagging of duplicate facility identifiers or conflicting state/district attributes so human reviewers and the Registering Authority can reconcile without automated assumptions.',
  },
];
