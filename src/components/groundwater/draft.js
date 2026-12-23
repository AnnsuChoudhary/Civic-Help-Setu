import { SERVICE_CATEGORIES } from './catalog.js';
import {
  evaluateSourceFreshness,
  scanSensitiveConsultationInput,
} from '../../services/environmentalConsultationService.js';

export const PROCESS_STAGES = [
  'prepare',
  'verify_sources',
  'application_submitted',
  'query_inspection',
  'compliance_monitoring',
  'closed',
];

export const CONFIDENCE_STATES = [
  'unknown',
  'compared_by_me',
  'ambiguous_zone',
  'lookup_failed',
  'conflicting_sources',
];

export const BLANK_DRAFT = {
  category: 'new_borewell_noc',
  stage: 'prepare',
  confidence: 'unknown',
  caseTag: '',
  observationDate: '',
  lat: '',
  lon: '',
  notes: '',
  done: [],
};

export const CATEGORY_CHECKLISTS = {
  domestic_exempt_check: {
    en: [
      'Confirm whether the block or urban area is notified/restricted before assuming any domestic exemption.',
      'Check if piped municipal water supply exists and whether local rules restrict new domestic tubewells.',
      'Verify whether existing household borewells require voluntary registration or meter reporting.',
    ],
    hi: [
      'किसी घरेलू छूट को मानने से पहले पुष्टि करें कि ब्लॉक या शहरी क्षेत्र अधिसूचित/प्रतिबंधित है या नहीं।',
      'जाँचें कि नगरपालिका पाइप जल उपलब्ध है और क्या स्थानीय नियम नए घरेलू बोरवेल रोकते हैं।',
      'जाँचें कि मौजूदा घरेलू बोरवेल के लिए स्वैच्छिक पंजीकरण या मीटर रिपोर्टिंग आवश्यक है या नहीं।',
    ],
    bn: [
      'ঘরোয়া ছাড় ধরে নেওয়ার আগে এলাকাটি বিজ্ঞপ্তিভুক্ত বা সীমাবদ্ধ কিনা তা নিশ্চিত করুন।',
      'পৌর পাইপলাইন জল আছে কিনা এবং নতুন ঘরোয়া বোরওয়েলে স্থানীয় নিষেধাজ্ঞা আছে কিনা দেখুন।',
      'বিদ্যমান বোরওয়েলের জন্য নিবন্ধন বা মিটার রিপোর্টিং দরকার কিনা যাচাই করুন।',
    ],
    ta: [
      'வீட்டுப் பயன்பாட்டு விலக்கு என கருதுவதற்கு முன் பகுதி அறிவிக்கப்பட்ட/கட்டுப்படுத்தப்பட்ட மண்டலமா என சரிபார்க்கவும்.',
      'நகராட்சி குழாய் நீர் வசதி உள்ளதா மற்றும் புதிய வீட்டு ஆழ்துளைக் கிணறுக்கு உள்ளூர் தடை உள்ளதா எனப் பார்க்கவும்.',
      'ஏற்கனவே உள்ள ஆழ்துளைக் கிணறுகளுக்கு பதிவு அல்லது மீட்டர் அறிக்கை தேவையா என உறுதிப்படுத்தவும்.',
    ],
  },
  new_borewell_noc: {
    en: [
      'Confirm the assessment unit (Safe, Semi-Critical, Critical, Over-Exploited, or Notified) on the official authority portal.',
      'Prepare site plan, land ownership/lease proof, estimated daily KLD demand, and rainwater harvesting proposal without uploading private credentials here.',
      'Confirm whether a hydrogeological report and licensed drilling-rig details are required before submission on the official portal.',
    ],
    hi: [
      'आधिकारिक पोर्टल पर आकलन इकाई (सुरक्षित, अर्ध-गंभीर, गंभीर, अति-दोहित या अधिसूचित) की पुष्टि करें।',
      'साइट योजना, भूमि स्वामित्व/पट्टा प्रमाण, अनुमानित दैनिक KLD मांग और वर्षा जल संचयन प्रस्ताव तैयार करें।',
      'आधिकारिक पोर्टल पर जमा करने से पहले जाँचें कि हाइड्रोजियोलॉजिकल रिपोर्ट और लाइसेंस प्राप्त रिग विवरण जरूरी हैं या नहीं।',
    ],
    bn: [
      'সরকারি পোর্টালে ব্লক/এলাকার শ্রেণি (নিরাপদ, সংকটাপন্ন, অতি-ব্যবহৃত বা বিজ্ঞপ্তিভুক্ত) নিশ্চিত করুন।',
      'সাইট প্ল্যান, জমির মালিকানা/লিজের প্রমাণ, দৈনিক KLD চাহিদা এবং বৃষ্টির জল সংরক্ষণ পরিকল্পনা প্রস্তুত করুন।',
      'জমা দেওয়ার আগে হাইড্রোজিওলজিক্যাল রিপোর্ট ও লাইসেন্সপ্রাপ্ত রিগের তথ্য প্রয়োজন কিনা যাচাই করুন।',
    ],
    ta: [
      'அதிகாரப்பூர்வ இணையதளத்தில் பகுதி வகையை (பாதுகாப்பானது, நெருக்கடியானது, அதிகம் பயன்படுத்தப்பட்டது) உறுதிப்படுத்தவும்.',
      'இட வரைபடம், நில உரிமை/குத்தகை சான்று, தினசரி KLD தேவை மற்றும் மழைநீர் சேகரிப்பு திட்டத்தை தயார் செய்யவும்.',
      'விண்ணப்பிக்கும் முன் நீரியல் அறிக்கை மற்றும் உரிமம் பெற்ற துளையிடும் இயந்திர விவரம் தேவையா என சரிபார்க்கவும்.',
    ],
  },
  renewal_expansion: {
    en: [
      'Check the current NOC validity end date and apply within the authority renewal window before expiry.',
      'Compile past abstraction logbook summaries, flow-meter readings, and NABL water-quality test dates privately.',
      'Verify compliance upload status (rainwater harvesting geo-tags and water audit reports if applicable) directly on the official portal.',
    ],
    hi: [
      'मौजूदा NOC की वैधता समाप्ति तिथि जाँचें और समाप्ति से पहले प्राधिकरण की नवीनीकरण अवधि में आवेदन करें।',
      'पिछले जल निकासी लॉगबुक, फ्लो-मीटर रीडिंग और NABL जल गुणवत्ता परीक्षण तिथियों का निजी रिकॉर्ड रखें।',
      'आधिकारिक पोर्टल पर वर्षा जल संचयन व जल ऑडिट अनुपालन अपलोड स्थिति की सीधी जाँच करें।',
    ],
    bn: [
      'বর্তমান NOC-এর মেয়াদ শেষ হওয়ার তারিখ দেখুন এবং মেয়াদ ফুরানোর আগেই নবায়নের আবেদন করুন।',
      'পূর্ববর্তী উত্তোলন লগ, ফ্লো-মিটার রিডিং এবং NABL জল পরীক্ষার তারিখ ব্যক্তিগতভাবে সংরক্ষণ করুন।',
      'সরকারি পোর্টালে বৃষ্টির জল সংরক্ষণ ও ওয়াটার অডিট কমপ্লায়েন্স আপলোডের অবস্থা যাচাই করুন।',
    ],
    ta: [
      'தற்போதைய NOC காலாவதி தேதியை சரிபார்த்து, காலாவதிக்கு முன் புதுப்பித்தல் காலத்தில் விண்ணப்பிக்கவும்.',
      'முந்தைய நீரெடுப்பு பதிவுகள், ஓட்ட மீட்டர் அளவீடுகள் மற்றும் NABL நீர் பரிசோதனை தேதிகளை தனியாக தொகுக்கவும்.',
      'அதிகாரப்பூர்வ போர்ட்டலில் மழைநீர் சேகரிப்பு மற்றும் நீர் தணிக்கை இணக்க நிலைகளை நேரடியாக சரிபார்க்கவும்.',
    ],
  },
  drilling_rig_registration: {
    en: [
      'Verify whether the state groundwater act mandates registration of the drilling agency and rig machine.',
      'Ask the operator for their current authority-issued registration certificate number and verify it on the state registry.',
      'Confirm whether prior intimation to the district officer or local police/municipal ward is required before rig mobilization.',
    ],
    hi: [
      'जाँचें कि राज्य भूजल अधिनियम के तहत ड्रिलिंग एजेंसी और रिग मशीन का पंजीकरण अनिवार्य है या नहीं।',
      'ऑपरेटर से वर्तमान प्राधिकरण पंजीकरण प्रमाणपत्र संख्या पूछें और राज्य रजिस्ट्री पर सत्यापित करें।',
      'रिग ले जाने से पहले जिला अधिकारी या स्थानीय निकाय को पूर्व सूचना देना अनिवार्य है या नहीं, इसकी पुष्टि करें।',
    ],
    bn: [
      'রাজ্য ভূগর্ভস্থ জল আইন অনুযায়ী ড্রিলিং সংস্থা ও রিগ মেশিনের নিবন্ধন বাধ্যতামূলক কিনা যাচাই করুন।',
      'অপারেটরের বর্তমান নিবন্ধন নম্বর জেনে সরকারি রেজিস্ট্রিতে তা মিলিয়ে দেখুন।',
      'রিগ আনার আগে জেলা দপ্তর বা স্থানীয় সংস্থাকে পূর্ব-অবহিতকরণ প্রয়োজন কিনা নিশ্চিত করুন।',
    ],
    ta: [
      'மாநில நிலத்தடி நீர் சட்டத்தின்படி துளையிடும் நிறுவனம் மற்றும் ரிக் இயந்திரப் பதிவு கட்டாயமா என சரிபார்க்கவும்.',
      'ஆபரேட்டரின் தற்போதைய பதிவுச் சான்றிதழ் எண்ணைக் கேட்டு மாநில பதிவேட்டில் சரிபார்க்கவும்.',
      'இயந்திரம் கொண்டு வரும் முன் மாவட்ட அதிகாரி அல்லது உள்ளாட்சிக்கு முன் அறிவிப்பு தேவையா என உறுதிப்படுத்தவும்.',
    ],
  },
  telemetry_compliance: {
    en: [
      'Check whether tamper-proof digital flow meters or DWLR piezometers are mandated for your extraction category and zone.',
      'Confirm calibration certificates, totalizer readings, and server telemetry sync status with the official authority notice.',
      'Keep inspection logs and calibration dates private; do not infer environmental compensation waivers without written authority confirmation.',
    ],
    hi: [
      'जाँचें कि आपके निकासी वर्ग और क्षेत्र के लिए छेड़छाड़-रोधी डिजिटल फ्लो मीटर या DWLR पीजोमीटर अनिवार्य हैं या नहीं।',
      'आधिकारिक प्राधिकरण सूचना से कैलिब्रेशन प्रमाणपत्र, टोटलाइज़र रीडिंग और टेलीमेट्री सिंक स्थिति की पुष्टि करें।',
      'निरीक्षण लॉग निजी रखें; लिखित आधिकारिक पुष्टि के बिना पर्यावरणीय क्षतिपूर्ति छूट का अनुमान न लगाएँ।',
    ],
    bn: [
      'আপনার উত্তোলন শ্রেণি ও অঞ্চলের জন্য ডিজিটাল ফ্লো-মিটার বা DWLR পিজোমিটার বাধ্যতামূলক কিনা দেখুন।',
      'ক্যালিব্রেশন সনদ, টোটালাইজার রিডিং এবং টেলিমেট্রি সিঙ্ক অবস্থা সরকারি নির্দেশিকার সাথে মিলিয়ে নিন।',
      'পরিদর্শন নথি ব্যক্তিগত রাখুন; লিখিত সরকারি নিশ্চয়তা ছাড়া জরিমানা মওকুফ অনুমান করবেন না।',
    ],
    ta: [
      'உங்கள் நீரெடுப்பு பிரிவு மற்றும் மண்டலத்திற்கு டிஜிட்டல் ஓட்ட மீட்டர் அல்லது DWLR பீசோமீட்டர் கட்டாயமா என பார்க்கவும்.',
      'அளவுத்திருத்த சான்றிதழ், டோட்டலைசர் அளவீடு மற்றும் டெலிமெட்ரி ஒத்திசைவு நிலையை அதிகாரப்பூர்வ அறிவிப்புடன் சரிபார்க்கவும்.',
      'ஆய்வுப் பதிவுகளை தனியாக வைத்திருக்கவும்; எழுத்துப்பூர்வ உறுதிப்படுத்தல் இன்றி இழப்பீட்டு விலக்கு என ஊகிக்க வேண்டாம்.',
    ],
  },
};

export function validIsoDay(day) {
  if (typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
  const parsed = Date.parse(`${day}T00:00:00Z`);
  return Number.isFinite(parsed) && new Date(parsed).toISOString().slice(0, 10) === day;
}

export function freshness(record, now = new Date()) {
  if (!record || !validIsoDay(record.lastVerified)) return 'unknown';
  const refDate = now instanceof Date ? now : new Date(now);
  if (!Number.isFinite(refDate.getTime())) return 'unknown';
  const today = refDate.toISOString().slice(0, 10);
  if (record.validFrom && (!validIsoDay(record.validFrom) || record.validFrom > today)) {
    return 'unknown';
  }
  if (record.validTo && (!validIsoDay(record.validTo) || record.validTo < today)) {
    return 'expired';
  }
  return evaluateSourceFreshness(record.lastVerified, refDate).freshness;
}

export function validPoint(lat, lon) {
  const isCoord = (val, max) =>
    typeof val === 'string' &&
    /^-?\d{1,3}(?:\.\d{1,6})?$/.test(val) &&
    Math.abs(Number(val)) <= max;
  return (lat === '' && lon === '') || (isCoord(lat, 90) && isCoord(lon, 180));
}

export function containsDisallowedSensitiveData(text) {
  if (typeof text !== 'string') return true;
  if (scanSensitiveConsultationInput(text).blocked) return true;
  return /\b(?:biometric|fingerprint|iris|retina|aadhaar|passport|voter\s*id|otp|password)\b|(?:\d[\s-]*){8,}/i.test(
    text,
  );
}

export function validateDraft(draft, now = new Date()) {
  if (!draft || typeof draft !== 'object') return 'invalid';
  if (
    !SERVICE_CATEGORIES.includes(draft.category) ||
    !PROCESS_STAGES.includes(draft.stage) ||
    !CONFIDENCE_STATES.includes(draft.confidence) ||
    !Array.isArray(draft.done) ||
    draft.done.length > 3 ||
    new Set(draft.done).size !== draft.done.length ||
    !draft.done.every((idx) => [0, 1, 2].includes(idx))
  ) {
    return 'invalid';
  }
  if (!validPoint(draft.lat, draft.lon)) return 'point';
  const refMs = now instanceof Date ? now.getTime() : Number(now);
  const istToday = new Date((Number.isFinite(refMs) ? refMs : Date.now()) + 19800000)
    .toISOString()
    .slice(0, 10);
  if (draft.observationDate !== '') {
    if (!validIsoDay(draft.observationDate) || draft.observationDate > istToday) {
      return 'date';
    }
  }
  if (
    typeof draft.caseTag !== 'string' ||
    draft.caseTag.length > 60 ||
    containsDisallowedSensitiveData(draft.caseTag) ||
    typeof draft.notes !== 'string' ||
    draft.notes.length > 800 ||
    containsDisallowedSensitiveData(draft.notes)
  ) {
    return 'sensitive';
  }
  return '';
}

export function sourceFingerprint(record) {
  return JSON.stringify({
    id: record.id,
    revision: record.revision,
    authority: record.authority,
    zoneStatus: record.zoneStatus,
    restrictedArea: record.restrictedArea,
    portalUrl: record.portalUrl,
    registryUrl: record.registryUrl,
    noticeUrl: record.noticeUrl,
    sourceDate: record.sourceDate,
    lastVerified: record.lastVerified,
    validFrom: record.validFrom,
    validTo: record.validTo,
    hasConflict: Boolean(record.hasConflict),
  });
}

export function offlineFile(record, draft, now = new Date()) {
  const err = validateDraft(draft, now);
  if (err) throw new Error(`Invalid draft: ${err}`);
  return JSON.stringify({
    schema: 1,
    recordId: record.id,
    source: sourceFingerprint(record),
    draft,
  });
}

export function restoreDraft(rawText, record, now = new Date()) {
  const parsed = JSON.parse(rawText);
  if (
    !parsed ||
    parsed.schema !== 1 ||
    parsed.recordId !== record.id ||
    validateDraft(parsed.draft, now)
  ) {
    throw new Error('Invalid draft file');
  }
  const cleanDraft = Object.fromEntries(
    Object.keys(BLANK_DRAFT).map((key) => [key, parsed.draft[key]]),
  );
  const changed = parsed.source !== sourceFingerprint(record);
  return {
    changed,
    draft: changed
      ? {
          ...cleanDraft,
          confidence: 'unknown',
          stage: 'verify_sources',
          done: [],
        }
      : cleanDraft,
  };
}

export function buildSummary(record, draft, checklistLabels, now = new Date()) {
  const err = validateDraft(draft, now);
  if (err) throw new Error(`Invalid draft: ${err}`);
  const status = freshness(record, now);
  return [
    'GROUNDWATER EXTRACTION PERMISSION & BOREWELL COMPLIANCE SUMMARY',
    'Unverified citizen tracking note · Not an official application, NOC, or legal determination',
    `Jurisdiction: ${record.state} — ${record.district} (${record.name})`,
    `Zone assessment status: ${record.zoneStatus} · Restricted notice flag: ${record.restrictedArea ? 'yes' : 'no'}`,
    `Responsible authority: ${record.authority}`,
    `Service category: ${draft.category}`,
    `Official portal: ${record.portalUrl}`,
    `Official notice: ${record.noticeUrl}`,
    `Official registry: ${record.registryUrl}`,
    `Source date: ${record.sourceDate || 'unknown'} · Last verified: ${record.lastVerified || 'unknown'} (${status}) · Revision: ${record.revision}`,
    `Validity period: ${record.validFrom || 'unknown'} to ${record.validTo || 'unknown'} · Renewal window: ${record.renewalWindowDays ? `${record.renewalWindowDays} days before expiry (verify on portal)` : 'unknown'}`,
    record.hasConflict ? `Source conflict alert: ${record.conflictNote}` : '',
    'Non-inference notice: Does not determine borewell legality, exemption, NOC eligibility, environmental compensation, or violation.',
    `Manual process stage: ${draft.stage}`,
    `Source comparison / confidence label: ${draft.confidence}`,
    `Observation / tracking date: ${draft.observationDate || 'unknown'}`,
    'Category checklist:',
    ...checklistLabels.map((label, idx) => `${draft.done.includes(idx) ? '[x]' : '[ ]'} ${label}`),
    'Private case tag, notes, and optional coordinates are intentionally omitted from this downloadable summary.',
  ]
    .filter(Boolean)
    .join('\n');
}
