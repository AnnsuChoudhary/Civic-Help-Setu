/**
 * Level 2: Primary Health Clinic Audit Leak (Synthetic / Fictional Scenario)
 * Domain: Personal health data, whistleblower protection, and contractor accountability.
 */
export const clinicAuditLeak = {
  schemaVersion: 1,
  id: 'clinic-audit-leak',
  slug: 'clinic-audit-leak',
  level: 2,
  domain: 'health-audit',
  difficulty: 'Intermediate',
  estimatedMinutes: 7,
  synthetic: true,
  syntheticNotice: 'Fictional training scenario using invented clinic records and contractor names. No real patient data is used.',
  jurisdiction: 'State Health Department (Illustrative — India)',
  effectiveDate: '2026-03-15',
  title: 'Primary Health Clinic Audit Leak',
  summary:
    'An internal audit finds suspected overbilling for diagnostic tests at a fictional primary health centre. The supporting evidence file contains vendor invoice totals alongside patient diagnosis notes and the junior nurse’s personal email who flagged the issue.',
  plainSummary:
    'A check of clinic bills shows possible overcharging by a private lab. The proof file also contains private patient health notes and the email of the nurse who reported the problem.',
  learningObjectives: [
    'Keep public-contract accountability intact while stripping sensitive patient health information.',
    'Protect internal whistleblowers from retaliation during public disclosures.',
    'Evaluate trade-offs between releasing invoice details immediately and completing a legal review.',
  ],
  sources: [
    {
      id: 'health-confidentiality-ref',
      title: 'Public Health Record Confidentiality Principles (Illustrative Summary)',
      authority: 'Ministry of Health & Family Welfare (Summary reference)',
      jurisdiction: 'India (Central)',
      effectiveDate: '2024-02-20',
      lastReviewedDate: '2026-09-10',
      url: 'https://www.mohfw.gov.in/',
      verificationStatus: 'verified',
      note: 'Diagnostic notes and identifiable health status should not be disclosed in public procurement audits.',
    },
    {
      id: 'whistleblower-safety-note',
      title: 'Whistleblower Identity Protection Checklist (Draft Training Note)',
      authority: 'Simulated Integrity Cell',
      jurisdiction: 'State (Fictional)',
      effectiveDate: '2025-05-01',
      lastReviewedDate: '2025-05-01',
      url: '',
      verificationStatus: 'unverified',
      note: 'Training-only checklist — unverified and not a binding statutory circular.',
    },
  ],
  startNodeId: 'stage-triage',
  nodes: [
    {
      id: 'stage-triage',
      type: 'branch',
      stepLabel: 'Stage 1 of 2 · Audit Publication',
      title: 'A journalist requests the audit evidence pack',
      prompt:
        'A local reporter asks for the complete annexure backing the suspected lab overbilling finding. How do you proceed?',
      plainPrompt:
        'A reporter wants the full proof folder about the lab overbilling. What do you send?',
      hints: [
        'Vendor billing figures are strong public-interest data; patient diagnoses and whistleblower emails are not.',
        'Separating contract lines from clinical attachments keeps the story accurate and safe.',
      ],
      options: [
        {
          id: 'release-contract-only-redacted',
          label: 'Release vendor invoice line items and unit-price comparisons after redacting patient notes and whistleblower details.',
          plainLabel: 'Share the lab bill numbers, and hide patient notes and the nurse’s email.',
          nextNodeId: 'stage-clinic-redaction',
          scores: {
            transparency: 3,
            privacy: 3,
            publicInterest: 3,
            harmPrevention: 3,
          },
          rationale:
            'This exposes the exact public-money issue—overbilling—while shielding patients and the staff member who reported it.',
          evidence:
            'Overbilling can be verified from unit rates, test counts, and contract terms without naming any patient.',
          sourceIds: ['health-confidentiality-ref', 'whistleblower-safety-note'],
        },
        {
          id: 'delay-indefinitely',
          label: 'Withhold the entire audit pack until the vendor agrees to its publication.',
          plainLabel: 'Hold everything back until the private lab agrees.',
          nextNodeId: 'stage-clinic-redaction',
          scores: {
            transparency: 0,
            privacy: 2,
            publicInterest: 0,
            harmPrevention: 1,
          },
          rationale:
            'Giving the audited contractor veto power stalls public accountability on spending.',
          evidence:
            'Public-interest procurement findings should not be delayed solely to avoid vendor embarrassment.',
          sourceIds: ['health-confidentiality-ref'],
        },
        {
          id: 'share-unredacted-off-record',
          label: 'Send the unredacted folder “off the record” and ask the reporter not to quote names.',
          plainLabel: 'Send the full private folder and hope the reporter hides names.',
          nextNodeId: 'stage-clinic-redaction',
          scores: {
            transparency: 2,
            privacy: 0,
            publicInterest: 1,
            harmPrevention: 0,
          },
          rationale:
            'Informal promises do not satisfy data-minimisation duties and expose both patients and the whistleblower to accidental leaks.',
          evidence:
            'Redaction must happen before disclosure, not after transfer.',
          sourceIds: ['health-confidentiality-ref', 'whistleblower-safety-note'],
        },
      ],
    },
    {
      id: 'stage-clinic-redaction',
      type: 'redaction',
      stepLabel: 'Stage 2 of 2 · Field Minimisation',
      title: 'Prepare the safe audit annexure',
      prompt:
        'Select the most proportionate handling for each field in the fictional clinic audit extract.',
      plainPrompt:
        'Choose how to handle each part of the clinic audit file before sharing it.',
      hints: [
        'Keep vendor names and billed unit rates visible so taxpayers can verify overcharging.',
        'Remove identifying details of both patients and the internal reporter.',
      ],
      fields: [
        {
          id: 'field-vendor-rate',
          label: 'Contracted lab vendor name & billed unit rate',
          sampleValue: 'Apex Diagnostics (fictional) · ₹950 vs ₹320 rate card',
          recommendedAction: 'publish',
          actionEvaluations: {
            publish: {
              scores: { transparency: 3, privacy: 3, publicInterest: 3, harmPrevention: 3 },
              rationale: 'Commercial vendor pricing under a public contract is core accountability information.',
            },
            aggregate: {
              scores: { transparency: 2, privacy: 3, publicInterest: 2, harmPrevention: 3 },
              rationale: 'Aggregating hides which vendor deviated from the approved rate card.',
            },
            pseudonymize: {
              scores: { transparency: 1, privacy: 3, publicInterest: 1, harmPrevention: 3 },
              rationale: 'Masking a public contractor weakens oversight without protecting a vulnerable person.',
            },
            redact: {
              scores: { transparency: 0, privacy: 3, publicInterest: 0, harmPrevention: 3 },
              rationale: 'Hiding the core overbilling metric defeats the purpose of the public audit.',
            },
          },
          sourceIds: ['health-confidentiality-ref'],
        },
        {
          id: 'field-patient-diagnosis',
          label: 'Patient diagnosis note attached to test slip',
          sampleValue: 'Suspected chronic condition — referral note (synthetic)',
          recommendedAction: 'redact',
          actionEvaluations: {
            redact: {
              scores: { transparency: 2, privacy: 3, publicInterest: 3, harmPrevention: 3 },
              rationale: 'Health diagnoses are highly sensitive and irrelevant to verifying unit-price overbilling.',
            },
            pseudonymize: {
              scores: { transparency: 1, privacy: 1, publicInterest: 1, harmPrevention: 1 },
              rationale: 'Even with a code, rare conditions in a small clinic can re-identify patients.',
            },
            aggregate: {
              scores: { transparency: 2, privacy: 2, publicInterest: 2, harmPrevention: 2 },
              rationale: 'Category test counts are safer than diagnosis notes, though complete redaction is cleanest here.',
            },
            publish: {
              scores: { transparency: 1, privacy: 0, publicInterest: 0, harmPrevention: 0 },
              rationale: 'Publishing clinical notes violates patient dignity and confidentiality.',
            },
          },
          sourceIds: ['health-confidentiality-ref'],
        },
        {
          id: 'field-whistleblower-email',
          label: 'Junior nurse email who reported the discrepancy',
          sampleValue: 'nurse.sample@fictional-clinic.invalid',
          recommendedAction: 'redact',
          actionEvaluations: {
            redact: {
              scores: { transparency: 2, privacy: 3, publicInterest: 3, harmPrevention: 3 },
              rationale: 'Removing whistleblower contact details prevents workplace retaliation and encourages future reporting.',
            },
            pseudonymize: {
              scores: { transparency: 2, privacy: 2, publicInterest: 2, harmPrevention: 2 },
              rationale: 'A staff code can still narrow down identity inside a small primary health centre.',
            },
            aggregate: {
              scores: { transparency: 1, privacy: 3, publicInterest: 2, harmPrevention: 3 },
              rationale: 'Noting “1 internal staff report” works, though direct redaction of the email field is clearer.',
            },
            publish: {
              scores: { transparency: 1, privacy: 0, publicInterest: 0, harmPrevention: 0 },
              rationale: 'Exposing a whistleblower’s email invites harassment and silences future integrity reports.',
            },
          },
          sourceIds: ['whistleblower-safety-note'],
        },
      ],
      nextNodeId: 'debrief',
    },
  ],
};
