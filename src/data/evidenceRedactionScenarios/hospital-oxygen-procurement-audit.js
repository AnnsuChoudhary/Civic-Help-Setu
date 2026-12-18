const hospitalOxygenProcurementAudit = {
  slug: 'hospital-oxygen-procurement-audit',
  schemaVersion: '1.0.0',
  dataVersion: '2026.12.1',
  domain: 'health_procurement',
  level: 'Level 3 · Hospital Procurement & Whistleblower Audit',
  levelNumber: 3,
  title: 'Public Hospital Oxygen Manifold Procurement Audit Docket',
  plainLanguageTitle: 'Share a Hospital Supply Audit Without Exposing Whistleblowers or Patients',
  subtitle:
    'Prevent indirect whistleblower re-identification (role + shift + wing combination) and redact patient/bank tokens while keeping tender numbers, batch-test failure dates, and vendor debarment orders visible.',
  plainLanguageSubtitle:
    'Hide clues that could point to a hospital staff reporter or patient, while keeping tender IDs, test failure dates, and vendor fines visible.',
  jurisdiction: 'Fictional State Health Infrastructure Corporation (Public Procurement Practice)',
  sourceVersion: 'HEALTH-AUDIT-2026.3',
  effectiveDate: '2026-10-01',
  fictionalNotice:
    'Synthetic audit docket from fictional Navjeevan District Hospital. Never enter real patient records, Aadhaar, PAN, bank details, or OTPs.',
  summary:
    'An internal audit investigated delayed oxygen manifold valves at a district hospital. Even without printing the reporting staff member’s name, publishing their exact role, shift, and ward wing together would expose them.',
  plainLanguageSummary:
    'An audit checked faulty hospital oxygen parts. Even without a name, showing someone’s exact shift, job role, and wing together can reveal who reported the problem.',
  problemStatement:
    'Two separate lines look harmless on their own ("Senior Manifold Technician on Night Shift C" and "ICU-East Wing Sub-Station 2"), yet leaving both unmasked re-identifies the whistleblower. Meanwhile, vendor batch test failures and debarment notices must stay public.',
  plainLanguageProblemStatement:
    'Two lines look small alone—job + night shift, and exact wing—but together they point straight to one worker. Keep the vendor fine and dates public.',
  document: {
    recordTitle: 'Procurement Audit Docket — Ref: SHIC/MED/2026/OXY-92',
    recordDate: '2026-10-01',
    issuingOffice: 'State Health Procurement Vigilance Cell (Fictional)',
    segments: [
      {
        id: 'seg-tender-batch-dates',
        label: 'Tender ID & Batch Failure Dates',
        category: 'public_interest',
        expectedAction: 'preserve',
        acceptedActions: ['preserve'],
        points: 15,
        rawText:
          'Tender SHIC-OXY-2026-19: Lot #VAL-884 failed pressure seal testing on 2026-09-21; show-cause notice issued on 2026-09-24.',
        redactionTag: 'TENDER & TEST DATES',
        explanation:
          'Tender numbers, equipment batch IDs, and testing dates are vital public-safety and procurement accountability records.',
        plainLanguageExplanation:
          'Keep tender IDs, batch numbers, and safety test dates visible.',
        citation: 'Public Procurement Transparency & RTI Act Sec. 4(1)(b)',
      },
      {
        id: 'seg-whistleblower-role-shift',
        label: 'Whistleblower Role & Shift (Quasi-ID 1)',
        category: 'quasi_identifier',
        expectedAction: 'mask',
        acceptedActions: ['mask', 'redact'],
        points: 20,
        quasiIdGroup: 'whistleblower-identity',
        rawText: 'Initial alert logged by the sole Senior Manifold Technician assigned to Night Shift C.',
        maskedText: 'Initial alert logged by hospital technical staff.',
        redactionTag: 'STAFF ROLE / SHIFT',
        explanation:
          'When only one senior technician works Night Shift C, publishing role + shift uniquely identifies the whistleblower.',
        plainLanguageExplanation:
          'Replace the exact job title and night shift with "hospital technical staff" so the reporter stays safe.',
        citation: 'Whistleblower Protection Act 2014 (confidentiality of complainant identity)',
      },
      {
        id: 'seg-whistleblower-wing',
        label: 'Whistleblower Specific Wing & Badge Slot (Quasi-ID 2)',
        category: 'quasi_identifier',
        expectedAction: 'mask',
        acceptedActions: ['mask', 'redact'],
        points: 20,
        quasiIdGroup: 'whistleblower-identity',
        rawText: 'Submitted from ICU-East Wing Sub-Station 2 logbook terminal (Duty Roster #12).',
        maskedText: 'Submitted via internal hospital facility logbook.',
        redactionTag: 'WING / ROSTER CLUE',
        explanation:
          'Combining wing location and roster number with shift information links straight back to the reporting employee.',
        plainLanguageExplanation:
          'Hide the exact wing and duty roster number so nobody can trace the whistleblower.',
        citation: 'Whistleblower Protection Act 2014 & Quasi-Identifier Linkage Safeguard',
      },
      {
        id: 'seg-patient-bed-detail',
        label: 'Patient Admission & Bed Identifier',
        category: 'direct_pii',
        expectedAction: 'redact',
        acceptedActions: ['redact'],
        points: 20,
        piiTags: ['medical_detail', 'synthetic_personal_id'],
        rawText: 'Observed during transfer of patient M.K. (Admission SYNTH-EPIC-4410, Bed ICU-04, acute respiratory distress).',
        redactionTag: 'PATIENT CLINICAL PII',
        explanation:
          'Patient initials, admission token, bed number, and diagnosis are confidential clinical/personal data and must be fully redacted.',
        plainLanguageExplanation:
          'Always hide patient initials, bed numbers, IDs, and medical conditions.',
        citation: 'Patient Confidentiality & RTI Act Sec. 8(1)(j)',
      },
      {
        id: 'seg-vendor-debarment-order',
        label: 'Vendor Penalty & Debarment Order',
        category: 'public_interest',
        expectedAction: 'preserve',
        acceptedActions: ['preserve'],
        points: 20,
        rawText:
          'Order dated 2026-10-01: Supplier M/s Meridian MedTech (fictional) is debarred for 12 months and directed to replace 24 valve assemblies at zero cost by 2026-10-10.',
        redactionTag: 'DEBARMENT ORDER',
        explanation:
          'Vendor debarment orders, replacement counts, and compliance deadlines are critical public-interest outcomes.',
        plainLanguageExplanation:
          'Keep the supplier ban, replacement count, and deadline visible.',
        citation: 'General Financial Rules / Public Procurement Debarment Disclosure',
      },
      {
        id: 'seg-staff-bank-ifsc',
        label: 'Employee Payroll / IFSC Reference',
        category: 'direct_pii',
        expectedAction: 'redact',
        acceptedActions: ['redact'],
        points: 15,
        piiTags: ['financial_token'],
        rawText: 'Overtime voucher cross-ref SYNTH-IFSC-00912 / SYNTH-ACCT-881204.',
        redactionTag: 'STAFF FINANCIAL TOKEN',
        explanation:
          'Internal payroll bank and IFSC references are direct financial identifiers and must be redacted.',
        plainLanguageExplanation:
          'Hide staff bank and IFSC codes before releasing the audit.',
        citation: 'RTI Act 2005, Sec. 8(1)(j)',
      },
    ],
  },
  stages: [
    {
      id: 'stage-quasi-linkage',
      order: 1,
      title: 'Detecting Quasi-Identifier Linkage',
      plainLanguageTitle: 'Spot Indirect Clues That Expose a Whistleblower',
      prompt:
        'Neither "Night Shift C" nor "ICU-East Wing Roster #12" contains a person’s name. Why does our PII scanner still flag leaving both unmasked?',
      plainLanguagePrompt:
        'Neither line has a name. Why does the scanner still warn you about leaving both visible?',
      hints: [
        'Linking two or more indirect clues (shift + wing + roster) narrows the pool down to a single staff member.',
      ],
      options: [
        {
          id: 'opt-mask-both-quasi',
          label: 'Mask both role/shift and wing/roster clues to prevent re-identification while preserving safety test dates',
          plainLanguageLabel: 'Make both the shift and wing general so the reporter cannot be traced, and keep test dates',
          isOptimal: true,
          points: 25,
          nextStageId: 'stage-human-review-gate',
          outcomeTitle: 'Linkage Attack Prevented',
          explanation:
            'Masking linked quasi-identifiers protects whistleblowers from jigsaw re-identification.',
          plainLanguageExplanation:
            'Hiding both clues stops anyone from piecing together who reported the faulty parts.',
          citation: 'Whistleblower Protection Act 2014 & Statistical Disclosure Control',
        },
        {
          id: 'opt-keep-shift-wing',
          label: 'Keep both shift and wing visible because no employee name was printed',
          plainLanguageLabel: 'Keep both clues visible because there is no name',
          isOptimal: false,
          points: 0,
          nextStageId: 'stage-linkage-remediation',
          outcomeTitle: 'Jigsaw Re-Identification Risk',
          explanation:
            'Publishing unique shift + wing + roster combinations exposes a whistleblower just as effectively as printing their name.',
          plainLanguageExplanation:
            'Staff lists can easily match Night Shift C + Roster #12 to one person.',
          citation: 'Re-identification Risk Guidance',
        },
      ],
    },
    {
      id: 'stage-linkage-remediation',
      order: 2,
      isBranchOnly: true,
      title: 'Recovery Check: Resolving Linkage Risk',
      plainLanguageTitle: 'Fix: Remove Linked Staff Clues',
      prompt:
        'The automated scanner raised a medium-severity quasi-ID linkage alert. What is the clean fix?',
      plainLanguagePrompt:
        'The scanner warned that those two clues together can identify the reporter. How do you fix it?',
      hints: ['Generalize both quasi-identifiers to hospital-level labels without removing the vendor debarment order.'],
      options: [
        {
          id: 'opt-generalize-quasi-pair',
          label: 'Generalize both quasi-identifiers to "hospital technical staff" and "internal facility logbook"',
          plainLanguageLabel: 'Change both clues to general words like "hospital technical staff"',
          isOptimal: true,
          points: 15,
          nextStageId: 'stage-human-review-gate',
          outcomeTitle: 'Quasi-Identifier Linkage Cleared',
          explanation:
            'Generalizing both linked fields removes re-identification risk while keeping the audit trail clear.',
          plainLanguageExplanation:
            'Now nobody can trace the staff member, and the audit stays useful.',
          citation: 'Whistleblower Protection Act 2014',
        },
        {
          id: 'opt-redact-vendor-too',
          label: 'Redact the vendor debarment order as well to reduce the document size',
          plainLanguageLabel: 'Also hide the supplier ban and replacement order',
          isOptimal: false,
          points: 0,
          nextStageId: 'stage-human-review-gate',
          outcomeTitle: 'Public Safety Accountability Lost',
          explanation:
            'Vendor debarment and valve replacement orders are essential public safety disclosures.',
          plainLanguageExplanation:
            'Hiding the supplier ban hides who supplied faulty oxygen valves.',
          citation: 'Public Procurement Transparency Principle',
        },
      ],
    },
    {
      id: 'stage-human-review-gate',
      order: 3,
      title: 'Human Review Sign-off & Irreversible Export',
      plainLanguageTitle: 'Final Human Check & Safe File Export',
      prompt:
        'After masking whistleblower clues and redacting patient/payroll data, you prepare the export. Which workflow passes the final audit?',
      plainLanguagePrompt:
        'After hiding patient, bank, and staff clues, how do you safely finish the export?',
      hints: ['Require irreversible character removal, metadata scrubbing, and human reviewer approval.'],
      options: [
        {
          id: 'opt-irreversible-human-signoff',
          label: 'Run irreversible redaction + metadata scrub, verify dates/debarment remain readable, and record human sign-off',
          plainLanguageLabel: 'Permanently delete hidden words, clean file history, keep dates/bans clear, and get human sign-off',
          isOptimal: true,
          points: 25,
          nextStageId: null,
          outcomeTitle: 'Safe Public Audit Release',
          explanation:
            'Combining automated PII checks, irreversible export scrubbing, and human review prevents both leaks and over-redaction.',
          plainLanguageExplanation:
            'All checks passed: people stay safe and the public sees the vendor ban.',
          citation: 'Electronic Redaction & Human Review Standard',
        },
        {
          id: 'opt-auto-publish-no-human',
          label: 'Skip human review and rely purely on regex matching to auto-publish',
          plainLanguageLabel: 'Skip the human check and auto-publish immediately',
          isOptimal: false,
          points: 5,
          nextStageId: null,
          outcomeTitle: 'Human Review Bypassed',
          explanation:
            'Regex detectors cannot verify contextual quasi-identifiers or judge whether public-interest meaning survived.',
          plainLanguageExplanation:
            'Automated scanners miss context—a human check is needed before publishing.',
          citation: 'Human-in-the-Loop Privacy Governance Principle',
        },
      ],
    },
  ],
  officialReferences: [
    {
      id: 'ref-whistleblower-2014',
      title: 'Whistle Blowers Protection Act, 2014 — Concealment of Complainant Identity',
      authority: 'Ministry of Law and Justice',
      jurisdiction: 'Union of India (National)',
      sourceVersion: 'Act 17 of 2014',
      effectiveDate: '2014-05-09',
      checkedOn: '2026-11-22',
      verificationStatus: 'verified',
      url: 'https://legislative.gov.in/',
      note: 'Verified statutory framework safeguarding whistleblower identity during public interest disclosures.',
      plainLanguageNote: 'Official law protecting people who report unsafe public supplies.',
    },
    {
      id: 'ref-rti-health-proc',
      title: 'Right to Information Act, 2005 — Sections 8(1)(j) and 10(1)',
      authority: 'Ministry of Personnel, Public Grievances and Pensions',
      jurisdiction: 'Union of India (National)',
      sourceVersion: 'Act 22 of 2005',
      effectiveDate: '2005-10-12',
      checkedOn: '2026-11-20',
      verificationStatus: 'verified',
      url: 'https://rti.gov.in/',
      note: 'Verified severability and personal privacy provisions.',
      plainLanguageNote: 'Official law on hiding private details while sharing public orders.',
    },
  ],
  debrief: {
    summary:
      'Quasi-identifiers like shift, wing, and duty roster numbers can re-identify whistleblowers even when names are removed. Masking contextual clues while keeping tender IDs, batch failure dates, and vendor debarment orders preserves public safety and personal protection.',
    plainLanguageSummary:
      'Indirect clues like shift + wing can expose a reporter. Generalize those clues, hide patient/bank details, and keep tender and supplier ban facts visible.',
    keyPrinciples: [
      'Check for quasi-identifier combinations (role + shift + location) that enable jigsaw re-identification.',
      'Always redact patient clinical data and employee financial tokens.',
      'Require both irreversible export flattening and human review sign-off.',
    ],
    plainLanguageTakeaways: [
      'Watch out for two harmless clues that expose someone when combined.',
      'Always hide patient details and staff bank codes.',
      'Keep tender IDs, test failure dates, and vendor penalties visible.',
    ],
  },
};

export default hospitalOxygenProcurementAudit;
