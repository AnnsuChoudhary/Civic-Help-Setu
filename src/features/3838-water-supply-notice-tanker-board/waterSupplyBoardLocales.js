/**
 * Multilingual UI dictionary (en, hi, bn, ta) for Issue #3838 Water Supply Interruption
 * Notice and Tanker Allocation Transparency Board.
 *
 * Official government notice wording and statutory rules stay in English as authoritative
 * text and are never machine-translated; this file localizes interface labels, plain-language
 * journey prompts, accessibility labels, and safeguards only.
 */

export const BOARD_STRINGS = {
  en: {
    title: 'Public Water Supply Interruption Notice & Tanker Allocation Transparency Board',
    subtitle:
      'Jurisdiction-aware outage notices, official tanker booking rules and charges, plain-language checklists, private progress tracking, and privacy-safe service gap summaries.',
    plainToggle: 'Plain Language',
    standardLabel: 'Standard',
    lowBandwidth: 'Low-Bandwidth Mode',
    standardView: 'Standard View',
    offlineBanner:
      'Offline / low-connectivity mode active: displaying embedded verified snapshots only. Private progress stays in memory on your device.',
    disclaimer:
      'No eligibility, payment, potability, or tanker dispatch outcome is guaranteed. A missing notice never means piped supply is normal or water is safe to drink.',
    privacyNote:
      'Privacy by default: never enter OTPs, passwords, Aadhaar, PAN, phone numbers, or exact house/flat numbers. Tracking stays in memory unless you export it.',
    tabs: {
      notices: 'Official Notices & Tanker Rules',
      journey: 'Journey, Checklists & Terms',
      progress: 'Private Progress & Printable Summary',
      gaps: 'Service Gaps, Reports & Verification',
    },
    filters: {
      state: 'State / UT',
      authority: 'Authority / Board',
      ward: 'Ward / Locality',
      year: 'Tariff / Notice Year',
      status: 'Source / Data Status',
      search: 'Search notice, rule, or ID',
      reset: 'Reset Filters',
      all: 'All',
    },
    badges: {
      current: 'Current Verified Source',
      changed: 'Updated / Corrected Notice',
      expired: 'Expired Window',
      stale: 'Stale Link / Needs Re-check',
      broken_link: 'Unavailable / Broken Link',
      conflicting: 'Conflicting Official Sources',
      missing: 'Missing Data',
      unavailable: 'Service Unavailable',
      unverified: 'Unverified Citizen Observation',
    },
    sections: {
      officialNotices: 'Official Interruption & Allocation Notices',
      conflicts: 'Conflicting Official Sources (Confirm Before Acting)',
      tankerRules: 'Official Tanker Booking Rules, Fee Ceilings & Provenance',
      archivedNotices: 'Archived Notices (Corrected or Expired)',
      plainJourney: 'Step-by-Step User Journey',
      checklists: 'Source-Linked Document & Readiness Checklist',
      terminology: 'Contextual Civic Terminology',
      privateTracking: 'Private Progress Tracker (Memory-Only by Default)',
      printableSummary: 'Printable Evidence & Request Summary',
      gapSummaries: 'Privacy-Safe Ward Service Gap Summary (Unverified)',
      reportForm: 'Report Missed Delivery, Stale Link, or Incorrect Entry',
      reviewQueue: 'Human Verification Queue (Admin Only)',
      correctionHistory: 'Auditable Correction History',
    },
  },
  hi: {
    title: 'सार्वजनिक जल आपूर्ति बाधा सूचना एवं टैंकर आवंटन पारदर्शिता बोर्ड',
    subtitle:
      'क्षेत्राधिकार-आधारित कटौती सूचनाएँ, आधिकारिक टैंकर बुकिंग नियम व शुल्क, सरल भाषा जाँचसूची, निजी प्रगति ट्रैकिंग और गोपनीयता-सुरक्षित सेवा अंतराल सारांश।',
    plainToggle: 'सरल भाषा',
    standardLabel: 'मानक',
    lowBandwidth: 'कम-बैंडविड्थ मोड',
    standardView: 'सामान्य दृश्य',
    offlineBanner:
      'ऑफ़लाइन / कम-नेटवर्क मोड सक्रिय है: केवल पहले से लोड किए गए सत्यापित रिकॉर्ड दिख रहे हैं। आपकी निजी प्रगति केवल इसी डिवाइस की मेमोरी में रहती है।',
    disclaimer:
      'किसी पात्रता, भुगतान, जल शुद्धता या टैंकर आपूर्ति की गारंटी नहीं दी जाती। सूचना न होने का अर्थ यह नहीं है कि आपूर्ति सामान्य है या पानी पीने योग्य है।',
    privacyNote:
      'डिफ़ॉल्ट गोपनीयता: कभी भी OTP, पासवर्ड, आधार, पैन, फ़ोन नंबर या घर/फ्लैट का सटीक नंबर न दर्ज करें। आपकी जानकारी बिना निर्यात के कहीं भेजी नहीं जाती।',
    tabs: {
      notices: 'आधिकारिक सूचनाएँ एवं टैंकर नियम',
      journey: 'प्रक्रिया, जाँचसूची एवं शब्दावली',
      progress: 'निजी प्रगति एवं प्रिंट योग्य सार',
      gaps: 'सेवा अंतराल, रिपोर्ट एवं सत्यापन',
    },
    filters: {
      state: 'राज्य / केंद्र शासित प्रदेश',
      authority: 'प्राधिकरण / जल बोर्ड',
      ward: 'वार्ड / क्षेत्र',
      year: 'शुल्क / सूचना वर्ष',
      status: 'स्रोत / डेटा स्थिति',
      search: 'सूचना, नियम या ID खोजें',
      reset: 'फ़िल्टर रीसेट करें',
      all: 'सभी',
    },
    badges: {
      current: 'सत्यापित वर्तमान स्रोत',
      changed: 'संशोधित / अद्यतन सूचना',
      expired: 'अवधि समाप्त',
      stale: 'पुराना लिंक / पुनः जाँच आवश्यक',
      broken_link: 'अनुपलब्ध / टूटा लिंक',
      conflicting: 'आधिकारिक स्रोतों में अंतर',
      missing: 'अनुपलब्ध डेटा',
      unavailable: 'सेवा अनुपलब्ध',
      unverified: 'असत्यापित नागरिक सूचना',
    },
    sections: {
      officialNotices: 'आधिकारिक जल आपूर्ति बाधा एवं आवंटन सूचनाएँ',
      conflicts: 'स्रोतों में टकराव (कार्रवाई से पहले पुष्टि करें)',
      tankerRules: 'आधिकारिक टैंकर बुकिंग नियम, शुल्क सीमा एवं स्रोत',
      archivedNotices: 'संग्रहीत सूचनाएँ (संशोधित या समाप्त)',
      plainJourney: 'चरण-दर-चरण नागरिक प्रक्रिया',
      checklists: 'स्रोत-संबद्ध दस्तावेज़ एवं तैयारी जाँचसूची',
      terminology: 'संदर्भगत नागरिक शब्दावली',
      privateTracking: 'निजी प्रगति ट्रैकर (डिफ़ॉल्ट रूप से केवल मेमोरी में)',
      printableSummary: 'प्रिंट योग्य साक्ष्य एवं अनुरोध सार',
      gapSummaries: 'गोपनीयता-सुरक्षित वार्ड सेवा अंतराल सार (असत्यापित)',
      reportForm: 'छूटी डिलीवरी, पुराने लिंक या गलत विवरण की रिपोर्ट करें',
      reviewQueue: 'मानव सत्यापन कतार (केवल व्यवस्थापक)',
      correctionHistory: 'ऑडिट योग्य सुधार इतिहास',
    },
  },
  bn: {
    title: 'জনসাধারণের জল সরবরাহ বিঘ্ন বিজ্ঞপ্তি ও ট্যাঙ্কার বরাদ্দ স্বচ্ছতা বোর্ড',
    subtitle:
      'এলাকাভিত্তিক জল বন্ধের বিজ্ঞপ্তি, সরকারি ট্যাঙ্কার বুকিং নিয়ম ও ভাড়া, সহজ ভাষার চেকলিস্ট, ব্যক্তিগত অগ্রগতি ও গোপনীয়তা-সুরক্ষিত পরিষেবা ঘাটতি সারসংক্ষেপ।',
    plainToggle: 'সহজ ভাষা',
    standardLabel: 'সাধারণ',
    lowBandwidth: 'লো-ব্যান্ডউইথ মোড',
    standardView: 'সাধারণ ভিউ',
    offlineBanner:
      'অফলাইন মোড চালু আছে: সংরক্ষিত যাচাইকৃত তথ্য দেখানো হচ্ছে। আপনার ব্যক্তিগত নোট কেবল এই ডিভাইসেই থাকে।',
    disclaimer:
      'কোনো যোগ্যতা, অর্থপ্রদান, জলের বিশুদ্ধতা বা ট্যাঙ্কার পৌঁছানোর নিশ্চয়তা দেওয়া হয় না। বিজ্ঞপ্তি না থাকা মানেই সরবরাহ স্বাভাবিক নয়।',
    privacyNote:
      'ডিফল্ট গোপনীয়তা: কখনোই OTP, পাসওয়ার্ড, আধার, প্যান, ফোন নম্বর বা বাড়ির সঠিক নম্বর লিখবেন না।',
    tabs: {
      notices: 'সরকারি বিজ্ঞপ্তি ও ট্যাঙ্কার নিয়ম',
      journey: 'ধাপ, চেকলিস্ট ও পরিভাষা',
      progress: 'ব্যক্তিগত অগ্রগতি ও প্রিন্ট সারসংক্ষেপ',
      gaps: 'পরিষেবা ঘাটতি, রিপোর্ট ও যাচাই',
    },
    filters: {
      state: 'রাজ্য / কেন্দ্রশাসিত অঞ্চল',
      authority: 'কর্তৃপক্ষ / জল বোর্ড',
      ward: 'ওয়ার্ড / এলাকা',
      year: 'শুল্ক / বিজ্ঞপ্তি বর্ষ',
      status: 'উৎসের অবস্থা',
      search: 'বিজ্ঞপ্তি বা নিয়ম খুঁজুন',
      reset: 'ফিল্টার রিসেট',
      all: 'সব',
    },
    badges: {
      current: 'বর্তমান যাচাইকৃত উৎস',
      changed: 'সংশোধিত বিজ্ঞপ্তি',
      expired: 'মেয়াদোত্তীর্ণ',
      stale: 'পুরনো লিঙ্ক / পুনরায় যাচাই প্রয়োজন',
      broken_link: 'অকার্যকর লিঙ্ক',
      conflicting: 'পরস্পরবিরোধী সরকারি উৎস',
      missing: 'তথ্য অনুপস্থিত',
      unavailable: 'পরিষেবা অনুপস্থিত',
      unverified: 'অযাচাইকৃত নাগরিক পর্যবেক্ষণ',
    },
    sections: {
      officialNotices: 'সরকারি জল সরবরাহ বিঘ্ন বিজ্ঞপ্তি',
      conflicts: 'উৎসের বিরোধ (যাচাই করে নিন)',
      tankerRules: 'ট্যাঙ্কার বুকিং নিয়ম, ফি সীমা ও উৎস',
      archivedNotices: 'সংরক্ষিত বিজ্ঞপ্তি',
      plainJourney: 'ধাপে ধাপে প্রক্রিয়া',
      checklists: 'নথি ও প্রস্তুতি চেকলিস্ট',
      terminology: 'প্রাসঙ্গিক পরিভাষা',
      privateTracking: 'ব্যক্তিগত অগ্রগতি ট্র্যাকার',
      printableSummary: 'প্রিন্টযোগ্য প্রমাণ ও অনুরোধ সারসংক্ষেপ',
      gapSummaries: 'গোপনীয়তা-সুরক্ষিত ওয়ার্ড ঘাটতি সারসংক্ষেপ',
      reportForm: 'ডেলিভারি না হওয়া বা ভুল তথ্যের রিপোর্ট করুন',
      reviewQueue: 'মানব যাচাইকরণ সারি (শুধুমাত্র অ্যাডমিন)',
      correctionHistory: 'সংশোধনের ইতিহাস',
    },
  },
  ta: {
    title: 'பொது குடிநீர் விநியோகத் தடை அறிவிப்பு மற்றும் டேங்கர் ஒதுக்கீடு வெளிப்படைத்தன்மை வாரியம்',
    subtitle:
      'பகுதி வாரியான குடிநீர் தடை அறிவிப்புகள், அதிகாரப்பூர்வ டேங்கர் முன்பதிவு விதிகள் மற்றும் கட்டணங்கள், எளிய மொழி சரிபார்ப்பு பட்டியல், தனிப்பட்ட முன்னேற்றம் மற்றும் தனியுரிமை பாதுகாக்கப்பட்ட சேவை இடைவெளி சுருக்கம்.',
    plainToggle: 'எளிய மொழி',
    standardLabel: 'நிலையான',
    lowBandwidth: 'குறைந்த அலைவரிசை பயன்முறை',
    standardView: 'நிலையான காட்சி',
    offlineBanner:
      'ஆஃப்லைன் பயன்முறை இயக்கத்தில் உள்ளது: சேமிக்கப்பட்ட அதிகாரப்பூர்வ தகவல்கள் மட்டுமே காட்டப்படுகின்றன.',
    disclaimer:
      'எந்தத் தகுதியும், கட்டணமும், குடிநீர் தரமும் அல்லது டேங்கர் விநியோகமும் உறுதியளிக்கப்படவில்லை. அறிவிப்பு இல்லை என்றால் விநியோகம் இயல்பானது என்று அர்த்தமல்ல.',
    privacyNote:
      'தனியுரிமை பாதுகாப்பு: OTP, கடவுச்சொல், ஆதார், பான், தொலைபேசி எண் அல்லது வீட்டு எண்ணை ஒருபோதும் உள்ளிட வேண்டாம்.',
    tabs: {
      notices: 'அதிகாரப்பூர்வ அறிவிப்புகள் & விதிகள்',
      journey: 'படிநிலைகள், பட்டியல் & சொற்கள்',
      progress: 'தனிப்பட்ட முன்னேற்றம் & அச்சு சுருக்கம்',
      gaps: 'சேவை இடைவெளி, புகார் & சரிபார்ப்பு',
    },
    filters: {
      state: 'மாநிலம் / யூனியன் பிரதேசம்',
      authority: 'ஆணையம் / குடிநீர் வாரியம்',
      ward: 'வார்டு / பகுதி',
      year: 'கட்டண / அறிவிப்பு ஆண்டு',
      status: 'மூல நிலை',
      search: 'அறிவிப்பு அல்லது விதியைத் தேடுங்கள்',
      reset: 'வடிகட்டியை மீட்டமை',
      all: 'அனைத்தும்',
    },
    badges: {
      current: 'தற்போதைய சரிபார்க்கப்பட்ட மூலம்',
      changed: 'திருத்தப்பட்ட அறிவிப்பு',
      expired: 'காலாவதியான அறிவிப்பு',
      stale: 'பழைய இணைப்பு / மறுசரிபார்ப்பு தேவை',
      broken_link: 'கிடைக்காத / உடைந்த இணைப்பு',
      conflicting: 'முரண்பட்ட அதிகாரப்பூர்வ மூலங்கள்',
      missing: 'தகவல் இல்லை',
      unavailable: 'சேவை கிடைக்கவில்லை',
      unverified: 'சரிபார்க்கப்படாத குடிமக்கள் பதிவு',
    },
    sections: {
      officialNotices: 'அதிகாரப்பூர்வ குடிநீர் தடை அறிவிப்புகள்',
      conflicts: 'முரண்பட்ட மூலங்கள் (முதலில் உறுதிப்படுத்தவும்)',
      tankerRules: 'டேங்கர் முன்பதிவு விதிகள், கட்டண உச்சவரம்பு & ஆதாரம்',
      archivedNotices: 'பழைய / திருத்தப்பட்ட அறிவிப்புகள்',
      plainJourney: 'படிப்படியான வழிகாட்டி',
      checklists: 'ஆவணம் & தயார்நிலை சரிபார்ப்பு பட்டியல்',
      terminology: 'சூழல் சார்ந்த சொற்களஞ்சியம்',
      privateTracking: 'தனிப்பட்ட முன்னேற்ற கண்காணிப்பு',
      printableSummary: 'அச்சிடக்கூடிய சான்று & கோரிக்கை சுருக்கம்',
      gapSummaries: 'தனியுரிமை பாதுகாக்கப்பட்ட வார்டு சேவை இடைவெளி',
      reportForm: 'தவறிய விநியோகம் அல்லது தவறான தகவலைப் புகாரளிக்கவும்',
      reviewQueue: 'மனித சரிபார்ப்பு வரிசை (நிர்வாகி மட்டும்)',
      correctionHistory: 'திருத்த வரலாறு',
    },
  },
};

export function getBoardLocale(langCode = 'en') {
  return BOARD_STRINGS[langCode] || BOARD_STRINGS.en;
}
