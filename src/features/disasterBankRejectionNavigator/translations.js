/**
 * @file translations.js
 * @description Plain-language multilingual copy (English and Hindi) and glossary
 * for the Public Disaster Compensation Bank Rejection and Aadhaar Seeding Correction Navigator (#6485).
 */

export const SUPPORTED_LOCALES = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिन्दी (Hindi)' },
];

export const COPY = {
  en: {
    kicker: 'NSOC26 · Issue #6485 · Relief Payment Recovery Guide',
    title: 'Disaster Compensation Bank Rejection & Aadhaar Seeding Correction Navigator',
    subtitle:
      'Step-by-step plain-language guidance when approved disaster relief, ex-gratia, or crop compensation fails because of bank account errors, Aadhaar/NPCI seeding issues, IFSC mismatches, or identity discrepancies.',
    disclaimerTitle: 'Independent Civic Information — Not a Government Portal',
    disclaimerBody:
      'Civic Help Setu cannot access bank systems, check live PFMS/NPCI/UIDAI/PMFBY status, submit applications, modify Aadhaar seeding, or verify eligibility. Always confirm rules, forms, and payment status directly on the official HTTPS government or regulator portal listed below.',
    privacyNote:
      'Privacy notice: Never enter full Aadhaar numbers, OTPs, PINs, passwords, PAN, mobile numbers, or full bank account numbers. Notes and grievance aliases stay in your browser and are automatically scanned and redacted.',
    tabs: {
      navigator: '1. Step-by-Step Guide',
      sources: '2. Official Sources & Variations',
      tracker: '3. Privacy-Safe Tracker',
      grievance: '4. Grievance Ladder & Glossary',
    },
    controls: {
      language: 'Language',
      lowBandwidth: 'Low-bandwidth view',
      print: 'Print summary',
      retry: 'Retry loading catalog',
    },
    states: {
      loading: 'Loading disaster relief correction catalog…',
      errorTitle: 'Could not load correction guidance',
      errorBody:
        'A local data check failed. You can retry without losing saved tracker notes.',
      emptyTitle: 'No matching source records found',
      emptyBody:
        'Adjust your state, scheme, or status filter to view all relevant national and state rules.',
      staleAlert:
        'Some official source records for this selection are stale (last verified over 180 days ago), unavailable, conflicting, or incomplete. Baseline guidance stays visible below — confirm latest circulars directly with the competent authority.',
    },
    statusLabels: {
      verified: 'Verified',
      stale: 'Stale (>180 days)',
      unavailable: 'Unavailable',
      conflicting: 'Conflicting',
      incomplete: 'Incomplete',
      unverified: 'Unverified',
    },
    selectors: {
      scheme: 'Relief or compensation scheme',
      state: 'State / UT variation',
      district: 'District / local office context',
      department: 'Handling department / agency',
      reason: 'Bank rejection or mismatch reason',
      referenceAlias: 'Masked relief / sanction reference (optional)',
      failureDate: 'Date failure SMS / notice appeared (optional)',
    },
    sections: {
      meaningHeading: 'What this failure usually means',
      authorityHeading: 'Who to contact first (correct authority)',
      stepsHeading: 'Step-by-step correction sequence',
      documentsHeading: 'Documents to carry or upload',
      channelsHeading: 'Scheme-specific correction channels',
      sourcesHeading: 'Official sources for this route',
      sampleHeading: 'Load privacy-safe sample scenario',
      trackerHeading: 'Grievance & correction reference tracker',
      ladderHeading: 'Escalation & grievance ladder',
      glossaryHeading: 'Plain-language glossary',
      crossLinksHeading: 'Related Civic Help Setu guides',
    },
    userEnteredBadge: 'User-entered · Not officially confirmed',
    glossary: [
      {
        term: 'Aadhaar-linked vs. Aadhaar-seeded (NPCI Mapper)',
        plain:
          'Giving Aadhaar for bank KYC only links it inside one bank. For Direct Benefit Transfer (DBT) relief payments, your bank must also map that Aadhaar number on the NPCI mapper so payments route to your chosen active account.',
      },
      {
        term: 'NPCI Mapper / BASE',
        plain:
          'The National Payments Corporation of India routing directory that maps an Aadhaar token to one active bank account at a time for DBT credits. Only one bank account is active for Aadhaar-based DBT at any moment.',
      },
      {
        term: 'PFMS (Public Financial Management System)',
        plain:
          'Government treasury payment platform that validates beneficiary account name, IFSC, account status, and DBT routing before releasing funds. A PFMS rejection means the payment attempt bounced — not necessarily that your relief approval was cancelled.',
      },
      {
        term: 'IFSC Merger Mismatch',
        plain:
          'When public-sector or regional rural banks merge, old IFSC codes may stop working in treasury systems even if your passbook still shows the old code.',
      },
      {
        term: 'Re-KYC / Dormant / Frozen Account',
        plain:
          'Accounts with no customer transactions for 24 months or pending KYC updates can reject incoming government credits until reactivated at the branch or via official bank channels.',
      },
      {
        term: 'SDRF / NDRF Ex-Gratia',
        plain:
          'State and National Disaster Response Fund assistance norms issued under government orders for notified disasters (flood, cyclone, fire, drought, landslide, etc.). State/UT Revenue or Relief departments verify claims and release payments.',
      },
    ],
  },
  hi: {
    kicker: 'NSOC26 · अंक #6485 · राहत भुगतान सुधार मार्गदर्शिका',
    title: 'आपदा मुआवज़ा बैंक अस्वीकृति एवं आधार सीडिंग सुधार मार्गदर्शक',
    subtitle:
      'जब स्वीकृत आपदा राहत, अनुग्रह राशि (ex-gratia) या फसल मुआवज़ा भुगतान बैंक खाता त्रुटि, आधार/NPCI सीडिंग, IFSC मेल न खाने या नाम असमानता के कारण विफल हो जाए, तब चरण-दर-चरण सरल मार्गदर्शन।',
    disclaimerTitle: 'स्वतंत्र नागरिक जानकारी — यह सरकारी पोर्टल नहीं है',
    disclaimerBody:
      'Civic Help Setu बैंक प्रणालियों तक नहीं पहुँच सकता, न ही लाइव PFMS/NPCI/UIDAI/PMFBY स्थिति जाँच सकता है, आवेदन जमा कर सकता है, आधार सीडिंग बदल सकता है या पात्रता सत्यापित कर सकता है। नियम, फ़ॉर्म और स्थिति की पुष्टि हमेशा नीचे दिए आधिकारिक HTTPS सरकारी पोर्टल पर करें।',
    privacyNote:
      'गोपनीयता सूचना: कभी भी पूरा आधार नंबर, OTP, PIN, पासवर्ड, PAN, मोबाइल नंबर या पूरा बैंक खाता नंबर दर्ज न करें। नोट्स और संदर्भ उपनाम केवल आपके ब्राउज़र में सुरक्षित रहते हैं और स्वचालित रूप से छिपाए (redact) जाते हैं।',
    tabs: {
      navigator: '1. चरण-दर-चरण गाइड',
      sources: '2. आधिकारिक स्रोत व अंतर',
      tracker: '3. गोपनीयता-सुरक्षित ट्रैकर',
      grievance: '4. शिकायत क्रम व शब्दावली',
    },
    controls: {
      language: 'भाषा',
      lowBandwidth: 'कम-बैंडविड्थ दृश्य',
      print: 'सारांश प्रिंट करें',
      retry: 'कैटलॉग पुनः लोड करें',
    },
    states: {
      loading: 'आपदा राहत सुधार कैटलॉग लोड हो रहा है…',
      errorTitle: 'सुधार मार्गदर्शिका लोड नहीं हो सकी',
      errorBody:
        'स्थानीय डेटा जाँच विफल हुई। आप अपने सहेजे गए ट्रैकर नोट्स खोए बिना पुनः प्रयास कर सकते हैं।',
      emptyTitle: 'कोई मिलान स्रोत रिकॉर्ड नहीं मिला',
      emptyBody:
        'सभी प्रासंगिक राष्ट्रीय और राज्य नियम देखने के लिए राज्य, योजना या स्थिति फ़िल्टर बदलें।',
      staleAlert:
        'इस चयन के कुछ आधिकारिक स्रोत पुराने (180 दिनों से अधिक), अनुपलब्ध, विरोधाभासी या अधूरे हैं। मूल मार्गदर्शन नीचे दिखता रहेगा — नवीनतम परिपत्र सीधे सक्षम प्राधिकरण से सत्यापित करें।',
    },
    statusLabels: {
      verified: 'सत्यापित',
      stale: 'पुराना (>180 दिन)',
      unavailable: 'अनुपलब्ध',
      conflicting: 'विरोधाभासी',
      incomplete: 'अधूरा',
      unverified: 'असत्यापित',
    },
    selectors: {
      scheme: 'राहत या मुआवज़ा योजना',
      state: 'राज्य / केंद्र शासित प्रदेश',
      district: 'जिला / स्थानीय कार्यालय संदर्भ',
      department: 'संबंधित विभाग / एजेंसी',
      reason: 'बैंक अस्वीकृति या असमानता का कारण',
      referenceAlias: 'छिपा हुआ राहत / स्वीकृति संदर्भ (वैकल्पिक)',
      failureDate: 'विफलता SMS / नोटिस की तिथि (वैकल्पिक)',
    },
    sections: {
      meaningHeading: 'इस विफलता का सामान्य अर्थ क्या है',
      authorityHeading: 'सबसे पहले किससे संपर्क करें (सही प्राधिकरण)',
      stepsHeading: 'चरण-दर-चरण सुधार प्रक्रिया',
      documentsHeading: 'साथ ले जाने या अपलोड करने के दस्तावेज़',
      channelsHeading: 'योजना-विशिष्ट सुधार माध्यम',
      sourcesHeading: 'इस मार्ग के आधिकारिक स्रोत',
      sampleHeading: 'गोपनीयता-सुरक्षित उदाहरण लोड करें',
      trackerHeading: 'शिकायत एवं सुधार संदर्भ ट्रैकर',
      ladderHeading: 'शिकायत और एस्केलेशन क्रम',
      glossaryHeading: 'सरल भाषा शब्दावली',
      crossLinksHeading: 'संबंधित Civic Help Setu मार्गदर्शिकाएँ',
    },
    userEnteredBadge: 'उपयोगकर्ता द्वारा दर्ज · आधिकारिक पुष्टि नहीं',
    glossary: [
      {
        term: 'आधार-लिंक बनाम आधार-सीडेड (NPCI मैपर)',
        plain:
          'केवल बैंक KYC में आधार देना खाते को लिंक करता है। DBT राहत भुगतान पाने के लिए बैंक को आधार को NPCI मैपर में भी मैप (seed) करना होता है।',
      },
      {
        term: 'NPCI मैपर / BASE',
        plain:
          'यह निर्देशिका किसी एक समय पर आपके आधार को केवल एक सक्रिय बैंक खाते से जोड़ती है जिसमें DBT भुगतान आते हैं।',
      },
      {
        term: 'PFMS (सार्वजनिक वित्तीय प्रबंधन प्रणाली)',
        plain:
          'सरकारी भुगतान प्रणाली जो फंड जारी करने से पहले खाता नाम, IFSC, खाता स्थिति और DBT रूटिंग की जाँच करती है। PFMS अस्वीकृति का अर्थ हमेशा पात्रता रद्द होना नहीं होता।',
      },
      {
        term: 'IFSC विलय त्रुटि',
        plain:
          'बैंक विलय के बाद पुराना IFSC कोड सरकारी भुगतान प्रणाली में बंद हो सकता है, भले ही पुरानी पासबुक में वही लिखा हो।',
      },
      {
        term: 'री-KYC / निष्क्रिय / फ्रीज़ खाता',
        plain:
          'लंबे समय से लेन-देन न होने या KYC लंबित होने पर बैंक खाते में आने वाली सरकारी राशि अस्वीकृत हो सकती है।',
      },
      {
        term: 'SDRF / NDRF अनुग्रह सहायता',
        plain:
          'अधिसूचित आपदाओं के लिए राज्य और राष्ट्रीय आपदा प्रतिक्रिया कोष के सरकारी आदेशों के तहत स्वीकृत सहायता, जिसे राज्य/जिला राजस्व एवं राहत विभाग जारी करते हैं।',
      },
    ],
  },
};

export function getCopy(locale) {
  return COPY[locale] || COPY.en;
}
