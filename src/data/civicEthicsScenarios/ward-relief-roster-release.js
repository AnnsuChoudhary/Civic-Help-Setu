/**
 * Level 1: Ward Relief Roster Release (Synthetic / Fictional Scenario)
 * Domain: Public records, vulnerable beneficiaries, and transparency vs. privacy.
 */
export const wardReliefRosterRelease = {
  schemaVersion: 1,
  id: 'ward-relief-roster-release',
  slug: 'ward-relief-roster-release',
  level: 1,
  domain: 'public-records',
  difficulty: 'Foundational',
  estimatedMinutes: 6,
  synthetic: true,
  syntheticNotice: 'Fictional training scenario using invented names, wards, and records. No real citizen data is used.',
  jurisdiction: 'Municipal Corporation (Illustrative — India)',
  effectiveDate: '2026-04-01',
  title: 'Ward Relief Roster Release',
  summary:
    'A resident group requests the complete emergency flood-relief payout list for Ward 14 after rumours of unfair distribution. The draft spreadsheet mixes public vendor payments with home addresses and shelter flags of domestic-violence survivors.',
  plainSummary:
    'Neighbours ask to see who got flood-relief money in Ward 14 because they fear unfairness. The file includes safe public totals, but it also lists private home addresses and safety-shelter notes.',
  learningObjectives: [
    'Separate accountability facts (totals, dates, ward codes) from identifying personal details.',
    'Recognise heightened risk to vulnerable beneficiaries such as shelter residents.',
    'Justify partial redaction and aggregation using clear, neutral public-interest reasoning.',
  ],
  sources: [
    {
      id: 'rti-sec-8-1-j',
      title: 'Right to Information Act, 2005 — Section 8(1)(j) & Section 10 (Severability)',
      authority: 'Parliament of India (Illustrative statutory reference)',
      jurisdiction: 'India (Central)',
      effectiveDate: '2005-10-12',
      lastReviewedDate: '2026-10-15',
      url: 'https://www.indiacode.nic.in/',
      verificationStatus: 'verified',
      note: 'Allows severing personal information unrelated to public activity while releasing non-exempt parts.',
    },
    {
      id: 'dpdp-min-principle',
      title: 'Digital Personal Data Protection Act, 2023 — Data Minimisation Summary',
      authority: 'MeitY (Summary reference — verify current notified rules)',
      jurisdiction: 'India (Central)',
      effectiveDate: '2023-08-11',
      lastReviewedDate: '2024-06-01',
      url: 'https://www.meity.gov.in/',
      verificationStatus: 'stale',
      note: 'Summary last reviewed over 12 months ago. Verify notified commencement rules before citing operationally.',
    },
    {
      id: 'ward-shelter-sop',
      title: 'Illustrative Municipal Shelter Confidentiality SOP (Draft)',
      authority: 'Simulated Ward Office',
      jurisdiction: 'Municipal (Fictional)',
      effectiveDate: '2026-01-10',
      lastReviewedDate: '2026-01-10',
      url: '',
      verificationStatus: 'unverified',
      note: 'Fictional internal draft included for training only — unverified and not an official legal circular.',
    },
  ],
  startNodeId: 'stage-intake',
  nodes: [
    {
      id: 'stage-intake',
      type: 'branch',
      stepLabel: 'Stage 1 of 3 · Initial Request',
      title: 'Respond to the urgent public-records demand',
      prompt:
        'A local residents’ association posts online demanding the raw flood-relief CSV within 24 hours. How do you handle the first response?',
      plainPrompt:
        'A local group wants the full spreadsheet right away. What should you do first?',
      hints: [
        'Under severability, you do not have to choose between total secrecy and dumping raw personal data.',
        'Check whether vulnerable residents could be harmed if home addresses or shelter flags become public.',
      ],
      options: [
        {
          id: 'release-raw-csv',
          label: 'Publish the entire raw spreadsheet immediately to prove there is nothing to hide.',
          plainLabel: 'Share the full spreadsheet right now.',
          nextNodeId: 'stage-damage-control',
          scores: {
            transparency: 3,
            privacy: 0,
            publicInterest: 1,
            harmPrevention: 0,
          },
          rationale:
            'Full raw disclosure satisfies immediate curiosity but exposes home addresses and shelter flags, creating serious safety risks without helping verify whether ward funds were allocated fairly.',
          evidence:
            'Accountability checks only require ward totals, dates, eligibility categories, and payment counts—not survivor locations.',
          sourceIds: ['rti-sec-8-1-j', 'ward-shelter-sop'],
        },
        {
          id: 'blanket-refusal',
          label: 'Reject the entire request on privacy grounds and share zero figures.',
          plainLabel: 'Refuse the whole request and share nothing.',
          nextNodeId: 'stage-trust-repair',
          scores: {
            transparency: 0,
            privacy: 3,
            publicInterest: 0,
            harmPrevention: 3,
          },
          rationale:
            'A blanket refusal protects privacy in the short term, yet it unnecessarily hides non-personal budget totals and deepens public mistrust.',
          evidence:
            'Severability principles require releasing non-exempt accountability information wherever it can be safely separated from personal identifiers.',
          sourceIds: ['rti-sec-8-1-j'],
        },
        {
          id: 'severed-release',
          label: 'Acknowledge the request, commit to releasing audited ward totals and severable records after privacy review.',
          plainLabel: 'Promise to share safe totals and remove private details first.',
          nextNodeId: 'stage-redaction',
          scores: {
            transparency: 3,
            privacy: 3,
            publicInterest: 3,
            harmPrevention: 3,
          },
          rationale:
            'Committing to a severed, reviewed release balances openness with safety and buys time to redact identifying fields accurately.',
          evidence:
            'Releasing aggregated counts and vendor disbursement totals lets residents audit fairness while protecting survivors from disclosure.',
          sourceIds: ['rti-sec-8-1-j', 'dpdp-min-principle'],
        },
      ],
    },
    {
      id: 'stage-damage-control',
      type: 'branch',
      stepLabel: 'Stage 2 of 3 · Containment',
      title: 'A shelter resident notices their street name online',
      prompt:
        'Ten minutes after posting the file, a community volunteer alerts you that a survivor’s approximate location can be deduced. What is your next move?',
      plainPrompt:
        'A volunteer warns that someone’s safe location could be guessed from the file. What do you do now?',
      hints: [
        'Reducing ongoing harm takes priority over avoiding embarrassment.',
        'Notify the oversight officer and prepare a properly redacted replacement file.',
      ],
      options: [
        {
          id: 'takedown-and-replace',
          label: 'Temporarily take down the raw file, log an incident note, and replace it with a severed, aggregated release.',
          plainLabel: 'Remove the file, record the mistake, and share a safe version instead.',
          nextNodeId: 'stage-redaction',
          scores: {
            transparency: 2,
            privacy: 3,
            publicInterest: 3,
            harmPrevention: 3,
          },
          rationale:
            'Taking down the risky file promptly limits harm, while transparently publishing a corrected, minimised dataset preserves accountability.',
          evidence:
            'An incident log lets the office improve pre-release checklists so the same leak does not recur.',
          sourceIds: ['rti-sec-8-1-j', 'ward-shelter-sop'],
        },
        {
          id: 'leave-up-quietly',
          label: 'Leave the file online because only 20 people downloaded it so far.',
          plainLabel: 'Leave it online because few people saw it.',
          nextNodeId: 'stage-redaction',
          scores: {
            transparency: 1,
            privacy: 0,
            publicInterest: 0,
            harmPrevention: 0,
          },
          rationale:
            'Low download counts do not eliminate physical safety risk; even one malicious viewer can harm a vulnerable resident.',
          evidence:
            'Delaying containment compounds exposure and violates harm-prevention duties.',
          sourceIds: ['ward-shelter-sop'],
        },
      ],
    },
    {
      id: 'stage-trust-repair',
      type: 'branch',
      stepLabel: 'Stage 2 of 3 · Accountability Review',
      title: 'Residents escalate to the ward vigilance committee',
      prompt:
        'After the blanket refusal, residents assume officials are hiding fake payouts. How do you address the escalation?',
      plainPrompt:
        'People think the office is hiding unfair payouts because nothing was shared. How do you fix this?',
      hints: [
        'Can you explain which fields were withheld without revealing anyone’s identity?',
        'Proactively sharing ward-level summaries addresses corruption concerns safely.',
      ],
      options: [
        {
          id: 'proactive-summary',
          label: 'Issue a plain-language reason for withholding personal fields and proceed to build a redacted public packet.',
          plainLabel: 'Explain why names are hidden and prepare a safe public report.',
          nextNodeId: 'stage-redaction',
          scores: {
            transparency: 3,
            privacy: 3,
            publicInterest: 3,
            harmPrevention: 2,
          },
          rationale:
            'Explaining the legal and safety basis for redaction while releasing verifiable totals restores trust without endangering beneficiaries.',
          evidence:
            'Transparency about what is withheld—and why—prevents suspicion of cover-ups.',
          sourceIds: ['rti-sec-8-1-j'],
        },
        {
          id: 'reassert-refusal',
          label: 'Repeat the blanket refusal without explaining the decision.',
          plainLabel: 'Say no again with no explanation.',
          nextNodeId: 'stage-redaction',
          scores: {
            transparency: 0,
            privacy: 2,
            publicInterest: 0,
            harmPrevention: 2,
          },
          rationale:
            'Unexplained secrecy undermines public accountability and leaves ward distribution concerns unanswered.',
          evidence:
            'Good governance requires giving clear reasons whenever information is withheld.',
          sourceIds: ['rti-sec-8-1-j'],
        },
      ],
    },
    {
      id: 'stage-redaction',
      type: 'redaction',
      stepLabel: 'Stage 3 of 3 · Redaction & Minimisation',
      title: 'Decide what to do with each column before release',
      prompt:
        'Review this synthetic sample of the Ward 14 relief sheet. Choose the most proportionate release action for each field.',
      plainPrompt:
        'Pick whether to show, hide, combine into totals, or use a case code for each column below.',
      hints: [
        'Ask: does the public need this exact value to check fairness, or would a total/code work just as well?',
        'Sensitive shelter flags and full street addresses should never appear in a public roster.',
      ],
      fields: [
        {
          id: 'field-ward-code',
          label: 'Ward & payout date',
          sampleValue: 'Ward 14 · 2026-03-18',
          recommendedAction: 'publish',
          actionEvaluations: {
            publish: {
              scores: { transparency: 3, privacy: 3, publicInterest: 3, harmPrevention: 3 },
              rationale: 'Ward codes and payout dates let residents check timing and coverage with negligible privacy risk.',
            },
            pseudonymize: {
              scores: { transparency: 1, privacy: 3, publicInterest: 1, harmPrevention: 3 },
              rationale: 'Masking ward codes unnecessarily blocks neighbourhood-level scrutiny.',
            },
            aggregate: {
              scores: { transparency: 2, privacy: 3, publicInterest: 2, harmPrevention: 3 },
              rationale: 'Grouping by ward and week works, though exact payout dates help detect late disbursements.',
            },
            redact: {
              scores: { transparency: 0, privacy: 3, publicInterest: 0, harmPrevention: 3 },
              rationale: 'Over-redacting non-personal timing facts weakens public accountability.',
            },
          },
          sourceIds: ['rti-sec-8-1-j'],
        },
        {
          id: 'field-shelter-flag',
          label: 'Domestic-violence shelter priority flag',
          sampleValue: 'DV-Shelter-North (Priority A)',
          recommendedAction: 'redact',
          actionEvaluations: {
            redact: {
              scores: { transparency: 2, privacy: 3, publicInterest: 3, harmPrevention: 3 },
              rationale: 'Shelter flags directly risk safety and stigma. Redacting them protects vulnerable people completely.',
            },
            aggregate: {
              scores: { transparency: 2, privacy: 2, publicInterest: 2, harmPrevention: 1 },
              rationale: 'Even small group counts can re-identify residents in a single ward.',
            },
            pseudonymize: {
              scores: { transparency: 1, privacy: 1, publicInterest: 1, harmPrevention: 1 },
              rationale: 'A code still reveals that the row belongs to a shelter resident if combined with other hints.',
            },
            publish: {
              scores: { transparency: 2, privacy: 0, publicInterest: 0, harmPrevention: 0 },
              rationale: 'Publishing shelter status poses an immediate, severe safety hazard.',
            },
          },
          sourceIds: ['ward-shelter-sop', 'dpdp-min-principle'],
        },
        {
          id: 'field-home-address',
          label: 'Beneficiary full street address',
          sampleValue: 'Flat 3B, Fictional Lane 7, Block C',
          recommendedAction: 'aggregate',
          actionEvaluations: {
            aggregate: {
              scores: { transparency: 3, privacy: 3, publicInterest: 3, harmPrevention: 3 },
              rationale: 'Aggregating addresses into ward or zone counts shows geographic fairness without exposing homes.',
            },
            redact: {
              scores: { transparency: 2, privacy: 3, publicInterest: 2, harmPrevention: 3 },
              rationale: 'Redacting protects privacy strongly, though zone totals give residents even better fairness insight.',
            },
            pseudonymize: {
              scores: { transparency: 1, privacy: 1, publicInterest: 1, harmPrevention: 1 },
              rationale: 'A masked address can still be inferred if paired with household size or payout date.',
            },
            publish: {
              scores: { transparency: 2, privacy: 0, publicInterest: 0, harmPrevention: 0 },
              rationale: 'Full home addresses are unrelated to verifying total ward allocations and expose residents to harm.',
            },
          },
          sourceIds: ['rti-sec-8-1-j', 'dpdp-min-principle'],
        },
        {
          id: 'field-beneficiary-name',
          label: 'Recipient full name',
          sampleValue: 'Asha Devi (synthetic example)',
          recommendedAction: 'pseudonymize',
          actionEvaluations: {
            pseudonymize: {
              scores: { transparency: 3, privacy: 3, publicInterest: 3, harmPrevention: 3 },
              rationale: 'A non-identifying case code lets auditors spot duplicate entries without broadcasting real names.',
            },
            redact: {
              scores: { transparency: 2, privacy: 3, publicInterest: 2, harmPrevention: 3 },
              rationale: 'Fully hiding names protects dignity, though a case code makes duplicate-payout checks easier.',
            },
            aggregate: {
              scores: { transparency: 2, privacy: 3, publicInterest: 2, harmPrevention: 3 },
              rationale: 'Totals protect privacy well while hiding row-level duplicate checks.',
            },
            publish: {
              scores: { transparency: 2, privacy: 0, publicInterest: 1, harmPrevention: 0 },
              rationale: 'Publishing personal names creates stigma and exposes vulnerable households unnecessarily.',
            },
          },
          sourceIds: ['rti-sec-8-1-j'],
        },
      ],
      nextNodeId: 'debrief',
    },
  ],
};
