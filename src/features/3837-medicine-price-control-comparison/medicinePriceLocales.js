/**
 * Multilingual UI dictionary (en, hi, bn, ta) and contextual civic terminology
 * for Issue #3837 Medicine Price-Control and Essential Drug Availability Source Comparison.
 *
 * Official NPPA notifications, S.O. circulars, and statutory texts stay in authoritative
 * English and are never machine-translated.
 */

export const MEDICINE_STRINGS = {
  en: {
    title: 'Medicine Price-Control & Essential Drug Availability Source Comparison',
    subtitle:
      'Compare official NPPA DPCO ceiling prices, normalized per-unit pack MRPs, and NLEM / State EDL / Jan Aushadhi sources with verifiable timestamps and privacy-by-default evidence summaries.',
    plainToggle: 'Plain Language',
    standardLabel: 'Standard',
    lowBandwidth: 'Low-Bandwidth Mode',
    standardView: 'Standard View',
    offlineBanner:
      'Offline / low-bandwidth mode active: using embedded verified snapshots only. Private progress remains on your device.',
    nonGuarantee:
      'No eligibility, reimbursement, refund, legal outcome, or live pharmacy stock availability is guaranteed or fabricated.',
    nonClinical:
      'Non-clinical boundary: Never substitute medicines, switch brands/generics, or alter dosages without consulting your prescribing doctor.',
    privacyNote:
      'Privacy by default: never enter OTPs, passwords, Aadhaar, ABHA ID, PAN, phone, email, or prescription scans. Progress stays in memory unless you enable local consent.',
    tabs: {
      notifications: 'Official Price Notices & Sources',
      compare: 'Formulation, Pack & Overcharge Check',
      journey: 'Journey, Checklists & Terms',
      progress: 'Private Progress & Printable Summary',
      reports: 'Reports, Verification Queue & History',
    },
    filters: {
      state: 'Jurisdiction / State',
      authority: 'Authority',
      year: 'Scheme / Notification Year',
      status: 'Source Status',
      search: 'Search salt, S.O. number, or notice ID',
      reset: 'Reset Filters',
      all: 'All',
    },
    badges: {
      current: 'Current Verified Source',
      changed: 'Updated / Superseding Notice',
      expired: 'Expired Window',
      stale: 'Stale Check / Needs Re-verification',
      broken_link: 'Unavailable / Broken Link',
      unverified: 'Unverified Timestamp',
      conflicting: 'Conflicting Official Sources',
      missing: 'Missing Data',
      unavailable: 'Service Unavailable',
    },
  },
  hi: {
    title: 'दवा मूल्य नियंत्रण और आवश्यक औषधि उपलब्धता स्रोत तुलना',
    subtitle:
      'आधिकारिक NPPA DPCO सीलिंग मूल्य, प्रति-इकाई पैक MRP गणना, और NLEM / राज्य EDL / जन औषधि स्रोतों की सत्यापन तिथि सहित तुलना करें।',
    plainToggle: 'सरल भाषा',
    standardLabel: 'मानक',
    lowBandwidth: 'कम-बैंडविड्थ मोड',
    standardView: 'सामान्य दृश्य',
    offlineBanner:
      'ऑफ़लाइन / कम-नेटवर्क मोड सक्रिय है: केवल सत्यापित स्थानीय स्नैपशॉट दिख रहे हैं। आपकी निजी प्रगति आपके डिवाइस पर ही रहती है।',
    nonGuarantee:
      'किसी पात्रता, रिफंड, कानूनी निर्णय या लाइव दवा स्टॉक उपलब्धता की गारंटी नहीं दी जाती।',
    nonClinical:
      'गैर-चिकित्सीय सीमा: अपने डॉक्टर की सलाह के बिना कभी भी दवा, ब्रांड या खुराक न बदलें।',
    privacyNote:
      'डिफ़ॉल्ट गोपनीयता: OTP, पासवर्ड, आधार, ABHA, पैन, फोन, ईमेल या पर्चे की फोटो अपलोड न करें।',
    tabs: {
      notifications: 'आधिकारिक मूल्य सूचनाएँ व स्रोत',
      compare: 'फ़ॉर्मूलेशन, पैक व अधिक शुल्क जाँच',
      journey: 'चरणबद्ध प्रक्रिया, सूची व शब्दावली',
      progress: 'निजी प्रगति व प्रिंट योग्य सार',
      reports: 'रिपोर्ट, सत्यापन कतार व इतिहास',
    },
    filters: {
      state: 'क्षेत्राधिकार / राज्य',
      authority: 'प्राधिकरण',
      year: 'योजना / अधिसूचना वर्ष',
      status: 'स्रोत स्थिति',
      search: 'दवा का साल्ट, S.O. नंबर या ID खोजें',
      reset: 'फ़िल्टर रीसेट करें',
      all: 'सभी',
    },
    badges: {
      current: 'सत्यापित वर्तमान स्रोत',
      changed: 'संशोधित / नई अधिसूचना',
      expired: 'समाप्त अवधि',
      stale: 'पुरानी जाँच / पुनः सत्यापन आवश्यक',
      broken_link: 'अनुपलब्ध / टूटा लिंक',
      unverified: 'असत्यापित समयचिह्न',
      conflicting: 'परस्पर विरोधी आधिकारिक नियम',
      missing: 'अनुपलब्ध डेटा',
      unavailable: 'सेवा अनुपलब्ध',
    },
  },
  bn: {
    title: 'ওষুধের মূল্য-নিয়ন্ত্রণ ও অত্যাবশ্যকীয় ওষুধ প্রাপ্যতা উৎস তুলনা',
    subtitle:
      'সরকারি NPPA DPCO সিলিং মূল্য, প্রতি-ইউনিট প্যাক MRP এবং NLEM / রাজ্য EDL / জন ঔষধি উৎসের যাচাইকৃত তারিখসহ তুলনা করুন।',
    plainToggle: 'সহজ ভাষা',
    standardLabel: 'মান',
    lowBandwidth: 'লো-ব্যান্ডউইথ মোড',
    standardView: 'সাধারণ দৃশ্য',
    offlineBanner:
      'অফলাইন / লো-ব্যান্ডউইথ মোড সক্রিয়: সংরক্ষিত যাচাইকৃত স্ন্যাপশট দেখানো হচ্ছে। ব্যক্তিগত অগ্রগতি আপনার ডিভাইসেই থাকে।',
    nonGuarantee:
      'কোনো যোগ্যতা, অর্থ ফেরত, আইনি ফলাফল বা লাইভ ওষুধ স্টকের নিশ্চয়তা দেওয়া হয় না।',
    nonClinical:
      'চিকিৎসা-বহির্ভূত সীমা: চিকিৎসকের পরামর্শ ছাড়া কখনো ওষুধ, ব্র্যান্ড বা মাত্রা পরিবর্তন করবেন না।',
    privacyNote:
      'ডিফল্ট গোপনীয়তা: OTP, পাসওয়ার্ড, আধার, ABHA, প্যান, ফোন বা ইমেল লিখবেন না।',
    tabs: {
      notifications: 'সরকারি মূল্য বিজ্ঞপ্তি ও উৎস',
      compare: 'ফর্মুলেশন, প্যাক ও অতিরিক্ত মূল্য যাচাই',
      journey: 'ধাপ, চেকলিস্ট ও পরিভাষা',
      progress: 'ব্যক্তিগত অগ্রগতি ও প্রিন্ট সারাংশ',
      reports: 'রিপোর্ট, যাচাই সারি ও ইতিহাস',
    },
    filters: {
      state: 'অধিক্ষেত্র / রাজ্য',
      authority: 'কর্তৃপক্ষ',
      year: 'প্রকল্প / বিজ্ঞপ্তি বছর',
      status: 'উৎসের অবস্থা',
      search: 'সল্ট, S.O. নম্বর বা ID খুঁজুন',
      reset: 'ফিল্টার রিসেট',
      all: 'সব',
    },
    badges: {
      current: 'বর্তমান যাচাইকৃত উৎস',
      changed: 'হালনাগাদ / সংশোধিত বিজ্ঞপ্তি',
      expired: 'মেয়াদোত্তীর্ণ',
      stale: 'পুরোনো যাচাই / পুনরায় দেখুন',
      broken_link: 'অচল / অনুপলব্ধ লিংক',
      unverified: 'অযাচাইকৃত সময়',
      conflicting: 'পরস্পরবিরোধী সরকারি নিয়ম',
      missing: 'তথ্য অনুপস্থিত',
      unavailable: 'পরিষেবা অনুপলব্ধ',
    },
  },
  ta: {
    title: 'மருந்து விலை-கட்டுப்பாடு & அத்தியாவசிய மருந்து ஆதார ஒப்பீடு',
    subtitle:
      'அதிகாரப்பூர்வ NPPA DPCO உச்சவரம்பு விலைகள், ஒரு அலகு MRP கணக்கீடு, மற்றும் NLEM / மாநில EDL / ஜன் ஔஷதி ஆதாரங்களை சரிபார்ப்பு தேதியுடன் ஒப்பிடுங்கள்.',
    plainToggle: 'எளிய மொழி',
    standardLabel: 'தரநிலை',
    lowBandwidth: 'குறைந்த அலைவரிசை பயன்முறை',
    standardView: 'சாதாரண காட்சி',
    offlineBanner:
      'ஆஃப்லைன் / குறைந்த அலைவரிசை பயன்முறை செயலில்: சரிபார்க்கப்பட்ட பதிவுகள் மட்டுமே காட்டப்படுகின்றன.',
    nonGuarantee:
      'தகுதி, பணம் திரும்பப் பெறுதல், சட்ட முடிவு அல்லது நேரடி மருந்து இருப்பு எதற்கும் உத்தரவாதம் இல்லை.',
    nonClinical:
      'மருத்துவம் அல்லாத எல்லை: மருத்துவரின் ஆலோசனையின்றி மருந்து, பிராண்ட் அல்லது அளவை மாற்ற வேண்டாம்.',
    privacyNote:
      'இயல்புநிலை தனியுரிமை: OTP, கடவுச்சொல், ஆதார், ABHA, PAN, தொலைபேசி அல்லது மின்னஞ்சல் உள்ளிட வேண்டாம்.',
    tabs: {
      notifications: 'அதிகாரப்பூர்வ விலை அறிவிப்புகள்',
      compare: 'மருந்து, பேக் & கூடுதல் விலை சரிபார்ப்பு',
      journey: 'பயணப் படிகள், பட்டியல் & சொற்கள்',
      progress: 'தனிப்பட்ட முன்னேற்றம் & அச்சு சுருக்கம்',
      reports: 'புகார்கள், சரிபார்ப்பு வரிசை & வரலாறு',
    },
    filters: {
      state: 'ஆட்சி எல்லை / மாநிலம்',
      authority: 'ஆணையம்',
      year: 'திட்டம் / அறிவிப்பு ஆண்டு',
      status: 'ஆதார நிலை',
      search: 'மருந்து உப்பு, S.O. எண் அல்லது ID தேடு',
      reset: 'வடிகட்டியை மீட்டமை',
      all: 'அனைத்தும்',
    },
    badges: {
      current: 'சரிபார்க்கப்பட்ட தற்போதைய ஆதாரம்',
      changed: 'மாற்றப்பட்ட / புதிய அறிவிப்பு',
      expired: 'காலாவதியான அறிவிப்பு',
      stale: 'பழைய சரிபார்ப்பு / மறுபரிசீலனை தேவை',
      broken_link: 'கிடைக்காத / உடைந்த இணைப்பு',
      unverified: 'சரிபார்க்கப்படாத நேரம்',
      conflicting: 'முரண்படும் அதிகாரப்பூர்வ விதிகள்',
      missing: 'தரவு இல்லை',
      unavailable: 'சேவை கிடைக்கவில்லை',
    },
  },
};

export const getMedicineLocale = (code) => MEDICINE_STRINGS[code] || MEDICINE_STRINGS.en;

export const CONTEXTUAL_TERMINOLOGY = Object.freeze([
  {
    term: 'DPCO 2013 & NPPA Ceiling Price (Excl. GST)',
    plain:
      'The maximum base price per tablet/ml fixed by the National Pharmaceutical Pricing Authority before GST is added. Manufacturers add GST once to print the final retail MRP.',
    sourceUrl: 'https://nppa.gov.in/',
    verifiedAt: '2026-12-18T10:00:00Z',
  },
  {
    term: 'Printed MRP (Inclusive of all taxes)',
    plain:
      'The final maximum retail price printed on the strip/bottle. Chemists cannot add extra GST, cold-chain charges, or handling fees on top of printed MRP.',
    sourceUrl: 'https://pharma-dept.gov.in/',
    verifiedAt: '2026-12-18T10:00:00Z',
  },
  {
    term: 'Pro-Rata Cut-Strip Pricing',
    plain:
      'If you buy 4 tablets from a 10-tablet strip, the maximum price is 4/10 of the strip MRP—never the full strip price.',
    sourceUrl: 'https://nppaipdms.gov.in/',
    verifiedAt: '2026-12-18T10:00:00Z',
  },
  {
    term: 'NLEM vs State EDL vs Facility Formulary vs Live Stock',
    plain:
      'National/State Essential Drug Lists are policy lists; a Facility Formulary depends on hospital tier (PHC vs District Hospital); neither guarantees physical stock at the counter right now.',
    sourceUrl: 'https://nhm.gov.in/',
    verifiedAt: '2026-12-18T10:00:00Z',
  },
  {
    term: 'Exact Equivalence (Salt + Strength + Dosage Form)',
    plain:
      'Price-control rules apply to exact salt, strength (e.g., 500 mg vs 650 mg), and dosage form (plain tablet vs SR/ER). Different forms have different rules and must not be compared directly.',
    sourceUrl: 'https://cdsco.gov.in/',
    verifiedAt: '2026-12-18T10:00:00Z',
  },
]);

export const JOURNEY_STEPS = Object.freeze([
  {
    id: 'verify_label_and_batch',
    stdTitle: '1. Verify Generic Salt, Strength, Dosage Form & Batch Date',
    plainTitle: '1. Read exact medicine salt, mg strength, tablet type, and Batch/Mfg date on the strip',
    detail: 'Confirm single ingredient vs FDC, plain vs SR/ER, and strip unit count before looking up prices.',
    sourceUrl: 'https://cdsco.gov.in/',
    verifiedAt: '2026-12-18T10:00:00Z',
  },
  {
    id: 'check_price_and_pack',
    stdTitle: '2. Compare Printed MRP, Billed Amount & Ex-GST NPPA Ceiling',
    plainTitle: '2. Check per-tablet price and make sure GST was not added twice on top of printed MRP',
    detail: 'Use pro-rata division for loose tablets or 15-tab vs 10-tab strips, and verify against Pharma Sahi Daam.',
    sourceUrl: 'https://nppaipdms.gov.in/',
    verifiedAt: '2026-12-18T10:00:00Z',
  },
  {
    id: 'compare_essential_sources',
    stdTitle: '3. Distinguish NLEM, State EDL, Jan Aushadhi & Live Counter Stock',
    plainTitle: '3. Check whether the medicine is listed under NLEM, State Free Drugs, or Jan Aushadhi',
    detail: 'Policy listing or Jan Aushadhi reference does not confirm live counter stock and never recommends switching without a doctor.',
    sourceUrl: 'https://janaushadhi.gov.in/',
    verifiedAt: '2026-12-15T09:30:00Z',
  },
  {
    id: 'prepare_evidence_checklist',
    stdTitle: '4. Complete the Pack & Receipt Evidence Checklist Locally',
    plainTitle: '4. Tick off clear strip photos, batch details, and itemized bill (keep private info offline)',
    detail: 'Do not upload prescriptions or IDs; fill pharmacy name and bill number offline on the printed summary.',
    sourceUrl: 'https://consumerhelpline.gov.in/',
    verifiedAt: '2026-12-18T10:00:00Z',
  },
  {
    id: 'draft_summary_or_report',
    stdTitle: '5. Export Printable Evidence Summary or Submit Privacy-Safe Source Correction',
    plainTitle: '5. Print your evidence summary or report an incorrect/broken official link for review',
    detail: 'Public correction reports require zero personal identifiers and go to human review without altering official notices.',
    sourceUrl: 'https://nppa.gov.in/',
    verifiedAt: '2026-12-18T10:00:00Z',
  },
  {
    id: 'submit_official_portal',
    stdTitle: '6. File Externally via Official NPPA Pharma Jan Samadhan / NCH / State Health Channels',
    plainTitle: '6. Submit your complaint yourself on the official government portal or toll-free helpline',
    detail: 'NPPA Pharma Jan Samadhan (1800-111-255), National Consumer Helpline (1915), or hospital/state health grievance desk.',
    sourceUrl: 'https://pgportal.gov.in/',
    verifiedAt: '2026-12-18T10:00:00Z',
  },
]);
