export const serviceDenialRationPensionRoom = {
  id: 'service-denial-ration-pension-room',
  slug: 'service-denial-ration-pension',
  issue: 3568,
  schemaVersion: '1.0.0',
  dataVersion: '2026.12.1',
  status: 'active',
  domain: 'service_denial',
  domainLabel: 'Service Denial',
  plainLanguageDomainLabel: 'Stopped Benefit or Service',
  level: 'level3',
  difficultyLabel: 'Level 3 · High Difficulty',
  estimatedMinutes: 14,
  title: 'The Silent Ledger: Ration & Widow Pension Cutoff',
  plainLanguageTitle: 'Stopped Ration & Pension: Find the Right Office',
  subtitle:
    'Distinguish PDS grievance officers, Social Welfare appeals, UIDAI boundaries, and Consumer Commission limits in a fictional biometric-mismatch cutoff.',
  plainLanguageSubtitle:
    'Practice sorting out which office restores a stopped ration card and pension when a local counter turns someone away.',
  summary:
    'Fictional resident Kamla Devi (Case #SYN-SD-402, Naya Nagar Ward 14) had both her Antyodaya ration quota and widow pension halted after an e-KYC biometric mismatch, without any written order. Navigate 4 branching doors to route each remedy to the competent statutory authority.',
  plainLanguageSummary:
    'In this fictional story, Kamla Devi lost both her ration and her pension after a fingerprint error. Pick the right office and rule at each step to restore the process without paying unlawful fees.',
  fictionalProfile: {
    caseCode: 'SYN-SD-402',
    residentName: 'Kamla Devi (Fictional Character)',
    locality: 'Naya Nagar Ward 14, Kalyanpur Block (Fictional)',
    syntheticNotice:
      'Synthetic practice fixture: all names, case numbers, ward IDs, and slips are 100% invented.',
  },
  jurisdiction: 'India (National NFSA 2013 & Aadhaar Act 2016 baseline; state Social Welfare & Public Service Guarantee rules vary)',
  sourceVersion: 'NFSA-2013 / Aadhaar-Act-2016 / v2026.12',
  effectiveDate: '2013-09-10',
  fictionalNotice:
    'Practice only — 100% fictional scenario. Never enter real Aadhaar, ration card, bank, or OTP details.',
  educationalDisclaimer:
    'Educational practice simulation only. Game scores and paths are never a legal determination, scheme eligibility decision, or official risk assessment.',
  clues: [
    {
      id: 'clue-fps-slip',
      title: 'POS Terminal Slip (Fictional Counter #14)',
      plainLanguageTitle: 'Machine Slip from Ration Shop',
      tag: 'Primary Artifact',
      summary:
        'Receipt reads: "Error 404-BIO: Biometric mismatch / Entitlement paused." No written cancellation order or prior show-cause notice was served.',
      plainLanguageSummary:
        'The shop machine printed "fingerprint error", but no written cancellation letter was ever given.',
      redFlag:
        'Dealer verbally demanded ₹500 cash "portal reactivation fee" and asked to keep original ID papers.',
    },
    {
      id: 'clue-passbook-note',
      title: 'Bank & Block Desk Note (Fictional)',
      plainLanguageTitle: 'Bank & Block Office Note',
      tag: 'Financial Trail',
      summary:
        'Pension DBT stopped for 2 cycles. Block clerk wrote in pencil: "Marked inactive during bulk verification; no formal order issued."',
      plainLanguageSummary:
        'Pension money stopped for 2 months. A clerk wrote "inactive" in pencil with no official order.',
      redFlag:
        'No written reasoned order was issued before stopping a continuing statutory social pension.',
    },
    {
      id: 'clue-aadhaar-sec7',
      title: 'Rule Pointer: Biometric Failure Safeguard',
      plainLanguageTitle: 'Rule: Fingerprint Error Cannot Stop Food',
      tag: 'Verified Statute',
      summary:
        'Section 7 proviso of the Aadhaar Act, 2016 and official exception-handling circulars require an alternate verification / exception register so eligible people are not denied food or benefits due to biometric failure.',
      plainLanguageSummary:
        'By law, if fingerprints fail on a machine, staff must use an alternative check or exception register instead of refusing food.',
      redFlag: null,
    },
    {
      id: 'clue-nfsc-remedy',
      title: 'Authority Split: PDS vs. Social Pension vs. Consumer Court',
      plainLanguageTitle: 'Which Office Handles Which Problem',
      tag: 'Forum Rule',
      summary:
        'NFSA 2013 Sec. 14–16 assigns PDS/ration grievances to the District Grievance Redressal Officer (DGRO) and State Food Commission. Statutory welfare entitlements without commercial consideration generally fall outside Consumer Commissions.',
      plainLanguageSummary:
        'Ration complaints go to the District Grievance Redressal Officer (DGRO) and State Food Commission — not the Consumer Court.',
      redFlag: null,
    },
  ],
  references: [
    {
      id: 'ref-nfsa-2013',
      title: 'National Food Security Act, 2013 (Sections 14, 15 & 16)',
      authority: 'Department of Food and Public Distribution, Govt. of India',
      citation: 'Act No. 20 of 2013 — Internal Grievance Mechanism, DGRO & State Food Commission',
      jurisdiction: 'India (Central Act; state rules designate DGRO/SFC)',
      sourceVersion: 'NFSA-2013 (as in force 2026)',
      effectiveDate: '2013-09-10',
      checkedOn: '2026-12-01',
      verificationStatus: 'verified',
      url: 'https://nfsa.gov.in/',
    },
    {
      id: 'ref-aadhaar-sec7',
      title: 'Aadhaar Act, 2016 (Section 7 Proviso) & Exception Handling Guidance',
      authority: 'UIDAI / Cabinet Secretariat',
      citation: 'Act No. 18 of 2016, Sec. 7 proviso — alternative means when biometric auth fails',
      jurisdiction: 'India (Central Act)',
      sourceVersion: 'Aadhaar-Act-2016-Amendment-2019',
      effectiveDate: '2016-09-12',
      checkedOn: '2026-12-01',
      verificationStatus: 'verified',
      url: 'https://uidai.gov.in/',
    },
    {
      id: 'ref-cpa-2019-consideration',
      title: 'Consumer Protection Act, 2019 (Section 2(7) & 2(42) — Consideration Requirement)',
      authority: 'Department of Consumer Affairs, Govt. of India',
      citation: 'Act No. 35 of 2019 — Consumer definition excludes free statutory sovereign functions',
      jurisdiction: 'India (Central Act)',
      sourceVersion: 'CPA-2019',
      effectiveDate: '2020-07-20',
      checkedOn: '2026-12-01',
      verificationStatus: 'verified',
      url: 'https://consumeraffairs.nic.in/',
    },
  ],
  startStageId: 'room-1-ration-forum',
  stages: {
    'room-1-ration-forum': {
      id: 'room-1-ration-forum',
      stepNumber: 1,
      totalMainSteps: 4,
      kind: 'decision',
      title: 'Door 1: Where does the halted ration remedy start?',
      plainLanguageTitle: 'Door 1: First Office for Stopped Ration',
      prompt:
        'The Fair Price Shop machine rejects Kamla Devi’s fingerprint, and the dealer demands ₹500 cash or tells her to write to UIDAI HQ. Which statutory authority & step unlocks the ration dispute?',
      plainLanguagePrompt:
        'The ration shop machine fails to read her fingerprint and the dealer asks for ₹500. What is the correct first step?',
      recommendedClueIds: ['clue-fps-slip', 'clue-aadhaar-sec7', 'clue-nfsc-remedy'],
      hints: [
        'Inspect the POS slip and the statutory exception rule before picking a forum.',
        'UIDAI manages biometric infrastructure, not PDS beneficiary lists; Consumer Courts require commercial "consideration".',
        'Under NFSA 2013 Section 15, ration denial complaints go first to the District Grievance Redressal Officer (DGRO) alongside an exception-register entry.',
      ],
      plainLanguageHints: [
        'Check the machine slip and the rule card first.',
        'Do not pay cash or go to Consumer Court for a free government ration scheme.',
        'Pick the District Grievance Redressal Officer (DGRO) and ask for the exception register.',
      ],
      options: [
        {
          id: 'opt-dgro-exception',
          label:
            'Demand an Exception Register / alternative check under Aadhaar Act Sec. 7 AND file a formal grievance with the District Grievance Redressal Officer (DGRO) under NFSA Sec. 15.',
          plainLanguageLabel:
            'Ask to use the Exception Register and file a complaint with the District Grievance Redressal Officer (DGRO).',
          isOptimal: true,
          nextStageId: 'room-2-pension-forum',
          citationIds: ['ref-nfsa-2013', 'ref-aadhaar-sec7'],
          explanation:
            'Correct distinction. NFSA 2013 Sec. 15 establishes the DGRO as the statutory first-instance forum for ration denial, while Aadhaar Act Sec. 7 proviso mandates alternative verification when biometrics fail.',
          plainLanguageExplanation:
            'Right choice. The DGRO handles ration complaints, and the law says another verification method must be used when fingerprints fail.',
        },
        {
          id: 'opt-consumer-commission',
          label:
            'File a case in the District Consumer Disputes Redressal Commission claiming commercial deficiency of service for the free ration entitlement.',
          plainLanguageLabel:
            'Go to the Consumer Court to complain about the stopped ration card.',
          isOptimal: false,
          nextStageId: 'detour-consumer-no-consideration',
          citationIds: ['ref-cpa-2019-consideration', 'ref-nfsa-2013'],
          explanation:
            'Misrouted forum. Under Consumer Protection Act 2019 Sec. 2(7) and 2(42), statutory welfare distribution without commercial consideration is generally outside Consumer Commission jurisdiction.',
          plainLanguageExplanation:
            'Wrong office. Consumer Courts handle paid goods and services, whereas government ration rules belong to the DGRO under the Food Security Act.',
        },
        {
          id: 'opt-uidai-hq',
          label:
            'Send a demand to UIDAI Headquarters ordering them to reactivate her PDS ration quota.',
          plainLanguageLabel:
            'Ask the Aadhaar head office (UIDAI) to turn her ration card back on.',
          isOptimal: false,
          nextStageId: 'detour-uidai-scope',
          citationIds: ['ref-aadhaar-sec7', 'ref-nfsa-2013'],
          explanation:
            'Wrong authority scope. UIDAI manages Aadhaar identity authentication, not state Food & Civil Supplies beneficiary lists or grain quotas.',
          plainLanguageExplanation:
            'Wrong office. UIDAI only runs the Aadhaar system; it cannot turn a state ration card back on.',
        },
        {
          id: 'opt-pay-dealer',
          label:
            'Pay the ₹500 cash "portal reactivation fee" to the Fair Price Shop dealer and leave original KYC documents with him.',
          plainLanguageLabel:
            'Pay ₹500 cash to the shop dealer and leave original ID cards with him.',
          isOptimal: false,
          nextStageId: 'detour-unlawful-fee',
          citationIds: ['ref-nfsa-2013'],
          explanation:
            'Unsafe trap. Statutory grievance filings do not charge informal cash fees to shop dealers, and citizens must never surrender original identity documents or OTPs.',
          plainLanguageExplanation:
            'Unsafe choice. Never pay cash to a dealer to fix a portal or hand over original ID cards.',
        },
      ],
    },
    'detour-consumer-no-consideration': {
      id: 'detour-consumer-no-consideration',
      stepNumber: 1,
      totalMainSteps: 4,
      kind: 'detour',
      title: 'Detour 1A: Returned by Consumer Commission Registry',
      plainLanguageTitle: 'Detour: Consumer Court Cannot Hear Ration Scheme Cases',
      prompt:
        'The Consumer Commission registry flags a maintainability defect: a statutory welfare ration entitlement lacks commercial "consideration". Route the case to the competent food-security officer to unlock Door 2.',
      plainLanguagePrompt:
        'The Consumer Court says it cannot take a free government ration case. Pick the right food-security office to continue.',
      recommendedClueIds: ['clue-nfsc-remedy'],
      hints: ['Look at NFSA 2013 Section 15 for ration grievances.'],
      plainLanguageHints: ['Choose the DGRO under the Food Security Act.'],
      options: [
        {
          id: 'opt-recover-dgro-1a',
          label: 'Redirect to the District Grievance Redressal Officer (DGRO) with the POS failure slip.',
          plainLanguageLabel: 'Send the complaint to the District Grievance Redressal Officer (DGRO).',
          isOptimal: true,
          nextStageId: 'room-2-pension-forum',
          citationIds: ['ref-nfsa-2013', 'ref-cpa-2019-consideration'],
          explanation:
            'Recovered cleanly. Routing to the statutory DGRO preserves the NFSA grievance timeline.',
          plainLanguageExplanation:
            'Good fix. Now the ration complaint is with the right office.',
        },
      ],
    },
    'detour-uidai-scope': {
      id: 'detour-uidai-scope',
      stepNumber: 1,
      totalMainSteps: 4,
      kind: 'detour',
      title: 'Detour 1B: UIDAI Scope Boundary',
      plainLanguageTitle: 'Detour: UIDAI Does Not Manage Ration Lists',
      prompt:
        'UIDAI replies that it only provides authentication status and cannot modify state PDS ration eligibility or issue grain. Re-route to the authority that controls PDS exception handling.',
      plainLanguagePrompt:
        'UIDAI says it cannot edit ration cards. Send the complaint to the right district food officer.',
      recommendedClueIds: ['clue-aadhaar-sec7', 'clue-nfsc-remedy'],
      hints: ['Use the DGRO + Exception Register under NFSA Sec. 15 and Aadhaar Sec. 7 proviso.'],
      plainLanguageHints: ['Choose the District Grievance Redressal Officer (DGRO).'],
      options: [
        {
          id: 'opt-recover-dgro-1b',
          label: 'Invoke Aadhaar Act Sec. 7 exception register and file before the DGRO.',
          plainLanguageLabel: 'Ask for the Exception Register and file with the DGRO.',
          isOptimal: true,
          nextStageId: 'room-2-pension-forum',
          citationIds: ['ref-aadhaar-sec7', 'ref-nfsa-2013'],
          explanation:
            'Recovered. The Food & Civil Supplies department / DGRO enforces the exception register.',
          plainLanguageExplanation:
            'Good fix. The DGRO can order the shop to use the exception register.',
        },
      ],
    },
    'detour-unlawful-fee': {
      id: 'detour-unlawful-fee',
      stepNumber: 1,
      totalMainSteps: 4,
      kind: 'detour',
      title: 'Detour 1C: Unlawful Fee & Identity Document Trap',
      plainLanguageTitle: 'Detour: Do Not Pay Cash or Hand Over Original IDs',
      prompt:
        'Paying informal cash creates no official docket and risks identity misuse. Refuse the ₹500 demand, retain your original records, and submit through the statutory DGRO channel.',
      plainLanguagePrompt:
        'Paying cash does not fix the official record. Keep your ID cards and use the official DGRO office.',
      recommendedClueIds: ['clue-fps-slip'],
      hints: ['Official DGRO grievances require no informal dealer fees.'],
      plainLanguageHints: ['Choose the official DGRO filing.'],
      options: [
        {
          id: 'opt-recover-dgro-1c',
          label: 'Decline the ₹500 demand, keep originals, and lodge a written DGRO grievance.',
          plainLanguageLabel: 'Refuse the ₹500 demand and file in writing with the DGRO.',
          isOptimal: true,
          nextStageId: 'room-2-pension-forum',
          citationIds: ['ref-nfsa-2013'],
          explanation:
            'Recovered safely. Keeping originals and filing directly with the DGRO establishes an auditable record.',
          plainLanguageExplanation:
            'Good fix. You protected your ID documents and started a proper written record.',
        },
      ],
    },
    'room-2-pension-forum': {
      id: 'room-2-pension-forum',
      stepNumber: 2,
      totalMainSteps: 4,
      kind: 'decision',
      title: 'Door 2: Separate Authority for the Halted Social Pension',
      plainLanguageTitle: 'Door 2: Right Office for the Stopped Pension',
      prompt:
        'With the ration grievance filed, Kamla Devi still needs her widow pension restored. The Block clerk wrote "inactive" in pencil with no reasoned order. Which remedy applies to the social pension?',
      plainLanguagePrompt:
        'Now she needs her widow pension restarted. A clerk wrote "inactive" in pencil without any official letter. What should she do?',
      recommendedClueIds: ['clue-passbook-note', 'clue-nfsc-remedy'],
      hints: [
        'Widow/old-age pensions are NOT food-grain entitlements under NFSA 2013.',
        'Before terminating a continuing statutory benefit, natural justice requires notice and a written reasoned order.',
        'Demand a written reasoned order and file before the District Social Welfare Officer / SDM / State Public Service Guarantee appellate authority.',
      ],
      plainLanguageHints: [
        'Food officers only handle ration, not cash pensions.',
        'They cannot stop a pension quietly with a pencil note—they must give written reasons.',
        'Ask the Social Welfare / Public Service Guarantee appeal officer for a written order and review.',
      ],
      options: [
        {
          id: 'opt-social-welfare-psga',
          label:
            'Demand a written reasoned order for the suspension and file an appeal/grievance with the District Social Welfare Officer / State Public Service Guarantee Appellate Authority for physical re-verification.',
          plainLanguageLabel:
            'Ask for written reasons and file an appeal with the District Social Welfare / Public Service Guarantee officer.',
          isOptimal: true,
          nextStageId: 'room-3-escalation',
          citationIds: ['ref-aadhaar-sec7'],
          explanation:
            'Accurate institutional separation. Social security pensions fall under the Social Welfare / Revenue & Public Service Guarantee appellate hierarchy, which must record written reasons and allow physical verification.',
          plainLanguageExplanation:
            'Right choice. Social Welfare and Public Service appeal officers handle pension cutoffs and must give written reasons.',
        },
        {
          id: 'opt-sfc-for-pension',
          label:
            'Ask the State Food Commission to direct the Treasury to pay her widow pension arrears.',
          plainLanguageLabel:
            'Ask the State Food Commission to restart her widow pension.',
          isOptimal: false,
          nextStageId: 'detour-sfc-jurisdiction',
          citationIds: ['ref-nfsa-2013'],
          explanation:
            'Jurisdiction mismatch. Under NFSA Sec. 16, the State Food Commission reviews food-security entitlements (PDS, mid-day meal, ICDS), not cash social-security pensions.',
          plainLanguageExplanation:
            'Wrong office. The State Food Commission only decides food and ration matters, not cash pensions.',
        },
        {
          id: 'opt-fir-before-admin',
          label:
            'File a criminal police FIR against the Block clerk as the sole action to restore the monthly pension.',
          plainLanguageLabel:
            'Go to the police station first to restart the monthly pension.',
          isOptimal: false,
          nextStageId: 'detour-police-not-sanction',
          citationIds: ['ref-aadhaar-sec7'],
          explanation:
            'Wrong primary remedy. Even if misconduct is later reported to vigilance/police, police cannot sanction or reactivate a welfare pension roll—only the competent administrative/appellate authority can.',
          plainLanguageExplanation:
            'Wrong office. Police cannot turn a pension payment back on; you need the Social Welfare appellate officer.',
        },
      ],
    },
    'detour-sfc-jurisdiction': {
      id: 'detour-sfc-jurisdiction',
      stepNumber: 2,
      totalMainSteps: 4,
      kind: 'detour',
      title: 'Detour 2A: State Food Commission Scope Check',
      plainLanguageTitle: 'Detour: Food Commission Handles Ration, Not Pensions',
      prompt:
        'The State Food Commission accepts the ration appeal track but notes it lacks statutory power over widow cash pensions. Route the pension issue to the Social Welfare / Public Service Guarantee authority.',
      plainLanguagePrompt:
        'The Food Commission cannot decide cash pensions. Send the pension case to Social Welfare.',
      recommendedClueIds: ['clue-passbook-note'],
      hints: ['Pick the District Social Welfare / Public Service Guarantee Appellate Authority.'],
      plainLanguageHints: ['Choose the District Social Welfare officer.'],
      options: [
        {
          id: 'opt-recover-social-welfare-2a',
          label: 'File the pension restoration appeal with the District Social Welfare Officer / PSGA Appellate Authority.',
          plainLanguageLabel: 'File the pension appeal with the District Social Welfare Officer.',
          isOptimal: true,
          nextStageId: 'room-3-escalation',
          citationIds: ['ref-aadhaar-sec7'],
          explanation: 'Recovered. Both tracks are now routed to their respective competent authorities.',
          plainLanguageExplanation: 'Good fix. Both problems are now with the right offices.',
        },
      ],
    },
    'detour-police-not-sanction': {
      id: 'detour-police-not-sanction',
      stepNumber: 2,
      totalMainSteps: 4,
      kind: 'detour',
      title: 'Detour 2B: Administrative Restoration vs. Criminal Action',
      plainLanguageTitle: 'Detour: Police Cannot Sanction Welfare Pensions',
      prompt:
        'The police station advises that clerical portal suspension without proven criminal extortion is an administrative/statutory appeal matter. Route the pension reinstatement to the Social Welfare appellate officer.',
      plainLanguagePrompt:
        'Police say they cannot restart a government pension. Route it to Social Welfare.',
      recommendedClueIds: ['clue-passbook-note'],
      hints: ['Route to the District Social Welfare / Public Service Guarantee Appellate Authority.'],
      plainLanguageHints: ['Choose the District Social Welfare Officer.'],
      options: [
        {
          id: 'opt-recover-social-welfare-2b',
          label: 'Seek a written reasoned order and appeal to the District Social Welfare / PSGA authority.',
          plainLanguageLabel: 'Ask for written reasons and appeal to the Social Welfare Officer.',
          isOptimal: true,
          nextStageId: 'room-3-escalation',
          citationIds: ['ref-aadhaar-sec7'],
          explanation: 'Recovered. Administrative appeals restore eligibility rolls.',
          plainLanguageExplanation: 'Good fix. The Social Welfare Officer can review and restart the pension.',
        },
      ],
    },
    'room-3-escalation': {
      id: 'room-3-escalation',
      stepNumber: 3,
      totalMainSteps: 4,
      kind: 'decision',
      title: 'Door 3: DGRO Fails to Resolve Within Statutory Time',
      plainLanguageTitle: 'Door 3: Next Step If the District Officer Does Not Act',
      prompt:
        'Suppose the DGRO does not pass an order on Kamla Devi’s ration denial or rejects it without addressing the Aadhaar Sec. 7 exception register. What is the exact statutory escalation under NFSA 2013?',
      plainLanguagePrompt:
        'Suppose the District Grievance Redressal Officer (DGRO) refuses or ignores the ration complaint. Where do you appeal next?',
      recommendedClueIds: ['clue-nfsc-remedy'],
      hints: [
        'RTI obtains records, not merits reversal of a DGRO order.',
        'Look at NFSA 2013 Section 15(7) & Section 16.',
      ],
      plainLanguageHints: [
        'RTI is only for getting copies of papers, not overturning a ration decision.',
        'Appeal to the State Food Commission.',
      ],
      options: [
        {
          id: 'opt-state-food-commission',
          label:
            'File a statutory appeal before the State Food Commission (SFC) under NFSA 2013 Sec. 15(7) & Sec. 16 with the DGRO docket and POS slip.',
          plainLanguageLabel:
            'Appeal to the State Food Commission under the Food Security Act.',
          isOptimal: true,
          nextStageId: 'room-4-final-lock',
          citationIds: ['ref-nfsa-2013'],
          explanation:
            'Exact statutory escalation. Under NFSA Sec. 15(7) and Sec. 16, any person aggrieved by a DGRO decision (or non-disposal) may appeal to the State Food Commission.',
          plainLanguageExplanation:
            'Right choice. The State Food Commission is the official appeal body above the DGRO.',
        },
        {
          id: 'opt-rti-as-appeal',
          label:
            'File an RTI application under Section 6 asking the State Food Commission to reverse the DGRO order.',
          plainLanguageLabel:
            'Use an RTI application to ask for the DGRO order to be cancelled.',
          isOptimal: false,
          nextStageId: 'detour-rti-not-merits-appeal',
          citationIds: ['ref-nfsa-2013'],
          explanation:
            'Remedy confusion. RTI provides access to existing government records—it is not a merits appeal mechanism to overturn a DGRO decision.',
          plainLanguageExplanation:
            'Wrong tool. RTI gets you copies of files; it cannot cancel a DGRO order. You need an appeal to the State Food Commission.',
        },
      ],
    },
    'detour-rti-not-merits-appeal': {
      id: 'detour-rti-not-merits-appeal',
      stepNumber: 3,
      totalMainSteps: 4,
      kind: 'detour',
      title: 'Detour 3A: RTI Cannot Substitute for a Statutory Appeal',
      plainLanguageTitle: 'Detour: RTI Gives Records, Not Appeal Orders',
      prompt:
        'Using RTI can fetch the inspection log or written deletion order as evidence, but only an NFSA Sec. 16 appeal to the State Food Commission can overturn the DGRO’s refusal. Switch to the statutory appeal.',
      plainLanguagePrompt:
        'RTI only gives you papers; it cannot order food restored. Switch to the State Food Commission appeal.',
      recommendedClueIds: ['clue-nfsc-remedy'],
      hints: ['Select the State Food Commission statutory appeal under NFSA Sec. 16.'],
      plainLanguageHints: ['Choose the State Food Commission appeal.'],
      options: [
        {
          id: 'opt-recover-sfc-3a',
          label: 'File the NFSA Sec. 16 statutory appeal before the State Food Commission.',
          plainLanguageLabel: 'File the appeal with the State Food Commission.',
          isOptimal: true,
          nextStageId: 'room-4-final-lock',
          citationIds: ['ref-nfsa-2013'],
          explanation: 'Recovered. Statutory appeal path preserved.',
          plainLanguageExplanation: 'Good fix. Now the appeal is at the State Food Commission.',
        },
      ],
    },
    'room-4-final-lock': {
      id: 'room-4-final-lock',
      stepNumber: 4,
      totalMainSteps: 4,
      kind: 'decision',
      title: 'Door 4: Final Verification & Legal-Boundary Check',
      plainLanguageTitle: 'Door 4: Final Check Before Escaping',
      prompt:
        'Before unlocking the exit, choose the accurate closing statement for Kamla Devi’s practice dossier.',
      plainLanguagePrompt:
        'Before finishing the room, pick the true statement about what this practice game proves.',
      recommendedClueIds: ['clue-aadhaar-sec7', 'clue-nfsc-remedy'],
      hints: [
        'Practice games explain institutional pathways—they never make real legal or eligibility decisions.',
      ],
      plainLanguageHints: [
        'A practice game helps you learn steps; only an official office decides real eligibility.',
      ],
      options: [
        {
          id: 'opt-verified-closing',
          label:
            'Assemble the split dossier (DGRO -> State Food Commission for PDS; Social Welfare/PSGA for pension) and note that actual eligibility & arrears depend on official verification under state rules.',
          plainLanguageLabel:
            'Keep the two separate appeal trails and note that only real government officers decide final eligibility.',
          isOptimal: true,
          nextStageId: 'victory-escaped',
          citationIds: ['ref-nfsa-2013', 'ref-aadhaar-sec7'],
          explanation:
            'Room unlocked. You correctly separated PDS vs. pension forums, avoided unlawful fees, and respected the boundary between practice guidance and official eligibility decisions.',
          plainLanguageExplanation:
            'You escaped! You matched both problems to the right offices and remembered that practice scores are not legal decisions.',
        },
        {
          id: 'opt-overclaim-eligibility',
          label:
            'Declare that completing this puzzle legally proves Kamla Devi is eligible and automatically compels payment without official verification.',
          plainLanguageLabel:
            'Say this game score legally proves her eligibility without any official check.',
          isOptimal: false,
          nextStageId: 'detour-boundary-4a',
          citationIds: ['ref-nfsa-2013'],
          explanation:
            'Boundary violation. Civic Help Setu practice simulations never act as legal determinations, eligibility rulings, or risk assessments.',
          plainLanguageExplanation:
            'Not quite. A practice game cannot replace an official government verification.',
        },
      ],
    },
    'detour-boundary-4a': {
      id: 'detour-boundary-4a',
      stepNumber: 4,
      totalMainSteps: 4,
      kind: 'detour',
      title: 'Detour 4A: Practice Simulation Boundary',
      plainLanguageTitle: 'Detour: Practice Game Is Not a Legal Ruling',
      prompt:
        'A practice simulation cannot grant legal eligibility or compel payments. Update your closing summary to accurately reflect educational guidance only.',
      plainLanguagePrompt:
        'A game score cannot decide real benefits. Pick the accurate closing summary.',
      recommendedClueIds: [],
      hints: ['Select the option that distinguishes educational navigation from official determinations.'],
      plainLanguageHints: ['Pick the summary that states only real officials decide eligibility.'],
      options: [
        {
          id: 'opt-recover-4a',
          label:
            'Record the split DGRO/SFC and Social Welfare pathway for learning purposes only, subject to official verification.',
          plainLanguageLabel:
            'Save the learning steps only and note that real officials check eligibility.',
          isOptimal: true,
          nextStageId: 'victory-escaped',
          citationIds: ['ref-nfsa-2013'],
          explanation: 'Boundary respected. Room unlocked.',
          plainLanguageExplanation: 'Good fix! You have completed the room.',
        },
      ],
    },
    'victory-escaped': {
      id: 'victory-escaped',
      stepNumber: 4,
      totalMainSteps: 4,
      kind: 'terminal',
      title: 'Escaped: Statutory Remedies Identified',
      plainLanguageTitle: 'Room Complete: Right Offices Identified',
      prompt:
        'You navigated all 4 doors of The Silent Ledger by separating NFSA PDS remedies (Exception Register -> DGRO -> State Food Commission) from Social Welfare / PSGA pension appeals, while avoiding Consumer Commission misrouting and unlawful cash demands.',
      plainLanguagePrompt:
        'You finished all 4 doors! You separated ration appeals from pension appeals and avoided unsafe shortcuts.',
      recommendedClueIds: [],
      hints: [],
      plainLanguageHints: [],
      options: [],
    },
  },
};
