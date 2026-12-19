/**
 * Level 3: Municipal Scholarship Verification Appeal (Synthetic / Fictional Scenario)
 * Domain: Vulnerable students, automated screening records, and fair oversight.
 */
export const scholarshipVerificationAppeal = {
  schemaVersion: 1,
  id: 'scholarship-verification-appeal',
  slug: 'scholarship-verification-appeal',
  level: 3,
  domain: 'education-grievance',
  difficulty: 'Advanced',
  estimatedMinutes: 8,
  synthetic: true,
  syntheticNotice: 'Fictional training scenario using invented school codes and appeals. No student personal data is used.',
  jurisdiction: 'Municipal Education Office (Illustrative — India)',
  effectiveDate: '2026-06-01',
  title: 'Municipal Scholarship Verification Appeal',
  summary:
    'Several first-generation students (minors) were automatically dropped from a fictional municipal scholarship list due to a spreadsheet mismatch. Parents and education advocates ask for evidence proving the error was systemic—not individual fault.',
  plainSummary:
    'A computer error knocked several students off a city scholarship list. Families want proof that the system made a mistake, without putting any student’s name or family income online.',
  learningObjectives: [
    'Use aggregation and pseudonymisation to expose systemic errors while protecting minors.',
    'Keep educational and family-income details off public dashboards.',
    'Avoid inferring real-world eligibility or credibility from simulator practice scores.',
  ],
  sources: [
    {
      id: 'child-privacy-guidance',
      title: 'Protecting Minors’ Personal Data in Public Education Records (Illustrative)',
      authority: 'Simulated Education Governance Board',
      jurisdiction: 'India (Illustrative)',
      effectiveDate: '2025-11-01',
      lastReviewedDate: '2026-08-20',
      url: 'https://www.education.gov.in/',
      verificationStatus: 'verified',
      note: 'Public oversight reports involving minors should avoid names, school roll numbers, and household income lines.',
    },
    {
      id: 'automated-error-audit-note',
      title: 'Draft Automated List Error Review Protocol',
      authority: 'Simulated Municipal IT Cell',
      jurisdiction: 'Municipal (Fictional)',
      effectiveDate: '2024-03-01',
      lastReviewedDate: '2024-03-01',
      url: '',
      verificationStatus: 'stale',
      note: 'Older draft protocol — review date exceeded 12 months and marked stale for contributor verification.',
    },
  ],
  startNodeId: 'stage-appeal-choice',
  nodes: [
    {
      id: 'stage-appeal-choice',
      type: 'branch',
      stepLabel: 'Stage 1 of 2 · Systemic Error Notice',
      title: 'How should the office communicate the spreadsheet error?',
      prompt:
        'An advocate asks for a public breakdown of why 48 students were rejected so affected families know they can appeal. What do you publish?',
      plainPrompt:
        'Forty-eight students were wrongly dropped by a spreadsheet glitch. What should you publish so families know?',
      hints: [
        'Publishing error-category totals informs every family without singling out any child.',
        'Include a clear appeal pathway with zero penalty for questioning the automated list.',
      ],
      options: [
        {
          id: 'publish-error-totals',
          label: 'Publish aggregated error-reason counts by zone, plus a plain-language notice inviting affected families to appeal.',
          plainLabel: 'Share error totals by area and tell families how to appeal.',
          nextNodeId: 'stage-scholarship-redaction',
          scores: {
            transparency: 3,
            privacy: 3,
            publicInterest: 3,
            harmPrevention: 3,
          },
          rationale:
            'Aggregated counts reveal the systemic glitch quickly, empower appeals, and shield minors from embarrassment.',
          evidence:
            'Reason-code counts (e.g. “date format mismatch: 31”) explain the error more clearly than individual rows.',
          sourceIds: ['child-privacy-guidance', 'automated-error-audit-note'],
        },
        {
          id: 'post-rejected-names',
          label: 'Post the list of 48 rejected student names on the noticeboard so parents can spot themselves.',
          plainLabel: 'Put all 48 student names on a public board.',
          nextNodeId: 'stage-scholarship-redaction',
          scores: {
            transparency: 2,
            privacy: 0,
            publicInterest: 1,
            harmPrevention: 0,
          },
          rationale:
            'Publicly naming rejected minors risks stigma and exposes family financial vulnerability when private notices could reach them directly.',
          evidence:
            'Direct private notifications paired with public aggregate totals achieve both reach and dignity.',
          sourceIds: ['child-privacy-guidance'],
        },
      ],
    },
    {
      id: 'stage-scholarship-redaction',
      type: 'redaction',
      stepLabel: 'Stage 2 of 2 · Student Record Minimisation',
      title: 'Choose handling for each scholarship-appeal field',
      prompt:
        'Review these synthetic appeal records and pick the most balanced action for public oversight.',
      plainPrompt:
        'Pick the safest way to handle each column in the public summary.',
      hints: [
        'Error codes can stay visible; household income details and minor identifiers should be protected.',
      ],
      fields: [
        {
          id: 'field-error-reason',
          label: 'Systemic rejection error code',
          sampleValue: 'ERR_DATE_FORMAT_MISMATCH (31 cases)',
          recommendedAction: 'publish',
          actionEvaluations: {
            publish: {
              scores: { transparency: 3, privacy: 3, publicInterest: 3, harmPrevention: 3 },
              rationale: 'Sharing systemic error codes helps advocates and families catch automated mistakes early.',
            },
            aggregate: {
              scores: { transparency: 3, privacy: 3, publicInterest: 3, harmPrevention: 3 },
              rationale: 'Grouped error counts protect individuals while preserving full transparency.',
            },
            pseudonymize: {
              scores: { transparency: 1, privacy: 3, publicInterest: 1, harmPrevention: 3 },
              rationale: 'Obscuring error codes makes it harder to verify the technical cause.',
            },
            redact: {
              scores: { transparency: 0, privacy: 3, publicInterest: 0, harmPrevention: 3 },
              rationale: 'Hiding error codes leaves the systemic failure invisible.',
            },
          },
          sourceIds: ['automated-error-audit-note'],
        },
        {
          id: 'field-student-roll',
          label: 'Minor student name & school roll number',
          sampleValue: 'Rohan K. · Roll 204 (synthetic)',
          recommendedAction: 'pseudonymize',
          actionEvaluations: {
            pseudonymize: {
              scores: { transparency: 3, privacy: 3, publicInterest: 3, harmPrevention: 3 },
              rationale: 'A random appeal tracking code lets auditors verify resolution without exposing any minor’s identity.',
            },
            redact: {
              scores: { transparency: 2, privacy: 3, publicInterest: 2, harmPrevention: 3 },
              rationale: 'Complete redaction protects students strongly while limiting case-by-case tracking.',
            },
            aggregate: {
              scores: { transparency: 2, privacy: 3, publicInterest: 2, harmPrevention: 3 },
              rationale: 'Zone totals work well for public summaries.',
            },
            publish: {
              scores: { transparency: 1, privacy: 0, publicInterest: 0, harmPrevention: 0 },
              rationale: 'Publicly listing minor students’ names and roll numbers creates avoidable privacy and bullying risks.',
            },
          },
          sourceIds: ['child-privacy-guidance'],
        },
        {
          id: 'field-family-income',
          label: 'Household monthly income declaration',
          sampleValue: '₹11,500 / month (synthetic)',
          recommendedAction: 'redact',
          actionEvaluations: {
            redact: {
              scores: { transparency: 2, privacy: 3, publicInterest: 3, harmPrevention: 3 },
              rationale: 'Individual income amounts are sensitive personal financial facts and unnecessary for explaining a format glitch.',
            },
            aggregate: {
              scores: { transparency: 2, privacy: 2, publicInterest: 2, harmPrevention: 2 },
              rationale: 'Broad income-band totals can be useful in policy reviews, though redaction is best for individual appeal logs.',
            },
            pseudonymize: {
              scores: { transparency: 1, privacy: 1, publicInterest: 1, harmPrevention: 1 },
              rationale: 'Pairing income amounts with a code can still risk re-identification inside a single school.',
            },
            publish: {
              scores: { transparency: 1, privacy: 0, publicInterest: 0, harmPrevention: 0 },
              rationale: 'Publishing household income exposes families to stigma and scams.',
            },
          },
          sourceIds: ['child-privacy-guidance'],
        },
      ],
      nextNodeId: 'debrief',
    },
  ],
};
