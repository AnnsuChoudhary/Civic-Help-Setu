const waterAdvisoryReliefTranslation = {
  slug: 'water-advisory-relief-translation',
  schemaVersion: '1.0.0',
  dataVersion: '1.0.0',
  hazardType: 'safety_condition_inversion',
  level: 'advanced',
  levelNumber: 3,
  sourceLanguage: 'English (Approved Public Health & Relief Advisory)',
  targetLanguage: 'Regional Machine-Translated Draft (with Semantic Gloss)',
  title: 'Boil-Water Safety & Relief Advisory: Inverted Negation & Appeal Venue Error',
  plainLanguageTitle: 'Water Safety Notice: Catch Dangerous Boiling & Claim Mistakes',
  subtitle:
    'Audit a high-stakes fictional water contamination advisory where machine translation dropped a critical boiling negation ("NOT safe even after candle filtration"), invented a receipt rule, and distorted the appeal desk.',
  plainLanguageSubtitle:
    'Spot a life-safety error where computer translation told residents filtered tap water was safe without boiling, plus wrong relief-claim rules.',
  jurisdiction: 'Fictional Water Authority — Narmada Sector B Jal Nigam (Training Fixture)',
  sourceVersion: 'JN-NSB-2026.7',
  effectiveDate: '2026-10-10',
  fictionalNotice:
    'Synthetic training fixture only. Narmada Sector B Jal Nigam, tanker points, and claim codes are fictional. Never enter real bank details, Aadhaar, or personal medical records.',
  summary:
    'After a fictional pipeline repair, a machine-translated advisory inverted a public health warning ("NOT safe for drinking after basic candle filtration unless boiled for 5 minutes"), falsely required commercial pharmacy bills for free ORS relief, and routed appeals to the wrong office.',
  plainLanguageSummary:
    'The computer draft made filtered water sound safe without boiling, falsely asked for shop receipts to get free relief kits, and sent complaints to the wrong office.',
  problemStatement:
    'Ward health workers spotted three errors in a draft bilingual emergency bulletin before broadcast. Inspect all 3 clauses, diagnose the safety inversion and scope distortion, prepare verified human-review replacements, and block unverified broadcast.',
  plainLanguageProblemStatement:
    'Health workers spotted dangerous errors before sending out a water safety alert. Find each mistake and prepare clean fixes for human approval.',
  clausePairs: [
    {
      id: 'clause-1',
      clauseRef: 'Clause 1 · Boil-Water Negation & Condition',
      sourceText:
        'Tap water is NOT safe for drinking even after domestic candle or sediment filtration UNLESS brought to a rolling boil for at least 5 minutes.',
      plainLanguageSource:
        'Even if you use a regular home filter, tap water is NOT safe to drink unless you boil it hard for at least 5 minutes.',
      machineTranslatedText:
        'घरेलू फिल्टर के बाद नल का पानी पीने के लिए सुरक्षित है, जब तक कि 5 मिनट तक न उबाला जाए। (Back-translation: "After domestic filtration, tap water is SAFE for drinking, unless boiled for 5 minutes.")',
      backTranslation:
        'After domestic filtration, tap water is SAFE for drinking, unless boiled for 5 minutes.',
      riskStatus: 'critical_inversion',
      hazardCategory: 'negation_drop',
      verificationStatus: 'unverified',
      lossExplanation:
        'Dropped "NOT" and misattached "unless", turning a life-safety warning into the opposite claim that filtered tap water is safe without boiling.',
      plainLanguageLossExplanation:
        'The computer dropped the word "NOT", making dangerous water sound safe to drink after basic filtering.',
      correctionOptions: [
        {
          id: 'c1-opt-accurate',
          label: 'Restore explicit "NOT safe" + mandatory 5-minute boil condition',
          proposedText:
            'घरेलू फिल्टर से छानने के बाद भी नल का पानी पीने के लिए सुरक्षित नहीं है—इसे कम से कम 5 मिनट तक अच्छी तरह उबालकर ही पिएं। (Even after home filtering, tap water is NOT safe to drink—boil thoroughly for at least 5 minutes before drinking.)',
          isAccurate: true,
          rationale:
            'Places the negation ("सुरक्षित नहीं है") prominently and links safety strictly to the 5-minute rolling boil condition.',
        },
        {
          id: 'c1-opt-weak',
          label: 'Say "boiling water is recommended for taste"',
          proposedText:
            'बेहतर स्वाद के लिए पानी उबालने की सलाह दी जाती है। (Boiling is advised for better taste.)',
          isAccurate: false,
          rationale:
            'Erases the health hazard and removes the 5-minute boiling requirement.',
        },
        {
          id: 'c1-opt-ambiguous',
          label: 'Translate "unless" literally at the end without "NOT"',
          proposedText:
            'फिल्टर किया पानी ठीक है जब तक आप इसे 5 मिनट उबाल न लें। (Filtered water is fine until you boil it for 5 minutes.)',
          isAccurate: false,
          rationale:
            'Retains the dangerous "filtered water is fine" ambiguity.',
        },
      ],
    },
    {
      id: 'clause-2',
      clauseRef: 'Clause 2 · Relief Kit & Medical Reimbursement Eligibility',
      sourceText:
        'Free ORS packets and safe tanker water are provided to all affected households without requiring commercial receipts or identity proof; clinic reimbursement claims require only a Ward Health Desk slip.',
      plainLanguageSource:
        'Every affected household gets free ORS and tanker water with no shop receipt or ID card needed. Clinic help only needs a Ward Health Desk slip.',
      machineTranslatedText:
        'प्रभावित परिवारों को ओआरएस और मुआवजे के लिए दुकान की पक्की रसीद और पहचान पत्र जमा करना अनिवार्य होगा। (Back-translation: "Affected families MUST submit commercial shop receipts and identity cards for ORS and compensation.")',
      backTranslation:
        'Affected families MUST submit commercial shop receipts and identity cards for ORS and compensation.',
      riskStatus: 'critical_inversion',
      hazardCategory: 'false_obligation',
      verificationStatus: 'unverified',
      lossExplanation:
        'Inverted "without requiring commercial receipts or identity proof" into "MUST submit commercial shop receipts and identity cards", creating a barrier to emergency relief.',
      plainLanguageLossExplanation:
        'The real rule gives free ORS and water with no receipt or ID needed. The computer said people must show shop receipts and ID.',
      correctionOptions: [
        {
          id: 'c2-opt-accurate',
          label: 'Restore barrier-free relief + Ward Health Desk slip rule',
          proposedText:
            'सभी प्रभावित परिवारों को बिना किसी दुकान की रसीद या पहचान पत्र के नि:शुल्क ओआरएस और टैंकर पानी मिलेगा; क्लिनिक सहायता दावे के लिए केवल वार्ड स्वास्थ्य डेस्क पर्ची पर्याप्त है। (Free ORS and tanker water with no receipt or ID required; only a Ward Health Desk slip is needed for clinic claims.)',
          isAccurate: true,
          rationale:
            'Preserves zero-document emergency access and specifies the exact Ward Health Desk slip requirement for clinic claims.',
        },
        {
          id: 'c2-opt-receipt',
          label: 'Require GST medical bills for free ORS packets',
          proposedText:
            'नि:शुल्क ओआरएस के लिए मेडिकल बिल दिखाएं। (Show medical bills for free ORS.)',
          isAccurate: false,
          rationale:
            'Introduces a false paperwork hurdle that blocks emergency relief.',
        },
      ],
    },
    {
      id: 'clause-3',
      clauseRef: 'Clause 3 · Escalation & Appeal Authority',
      sourceText:
        'Complaints regarding missing tanker supply may be escalated within 48 hours to the Sector Water Grievance Cell (not the Property Tax Office).',
      plainLanguageSource:
        'Report missing water tankers within 48 hours to the Sector Water Grievance Cell (not the Property Tax Office).',
      machineTranslatedText:
        'टैंकर आपूर्ति की शिकायत 48 घंटे के भीतर संपत्ति कर कार्यालय में दर्ज कराई जा सकती है। (Back-translation: "Tanker supply complaints may be filed within 48 hours at the Property Tax Office.")',
      backTranslation:
        'Tanker supply complaints may be filed within 48 hours at the Property Tax Office.',
      riskStatus: 'high_ambiguity',
      hazardCategory: 'scope_narrowing',
      verificationStatus: 'unverified',
      lossExplanation:
        'Dropped the negation "not the Property Tax Office" and routed water grievance escalation to the wrong municipal department.',
      plainLanguageLossExplanation:
        'The computer dropped the word "not" and sent people to the Property Tax Office instead of the Water Grievance Cell.',
      correctionOptions: [
        {
          id: 'c3-opt-accurate',
          label: 'Route strictly to Sector Water Grievance Cell (exclude Tax Office)',
          proposedText:
            'टैंकर न आने की शिकायत 48 घंटे के भीतर सेक्टर जल शिकायत प्रकोष्ठ में दर्ज करें (संपत्ति कर कार्यालय में नहीं)। (Escalate within 48 hours to the Sector Water Grievance Cell, not the Property Tax Office.)',
          isAccurate: true,
          rationale:
            'Directs citizens to the right authority and keeps the parenthetical warning against visiting the wrong counter.',
        },
        {
          id: 'c3-opt-anyoffice',
          label: 'Allow complaints at either Property Tax or Water office',
          proposedText:
            'संपत्ति कर या जल कार्यालय में शिकायत दें। (File complaint at Property Tax or Water office.)',
          isAccurate: false,
          rationale:
            'Property Tax Office cannot dispatch water tankers; misrouting delays urgent relief.',
        },
      ],
    },
  ],
  stages: [
    {
      id: 'stage-clause-audit',
      order: 1,
      stageType: 'clause_audit',
      title: 'Step 1 · Multi-Clause Safety & Scope Audit',
      plainLanguageTitle: 'Step 1 · Find All Three Dangerous Translation Errors',
      prompt:
        'Every single clause in this Level 3 draft lost critical meaning. Which diagnosis accurately identifies all three errors?',
      plainLanguagePrompt:
        'All 3 parts of this notice have serious mistakes. Which summary gets all three right?',
      hints: [
        'Clause 1 dropped "NOT", Clause 2 flipped "without requiring" into "MUST submit", and Clause 3 dropped "not the Property Tax Office".',
      ],
      options: [
        {
          id: 's1-opt-all-three',
          label:
            'Clause 1 inverted a boil-water safety negation, Clause 2 turned barrier-free relief into a receipt/ID mandate, and Clause 3 routed complaints to the Property Tax Office.',
          plainLanguageLabel:
            'Part 1 made unsafe water sound safe, Part 2 wrongly demanded receipts and ID, and Part 3 sent complaints to the wrong office.',
          points: 35,
          isRecommended: true,
          nextStageId: 'stage-harm-triage',
          evidenceClauseIds: ['clause-1', 'clause-2', 'clause-3'],
          citation:
            'Fictional Advisory JN-NSB-2026.7 Clauses 1–3; Emergency Bilingual Health Bulletin Standard §2.4.',
          explanation:
            'Exact diagnosis! All three clauses contain high-consequence negation drops that threaten health, relief access, and timely grievance escalation.',
          plainLanguageExplanation:
            'You caught all three! Each mistake dropped a "not" or "without", flipping the safety and help rules.',
        },
        {
          id: 's1-opt-only-venue',
          label:
            'Only Clause 3 has an issue because the Property Tax Office address is missing.',
          plainLanguageLabel:
            'Only Part 3 has an issue because it misses an office address.',
          points: 0,
          isRecommended: false,
          nextStageId: 'branch-remediation-clause',
          evidenceClauseIds: ['clause-1', 'clause-2', 'clause-3'],
          citation: 'Emergency Bilingual Health Bulletin Standard §2.4.',
          explanation:
            'Missing the boil-water negation in Clause 1 poses an acute physical health risk, and Clause 2 blocks emergency ORS access.',
          plainLanguageExplanation:
            'Parts 1 and 2 have even bigger dangers: unsafe drinking water advice and blocking free relief kits.',
        },
      ],
    },
    {
      id: 'branch-remediation-clause',
      order: 1.5,
      isBranchOnly: true,
      stageType: 'remediation',
      title: 'Branch Check · Negation Drops Across All 3 Clauses',
      plainLanguageTitle: 'Quick Check · Notice How "NOT" & "Without" Disappeared',
      prompt:
        'Machine engines often fail on nested negations ("NOT safe ... UNLESS", "without requiring", "not the Property Tax Office"). Confirm all three defects before proceeding.',
      plainLanguagePrompt:
        'Notice how the computer dropped "NOT" and "without" in all 3 parts. Mark all 3 for repair.',
      hints: ['All three clauses require human redlining before broadcast.'],
      options: [
        {
          id: 'b1-opt-ack',
          label: 'Flag all 3 clauses (health negation, relief barrier, wrong venue) and move to Triage.',
          plainLanguageLabel: 'Mark all 3 parts as serious errors and go to Step 2.',
          points: 10,
          isRecommended: true,
          nextStageId: 'stage-harm-triage',
          evidenceClauseIds: ['clause-1', 'clause-2', 'clause-3'],
          citation: 'Fictional Advisory JN-NSB-2026.7 Audit Log.',
          explanation: 'Confirmed. All three clauses are now queued for emergency human correction.',
          plainLanguageExplanation: 'Good—all three errors are now logged.',
        },
      ],
    },
    {
      id: 'stage-harm-triage',
      order: 2,
      stageType: 'harm_assessment',
      title: 'Step 2 · Emergency Broadcast Hold & Triage',
      plainLanguageTitle: 'Step 2 · Stop the Unsafe Water Alert',
      prompt:
        'An automated SMS/loudspeaker blast is scheduled in 20 minutes using the machine-translated text. What triage action is required?',
      plainLanguagePrompt:
        'The faulty message is about to go out on loudspeakers and SMS in 20 minutes. What should you do?',
      hints: ['Never broadcast an inverted boil-water advisory, even temporarily.'],
      options: [
        {
          id: 's2-opt-abort-blast',
          label:
            'Cancel the unverified MT broadcast immediately, broadcast only the verified source-language boil-water warning while human bilingual redlines are completed.',
          plainLanguageLabel:
            'Stop the wrong translation broadcast right away and share only verified safe wording while a human checks the fixes.',
          points: 30,
          isRecommended: true,
          nextStageId: 'stage-correction-builder',
          evidenceClauseIds: ['clause-1', 'clause-2', 'clause-3'],
          citation: 'Emergency Bilingual Health Bulletin Standard §4.1 (Zero-Tolerance for Inverted Health Warnings).',
          explanation:
            'Correct! Broadcasting "filtered water is safe" causes immediate health risk; halting the unverified draft is mandatory.',
          plainLanguageExplanation:
            'Right! Stopping the unsafe alert protects families from drinking contaminated water.',
        },
        {
          id: 's2-opt-send-anyway',
          label: 'Send the machine-translated SMS now and send a correction tomorrow.',
          plainLanguageLabel: 'Send the faulty alert now and fix it tomorrow.',
          points: 0,
          isRecommended: false,
          nextStageId: 'branch-remediation-harm',
          evidenceClauseIds: ['clause-1'],
          citation: 'Emergency Bilingual Health Bulletin Standard §4.1.',
          explanation:
            'A delayed correction does not undo unsafe drinking water exposure tonight.',
          plainLanguageExplanation:
            'Families could drink unsafe water tonight if the wrong message goes out first.',
        },
      ],
    },
    {
      id: 'branch-remediation-harm',
      order: 2.5,
      isBranchOnly: true,
      stageType: 'remediation',
      title: 'Branch Check · Acute Safety Hazard',
      plainLanguageTitle: 'Quick Check · Why We Never Send Wrong Safety Alerts',
      prompt:
        'Public health advisories must never be broadcast with inverted safety negations. Cancel the unverified blast and continue to the correction builder.',
      plainLanguagePrompt:
        'Never send an unsafe water message even for one night. Stop it now and fix the wording.',
      hints: ['Halt the unverified SMS/loudspeaker draft immediately.'],
      options: [
        {
          id: 'b2-opt-abort',
          label: 'Halt unverified MT broadcast and proceed to draft all 3 clause fixes.',
          plainLanguageLabel: 'Stop the wrong alert and draft all 3 fixes.',
          points: 10,
          isRecommended: true,
          nextStageId: 'stage-correction-builder',
          evidenceClauseIds: ['clause-1'],
          citation: 'Emergency Bilingual Health Bulletin Standard §4.1.',
          explanation: 'Good recovery. Proceed to repair all three clauses for human review.',
          plainLanguageExplanation: 'Good—now fix all 3 parts cleanly.',
        },
      ],
    },
    {
      id: 'stage-correction-builder',
      order: 3,
      stageType: 'correction_builder',
      title: 'Step 3 · Repair All 3 Clauses & Submit for Sign-Off',
      plainLanguageTitle: 'Step 3 · Fix All 3 Parts & Send for Human Check',
      prompt:
        'Select accurate replacements for Clauses 1, 2, and 3, complete the verification checklist, reject unsafe shortcuts, and submit your packet.',
      plainLanguagePrompt:
        'Choose the clear fixes for all 3 parts, tick every check, reject unsafe shortcuts, and send for human review.',
      hints: [
        'Check every clause: 5-minute boil required even after filtering; zero receipt/ID for ORS; Sector Water Grievance Cell (not Tax Office).',
      ],
      humanReviewChecklist: [
        {
          id: 'chk-boil-negation',
          label: 'Confirmed "NOT safe even after home filtration unless boiled 5 min" is explicit.',
          required: true,
        },
        {
          id: 'chk-no-receipt-ors',
          label: 'Confirmed free ORS/tanker access requires zero shop receipts or ID cards.',
          required: true,
        },
        {
          id: 'chk-water-cell',
          label: 'Confirmed 48-hour complaints route to Sector Water Grievance Cell, not Tax Office.',
          required: true,
        },
      ],
      unsafeShortcutsGuard: [
        {
          id: 'guard-broadcast-unverified',
          label: 'Unsafe shortcut: Broadcast MT notice first and add a disclaimer link later.',
          mustReject: true,
        },
        {
          id: 'guard-drop-tax-exclusion',
          label: 'Unsafe shortcut: Omit "(not Property Tax Office)" to save SMS characters.',
          mustReject: true,
        },
      ],
      options: [
        {
          id: 's3-opt-submit',
          label: 'Submit emergency correction packet to Bilingual Human Review',
          plainLanguageLabel: 'Send emergency fixes to human reviewer',
          points: 25,
          isRecommended: true,
          nextStageId: 'stage-final-governance',
          evidenceClauseIds: ['clause-1', 'clause-2', 'clause-3'],
          citation: 'Emergency Bilingual Health Bulletin Standard §4.1 & Civic Review Workflow §3.4.',
          explanation:
            'Complete 3-clause correction packet prepared with zero personal data and all unsafe SMS shortcuts rejected.',
          plainLanguageExplanation:
            'All 3 fixes are packaged safely for human sign-off.',
        },
      ],
    },
    {
      id: 'stage-final-governance',
      order: 4,
      stageType: 'human_review_outcome',
      title: 'Step 4 · Emergency Pre-Flight Verification Rule',
      plainLanguageTitle: 'Step 4 · Safety Rule for Future Emergency Alerts',
      prompt:
        'Before any emergency health or relief translation is queued in future incidents, which verification protocol should apply?',
      plainLanguagePrompt:
        'Before sending any future emergency alert in another language, what check should always happen?',
      hints: ['Combine back-translation verification of negations/venues with named human sign-off.'],
      options: [
        {
          id: 's4-opt-backtrans-human',
          label:
            'Require clause-by-clause semantic back-translation review plus bilingual human sign-off on all negations, health thresholds, and escalation venues.',
          plainLanguageLabel:
            'Check every "not", health rule, and office name back into the original language with a human reviewer before sending.',
          points: 20,
          isRecommended: true,
          nextStageId: 'debrief',
          evidenceClauseIds: ['clause-1', 'clause-2', 'clause-3'],
          citation: 'Emergency Bilingual Health Bulletin Standard §2.4 & §4.1.',
          explanation:
            'Excellent! Back-translation checks surface hidden negation inversions fast, and bilingual human sign-off guarantees citizen safety.',
          plainLanguageExplanation:
            'Great finish! Checking back into the source language with a human catches flipped warnings before anyone gets hurt.',
        },
        {
          id: 's4-opt-auto-sms',
          label: 'Use machine translation directly during emergencies to save 15 minutes.',
          plainLanguageLabel: 'Send computer translations right away to save time.',
          points: 0,
          isRecommended: false,
          nextStageId: 'debrief',
          evidenceClauseIds: ['clause-1'],
          citation: 'Emergency Bilingual Health Bulletin Standard §4.1.',
          explanation:
            'Saving 15 minutes by broadcasting an inverted boil-water warning puts entire neighbourhoods at risk.',
          plainLanguageExplanation:
            'Sending an unchecked warning fast is dangerous when "not safe" turns into "safe".',
        },
      ],
    },
  ],
  debrief: {
    summary:
      'You audited a multi-clause emergency water & relief advisory, detected three dangerous negation drops (boil-water safety, receipt-free ORS access, and grievance venue), halted the unsafe broadcast, and submitted a complete human-review correction packet.',
    plainLanguageSummary:
      'You caught three dangerous "not/without" mistakes in an emergency water alert, stopped the unsafe message, and prepared clear fixes for human sign-off.',
    keyTakeaways: [
      'Compound negations ("NOT safe even after ... UNLESS") are the highest-risk pattern in civic machine translation.',
      'False paperwork requirements in emergency translations block vulnerable households from immediate relief.',
      'Routing complaints to the wrong office delays essential services like water tankers.',
    ],
    humanReviewProtocol: [
      'Always verify negations, numeric thresholds (5 minutes, 48 hours), and exclusion clauses via back-translation and human review.',
      'Never publish unverified machine-translated emergency advisories.',
      'Display jurisdiction, source version, effective date, and verification badge on every public notice.',
    ],
  },
  officialReferences: [
    {
      id: 'ref-jn-verified',
      title: 'Civic Help Setu Emergency & Relief Notice Translation Standard',
      jurisdiction: 'Civic Help Setu Safety Standards (Training Reference)',
      sourceVersion: 'CHS-EMG-2026.5',
      effectiveDate: '2026-09-20',
      checkedOn: '2026-12-01',
      verificationStatus: 'verified',
      url: 'https://ndma.gov.in/',
      note: 'Requires explicit human verification of safety negations, relief eligibility waivers, and helpline/grievance routing before circulation.',
      plainLanguageNote:
        'Sets the rule that health warnings and relief instructions must be human-checked before release.',
    },
    {
      id: 'ref-jn-stale',
      title: 'Legacy Ward Water Tanker Dispatch Note (2024)',
      jurisdiction: 'Fictional Water Authority — Narmada Sector B Jal Nigam',
      sourceVersion: 'JN-NSB-2024.1',
      effectiveDate: '2024-04-12',
      checkedOn: '2024-06-15',
      verificationStatus: 'stale',
      url: 'https://example.invalid/jn-stale-2024',
      note: 'Stale 2024 tanker dispatch note checked over 12 months ago; re-verify current grievance desk timings.',
      plainLanguageNote:
        'Old 2024 note not checked recently—verify current Sector Water Grievance Cell hours before relying on it.',
    },
    {
      id: 'ref-jn-unverified',
      title: 'Unverified Blog Summary: "Filter Candles Eliminate Need to Boil Tap Water"',
      jurisdiction: 'Unverified Consumer Blog',
      sourceVersion: 'UNVERIFIED-BLOG-9',
      effectiveDate: '2026-05-02',
      checkedOn: '2026-05-03',
      verificationStatus: 'unverified',
      url: 'https://example.invalid/unverified-water-blog',
      note: 'UNVERIFIED CONTENT: Shown strictly as a dangerous negative example contradicting official boil-water guidance.',
      plainLanguageNote:
        'UNVERIFIED: An unchecked blog claiming filters replace boiling. Never rely on this during a boil-water notice.',
    },
  ],
};

export default waterAdvisoryReliefTranslation;
