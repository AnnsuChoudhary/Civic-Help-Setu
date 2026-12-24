/**
 * Multilingual UI labels (`en`, `hi`, `bn`, `ta`), plain-language patient journeys,
 * and contextual terminology for Issue #3835:
 * Public Hospital Patient Rights and Medical Record Access Request Workflow.
 *
 * Official statutory excerpts remain in English and are flagged via
 * `getServiceFallbackStatus`.
 */

export const WORKFLOW_LOCALES = {
  en: {
    title: 'Public Hospital Patient Rights & Medical Record Access Workflow',
    subtitle:
      'Prepare indoor record, discharge summary, and itemised bill requests; locate facility grievance and regulator routes; and track a private evidence index with verified official timestamps.',
    plainToggle: 'Plain Language',
    standardLabel: 'Standard',
    lowBandwidth: 'Low-Bandwidth Mode',
    standardView: 'Standard View',
    offlineBanner:
      'Offline / low-bandwidth mode active: using embedded verified official snapshots. Private progress and evidence metadata stay on your device.',
    nonGuarantee:
      'No eligibility, payment, fee waiver, billing refund, clinical, legal, or service turnaround outcome is guaranteed or fabricated.',
    nonClinical:
      'Non-clinical boundary: Administrative record and grievance preparation NEVER evaluates discharge readiness, interprets lab reports, recommends treatments, or ranks hospitals. For medical emergencies dial 112 / 108.',
    privacyNote:
      'Privacy-by-default: Never enter OTPs, passwords, Aadhaar, ABHA, PAN, UHID/MRN, patient diagnoses, phone numbers, emails, or upload medical scans.',
    tabs: {
      authorities: 'Authorities, Rules & Provenance',
      planner: 'Request & Grievance Route Planner',
      journey: 'Plain-Language Journey, Checklists & Glossary',
      evidence: 'Private Evidence Index & Printable Summary',
      reports: 'User Reports, Review Queue & Audit History',
    },
    filters: {
      state: 'Jurisdiction / State',
      category: 'Workflow Category',
      year: 'Scheme / Registry Year',
      status: 'Source & Rule Status',
      search: 'Search authority, statute, or request type',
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
    title: 'सार्वजनिक अस्पताल रोगी अधिकार और मेडिकल रिकॉर्ड अनुरोध कार्यप्रवाह',
    subtitle:
      'मेडिकल रिकॉर्ड, डिस्चार्ज सारांश और आइटमाइज्ड बिल अनुरोध तैयार करें; अस्पताल शिकायत और नियामक मार्ग खोजें; और सत्यापित सरकारी समयचिह्नों के साथ निजी साक्ष्य सूची संभालें।',
    plainToggle: 'सरल भाषा',
    standardLabel: 'मानक',
    lowBandwidth: 'लो-बैंडविड्थ मोड',
    standardView: 'सामान्य दृश्य',
    offlineBanner:
      'ऑफ़लाइन / लो-बैंडविड्थ मोड सक्रिय: सत्यापित सरकारी स्नैपशॉट दिखाए जा रहे हैं। निजी प्रगति और साक्ष्य सूची आपके डिवाइस पर ही रहती है।',
    nonGuarantee:
      'किसी पात्रता, भुगतान, शुल्क माफी, रिफंड, चिकित्सीय, कानूनी या सेवा समय-सीमा परिणाम की गारंटी नहीं दी जाती।',
    nonClinical:
      'गैर-चिकित्सीय सीमा: यह उपकरण डिस्चार्ज फिटनेस, लैब रिपोर्ट, दवा सलाह या अस्पताल रैंकिंग नहीं देता। आपात स्थिति में 112/108 डायल करें।',
    privacyNote:
      'डिफ़ॉल्ट गोपनीयता: OTP, पासवर्ड, आधार, ABHA, पैन, UHID/MRN, निदान, फोन, ईमेल या मेडिकल फाइलें न डालें।',
    tabs: {
      authorities: 'प्राधिकरण, नियम और स्रोत प्रमाण',
      planner: 'अनुरोध व शिकायत मार्ग योजनाकार',
      journey: 'सरल भाषा चरण, चेकलिस्ट और शब्दावली',
      evidence: 'निजी साक्ष्य सूची व प्रिंट सारांश',
      reports: 'उपयोगकर्ता रिपोर्ट, जाँच कतार व इतिहास',
    },
    filters: {
      state: 'क्षेत्राधिकार / राज्य',
      category: 'अनुरोध श्रेणी',
      year: 'योजना / रिकॉर्ड वर्ष',
      status: 'स्रोत व नियम स्थिति',
      search: 'प्राधिकरण, अधिनियम या अनुरोध खोजें',
      reset: 'फ़िल्टर रीसेट करें',
      all: 'सभी',
    },
    badges: {
      current: 'सत्यापित वर्तमान स्रोत',
      changed: 'अद्यतन / प्रतिस्थापित सूचना',
      expired: 'अवधि समाप्त',
      stale: 'पुराना सत्यापन — पुनः जांचें',
      broken_link: 'टूटा / अनुपलब्ध पोर्टल',
      unverified: 'असत्यापित समयचिह्न',
      conflicting: 'परस्पर विरोधी नियम',
      missing: 'पोर्टल डेटा उपलब्ध नहीं',
      unavailable: 'सेवा अनुपलब्ध',
    },
  },
  bn: {
    title: 'সরকারি হাসপাতাল রোগী অধিকার ও মেডিকেল রেকর্ড অনুরোধ কর্মপ্রবাহ',
    subtitle:
      'মেডিকেল রেকর্ড, ডিসচার্জ সামারি ও আইটেমাইজড বিল অনুরোধ প্রস্তুত করুন; অভিযোগ ও নিয়ন্ত্রক পথ খুঁজুন; এবং যাচাইকৃত উৎস সহ ব্যক্তিগত প্রমাণ সূচি রাখুন।',
    plainToggle: 'সহজ ভাষা',
    standardLabel: 'মানসম্মত',
    lowBandwidth: 'লো-ব্যান্ডউইথ মোড',
    standardView: 'সাধারণ দৃশ্য',
    offlineBanner:
      'অফলাইন / লো-ব্যান্ডউইথ মোড সক্রিয়: যাচাইকৃত সরকারি তথ্য দেখানো হচ্ছে। আপনার ব্যক্তিগত তালিকা আপনার ডিভাইসেই থাকে।',
    nonGuarantee:
      'কোনো যোগ্যতা, অর্থ ফেরত, ফি মকুব, চিকিৎসা, আইনি বা সময়সীমার ফলাফলের নিশ্চয়তা দেওয়া হয় না।',
    nonClinical:
      'চিকিৎসা-বহির্ভূত সীমা: এই টুল চিকিৎসা পরামর্শ, ডিসচার্জ ফিটনেস বা হাসপাতাল র‍্যাঙ্কিং দেয় না। জরুরি অবস্থায় ১১২/১০৮ কল করুন।',
    privacyNote:
      'ডিফল্ট গোপনীয়তা: OTP, পাসওয়ার্ড, আধার, ABHA, PAN, UHID/MRN, রোগ নির্ণয়, ফোন, ইমেল বা স্ক্যান আপলোড করবেন না।',
    tabs: {
      authorities: 'কর্তৃপক্ষ, নিয়ম ও উৎস প্রমাণ',
      planner: 'অনুরোধ ও অভিযোগ রুট পরিকল্পনাকারী',
      journey: 'সহজ ধাপ, চেকলিস্ট ও পরিভাষা',
      evidence: 'ব্যক্তিগত প্রমাণ সূচি ও প্রিন্ট সারাংশ',
      reports: 'ব্যবহারকারীর রিপোর্ট, যাচাই সারি ও ইতিহাস',
    },
    filters: {
      state: 'এখতিয়ার / রাজ্য',
      category: 'কর্মপ্রবাহ বিভাগ',
      year: 'স্কিম / নথি বছর',
      status: 'উৎসের অবস্থা',
      search: 'কর্তৃপক্ষ, আইন বা অনুরোধ খুঁজুন',
      reset: 'ফিল্টার রিসেট',
      all: 'সব',
    },
    badges: {
      current: 'যাচাইকৃত বর্তমান উৎস',
      changed: 'হালনাগাদ / প্রতিস্থাপিত বিজ্ঞপ্তি',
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
    title: 'பொது மருத்துவமனை நோயாளி உரிமைகள் மற்றும் மருத்துவப் பதிவு அணுகல் பணிப்பாய்வு',
    subtitle:
      'மருத்துவப் பதிவு, டிஸ்சார்ஜ் சுருக்கம் மற்றும் விவரப் பட்டியல் கோரிக்கைகளைத் தயார் செய்யுங்கள்; புகார் வழிகளைக் கண்டறிந்து தனிப்பட்ட ஆதாரப் பட்டியலைப் பராமரியுங்கள்.',
    plainToggle: 'எளிய மொழி',
    standardLabel: 'தரநிலை',
    lowBandwidth: 'குறைந்த அலைவரிசை முறை',
    standardView: 'சாதாரண காட்சி',
    offlineBanner:
      'ஆஃப்லைன் / குறைந்த அலைவரிசை முறை: சரிபார்க்கப்பட்ட அரசு தகவல்கள் காட்டப்படுகின்றன. உங்கள் தனிப்பட்ட பட்டியல் சாதனத்திலேயே இருக்கும்.',
    nonGuarantee:
      'தகுதி, கட்டணத் தள்ளுபடி, பணம் திரும்பப் பெறுதல், மருத்துவம் அல்லது சட்ட முடிவுக்கு எந்த உத்தரவாதமும் இல்லை.',
    nonClinical:
      'மருத்துவம் சாரா எல்லை: மருத்துவ ஆலோசனை, டிஸ்சார்ஜ் தகுதி அல்லது மருத்துவமனை தரவரிசை வழங்கப்படாது. அவசரத்திற்கு 112/108 அழைக்கவும்.',
    privacyNote:
      'இயல்புநிலை தனியுரிமை: OTP, கடவுச்சொல், ஆதார், ABHA, PAN, UHID/MRN, நோயறிதல், தொலைபேசி, மின்னஞ்சல் அல்லது கோப்புகளை உள்ளிட வேண்டாம்.',
    tabs: {
      authorities: 'அதிகாரிகள், விதிகள் & ஆதார நேரம்',
      planner: 'கோரிக்கை & புகார் வழி திட்டமிடுபவர்',
      journey: 'எளிய வழிமுறை, சரிபார்ப்புப் பட்டியல் & சொற்களஞ்சியம்',
      evidence: 'தனிப்பட்ட ஆதாரப் பட்டியல் & அச்சுச் சுருக்கம்',
      reports: 'பயனர் அறிக்கைகள், மதிப்பாய்வு வரிசை & வரலாறு',
    },
    filters: {
      state: 'அதிகார வரம்பு / மாநிலம்',
      category: 'கோரிக்கை வகை',
      year: 'திட்டம் / பதிவு ஆண்டு',
      status: 'ஆதாரம் & விதி நிலை',
      search: 'அதிகாரி, சட்டம் அல்லது கோரிக்கையைத் தேடுங்கள்',
      reset: 'வடிப்பான்களை மீட்டமை',
      all: 'அனைத்தும்',
    },
    badges: {
      current: 'சரிபார்க்கப்பட்ட தற்போதைய ஆதாரம்',
      changed: 'புதுப்பிக்கப்பட்ட / மாற்றப்பட்ட அறிவிப்பு',
      expired: 'காலாவதியானது',
      stale: 'பழைய சரிபார்ப்பு — மீண்டும் பார்க்கவும்',
      broken_link: 'பழுதடைந்த / கிடைக்காத தளம்',
      unverified: 'சரிபார்க்கப்படாத நேரம்',
      conflicting: 'முரண்பட்ட விதிகள்',
      missing: 'தரவு கிடைக்கவில்லை',
      unavailable: 'சேவை கிடைக்கவில்லை',
    },
  },
};

export function getWorkflowLocale(language = 'en') {
  return WORKFLOW_LOCALES[language] || WORKFLOW_LOCALES.en;
}

export const PATIENT_JOURNEY_STEPS = [
  {
    id: 'identify_jurisdiction_and_channel',
    plainTitle: '1. Find your State rules and the hospital desk',
    standardTitle: '1. Identify Applicable Central/State Rules & Official Hospital Channel',
    plainText:
      'Check whether your State follows the Central Clinical Establishments law or its own State law, and confirm the hospital’s Medical Records Department (MRD) or Billing Desk.',
    standardText:
      'Determine whether Central CEA 2010, a State Clinical Establishment / Nursing Homes Act, NMC Rule 1.3.2, or DPDP Act Secs. 11–13 govern your facility tier and State/District.',
  },
  {
    id: 'prepare_request_and_id_safeguards',
    plainTitle: '2. Write what you need without oversharing private IDs',
    standardTitle: '2. Prepare Dated Written Requisition & Minimum-Necessary ID Verification',
    plainText:
      'List whether you need indoor case sheets, a discharge summary, an itemised bill, or a spelling fix. Keep Aadhaar, ABHA, UHID, and diagnoses off public websites—fill them only on paper.',
    standardText:
      'Draft a specific Appendix 3 / DPDP Sec. 11–12 request specifying record dates and requester authority (patient, authorized attendant, guardian, or legal heir) with masked ID verification.',
  },
  {
    id: 'submit_via_official_mrd_or_desk',
    plainTitle: '3. Hand in the request at the hospital counter and get a stamped slip',
    standardTitle: '3. Submit Through Official MRD / Discharge / Billing Counter & Secure Receipt',
    plainText:
      'Submit your request at the hospital counter or official portal (never through middlemen or unverified links) and ask for a dated stamp or diary number.',
    standardText:
      'Lodge the request through the verified hospital MRD, Discharge Desk, or Accounts Office, recording the counter date and acknowledgement slip without uploading medical scans externally.',
  },
  {
    id: 'index_private_evidence',
    plainTitle: '4. Log non-identifying slip details in your private index',
    standardTitle: '4. Maintain a Private Non-Identifying Evidence Index',
    plainText:
      'Write down the date, request type, and where you kept the paper slip (for example, "folder in drawer"). You can print a clean summary without saving anything online.',
    standardText:
      'Track dated request submissions, counter receipts, postal dispatch proofs, and duplicate entry checks in memory or opt-in device storage with zero raw PHI or document attachments.',
  },
  {
    id: 'facility_grievance_escalation',
    plainTitle: '5. If delayed, escalate inside the hospital first',
    standardTitle: '5. Escalate Administrative Delays to Medical Superintendent / Facility GRO',
    plainText:
      'If records, a discharge summary, or an itemised bill are delayed, contact the hospital’s Medical Superintendent or Patient Relations / Grievance Officer with your slip date.',
    standardText:
      'Escalate unresolved MRD, handover, or billing-breakup delays internally to the Medical Superintendent, Hospital Grievance Redressal Officer, or Data Protection Grievance Desk.',
  },
  {
    id: 'regulator_escalation_if_unresolved',
    plainTitle: '6. Use District, State, or National portals if still unresolved',
    standardTitle: '6. Route Unresolved Issues to CMO / State Commission / RTI / CPGRAMS',
    plainText:
      'If the hospital still does not respond, approach the District CMO, State Health Commission, PM-JAY (14555), RTI (for public hospitals), NHRC (14433), or CPGRAMS.',
    standardText:
      'File external escalations with the CMO District Registering Authority, State Commission (e.g., WBCERC), RTI Online (public hospitals), CPGRAMS, NHA PM-JAY (14555), IRDAI, or NCH (1915).',
  },
];

export const PATIENT_CONTEXTUAL_TERMINOLOGY = [
  {
    term: 'MRD (Medical Records Department)',
    plain: 'The hospital office that keeps inpatient files and gives out copies when you ask in writing.',
    standard: 'Designated hospital department responsible for retaining indoor case sheets (minimum 3 years under NMC Rule 1.3.1) and issuing verified copies within 72 hours (Rule 1.3.2).',
  },
  {
    term: 'Discharge Summary vs. Clinical Readiness',
    plain: 'The doctor decides when you are medically ready to go home; the discharge summary is the paper/digital handover record you should receive.',
    standard: 'Clinical fitness for discharge is exclusively a treating clinician’s decision; administrative delays in issuing the written discharge summary or billing clearance cannot justify patient detention.',
  },
  {
    term: 'Itemised Hospital Bill',
    plain: 'A detailed bill showing each room day, test, medicine, and implant separately—not just one big total.',
    standard: 'Line-by-line tariff breakup detailing bed/nursing charges, diagnostics, procedures, consumables, and implants against displayed schedules (CEA Rule 9 / NHRC Charter).',
  },
  {
    term: 'Factual Addendum vs. Clinical Opinion',
    plain: 'You can ask to fix wrong spellings or wrong dates, while doctors’ original clinical notes stay preserved.',
    standard: 'Clerical/demographic corrections are recorded via dated addendum under DPDP Act Sec. 12 preserving the medical audit trail; clinical opinions require second opinions or patient clarification notes.',
  },
  {
    term: 'Private Evidence Index',
    plain: 'Your private checklist of what request you gave, on what date, and where the paper receipt is kept—with no files uploaded.',
    standard: 'Consent-gated, non-identifying local index of request dates, counter channels, masked receipt labels, and offline paper storage locations with duplicate detection.',
  },
];
