/**
 * Multilingual UI labels (`en`, `hi`, `bn`, `ta`), plain-language toggle text,
 * and statutory excerpt fallback indicators for Issue #3834:
 * Public University Student Grievance Ombudsperson Escalation Tracker.
 */

export const TRACKER_LOCALES = {
  en: {
    title: 'Public University Student Grievance & Ombudsperson Escalation Tracker',
    subtitle:
      'Navigate institutional SGRC, University Ombudsperson, and regulator escalation routes; keep a confidential local chronology, private evidence index, and acknowledgement log.',
    plainToggle: 'Plain Language',
    standardLabel: 'Standard',
    lowBandwidth: 'Low-Bandwidth Mode',
    standardView: 'Standard View',
    offlineBanner:
      'Offline / low-bandwidth mode active: using embedded verified official snapshots. Confidential chronology, evidence metadata, and acknowledgements stay on your device.',
    nonGuarantee:
      'No eligibility, fee refund, scholarship payout, exam revaluation result, legal ruling, or SGRC / Ombudsperson turnaround compliance is guaranteed or fabricated.',
    nonLegal:
      'Non-legal boundary: Organising a confidential chronology, evidence index, and regulator routing never constitutes legal advice or predicts disciplinary outcomes.',
    privacyNote:
      'Privacy-by-default: Never enter OTPs, passwords, Aadhaar/APAAR, PAN, full roll/enrolment numbers, phone numbers, emails, bank details, or upload personal document scans.',
    tabs: {
      authorities: 'Authorities, Rules & Provenance',
      planner: 'SGRC & Ombudsperson Route Planner',
      journey: 'Plain-Language Journey, Checklists & Glossary',
      tracker: 'Confidential Chronology, Evidence Index & Acknowledgements',
      reports: 'User Reports, Review Queue & Audit History',
    },
    filters: {
      state: 'Jurisdiction / State',
      category: 'Grievance Category',
      year: 'Academic / Scheme Year',
      status: 'Source & Rule Status',
      search: 'Search authority, statute, or grievance route',
      reset: 'Reset Filters',
      all: 'All',
    },
    badges: {
      current: 'Verified Current Source',
      changed: 'Updated / Superseded Circular',
      expired: 'Expired Window',
      stale: 'Stale Check — Re-verify',
      broken_link: 'Broken / Unavailable Portal',
      unverified: 'Unverified Timestamp',
      conflicting: 'Conflicting Official Rules',
      missing: 'Missing Disclosure Data',
      unavailable: 'Service Unavailable',
    },
  },
  hi: {
    title: 'सार्वजनिक विश्वविद्यालय छात्र शिकायत और लोकपाल (ओम्बड्सपर्सन) एस्केलेशन ट्रैकर',
    subtitle:
      'संस्थागत SGRC, विश्वविद्यालय लोकपाल और नियामक शिकायत मार्ग खोजें; गोपनीय स्थानीय कालक्रम, निजी साक्ष्य सूची और पावती (Acknowledgement) ट्रैकिंग रखें।',
    plainToggle: 'सरल भाषा',
    standardLabel: 'मानक',
    lowBandwidth: 'लो-बैंडविड्थ मोड',
    standardView: 'सामान्य दृश्य',
    offlineBanner:
      'ऑफ़लाइन / लो-बैंडविड्थ मोड सक्रिय: सत्यापित सरकारी स्नैपशॉट दिखाए जा रहे हैं। गोपनीय कालक्रम और साक्ष्य सूची केवल आपके डिवाइस पर रहती है।',
    nonGuarantee:
      'किसी पात्रता, शुल्क वापसी, छात्रवृत्ति, परीक्षा पुनर्मूल्यांकन, कानूनी निर्णय या समय-सीमा अनुपालन की कोई गारंटी नहीं दी जाती।',
    nonLegal:
      'गैर-कानूनी सीमा: गोपनीय कालक्रम और मार्गदर्शिका कानूनी सलाह नहीं देती और न ही किसी निर्णय की भविष्यवाणी करती है।',
    privacyNote:
      'गोपनीयता डिफ़ॉल्ट: कभी भी OTP, पासवर्ड, आधार/APAAR, पैन, पूरा रोल नंबर, फ़ोन, ईमेल, बैंक विवरण या दस्तावेज़ स्कैन दर्ज न करें।',
    tabs: {
      authorities: 'प्राधिकरण, नियम और आधिकारिक स्रोत',
      planner: 'SGRC और लोकपाल मार्ग योजनाकार',
      journey: 'सरल मार्गदर्शन, चेकलिस्ट और शब्दावली',
      tracker: 'गोपनीय कालक्रम, साक्ष्य सूची और पावती ट्रैकर',
      reports: 'उपयोगकर्ता रिपोर्ट, समीक्षा कतार और ऑडिट इतिहास',
    },
    filters: {
      state: 'राज्य / अधिकार क्षेत्र',
      category: 'शिकायत श्रेणी',
      year: 'शैक्षणिक / योजना वर्ष',
      status: 'स्रोत और नियम स्थिति',
      search: 'प्राधिकरण, नियम या मार्ग खोजें',
      reset: 'फ़िल्टर रीसेट करें',
      all: 'सभी',
    },
    badges: {
      current: 'सत्यापित वर्तमान स्रोत',
      changed: 'अद्यतन / प्रतिस्थापित परिपत्र',
      expired: 'समाप्त अवधि',
      stale: 'पुराना सत्यापन — पुनः जांचें',
      broken_link: 'टूटा / अनुपलब्ध पोर्टल',
      unverified: 'असत्यापित समयचिह्न',
      conflicting: 'परस्पर विरोधी नियम',
      missing: 'अनुपलब्ध प्रकटीकरण डेटा',
      unavailable: 'सेवा अनुपलब्ध',
    },
  },
  bn: {
    title: 'সরকারি বিশ্ববিদ্যালয় ছাত্র অভিযোগ ও ওম্বাডসপার্সন এসকেলেশন ট্র্যাকার',
    subtitle:
      'প্রতিষ্ঠানের SGRC, বিশ্ববিদ্যালয়ের ওম্বাডসপার্সন ও নিয়ন্ত্রক অভিযোগ পথ খুঁজুন; গোপনীয় সময়ক্রম, ব্যক্তিগত প্রমাণ তালিকা ও প্রাপ্তি-স্বীকার (Acknowledgement) ট্র্যাক করুন।',
    plainToggle: 'সহজ ভাষা',
    standardLabel: 'মানদণ্ড',
    lowBandwidth: 'লো-ব্যান্ডউইথ মোড',
    standardView: 'সাধারণ দৃশ্য',
    offlineBanner:
      'অফলাইন / লো-ব্যান্ডউইথ মোড সক্রিয়: যাচাইকৃত সরকারি স্ন্যাপশট ব্যবহৃত হচ্ছে। গোপনীয় সময়ক্রম ও প্রমাণ তালিকা আপনার ডিভাইসেই থাকে।',
    nonGuarantee:
      'কোনো যোগ্যতা, ফি ফেরত, বৃত্তি, পুনর্মূল্যায়ন ফলাফল, আইনি রায় বা সময়সীমা পূরণের নিশ্চয়তা দেওয়া হয় না।',
    nonLegal:
      'আইনি সীমা: এই কর্মপ্রবাহ আইনি পরামর্শ দেয় না বা কোনো কমিটির সিদ্ধান্তের পূর্বাভাস দেয় না।',
    privacyNote:
      'ডিফল্ট গোপনীয়তা: কখনোই OTP, পাসওয়ার্ড, আধার/APAAR, প্যান, সম্পূর্ণ রোল নম্বর, ফোন, ইমেল, ব্যাংক তথ্য বা স্ক্যান আপলোড করবেন না।',
    tabs: {
      authorities: 'কর্তৃপক্ষ, নিয়ম ও সরকারি উৎস',
      planner: 'SGRC ও ওম্বাডসপার্সন রুট প্ল্যানার',
      journey: 'সহজ ধাপ, চেকলিস্ট ও পরিভাষা',
      tracker: 'গোপনীয় সময়ক্রম, প্রমাণ তালিকা ও প্রাপ্তি-স্বীকার',
      reports: 'ব্যবহারকারী প্রতিবেদন, পর্যালোচনা সারি ও অডিট',
    },
    filters: {
      state: 'রাজ্য / এখতিয়ার',
      category: 'অভিযোগের বিভাগ',
      year: 'শিক্ষাবর্ষ / প্রকল্প বছর',
      status: 'উৎস ও নিয়মের অবস্থা',
      search: 'কর্তৃপক্ষ বা নিয়ম খুঁজুন',
      reset: 'ফিল্টার রিসেট',
      all: 'সব',
    },
    badges: {
      current: 'যাচাইকৃত বর্তমান উৎস',
      changed: 'সংশোধিত / পরিবর্তিত বিজ্ঞপ্তি',
      expired: 'মেয়াদোত্তীর্ণ সময়সীমা',
      stale: 'পুরনো যাচাই — পুনরায় পরীক্ষা করুন',
      broken_link: 'অকার্যকর পোর্টাল লিংক',
      unverified: 'অযাচাইকৃত সময়চিহ্ন',
      conflicting: 'ভিন্ন নিয়ম — পাশাপাশি দেখুন',
      missing: 'অপ্রকাশিত তথ্য অনুপস্থিত',
      unavailable: 'পরিষেবা অনুপলব্ধ',
    },
  },
  ta: {
    title: 'பொது பல்கலைக்கழக மாணவர் குறைதீர் மற்றும் ஒம்புட்ஸ்பர்சன் மேல்முறையீட்டு கண்காணிப்பி',
    subtitle:
      'நிறுவன SGRC, பல்கலைக்கழக ஒம்புட்ஸ்பர்சன் மற்றும் ஒழுங்குமுறை வழிகளை அறியவும்; ரகசிய காலவரிசை, தனியார் சான்று பட்டியல் மற்றும் ஒப்புகை நிலையை கண்காணிக்கவும்.',
    plainToggle: 'எளிய மொழி',
    standardLabel: 'நிலையான',
    lowBandwidth: 'குறைந்த அலைவரிசை நிலை',
    standardView: 'நிலையான காட்சி',
    offlineBanner:
      'ஆஃப்லைன் / குறைந்த அலைவரிசை நிலை செயல்படுகிறது: சரிபார்க்கப்பட்ட அரசு ஆவண நகல்கள் பயன்படுத்தப்படுகின்றன. உங்கள் தரவு சாதனத்திலேயே இருக்கும்.',
    nonGuarantee:
      'தகுதி, கட்டணத் திருப்பிச் செலுத்தல், உதவித்தொகை, மதிப்பீட்டு முடிவு, சட்டத் தீர்ப்பு அல்லது காலக்கெடு உத்தரவாதம் அளிக்கப்படவில்லை.',
    nonLegal:
      'சட்ட எல்லை: இது சட்ட ஆலோசனை வழங்காது அல்லது ஒழுங்கு நடவடிக்கை முடிவுகளை கணிக்காது.',
    privacyNote:
      'இயல்புநிலை தனியுரிமை: OTP, கடவுச்சொல், ஆதார்/APAAR, PAN, முழு பதிவு எண், தொலைபேசி, மின்னஞ்சல் அல்லது வங்கி விவரங்களை உள்ளிட வேண்டாம்.',
    tabs: {
      authorities: 'அதிகாரிகள், விதிகள் & அதிகாரப்பூர்வ ஆதாரம்',
      planner: 'SGRC & ஒம்புட்ஸ்பர்சன் வழி திட்டமிடுபவர்',
      journey: 'எளிய படிநிலைகள், சரிபார்ப்புப் பட்டியல் & சொற்களஞ்சியம்',
      tracker: 'ரகசிய காலவரிசை, சான்று பட்டியல் & ஒப்புகை கண்காணிப்பி',
      reports: 'பயனர் அறிக்கைகள், மனித சரிபார்ப்பு & தணிக்கை வரலாறு',
    },
    filters: {
      state: 'மாநிலம் / அதிகார வரம்பு',
      category: 'குறை வகை',
      year: 'கல்வி / திட்ட ஆண்டு',
      status: 'ஆதாரம் & விதி நிலை',
      search: 'அதிகாரி அல்லது விதியைத் தேடுங்கள்',
      reset: 'வடிகட்டிகளை மீட்டமை',
      all: 'அனைத்தும்',
    },
    badges: {
      current: 'சரிபார்க்கப்பட்ட தற்போதைய ஆதாரம்',
      changed: 'புதுப்பிக்கப்பட்ட / மாற்றப்பட்ட சுற்றறிக்கை',
      expired: 'காலாவதியான சாளரம்',
      stale: 'பழைய சரிபார்ப்பு — மீண்டும் சரிபார்க்கவும்',
      broken_link: 'செயலிழந்த இணையதள இணைப்பு',
      unverified: 'சரிபார்க்கப்படாத நேர முத்திரை',
      conflicting: 'முரண்படும் விதிகள்',
      missing: 'வெளியிடப்படாத தகவல்',
      unavailable: 'சேவை கிடைக்கவில்லை',
    },
  },
};

export function getTrackerLocale(lang = 'en') {
  const normalized = String(lang || 'en').slice(0, 2).toLowerCase();
  return TRACKER_LOCALES[normalized] || TRACKER_LOCALES.en;
}

/**
 * Reports whether statutory excerpts remain in English for non-English locales.
 */
export function getServiceFallbackStatus(lang = 'en') {
  const normalized = String(lang || 'en').slice(0, 2).toLowerCase();
  if (normalized === 'en') {
    return {
      isFallback: false,
      notice: '',
    };
  }
  return {
    isFallback: true,
    notice:
      'Interface labels are localized; statutory UGC Regulations, 2023 excerpts and official circular URLs remain in authoritative English to preserve legal accuracy.',
  };
}
