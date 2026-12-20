const pdsGrievanceHearingMinutes = {
  slug: 'pds-grievance-hearing-minutes',
  schemaVersion: '1.0.0',
  dataVersion: '2026.12.1',
  domain: 'welfare_records',
  level: 'Level 3 · Welfare & Ration Hearing Minutes',
  levelNumber: 2,
  title: 'District Ration Grievance Hearing Minutes & Stock Audit Order',
  plainLanguageTitle: 'Publish a Ration Shop Hearing Record Without Exposing Families',
  subtitle:
    'Redact beneficiary household details, ration card IDs, and minor health notes from a District Grievance Officer hearing record while keeping shop licence IDs, stock shortages, and restitution orders intact.',
  plainLanguageSubtitle:
    'Hide family names, phone numbers, and health notes from a ration shop hearing record, while keeping the shop licence, missing stock counts, and official order.',
  jurisdiction: 'Fictional District Food & Civil Supplies Office (NFSA Practice)',
  sourceVersion: 'NFSA-GRIEVANCE-2026.2',
  effectiveDate: '2026-09-05',
  fictionalNotice:
    'Synthetic training minutes from fictional Chandrapur District. Never enter real ration card numbers, Aadhaar, phone numbers, or bank details.',
  summary:
    'A District Grievance Redressal Officer heard complaints regarding short-weighment at Fair Price Shop FPS-SYNTH-208. Prepare a public summary that proves enforcement occurred without exposing vulnerable families.',
  plainLanguageSummary:
    'An officer checked complaints about under-weight grain at a ration shop. Share what the shop was ordered to fix without revealing any family’s private details.',
  problemStatement:
    'The draft hearing minutes contain a beneficiary’s ration token, phone number, and a minor child’s medical note alongside vital public data on grain shortfall and licence suspension warnings.',
  plainLanguageProblemStatement:
    'The draft minutes mix private family facts (ration ID, phone, child’s illness) with public facts (the shop licence number, missing grain weight, and warning order).',
  document: {
    recordTitle: 'Hearing Minutes — Case DGRO/2026/FPS-208',
    recordDate: '2026-09-05',
    issuingOffice: 'District Grievance Redressal Officer, Chandrapur (Fictional)',
    segments: [
      {
        id: 'seg-hearing-date-fps',
        label: 'Hearing Date & Fair Price Shop Licence ID',
        category: 'public_interest',
        expectedAction: 'preserve',
        acceptedActions: ['preserve'],
        points: 15,
        rawText: 'Hearing held on 2026-09-05 concerning Fair Price Shop Licence FPS-SYNTH-208 (Block East).',
        redactionTag: 'SHOP ID & DATE',
        explanation:
          'The hearing date and commercial fair-price-shop licence number identify a public service point, not a private citizen.',
        plainLanguageExplanation:
          'Keep the hearing date and shop licence ID visible so residents know which shop was reviewed.',
        citation: 'National Food Security Act 2013, Sec. 14 & Sec. 15 transparency',
      },
      {
        id: 'seg-beneficiary-ration-phone',
        label: 'Beneficiary Name, Ration Token & Phone',
        category: 'direct_pii',
        expectedAction: 'redact',
        acceptedActions: ['redact'],
        points: 20,
        piiTags: ['synthetic_personal_id', 'phone_number'],
        rawText: 'Deposition by cardholder Arjun Das, Ration Token SYNTH-RATION-7741, mobile +91-97000-00219.',
        redactionTag: 'CARDHOLDER PII',
        explanation:
          'Cardholder name, synthetic ration token, and mobile number directly identify an individual beneficiary and must be redacted.',
        plainLanguageExplanation:
          'Hide the resident’s name, ration card token, and phone number.',
        citation: 'NFSA Grievance Privacy Safeguard & RTI Sec. 8(1)(j)',
      },
      {
        id: 'seg-minor-medical-note',
        label: 'Minor Family Member Medical Detail',
        category: 'direct_pii',
        expectedAction: 'redact',
        acceptedActions: ['redact'],
        points: 20,
        piiTags: ['medical_detail', 'minor_identity'],
        rawText: 'Applicant stated absence in July was due to 9-year-old daughter’s tuberculosis treatment at Block Clinic.',
        redactionTag: 'MINOR MEDICAL DATA',
        explanation:
          'Sensitive health information involving a minor must always be redacted from public hearing minutes.',
        plainLanguageExplanation:
          'Always hide a child’s medical details from public records.',
        citation: 'Personal Health & Minor Privacy Protection Standard',
      },
      {
        id: 'seg-stock-audit-order',
        label: 'Stock Audit Finding & Restitution Order',
        category: 'public_interest',
        expectedAction: 'preserve',
        acceptedActions: ['preserve'],
        points: 20,
        rawText:
          'Order dated 2026-09-05: Electronic weighing reconciliation showed a 140 kg rice shortfall for August 2026. Dealer fined Rs. 12,000 and ordered to disburse arrears by 2026-09-12.',
        redactionTag: 'AUDIT & ORDER',
        explanation:
          'The verified stock shortfall, fine amount, and deadline to disburse arrears are essential public accountability facts.',
        plainLanguageExplanation:
          'Keep the missing grain amount, fine, and deadline to pay back rations visible.',
        citation: 'NFSA 2013, Sec. 16 & State PDS Control Order',
      },
      {
        id: 'seg-household-quasi',
        label: 'Rare Household & Hamlet Combination',
        category: 'quasi_identifier',
        expectedAction: 'mask',
        acceptedActions: ['mask', 'redact'],
        points: 15,
        quasiIdGroup: 'hamlet-household',
        rawText: 'Sole single-parent household of 6 members residing beside the old brick kiln in Tola-North.',
        maskedText: 'Affected Priority Household (PHH) beneficiary in Block East.',
        redactionTag: 'HOUSEHOLD CONTEXT',
        explanation:
          'A specific landmark plus exact household size in a small hamlet can re-identify the family; generalize to entitlement category and block.',
        plainLanguageExplanation:
          'Replace the specific landmark and family size with a general block label so nobody can guess who it is.',
        citation: 'Quasi-identifier Generalization Rule',
      },
    ],
  },
  stages: [
    {
      id: 'stage-sensitive-health',
      order: 1,
      title: 'Handling Sensitive Health & Household Context',
      plainLanguageTitle: 'Protect Health & Family Details',
      prompt:
        'Why is keeping the "9-year-old daughter’s tuberculosis treatment" note unredacted harmful even if the family’s name is removed?',
      plainLanguagePrompt:
        'Even if you hide the family’s name, why should you still hide the child’s illness and exact landmark?',
      hints: [
        'Small communities can easily match a rare medical condition plus landmark ("beside the old brick kiln") back to one household.',
      ],
      options: [
        {
          id: 'opt-redact-health-mask-hamlet',
          label: 'Redact the minor’s medical note completely and generalize the hamlet landmark to Block East',
          plainLanguageLabel: 'Hide the child’s health note completely and make the address general',
          isOptimal: true,
          points: 25,
          nextStageId: 'stage-unverified-ref-check',
          outcomeTitle: 'Health & Quasi-ID Risk Mitigated',
          explanation:
            'Removing sensitive medical facts and generalizing narrow geographic clues prevents community re-identification.',
          plainLanguageExplanation:
            'Hiding the health note and specific landmark protects the family from being recognized.',
          citation: 'NFSA Privacy & Minor Safeguard Practice',
        },
        {
          id: 'opt-keep-health-note',
          label: 'Keep the minor’s medical note visible to justify why the hearing accepted late attendance',
          plainLanguageLabel: 'Keep the child’s medical note visible to explain the delay',
          isOptimal: false,
          points: 5,
          nextStageId: 'stage-quasi-remediation',
          outcomeTitle: 'Medical & Minor Privacy Exposure',
          explanation:
            'Public minutes only need to record that a valid exemption applied—not a child’s specific diagnosis.',
          plainLanguageExplanation:
            'The public only needs to know a valid reason existed—not the child’s private illness.',
          citation: 'RTI Act 2005, Sec. 8(1)(j)',
        },
      ],
    },
    {
      id: 'stage-quasi-remediation',
      order: 2,
      isBranchOnly: true,
      title: 'Recovery Check: Replacing Medical Details Safely',
      plainLanguageTitle: 'Fix: Keep Reason General Without Health Details',
      prompt:
        'Human review flagged the exposed medical note. How do you document the procedural fairness without disclosing health data?',
      plainLanguagePrompt:
        'The reviewer stopped the draft because of the child’s medical note. How can you fix that line?',
      hints: ['State that a verified hardship exemption was accepted without naming any diagnosis or minor.'],
      options: [
        {
          id: 'opt-redact-medical-fully',
          label: 'Redact the minor’s medical details while preserving the order date and 140 kg shortfall finding',
          plainLanguageLabel: 'Hide the child’s medical details and keep the order date and missing stock count',
          isOptimal: true,
          points: 15,
          nextStageId: 'stage-unverified-ref-check',
          outcomeTitle: 'Draft Repaired for Privacy',
          explanation:
            'Removing the diagnosis preserves both minor privacy and the substantive audit outcome.',
          plainLanguageExplanation:
            'Now the child’s health stays private and the shop fine stays public.',
          citation: 'RTI Act 2005, Sec. 10(1)',
        },
        {
          id: 'opt-delete-entire-order',
          label: 'Delete the stock shortfall and Rs. 12,000 fine section as well',
          plainLanguageLabel: 'Also delete the missing grain count and fine',
          isOptimal: false,
          points: 0,
          nextStageId: 'stage-unverified-ref-check',
          outcomeTitle: 'Unnecessary Over-Redaction',
          explanation:
            'Shop stock shortfalls are commercial/public compliance data and should remain visible.',
          plainLanguageExplanation:
            'Hiding the missing grain count removes the most important public fact.',
          citation: 'NFSA 2013, Sec. 14–16',
        },
      ],
    },
    {
      id: 'stage-unverified-ref-check',
      order: 3,
      title: 'Source Provenance & Human Release Review',
      plainLanguageTitle: 'Check Unverified Sources & Human Sign-Off',
      prompt:
        'An attached note cites an unverified blog claiming "all PDS hearings must publish beneficiary names." What should the human reviewer do?',
      plainLanguagePrompt:
        'An unverified blog says "all ration hearings must print beneficiary names." What should the human reviewer do?',
      hints: [
        'Flag unverified external blogs and rely only on verified statutory provisions (NFSA & RTI Act).',
      ],
      options: [
        {
          id: 'opt-flag-unverified-approve-clean',
          label: 'Reject the unverified blog claim, verify zero PII + stripped metadata, and approve redacted release',
          plainLanguageLabel: 'Ignore the unverified blog, check that all private info and history are gone, and approve release',
          isOptimal: true,
          points: 25,
          nextStageId: null,
          outcomeTitle: 'Verified Provenance & Clean Release',
          explanation:
            'Flagging unverified sources prevents privacy breaches caused by misinformation.',
          plainLanguageExplanation:
            'Trusting verified law instead of an unverified blog protects families while sharing the audit.',
          citation: 'NFSA 2013 & RTI Act Sec. 8(1)(j)',
        },
        {
          id: 'opt-follow-blog',
          label: 'Follow the unverified blog and restore the beneficiary’s name and token',
          plainLanguageLabel: 'Follow the blog and put the resident’s name back in',
          isOptimal: false,
          points: 0,
          nextStageId: null,
          outcomeTitle: 'Unverified Rule Caused PII Leak',
          explanation:
            'Unverified secondary claims must never override verified statutory privacy protections.',
          plainLanguageExplanation:
            'Following an unverified blog would expose the family’s private information.',
          citation: 'Source Provenance Verification Policy',
        },
      ],
    },
  ],
  officialReferences: [
    {
      id: 'ref-nfsa-2013',
      title: 'National Food Security Act, 2013 — Grievance Redressal & Transparency (Secs. 14–16)',
      authority: 'Department of Food and Public Distribution',
      jurisdiction: 'Union of India (National)',
      sourceVersion: 'Act 20 of 2013',
      effectiveDate: '2013-07-05',
      checkedOn: '2026-11-18',
      verificationStatus: 'verified',
      url: 'https://nfsa.gov.in/',
      note: 'Verified statutory basis for PDS grievance redressal and public record transparency.',
      plainLanguageNote: 'Official ration law explaining complaint hearings and public reporting.',
    },
    {
      id: 'ref-unverified-blog',
      title: 'Unverified Commentary: "Mandatory Naming in Local Ration Minutes"',
      authority: 'Unverified External Source',
      jurisdiction: 'Unverified',
      sourceVersion: 'Unknown',
      effectiveDate: '2025-01-10',
      checkedOn: '2026-11-18',
      verificationStatus: 'unverified',
      url: '',
      staleNote: 'Flagged unverified: third-party commentary conflicts with statutory privacy safeguards.',
      note: 'Retained strictly as an unverified example to practise source verification.',
      plainLanguageNote: 'Unverified note—do not trust or link to this source.',
    },
  ],
  debrief: {
    summary:
      'Beneficiary identities, ration tokens, minor medical details, and narrow hamlet clues must be redacted or generalized, while shop licence numbers, audit shortfalls, and restitution deadlines remain public.',
    plainLanguageSummary:
      'Hide family names, ration IDs, and health notes, while keeping the shop ID, missing grain count, and fine.',
    keyPrinciples: [
      'Never publish a minor’s medical diagnosis in public hearing minutes.',
      'Generalize rare household + landmark clues to block-level context.',
      'Flag and reject unverified external claims before human sign-off.',
    ],
    plainLanguageTakeaways: [
      'Keep families and children’s health private.',
      'Keep shop licence IDs and audit findings public.',
      'Do not follow unverified online claims.',
    ],
  },
};

export default pdsGrievanceHearingMinutes;
