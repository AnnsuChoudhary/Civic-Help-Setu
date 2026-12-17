/**
 * Synthetic Scenario 3 (Level 3 · Advanced):
 * Fictional Property Tax Assessment Notice with Working Days, Holidays, & Stale-Source Warning (#3579).
 */
export default {
  slug: 'property-tax-assessment-notice',
  issue: 3579,
  level: 'advanced',
  available: true,
  title: 'Property Tax Assessment Objection: Working Days & Stale Rules',
  summary:
    'Spot a stale municipal rule warning, configure working-day calculations around Sundays and a local holiday, and branch through conflicting notice clauses without assuming legal deadlines.',
  fictionalDisclaimer:
    'Neemuch Nagar Palika (fictional ward simulation), Assessment Officer S. Rao, and property owner Farida are invented. Always confirm real municipal tax rules with your Urban Local Body.',
  notice: {
    issuer: 'Neemuch Nagar Palika — Assessment Wing (Fictional)',
    title: 'Provisional Annual Rental Value Revision Notice',
    referenceNumber: 'NNP/TAX/2026/904',
    issuedDate: '2026-11-09',
    serviceMode: 'Served on 2026-11-10; local civic holiday listed on 2026-11-19',
    plainLanguageSummary:
      'A fictional town tax office proposes revising property tax and gives 14 working days (excluding Sundays and notified civic holidays) from service on 2026-11-10 to file a written objection.',
    clauses: [
      {
        id: 'c1',
        label: 'Clause 1 — Working-Day Objection Period',
        text: 'Any objection to the provisional valuation must be filed within 14 working days (excluding Sundays and notified municipal holidays) from the date of service (2026-11-10).',
        plainLanguageText:
          'You have 14 working days (skipping Sundays and local public holidays) starting after 2026-11-10 to submit an objection.',
      },
      {
        id: 'c2',
        label: 'Clause 2 — Local Holiday & Counter Timing',
        text: 'Notified municipal holiday on 2026-11-19 (Founder’s Day). Assessment counter operates Monday to Saturday, 10:00 to 16:00.',
        plainLanguageText:
          'The office is closed on Sundays and on Thursday 2026-11-19 for a local holiday.',
      },
      {
        id: 'c3',
        label: 'Clause 3 — Stale Circular Reference vs Current Bye-Laws',
        text: 'Note: Attached summary sheet cites an older 2024 ward circular; verify current municipal assessment bye-laws before relying on penalty waiver clauses.',
        plainLanguageText:
          'An old 2024 sheet is attached, so you must check the current municipal rules before relying on it.',
      },
    ],
  },
  rules: [
    {
      id: 'ulb-tax-objection-verified',
      title: 'Urban Local Body Assessment Objection — 14 Working Days (Verified Framework)',
      jurisdiction: 'India — State Municipal Property Tax Bye-Laws (Illustrative Verified Framework)',
      authority: 'Ministry of Housing and Urban Affairs — Model Municipal Property Tax Guidance',
      citation: 'Assessment Objection Procedure & Notice Clause 1–2',
      sourceVersion: 'Model Bye-Laws v2026.2',
      effectiveDate: '2026-01-15',
      lastVerifiedDate: '2026-12-10',
      verificationStatus: 'verified',
      sourceUrl: 'https://mohua.gov.in/',
      countingMode: 'working_days',
      defaultPeriodDays: 14,
      excludeStartDay: true,
      plainLanguageSummary:
        'Counts 14 working days excluding Sundays and entered municipal holidays (such as 2026-11-19).',
      assumptions: [
        'Saturdays are counted as working days unless your Urban Local Body observes a 5-day week.',
        '2026-11-19 is entered as a listed local holiday.',
      ],
      caveats: [
        'Municipal tax objection periods vary widely by State Municipal Act (7, 14, 15, or 30 days).',
      ],
    },
    {
      id: 'ulb-2024-stale-circular',
      title: '2024 Ward Circular on Automatic Penalty Waiver (Stale Source)',
      jurisdiction: 'Neemuch Nagar Palika — Fictional Ward Circular',
      authority: 'Ward Assessment Desk (2024 Archive)',
      citation: 'Circular No. NNP/2024/12 (archived)',
      sourceVersion: '2024.1',
      effectiveDate: '2024-04-01',
      lastVerifiedDate: '2025-04-15',
      verificationStatus: 'stale',
      sourceUrl: 'https://mohua.gov.in/',
      countingMode: 'calendar_days',
      defaultPeriodDays: 21,
      excludeStartDay: true,
      plainLanguageSummary:
        'An older 2024 circular last checked over 180 days ago. The system flags it as stale so you verify before relying on it.',
      assumptions: ['Last verified in April 2025; may have been superseded.'],
      caveats: ['STALE SOURCE: Confirm whether the 2024 circular is still in force.'],
    },
  ],
  interpretations: [
    {
      id: 'ptax-interp-working-days',
      prompt: 'Why should Farida enter 2026-11-19 in the Local Holidays box when calculating the 14 working-day deadline?',
      plainLanguagePrompt: 'Why does the local holiday on 2026-11-19 change the working-day result?',
      clauseId: 'c2',
      hints: ['Clause 1 excludes Sundays and notified municipal holidays; Clause 2 notifies 2026-11-19.'],
      options: [
        {
          id: 'enter-holiday',
          text: 'Working-day counting skips Sundays and listed holidays, so 2026-11-19 is not counted as one of the 14 working days.',
          plainLanguageText: 'Because the office is closed on 2026-11-19, that day does not count toward the 14 working days.',
          isCareful: true,
          points: 20,
          outcomeTitle: 'Holiday exclusion applied',
          outcomeExplain:
            'Right. Explicit holiday configuration keeps the working-day count transparent and verifiable.',
          plainLanguageOutcome:
            'Correct. Entering local holidays prevents miscounting when offices are closed.',
          evidenceRef: 'Clause 1 ("excluding Sundays and notified municipal holidays") & Clause 2 ("2026-11-19").',
          ruleCitation: 'Model Bye-Laws v2026.2 — Notice Clauses 1 & 2',
        },
        {
          id: 'skip-holiday-input',
          text: 'Assume the calculator automatically knows every local municipal holiday in India.',
          plainLanguageText: 'Leave holidays blank and assume the calculator knows every town holiday.',
          isCareful: false,
          points: 0,
          outcomeTitle: 'Assumed unconfigured local holidays',
          outcomeExplain:
            'Local civic holidays differ by municipality and State; they must be configured explicitly rather than assumed.',
          plainLanguageOutcome:
            'No tool can guess local town holidays unless you enter and verify them.',
          evidenceRef: 'Clause 2 lists a town-specific Founder’s Day holiday.',
          ruleCitation: 'Notice Clause 2',
        },
      ],
    },
    {
      id: 'ptax-interp-stale',
      prompt: 'When inspecting the 2024 Ward Circular rule, the planner shows a "Stale Source" warning. What does that require?',
      plainLanguagePrompt: 'What should Farida do when a rule shows a Stale Source warning?',
      clauseId: 'c3',
      hints: ['Stale sources were checked long ago and might be superseded by newer bye-laws.'],
      options: [
        {
          id: 'recheck-stale',
          text: 'Do not rely on the stale 2024 circular; switch to the verified current framework and ask the Assessment Wing for written confirmation of active rules.',
          plainLanguageText: 'Do not rely on the old 2024 sheet; use the verified rule and check with the office.',
          isCareful: true,
          points: 20,
          outcomeTitle: 'Stale source handled safely',
          outcomeExplain:
            'Right. Stale sources must be visibly flagged and re-verified against current municipal bye-laws before relying on them.',
          plainLanguageOutcome:
            'Well done. Always re-check stale rules against current official notices.',
          evidenceRef: 'Clause 3 warns that the attached 2024 sheet may be outdated.',
          ruleCitation: 'Notice Clause 3 & Model Bye-Laws v2026.2',
        },
        {
          id: 'trust-stale',
          text: 'Use the 2024 circular because it has a circular number printed on it.',
          plainLanguageText: 'Trust the 2024 sheet because it looks official.',
          isCareful: false,
          points: 0,
          outcomeTitle: 'Trusted stale circular',
          outcomeExplain:
            'Even numbered circulars expire or get superseded. Checking effective date and last-verified date is essential.',
          plainLanguageOutcome:
            'Old circulars can be replaced by newer ones, so always check the verified date.',
          evidenceRef: 'Clause 3 explicitly cautions about the 2024 sheet.',
          ruleCitation: 'Circular No. NNP/2024/12 (stale)',
        },
      ],
    },
  ],
  calculationChallenge: {
    prompt:
      'Select the verified 14 working-day rule, set Event Date to 2026-11-10, Period to 14 working days, and add 2026-11-19 to Local Holidays.',
    plainLanguagePrompt:
      'Use the verified 14 working-day rule with Event Date 2026-11-10 and Local Holiday 2026-11-19.',
    expectedRuleId: 'ulb-tax-objection-verified',
    expectedEventDate: '2026-11-10',
    expectedPeriodDays: 14,
    expectedCountingMode: 'working_days',
    expectedExcludedGapDays: 0,
    expectedHolidays: ['2026-11-19'],
    expectedDueDate: '2026-11-27',
    hints: [
      'Start after 2026-11-10; skip Sundays (Nov 15 and Nov 22) and the holiday (Nov 19).',
      'Counting 14 working days (Mon–Sat excluding Nov 15, Nov 19, Nov 22) lands on Friday 2026-11-27.',
    ],
    explain:
      'Excluding start day 2026-11-10, Sundays (Nov 15, Nov 22), and holiday 2026-11-19, the 14th working day is 2026-11-27. If the municipal office also closes on Saturdays, toggle Saturday exclusion to compare!',
    evidenceRef: 'Clauses 1 & 2: 14 working days from 2026-11-10, excluding 2026-11-19.',
    ruleCitation: 'Model Bye-Laws v2026.2 (verified 2026-12-10)',
    points: 20,
  },
  branching: {
    startNodeId: 'node-saturday-ambiguity',
    nodes: {
      'node-saturday-ambiguity': {
        id: 'node-saturday-ambiguity',
        title: 'Branch 1: Confirming Saturday Counter Hours',
        situation:
          'Farida notices Clause 2 says the counter operates Monday–Saturday, while a signboard outside mentions second-Saturday closures. How should she plan her filing date?',
        plainLanguageSituation:
          'There is doubt about whether Saturdays count as working days. What is the safest way to plan?',
        evidenceClauseId: 'c2',
        hints: ['Filing at or before the suggested buffer date eliminates ambiguity over Saturday counting.'],
        choices: [
          {
            id: 'file-before-buffer',
            label: 'File the written objection by the earlier buffer date (2026-11-24) and request written confirmation of current 2026 bye-laws.',
            plainLanguageLabel: 'Submit early by 2026-11-24 so Saturday closures cannot cause a missed deadline.',
            nextNodeId: 'terminal-safe-objection',
            isCareful: true,
            points: 25,
            outcomeExplain:
              'Best practice. Submitting before the earlier buffer removes ambiguity if a Saturday turns out to be closed.',
            plainLanguageOutcome:
              'Smart! Submitting early protects you against unexpected Saturday or local closures.',
            evidenceRef: 'Clause 2 & calculated safe buffer 2026-11-24.',
            ruleCitation: 'Model Bye-Laws v2026.2',
            addsChecklistIds: ['chk-early-filing', 'chk-measurement-notes'],
          },
          {
            id: 'wait-for-final-day',
            label: 'Assume Saturdays are excluded automatically and wait until December to file.',
            plainLanguageLabel: 'Assume Saturdays do not count and wait until December.',
            nextNodeId: 'terminal-risky-delay',
            isCareful: false,
            points: 0,
            outcomeExplain:
              'Assuming unconfirmed Saturday exclusions risks filing after the 14 working-day window closes.',
            plainLanguageOutcome:
              'Waiting on an unconfirmed assumption can cause you to miss the objection deadline.',
            evidenceRef: 'Clause 2 states the counter operates Monday to Saturday.',
            ruleCitation: 'Notice Clause 2',
            addsChecklistIds: ['chk-written-clarification'],
          },
        ],
      },
      'terminal-safe-objection': {
        id: 'terminal-safe-objection',
        title: 'Outcome: Safe Working-Day Objection Plan Built',
        situation: 'Farida flagged the stale circular, configured the local holiday, and aimed for the early buffer date.',
        plainLanguageSituation: 'Safe timeline ready: stale rule avoided, holiday counted, and early filing planned.',
        terminal: true,
        pathQuality: 'careful',
        outcomeSummary:
          'You rejected the stale 2024 circular, included the 2026-11-19 holiday in working-day math (2026-11-27), and planned an early buffer submission.',
        recommendedChecklistIds: ['chk-early-filing', 'chk-measurement-notes'],
      },
      'terminal-risky-delay': {
        id: 'terminal-risky-delay',
        title: 'Outcome: Assumed Exclusion Needs Verification',
        situation: 'Waiting until December relies on an unverified Saturday rule.',
        plainLanguageSituation: 'Waiting on an unverified Saturday rule is risky — confirm directly with the office.',
        terminal: true,
        pathQuality: 'needs_review',
        outcomeSummary:
          'Confirm Saturday working-day status in writing with the Assessment Wing before relying on a later date.',
        recommendedChecklistIds: ['chk-written-clarification'],
      },
    },
  },
  checklistTemplates: [
    {
      id: 'chk-service-proof',
      label: 'Note notice reference NNP/TAX/2026/904, service date (2026-11-10), and the listed holiday (2026-11-19).',
      plainLanguageLabel: 'Write down the notice number, service date (2026-11-10), and holiday (2026-11-19).',
      category: 'Evidence',
      alwaysInclude: true,
      evidenceRef: 'Clauses 1 & 2',
      ruleCitation: 'Model Bye-Laws v2026.2',
    },
    {
      id: 'chk-stale-check',
      label: 'Confirm with the Assessment Wing whether any 2026 circular replaced the stale 2024 sheet.',
      plainLanguageLabel: 'Ask the office for the current 2026 rule instead of relying on the old 2024 sheet.',
      category: 'Verification',
      alwaysInclude: true,
      evidenceRef: 'Clause 3',
      ruleCitation: 'Notice Clause 3',
    },
    {
      id: 'chk-early-filing',
      label: 'Submit written objection at the Assessment Counter before the 2026-11-24 buffer and collect a receipt.',
      plainLanguageLabel: 'Hand in your written objection early (by 2026-11-24) and get a stamped receipt.',
      category: 'Timeline',
      alwaysInclude: false,
      evidenceRef: 'Clause 2',
      ruleCitation: 'Model Bye-Laws v2026.2',
    },
    {
      id: 'chk-measurement-notes',
      label: 'Prepare non-sensitive property area/usage discrepancy notes (never enter real tax IDs or bank details in practice tools).',
      plainLanguageLabel: 'Write down any area/usage error notes in your own folder (keep real IDs private).',
      category: 'Documents',
      alwaysInclude: false,
      evidenceRef: 'Clause 1',
      ruleCitation: 'Notice Clause 1',
    },
    {
      id: 'chk-written-clarification',
      label: 'Obtain written confirmation from the Assessment Wing on whether second Saturdays are counted as working days.',
      plainLanguageLabel: 'Get written confirmation about Saturday closures before relying on extra days.',
      category: 'Verification',
      alwaysInclude: false,
      evidenceRef: 'Clause 2',
      ruleCitation: 'Notice Clause 2',
    },
  ],
};
