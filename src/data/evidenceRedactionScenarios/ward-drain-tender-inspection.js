const wardDrainTenderInspection = {
  slug: 'ward-drain-tender-inspection',
  schemaVersion: '1.0.0',
  dataVersion: '2026.12.1',
  domain: 'municipal_works',
  level: 'Level 3 · Municipal Works RTI Pack',
  levelNumber: 1,
  title: 'Ward 14 Storm-Drain Desilting Inspection & Penalty Order',
  plainLanguageTitle: 'Clean Up a Ward Drain Repair Report Without Exposing Residents',
  subtitle:
    'Prepare an RTI proactive-disclosure packet from an inspection report: remove resident phone numbers, home addresses, and synthetic IDs while keeping inspection dates, contractor penalty orders, and audit amounts visible.',
  plainLanguageSubtitle:
    'Hide the caller’s phone, home address, and personal IDs, while keeping repair dates, fine amounts, and official orders clear.',
  jurisdiction: 'Fictional Civic Municipality (National RTI / Municipal Works Practice)',
  sourceVersion: 'RTI-PRACTICE-2026.4',
  effectiveDate: '2026-08-12',
  fictionalNotice:
    'Synthetic training record from fictional Suryanagar Municipal Ward 14. Do not enter real citizen details, Aadhaar numbers, bank accounts, or OTPs.',
  summary:
    'A resident filed a complaint about incomplete pre-monsoon drain desilting, leading to an engineering inspection and contractor penalty. Redact personal identifiers before publishing the order on the municipal open-records portal.',
  plainLanguageSummary:
    'A resident reported blocked drains before the rains. Engineers checked the work and fined the contractor. Hide personal details before sharing the order online.',
  problemStatement:
    'Publishing the raw inspection memo would expose the complainant’s phone number, street address, synthetic ID token, and payment reference. Yet hiding the inspection date, work order ID, or penalty order would defeat public accountability.',
  plainLanguageProblemStatement:
    'The raw memo has the caller’s phone, house address, and ID. If you hide too much—like the fine or inspection date—people cannot see what the office decided.',
  document: {
    recordTitle: 'Inspection Memo & Penalty Order — Ref: SMW/DRN/2026/08-14',
    recordDate: '2026-08-12',
    issuingOffice: 'Executive Engineer (Storm Water Drains), Suryanagar Municipal Office (Fictional)',
    segments: [
      {
        id: 'seg-work-order-date',
        label: 'Inspection & Order Date',
        category: 'public_interest',
        expectedAction: 'preserve',
        acceptedActions: ['preserve'],
        points: 15,
        rawText: 'Site inspection conducted on 2026-08-09; penalty order issued on 2026-08-12 for Work Order SMW-DRN-2026-41.',
        redactionTag: 'PUBLIC DATE & ORDER',
        explanation:
          'Inspection dates, order dates, and public work order IDs contain zero personal data and are essential for verifying timely municipal action.',
        plainLanguageExplanation:
          'Keep the inspection date, order date, and work code visible so citizens can check when the work was inspected.',
        citation: 'RTI Act 2005, Sec. 4(1)(b) & Sec. 10(1) severability principle',
      },
      {
        id: 'seg-complainant-contact',
        label: 'Complainant Phone & Email',
        category: 'direct_pii',
        expectedAction: 'redact',
        acceptedActions: ['redact'],
        points: 20,
        piiTags: ['phone_number', 'email_address'],
        rawText: 'Reported by resident Rekha Verma (+91-98000-00104, rekha.verma@example.invalid).',
        redactionTag: 'COMPLAINANT CONTACT',
        explanation:
          'A complainant’s personal name, synthetic phone number, and email address are direct PII and can expose them to retaliation if published.',
        plainLanguageExplanation:
          'Hide the caller’s name, phone number, and email so nobody can track or harass them.',
        citation: 'RTI Act 2005, Sec. 8(1)(j) & Sec. 8(1)(g) personal privacy / safety',
      },
      {
        id: 'seg-complainant-address-id',
        label: 'Complainant Home Address & Synthetic ID',
        category: 'direct_pii',
        expectedAction: 'redact',
        acceptedActions: ['redact'],
        points: 20,
        piiTags: ['home_address', 'synthetic_personal_id'],
        rawText: 'Complainant resides at Flat 4B, Lotus Enclave, Lane 7, Ward 14; verified token SYNTH-UID-99XX-4412.',
        redactionTag: 'RESIDENTIAL ADDRESS & ID',
        explanation:
          'Exact flat/lane address and personal ID tokens uniquely identify the household and serve no public-interest audit purpose.',
        plainLanguageExplanation:
          'Hide the exact house address and ID token; only the ward or drain stretch matters publicly.',
        citation: 'RTI Act 2005, Sec. 8(1)(j) personal information exemption',
      },
      {
        id: 'seg-penalty-decision',
        label: 'Inspection Finding & Contractor Penalty Decision',
        category: 'public_interest',
        expectedAction: 'preserve',
        acceptedActions: ['preserve'],
        points: 20,
        rawText:
          'Decision: 380 metres of Trunk Drain B remained 65% silted. Contractor M/s Kaveri Infra Works (fictional) is fined Rs. 45,000 and directed to complete desilting by 2026-08-19.',
        redactionTag: 'OFFICIAL DECISION',
        explanation:
          'Public contractor performance, measured defect, fine amount, and remediation deadline are core public-interest accountability facts.',
        plainLanguageExplanation:
          'Keep the contractor fine, silt finding, and repair deadline visible—that is why the record is published.',
        citation: 'RTI Act 2005, Sec. 4(1)(b)(xiii) & Sec. 10(1) partial disclosure',
      },
      {
        id: 'seg-witness-quasi',
        label: 'Shopkeeper Witness Location Context',
        category: 'quasi_identifier',
        expectedAction: 'mask',
        acceptedActions: ['mask', 'redact'],
        points: 15,
        quasiIdGroup: 'ward14-witness',
        rawText: 'Corroborated by the corner medical store owner opposite Pole 14-B near Gate 2.',
        maskedText: 'Corroborated by a local commercial witness in Ward 14.',
        redactionTag: 'WITNESS CONTEXT',
        explanation:
          'Naming a single corner shop opposite a specific pole can indirectly identify the witness; generalizing to "local commercial witness in Ward 14" preserves audit context safely.',
        plainLanguageExplanation:
          'Replace the exact shop landmark with a general Ward 14 label so the witness stays safe.',
        citation: 'Privacy-preserving disclosure & k-anonymity generalization principle',
      },
      {
        id: 'seg-contractor-refund-bank',
        label: 'Resident Damage Claim Payment Reference',
        category: 'direct_pii',
        expectedAction: 'redact',
        acceptedActions: ['redact'],
        points: 15,
        piiTags: ['financial_token'],
        rawText: 'Escrow compensation note linked to SYNTH-ACCT-004192 (citizen.rekha@synthupi).',
        redactionTag: 'BANK / UPI TOKEN',
        explanation:
          'Bank account and UPI handles must always be redacted before publishing public records.',
        plainLanguageExplanation:
          'Always hide bank and UPI IDs before sharing any document.',
        citation: 'Digital Personal Data Protection principles & RTI Sec. 8(1)(j)',
      },
    ],
  },
  stages: [
    {
      id: 'stage-triage',
      order: 1,
      title: 'Balance Accountability vs. Resident Privacy',
      plainLanguageTitle: 'Decide What to Keep and What to Hide',
      prompt:
        'A colleague suggests redacting the entire paragraph with the contractor fine and inspection dates "just to be safe." What is the strongest public-records practice?',
      plainLanguagePrompt:
        'A teammate wants to hide the contractor fine and dates "just to be safe." What should you do?',
      hints: [
        'Under severability rules, only the exempt personal parts are removed—the official decision and dates stay public.',
        'Hiding the contractor fine removes the public-interest value of the record.',
      ],
      options: [
        {
          id: 'opt-sever-pii-only',
          label: 'Sever only personal identifiers (contact, home address, ID, bank/UPI) and keep dates and contractor penalty intact',
          plainLanguageLabel: 'Hide only personal details, and keep the dates and contractor fine visible',
          isOptimal: true,
          points: 25,
          nextStageId: 'stage-export-hygiene',
          outcomeTitle: 'Severability Applied Correctly',
          explanation:
            'Partial disclosure (severability) protects individuals while ensuring citizens can inspect dates, drain measurements, and contractor penalties.',
          plainLanguageExplanation:
            'Hiding only personal details keeps people safe while letting everyone see the inspection results.',
          citation: 'RTI Act 2005, Sec. 10(1) Severability Clause',
        },
        {
          id: 'opt-blanket-redact',
          label: 'Blanket-redact the entire memo including dates and fine amount to avoid any risk',
          plainLanguageLabel: 'Black out the whole memo including dates and the fine',
          isOptimal: false,
          points: 5,
          nextStageId: 'stage-overredaction-branch',
          outcomeTitle: 'Over-Redaction Pitfall',
          explanation:
            'Blanket redaction hides non-exempt public decisions and undermines transparency.',
          plainLanguageExplanation:
            'Hiding everything makes the report useless because no one can see what the office decided.',
          citation: 'RTI Act 2005, Sec. 10(1) & CIC transparency guidelines',
        },
      ],
    },
    {
      id: 'stage-overredaction-branch',
      order: 2,
      isBranchOnly: true,
      title: 'Recovery Check: Repairing Over-Redaction',
      plainLanguageTitle: 'Fix: Bring Back Public Dates & Decisions',
      prompt:
        'A reviewer flagged your draft because the inspection date and Rs. 45,000 penalty order disappeared. Which correction fixes the record before export?',
      plainLanguagePrompt:
        'A reviewer rejected your draft because the dates and fine were hidden. How do you fix it?',
      hints: [
        'Restore non-personal dates, work order IDs, and official penalty clauses while keeping citizen identifiers redacted.',
      ],
      options: [
        {
          id: 'opt-restore-decisions',
          label: 'Restore inspection dates, Work Order SMW-DRN-2026-41, and penalty order while keeping citizen PII redacted',
          plainLanguageLabel: 'Bring back the dates, work order ID, and fine while keeping personal details hidden',
          isOptimal: true,
          points: 15,
          nextStageId: 'stage-export-hygiene',
          outcomeTitle: 'Public-Interest Details Restored',
          explanation:
            'Restoring dates and penalty terms makes the disclosed record meaningful without exposing any individual.',
          plainLanguageExplanation:
            'Now the public can read the decision and dates without seeing anyone’s private details.',
          citation: 'RTI Act 2005, Sec. 10(1)',
        },
        {
          id: 'opt-leave-summary-only',
          label: 'Publish only a one-line note saying "Order passed" with no dates or contractor details',
          plainLanguageLabel: 'Publish only "Order passed" without dates or amounts',
          isOptimal: false,
          points: 5,
          nextStageId: 'stage-export-hygiene',
          outcomeTitle: 'Insufficient Accountability Context',
          explanation:
            'Omitting dates and penalty terms prevents citizens from verifying whether remediation happened on time.',
          plainLanguageExplanation:
            'Without dates and amounts, citizens cannot verify if repairs were completed.',
          citation: 'Proactive Disclosure Guidelines (DoPT)',
        },
      ],
    },
    {
      id: 'stage-export-hygiene',
      order: 3,
      title: 'Irreversible Export & Human Review Gate',
      plainLanguageTitle: 'Check Permanent Deletion & Human Sign-Off',
      prompt:
        'Before clicking publish, you notice the PDF draft still has tracked changes showing the complainant’s name in comment history and uses a black highlight box. What must happen before release?',
      plainLanguagePrompt:
        'The draft file still has hidden comment history and only a black colour bar over private text. What must you do first?',
      hints: [
        'A black colour highlight can be copied and pasted by anyone opening the PDF.',
        'Both text flattening and metadata/comment stripping are needed before human sign-off.',
      ],
      options: [
        {
          id: 'opt-flatten-strip-review',
          label: 'Delete underlying PII tokens, flatten the export, strip comments/revision metadata, and log human review sign-off',
          plainLanguageLabel: 'Permanently delete hidden words, clean file history, and get a human reviewer sign-off',
          isOptimal: true,
          points: 25,
          nextStageId: null,
          outcomeTitle: 'Irreversible Export & Human Gate Verified',
          explanation:
            'True redaction eliminates copy-paste recovery and hidden comment leaks, followed by explicit human review sign-off.',
          plainLanguageExplanation:
            'Deleting the hidden text, cleaning file history, and checking with a human keeps the export safe.',
          citation: 'DoPT / NIC Electronic Document Sanitization Standard',
        },
        {
          id: 'opt-save-as-pdf',
          label: 'Keep the black highlight overlay and upload immediately so the deadline is met',
          plainLanguageLabel: 'Upload immediately with the black colour overlay',
          isOptimal: false,
          points: 0,
          nextStageId: null,
          outcomeTitle: 'Reversible Redaction Leak Risk',
          explanation:
            'Reversible visual overlays allow anyone to highlight, copy, or inspect the underlying PII text.',
          plainLanguageExplanation:
            'Anyone can copy and paste the hidden text right out from under a black highlight bar.',
          citation: 'Electronic Redaction Failure Mode Advisory',
        },
      ],
    },
  ],
  officialReferences: [
    {
      id: 'ref-rti-2005',
      title: 'Right to Information Act, 2005 — Sections 4, 8(1)(j), and 10 (Severability)',
      authority: 'Ministry of Personnel, Public Grievances and Pensions',
      jurisdiction: 'Union of India (National)',
      sourceVersion: 'Act 22 of 2005',
      effectiveDate: '2005-10-12',
      checkedOn: '2026-11-20',
      verificationStatus: 'verified',
      url: 'https://rti.gov.in/',
      note: 'Verified statutory basis for severing exempt personal data while disclosing public decisions.',
      plainLanguageNote: 'Official law explaining how to hide personal details while sharing public decisions.',
    },
    {
      id: 'ref-dopt-proactive',
      title: 'DoPT Guidelines on Suo Motu Disclosure under Section 4 of the RTI Act',
      authority: 'Department of Personnel & Training',
      jurisdiction: 'Union of India (National)',
      sourceVersion: 'OM-1/6/2011-IR',
      effectiveDate: '2013-04-15',
      checkedOn: '2024-06-15',
      verificationStatus: 'stale',
      url: 'https://dopt.gov.in/',
      staleNote: 'Checked more than 365 days ago (2024-06-15); re-verify latest DoPT circular before citing in production.',
      note: 'Proactive disclosure guidance retained for practice; flagged stale due to check age.',
      plainLanguageNote: 'Older guidance note (needs re-checking because it was last verified in 2024).',
    },
  ],
  debrief: {
    summary:
      'Effective civic redaction removes direct personal identifiers and re-identifying witness landmarks while preserving inspection dates, work order references, and contractor penalty decisions—backed by irreversible export scrubbing and human sign-off.',
    plainLanguageSummary:
      'Good redaction hides people’s private details and file history, while keeping dates, work IDs, and official fines clear.',
    keyPrinciples: [
      'Apply severability: redact personal data, never public accountability dates or official orders.',
      'Generalize indirect landmarks (quasi-identifiers) so witnesses cannot be singled out.',
      'Never rely on black highlight bars or leave revision/comment metadata attached to exports.',
    ],
    plainLanguageTakeaways: [
      'Hide names, phones, addresses, IDs, and bank details.',
      'Keep inspection dates, work IDs, and fines visible.',
      'Always delete hidden text permanently and strip file history before publishing.',
    ],
  },
};

export default wardDrainTenderInspection;
