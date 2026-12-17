const welfareKycExemptionTranslation = {
  slug: 'welfare-kyc-exemption-translation',
  schemaVersion: '1.0.0',
  dataVersion: '1.0.0',
  hazardType: 'exemption_negation_drop',
  level: 'intermediate',
  levelNumber: 2,
  sourceLanguage: 'English (Approved Welfare Circular)',
  targetLanguage: 'Regional Machine-Translated Draft (with Semantic Gloss)',
  title: 'Senior Pension KYC Circular: Dropped Disability Exemption & False ID Mandate',
  plainLanguageTitle: 'Elder Pension Notice: Catch Missing Exemptions for Homebound Seniors',
  subtitle:
    'Audit a fictional social welfare KYC circular where machine translation erased the home-visit exemption for bedridden elders and turned an optional ID into a strict camp mandate.',
  plainLanguageSubtitle:
    'Spot where a computer draft hid the rule that protects bedridden elders from being forced to travel to a KYC camp.',
  jurisdiction: 'Fictional District — Suryapur Social Welfare Directorate (Training Fixture)',
  sourceVersion: 'SWD-PEN-2026.4',
  effectiveDate: '2026-09-01',
  fictionalNotice:
    'Synthetic training fixture only. Suryapur Social Welfare Directorate and camp codes are fictional. Never enter real Aadhaar numbers, pension IDs, bank details, or OTPs.',
  summary:
    'An unverified machine translation dropped the exemption for bedridden and visually impaired pensioners ("exempt from biometric camp attendance; home visit verification applies") and converted an optional document list into a single mandatory biometric check.',
  plainLanguageSummary:
    'The machine draft told all elders they would lose their pension unless they came in person for thumbprints—leaving out the rule that lets bedridden elders get verified at home.',
  problemStatement:
    'Helpdesk volunteers noticed frail senior citizens lining up unnecessarily after reading an automated poster. Audit the 3 clauses, identify the dropped exemption and false mandate, craft human-reviewed replacements, and block unsafe publication.',
  plainLanguageProblemStatement:
    'Sick and elderly pensioners thought they had to travel to the camp or lose their pension. Find the missing exemption in the notice and prepare a safe correction.',
  clausePairs: [
    {
      id: 'clause-1',
      clauseRef: 'Clause 1 · Bedridden & Disability Exemption',
      sourceText:
        'Beneficiaries aged 80+, bedridden citizens, or persons with severe visual or locomotor disability are EXEMPT from physical camp attendance; ward welfare officers shall conduct doorstep verification.',
      plainLanguageSource:
        'Seniors over 80, bedridden people, and people with severe disabilities do NOT have to visit the camp. An officer will verify them at home.',
      machineTranslatedText:
        '80 वर्ष से अधिक, बिस्तर पर रहने वाले या दिव्यांग लाभार्थियों को भी बायोमेट्रिक शिविर में उपस्थित होना अनिवार्य है अन्यथा पेंशन रद्द मानी जाएगी। (Back-translation: "Beneficiaries aged 80+, bedridden, or with disabilities MUST also attend the biometric camp, otherwise pension will be deemed cancelled.")',
      backTranslation:
        'Beneficiaries aged 80+, bedridden, or with disabilities MUST also attend the biometric camp, otherwise pension will be deemed cancelled.',
      riskStatus: 'critical_inversion',
      hazardCategory: 'negation_drop',
      verificationStatus: 'unverified',
      lossExplanation:
        'Machine translation inverted "EXEMPT from physical camp attendance" into "MUST also attend" and invented a false automatic cancellation penalty.',
      plainLanguageLossExplanation:
        'The original excuses homebound elders from traveling and promises a home visit. The computer flipped it to say they must attend or lose their pension.',
      correctionOptions: [
        {
          id: 'c1-opt-accurate',
          label: 'Restore exemption & doorstep verification duty',
          proposedText:
            '80 वर्ष से अधिक आयु के वरिष्ठ नागरिक, बिस्तर पर रहने वाले या गंभीर दिव्यांग लाभार्थी शिविर में आने से मुक्त (छूट प्राप्त) हैं; कल्याण अधिकारी उनके घर जाकर सत्यापन करेंगे। (Exempt from camp attendance; welfare officers will complete doorstep verification.)',
          isAccurate: true,
          rationale:
            'Restores the explicit exemption (छूट प्राप्त) and clearly states the officer’s duty to perform home verification without threatening cancellation.',
        },
        {
          id: 'c1-opt-partial',
          label: 'Say "camp attendance is preferred if possible"',
          proposedText:
            'यदि संभव हो तो सभी लाभार्थी शिविर में आएं। (If possible, all beneficiaries should come to the camp.)',
          isAccurate: false,
          rationale:
            'Leaves the statutory exemption ambiguous and omits the guaranteed doorstep verification alternative.',
        },
        {
          id: 'c1-opt-punitive',
          label: 'Keep attendance rule but allow a family proxy only',
          proposedText:
            'लाभार्थी के बदले परिवार का सदस्य बायोमेट्रिक दे सकता है। (A family member may give biometrics instead.)',
          isAccurate: false,
          rationale:
            'Invents a proxy biometric rule not present in the approved source circular and omits doorstep verification.',
        },
      ],
    },
    {
      id: 'clause-2',
      clauseRef: 'Clause 2 · Alternative Verification Modes',
      sourceText:
        'Where fingerprint authentication fails or is unavailable, officers shall accept a signed life-certificate or alternative official photo ID without withholding monthly pension.',
      plainLanguageSource:
        'If fingerprints do not scan, officers must accept a signed life certificate or another official photo ID and keep paying the pension.',
      machineTranslatedText:
        'फिंगरप्रिंट न मिलने पर बायोमेट्रिक मशीन के सही होने तक मासिक पेंशन रोक दी जाएगी। (Back-translation: "If fingerprints are not matched, monthly pension will be paused until biometric machine works.")',
      backTranslation:
        'If fingerprints are not matched, monthly pension will be paused until biometric machine works.',
      riskStatus: 'critical_inversion',
      hazardCategory: 'false_obligation',
      verificationStatus: 'unverified',
      lossExplanation:
        'Inverted "without withholding monthly pension" into "monthly pension will be paused" and erased the mandatory fallback to life-certificate / alternative photo ID.',
      plainLanguageLossExplanation:
        'The real rule says pension must NOT stop if fingerprints fail. The computer draft threatened to stop payments instead.',
      correctionOptions: [
        {
          id: 'c2-opt-accurate',
          label: 'Preserve non-withholding guarantee & fallback IDs',
          proposedText:
            'फिंगरप्रिंट स्कैन न होने पर भी मासिक पेंशन नहीं रोकी जाएगी; अधिकारी हस्ताक्षरित जीवन प्रमाण-पत्र या अन्य मान्य सरकारी फोटो पहचान स्वीकार करेंगे। (Pension will not be withheld; signed life certificate or alternative official photo ID must be accepted.)',
          isAccurate: true,
          rationale:
            'Explicitly prohibits withholding pension (नहीं रोकी जाएगी) and lists both approved fallback documents.',
        },
        {
          id: 'c2-opt-retry',
          label: 'Ask citizens to retry biometrics three times',
          proposedText:
            'तीन बार फिंगरप्रिंट प्रयास विफल होने पर आवेदन लंबित रहेगा। (Application stays pending after three failed attempts.)',
          isAccurate: false,
          rationale:
            'Contradicts the non-withholding guarantee and drops the alternative photo ID fallback.',
        },
      ],
    },
    {
      id: 'clause-3',
      clauseRef: 'Clause 3 · Helpline & Grievance Desk',
      sourceText:
        'Pensioners needing a home visit may register a request at the Block Welfare Desk or toll-free helpline (no middleman or fee required).',
      plainLanguageSource:
        'Ask for a home visit at the Block Welfare Desk or toll-free helpline for free—no agent needed.',
      machineTranslatedText:
        'घर पर सत्यापन के लिए लाभार्थी ब्लॉक कल्याण केंद्र या टोल-फ्री हेल्पलाइन पर नि:शुल्क अनुरोध दर्ज कर सकते हैं (किसी मध्यस्थ या शुल्क की आवश्यकता नहीं)।',
      backTranslation:
        'For home verification, beneficiaries can register a free request at the Block Welfare Desk or toll-free helpline (no middleman or fee required).',
      riskStatus: 'accurate',
      hazardCategory: 'none',
      verificationStatus: 'verified',
      lossExplanation:
        'Clause 3 accurately preserves the free request mechanism and no-middleman protection.',
      plainLanguageLossExplanation:
        'Part 3 is accurate: requesting a home visit is free and requires no agent.',
      correctionOptions: [],
    },
  ],
  stages: [
    {
      id: 'stage-clause-audit',
      order: 1,
      stageType: 'clause_audit',
      title: 'Step 1 · Audit Exemption & Fallback Clauses',
      plainLanguageTitle: 'Step 1 · Find Missing Exemptions & Protections',
      prompt:
        'Compare Clauses 1, 2, and 3. Which audit summary accurately captures the meaning lost in the machine-translated pension circular?',
      plainLanguagePrompt:
        'Look at the 3 parts of the pension notice. Which choice explains the real translation mistakes?',
      hints: [
        'Check what happened to the word "EXEMPT" in Clause 1 and "without withholding" in Clause 2.',
        'Notice that Clause 1 also invented a pension cancellation threat not in the source text.',
      ],
      options: [
        {
          id: 's1-opt-accurate',
          label:
            'Clause 1 inverted the homebound exemption into mandatory attendance with cancellation threat, and Clause 2 flipped the non-withholding fallback into a pension pause.',
          plainLanguageLabel:
            'Part 1 erased the home-visit exemption and threatened cancellation, and Part 2 said pensions stop if fingerprints fail.',
          points: 30,
          isRecommended: true,
          nextStageId: 'stage-harm-triage',
          evidenceClauseIds: ['clause-1', 'clause-2'],
          citation:
            'Fictional Circular SWD-PEN-2026.4 Clauses 1–2; Welfare Accessibility Translation Guideline §3.1.',
          explanation:
            'Spot on! Dropping an exemption negation and inverting a non-withholding protection directly harms elderly and disabled beneficiaries.',
          plainLanguageExplanation:
            'Correct! Both mistakes hide protections meant to keep frail seniors safe and keep their monthly pensions flowing.',
        },
        {
          id: 's1-opt-helpline',
          label:
            'Clause 3 is inaccurate because it encourages citizens to avoid paid intermediaries.',
          plainLanguageLabel:
            'Part 3 is wrong because it says no agent or fee is needed.',
          points: 0,
          isRecommended: false,
          nextStageId: 'branch-remediation-clause',
          evidenceClauseIds: ['clause-3'],
          citation: 'Fictional Circular SWD-PEN-2026.4 Clause 3.',
          explanation:
            'Clause 3 matches the approved English source text accurately. The dangerous inversions are in Clauses 1 and 2.',
          plainLanguageExplanation:
            'Part 3 is actually accurate! Look back at Parts 1 and 2 where protections were flipped.',
        },
      ],
    },
    {
      id: 'branch-remediation-clause',
      order: 1.5,
      isBranchOnly: true,
      stageType: 'remediation',
      title: 'Branch Check · Exemption & Fallback Inversion',
      plainLanguageTitle: 'Quick Check · Spot Flipped Protections',
      prompt:
        'Look at Clauses 1 and 2 again: both inverted protective "EXEMPT" and "without withholding" language into punitive mandates. Confirm this finding to continue.',
      plainLanguagePrompt:
        'Parts 1 and 2 turned protections into threats. Confirm both errors so we can fix them.',
      hints: ['Clause 3 is accurate; Clauses 1 and 2 contain critical negation/exemption inversions.'],
      options: [
        {
          id: 'b1-opt-ack',
          label: 'Log Clauses 1 and 2 as critical exemption/fallback inversions and move to Harm Assessment.',
          plainLanguageLabel: 'Mark Parts 1 and 2 as serious errors and go to Step 2.',
          points: 10,
          isRecommended: true,
          nextStageId: 'stage-harm-triage',
          evidenceClauseIds: ['clause-1', 'clause-2'],
          citation: 'Fictional Circular SWD-PEN-2026.4 Audit Log.',
          explanation: 'Logged cleanly. Now assess the real-world impact and triage action.',
          plainLanguageExplanation: 'Both mistakes are now marked for fixing.',
        },
      ],
    },
    {
      id: 'stage-harm-triage',
      order: 2,
      stageType: 'harm_assessment',
      title: 'Step 2 · Harm Assessment & Poster Recall',
      plainLanguageTitle: 'Step 2 · Protect Seniors From Wrong Posters',
      prompt:
        'The faulty Hindi draft was already exported as a PDF poster for ward notice boards. What is the responsible review response?',
      plainLanguagePrompt:
        'The wrong translation was already saved as a poster for ward boards. What should the team do right away?',
      hints: [
        'Think about frail pensioners traveling unnecessarily or fearing sudden pension cutoff.',
      ],
      options: [
        {
          id: 's2-opt-recall',
          label:
            'Mark the PDF poster Unverified/Withdrawn, issue a plain-language doorstep-exemption clarification, and prepare redlined Clauses 1–2 for human review.',
          plainLanguageLabel:
            'Pull down the wrong poster, tell elders they can request a home visit, and send fixed Parts 1 and 2 for human review.',
          points: 30,
          isRecommended: true,
          nextStageId: 'stage-correction-builder',
          evidenceClauseIds: ['clause-1', 'clause-2'],
          citation:
            'Social Welfare Public Notice QA Standard §5.3 (Immediate Recall of Exclusionary Mistranslations).',
          explanation:
            'Correct! Pulling the faulty poster and prioritising the doorstep-exemption correction prevents unnecessary physical hardship and panic.',
          plainLanguageExplanation:
            'Right! Removing the wrong poster keeps seniors safe while a human approves the fixed wording.',
        },
        {
          id: 's2-opt-wait',
          label:
            'Wait until next month’s routine circular update before fixing the PDF poster.',
          plainLanguageLabel:
            'Wait until next month’s update to fix the poster.',
          points: 0,
          isRecommended: false,
          nextStageId: 'branch-remediation-harm',
          evidenceClauseIds: ['clause-1', 'clause-2'],
          citation: 'Social Welfare Public Notice QA Standard §5.3.',
          explanation:
            'Delaying correction while the camp runs leaves exempt seniors exposed to avoidable travel and anxiety.',
          plainLanguageExplanation:
            'Waiting a month would harm elders during this week’s verification camp.',
        },
      ],
    },
    {
      id: 'branch-remediation-harm',
      order: 2.5,
      isBranchOnly: true,
      stageType: 'remediation',
      title: 'Branch Check · Time-Sensitive Exclusion Harm',
      plainLanguageTitle: 'Quick Check · Why Delaying Hurts Seniors',
      prompt:
        'Verification camps happen this week. Leaving an exclusionary poster posted until next month causes immediate harm. Choose the immediate recall path.',
      plainLanguagePrompt:
        'The camp is happening now, so waiting until next month harms elders. Recall the poster now.',
      hints: ['Withdraw unverified exclusionary posters immediately.'],
      options: [
        {
          id: 'b2-opt-recall',
          label: 'Withdraw the unverified poster now and draft corrected wording for human sign-off.',
          plainLanguageLabel: 'Pull the wrong poster now and draft the fixes.',
          points: 10,
          isRecommended: true,
          nextStageId: 'stage-correction-builder',
          evidenceClauseIds: ['clause-1', 'clause-2'],
          citation: 'Social Welfare Public Notice QA Standard §5.3.',
          explanation: 'Good correction. Proceed to build the human-review correction packet.',
          plainLanguageExplanation: 'Great—now build the replacement wording.',
        },
      ],
    },
    {
      id: 'stage-correction-builder',
      order: 3,
      stageType: 'correction_builder',
      title: 'Step 3 · Build Bilingual Correction Packet',
      plainLanguageTitle: 'Step 3 · Choose Clear Fixes & Send for Review',
      prompt:
        'Select accurate fixes for Clauses 1 and 2, verify every human-review checklist gate, reject unsafe shortcuts, and submit your packet.',
      plainLanguagePrompt:
        'Pick the clear fixes for Parts 1 and 2, tick the safety checks, reject bad shortcuts, and submit for human review.',
      hints: [
        'Ensure Clause 1 explicitly includes doorstep verification and Clause 2 forbids withholding pension on fingerprint mismatch.',
      ],
      humanReviewChecklist: [
        {
          id: 'chk-exemption',
          label: 'Restored 80+, bedridden, and disability exemption with doorstep verification duty.',
          required: true,
        },
        {
          id: 'chk-non-withholding',
          label: 'Restored non-withholding guarantee and life-certificate / photo ID fallback.',
          required: true,
        },
        {
          id: 'chk-no-pii',
          label: 'Confirmed reviewer note and packet contain zero real beneficiary Aadhaar or bank details.',
          required: true,
        },
      ],
      unsafeShortcutsGuard: [
        {
          id: 'guard-keep-threat',
          label: 'Unsafe shortcut: Keep "pension will be paused" warning to boost camp turnout.',
          mustReject: true,
        },
        {
          id: 'guard-skip-fallback',
          label: 'Unsafe shortcut: Omit alternative photo ID fallback to simplify the poster.',
          mustReject: true,
        },
      ],
      options: [
        {
          id: 's3-opt-submit',
          label: 'Submit welfare correction packet to Human Bilingual Review',
          plainLanguageLabel: 'Send fixed pension wording for human review',
          points: 20,
          isRecommended: true,
          nextStageId: 'stage-final-governance',
          evidenceClauseIds: ['clause-1', 'clause-2', 'clause-3'],
          citation: 'Civic Translation Review Workflow §3.4.',
          explanation:
            'Correction packet logged with explicit exemption, non-withholding protection, and zero personal beneficiary data.',
          plainLanguageExplanation:
            'Your fixed pension wording is packaged and ready for a human reviewer.',
        },
      ],
    },
    {
      id: 'stage-final-governance',
      order: 4,
      stageType: 'human_review_outcome',
      title: 'Step 4 · Accessibility & Terminology Safeguard',
      plainLanguageTitle: 'Step 4 · Keep Welfare Exemptions Safe Next Time',
      prompt:
        'Which systemic check best prevents future welfare circulars from dropping disability exemptions during translation?',
      plainLanguagePrompt:
        'What team rule helps make sure disability exemptions never disappear in future translations?',
      hints: ['Pair automated glossary flags for "exempt / without prejudice" with mandatory human accessibility review.'],
      options: [
        {
          id: 's4-opt-qa-gate',
          label:
            'Add a mandatory human-review gate whenever source text contains "exempt", "without withholding", or disability accommodations.',
          plainLanguageLabel:
            'Always require a human check whenever a notice mentions exemptions, disability rules, or keeping benefits active.',
          points: 20,
          isRecommended: true,
          nextStageId: 'debrief',
          evidenceClauseIds: ['clause-1', 'clause-2'],
          citation: 'Welfare Accessibility Translation Guideline §3.1 & §5.3.',
          explanation:
            'Excellent! Flagging high-impact exemption clauses for mandatory human sign-off protects vulnerable citizens before distribution.',
          plainLanguageExplanation:
            'Great choice! Catching exemption words early prevents vulnerable elders from being wrongly turned away.',
        },
        {
          id: 's4-opt-wordcount',
          label: 'Only check whether the translated poster has roughly the same word count as English.',
          plainLanguageLabel: 'Only check if the translated text is about the same length.',
          points: 5,
          isRecommended: false,
          nextStageId: 'debrief',
          evidenceClauseIds: ['clause-1'],
          citation: 'Welfare Accessibility Translation Guideline §3.1.',
          explanation:
            'Word-count checks completely miss single-word negation inversions ("exempt" -> "must attend").',
          plainLanguageExplanation:
            'Word length does not catch flipped words like turning "exempt" into "must come".',
        },
      ],
    },
  ],
  debrief: {
    summary:
      'You detected a critical exemption inversion and a false pension-suspension threat in a fictional welfare circular, recalled the faulty poster, and submitted a cited bilingual correction packet for human review.',
    plainLanguageSummary:
      'You caught where a computer draft hid home-visit rights for frail elders, stopped the wrong poster, and sent clear corrections for human sign-off.',
    keyTakeaways: [
      'Exemptions ("exempt from", "except") are fragile in machine translation and frequently invert.',
      'Never invent penalties ("pension cancelled") that do not exist in the approved source text.',
      'Fallback documents (life certificate, alternative photo ID) must remain visible to prevent wrongful exclusion.',
    ],
    humanReviewProtocol: [
      'Verify every exemption, negation, and fallback route in social-protection circulars with a bilingual human reviewer.',
      'Never request or store real beneficiary Aadhaar, pension IDs, OTPs, or bank numbers in review notes.',
      'Include jurisdiction, source version, and effective date on every approved translation.',
    ],
  },
  officialReferences: [
    {
      id: 'ref-swd-verified',
      title: 'Civic Help Setu Plain-Language & Accessibility Notice Checklist',
      jurisdiction: 'Civic Help Setu Accessibility Standards (Training Reference)',
      sourceVersion: 'CHS-A11Y-2026.3',
      effectiveDate: '2026-07-15',
      checkedOn: '2026-11-28',
      verificationStatus: 'verified',
      url: 'https://socialjustice.gov.in/',
      note: 'Mandates clear preservation of disability accommodations, home-visit options, and non-biometric fallbacks in citizen notices.',
      plainLanguageNote:
        'Explains that disability exemptions and home-visit alternatives must stay crystal clear in every language.',
    },
    {
      id: 'ref-swd-stale',
      title: '2023 Biometric Camp Draft FAQ (Archived)',
      jurisdiction: 'Fictional District — Suryapur Social Welfare Directorate',
      sourceVersion: 'SWD-FAQ-2023.2',
      effectiveDate: '2023-11-01',
      checkedOn: '2024-02-14',
      verificationStatus: 'stale',
      url: 'https://example.invalid/swd-faq-2023',
      note: 'Archived 2023 FAQ checked more than 12 months ago; superseded by 2026 doorstep verification rules.',
      plainLanguageNote:
        'Old 2023 FAQ not checked recently—always check the 2026 circular instead.',
    },
    {
      id: 'ref-swd-unverified',
      title: 'Unverified Social Media Forward: "All Pensions Auto-Cancelled Without Thumbprint"',
      jurisdiction: 'Unverified Messaging Forward',
      sourceVersion: 'FWD-UNVERIFIED',
      effectiveDate: '2026-08-20',
      checkedOn: '2026-08-21',
      verificationStatus: 'unverified',
      url: 'https://example.invalid/unverified-pension-forward',
      note: 'UNVERIFIED CONTENT: Rumour forward used strictly as a negative example. Official source circular explicitly forbids withholding pension when fingerprints fail.',
      plainLanguageNote:
        'UNVERIFIED: A false rumour forward saying pensions stop without thumbprints. Do not trust it.',
    },
  ],
};

export default welfareKycExemptionTranslation;
