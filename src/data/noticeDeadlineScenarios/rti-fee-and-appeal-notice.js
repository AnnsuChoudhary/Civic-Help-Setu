/**
 * Synthetic Scenario 2 (Level 2 · Intermediate):
 * Fictional RTI Further-Fee Intimation & Appeal Timeline (#3579).
 */
export default {
  slug: 'rti-fee-and-appeal-notice',
  issue: 3579,
  level: 'intermediate',
  available: true,
  title: 'RTI Further Fee & First Appeal Timeline Challenge',
  summary:
    'Calculate an RTI reply timeline where intervening days between a further-fee notice and payment are excluded, then choose a careful branching path when a reply is delayed.',
  fictionalDisclaimer:
    'Suryapur District Office, PIO K. Nair, and applicant Arjun are invented. This is an educational exercise and not legal advice.',
  notice: {
    issuer: 'Office of the Public Information Officer, Suryapur District (Fictional)',
    title: 'Further Fee Intimation under Section 7(3)',
    referenceNumber: 'SP/PIO/2026/118',
    issuedDate: '2026-10-12',
    serviceMode: 'RTI application received by PIO on 2026-10-01; fee paid on 2026-10-18',
    plainLanguageSummary:
      'Arjun filed a fictional RTI on 2026-10-01. On 2026-10-12 the PIO sent a copying-fee notice, and Arjun paid the fee 6 days later on 2026-10-18.',
    clauses: [
      {
        id: 'c1',
        label: 'Clause 1 — Application Receipt',
        text: 'Your RTI application was received by the Public Information Officer on 2026-10-01. Under Section 7(1), the standard period is 30 days from receipt unless life or liberty is involved.',
        plainLanguageText:
          'The 30-day clock started after the PIO received the RTI application on 2026-10-01.',
      },
      {
        id: 'c2',
        label: 'Clause 2 — Further Fee Intimation & Excluded Gap',
        text: 'Intimation for further copying fee of Rs. 24 was dispatched on 2026-10-12 and fee payment was recorded on 2026-10-18 (6 intervening days excluded under Section 7(3)(a)).',
        plainLanguageText:
          'Under RTI Section 7(3)(a), the 6 days between the fee notice (2026-10-12) and fee payment (2026-10-18) do not count toward the 30-day limit.',
      },
      {
        id: 'c3',
        label: 'Clause 3 — First Appellate Authority',
        text: 'If no decision is received or you are aggrieved, a first appeal may be preferred to the First Appellate Authority within 30 days under Section 19(1).',
        plainLanguageText:
          'If no reply arrives by the due date, you can file a First Appeal within 30 days under Section 19(1).',
      },
    ],
  },
  rules: [
    {
      id: 'rti-central-sec7-verified',
      title: 'RTI Act 2005 — 30-Day Reply with Section 7(3)(a) Excluded Gap',
      jurisdiction: 'Union of India — Central Right to Information Act, 2005',
      authority: 'Central Information Commission / Parliament of India',
      citation: 'Section 7(1), Section 7(3)(a) & Section 19(1), RTI Act, 2005',
      sourceVersion: 'Act No. 22 of 2005 (v2026.1)',
      effectiveDate: '2005-10-12',
      lastVerifiedDate: '2026-12-10',
      verificationStatus: 'verified',
      sourceUrl: 'https://cic.gov.in/sites/default/files/RTI-Act_English.pdf',
      countingMode: 'calendar_days',
      defaultPeriodDays: 30,
      excludeStartDay: true,
      plainLanguageSummary:
        '30 calendar days from PIO receipt, plus any intervening days between dispatch of a further-fee intimation and payment of the fee.',
      assumptions: [
        'Application does not involve life or liberty (which carries a 48-hour period).',
        'Intervening days between intimation (2026-10-12) and payment (2026-10-18) are 6 days.',
      ],
      caveats: [
        'Section 6(3) transfers or Section 11 third-party notices can add separate statutory time.',
        'State RTI rules govern State public authorities for fee amounts and forms.',
      ],
    },
  ],
  interpretations: [
    {
      id: 'rti-interp-gap',
      prompt: 'How do the 6 days between the further-fee intimation (2026-10-12) and payment (2026-10-18) affect the PIO reply timeline?',
      plainLanguagePrompt: 'What happens to the 30-day countdown during the 6 days Arjun took to pay the extra copying fee?',
      clauseId: 'c2',
      hints: [
        'Read Section 7(3)(a) noted in Clause 2: the period intervening between dispatch of intimation and payment is excluded.',
      ],
      options: [
        {
          id: 'exclude-6-days',
          text: 'Those 6 intervening days are excluded from the 30-day count, shifting the calculated reply date forward by 6 calendar days.',
          plainLanguageText: 'Those 6 days pause the clock, so the PIO reply date moves forward by 6 days.',
          isCareful: true,
          points: 20,
          outcomeTitle: 'Excluded period recognised',
          outcomeExplain:
            'Right. Under Section 7(3)(a), the intervening period between fee intimation dispatch and payment is excluded from the 30-day calculation.',
          plainLanguageOutcome:
            'Correct! Because the 6 days do not count toward the 30 days, you add them as excluded pause days.',
          evidenceRef: 'Clause 2: "6 intervening days excluded under Section 7(3)(a)".',
          ruleCitation: 'Section 7(3)(a), RTI Act, 2005 (v2026.1)',
        },
        {
          id: 'ignore-gap',
          text: 'Ignore the fee intimation and insist the PIO must still reply in 30 flat days.',
          plainLanguageText: 'Ignore the 6 days and count only 30 flat days.',
          isCareful: false,
          points: 0,
          outcomeTitle: 'Ignored statutory exclusion',
          outcomeExplain:
            'Filing a First Appeal prematurely before the excluded gap finishes can result in the appeal being treated as premature.',
          plainLanguageOutcome:
            'If you ignore the 6 paused days, your First Appeal might be filed too early.',
          evidenceRef: 'Clause 2 explicitly records 6 excluded days under Section 7(3)(a).',
          ruleCitation: 'Section 7(3)(a), RTI Act, 2005',
        },
      ],
    },
    {
      id: 'rti-interp-trigger',
      prompt: 'Which start date should Arjun enter into the calculator for the Section 7(1) 30-day window?',
      plainLanguagePrompt: 'Which start date begins the 30-day RTI reply period?',
      clauseId: 'c1',
      hints: ['Clause 1 states when the PIO received the RTI application.'],
      options: [
        {
          id: 'pio-receipt',
          text: '2026-10-01 (date the RTI application was received by the PIO).',
          plainLanguageText: '2026-10-01, the date the PIO received the application.',
          isCareful: true,
          points: 20,
          outcomeTitle: 'Correct RTI baseline',
          outcomeExplain:
            'Right. Section 7(1) runs from receipt of the request by the Public Information Officer (2026-10-01).',
          plainLanguageOutcome:
            'Right! The RTI reply period starts from the date the PIO received the request.',
          evidenceRef: 'Clause 1: "received by the Public Information Officer on 2026-10-01".',
          ruleCitation: 'Section 7(1), RTI Act, 2005',
        },
        {
          id: 'fee-paid-date',
          text: '2026-10-18 (start a brand-new 30 days from when the copying fee was paid).',
          plainLanguageText: '2026-10-18, restarting the whole 30 days after paying the fee.',
          isCareful: false,
          points: 5,
          outcomeTitle: 'Misread pause vs reset',
          outcomeExplain:
            'Section 7(3)(a) pauses/excludes the intervening period; it does not reset the entire 30-day clock from zero.',
          plainLanguageOutcome:
            'Paying the fee resumes the paused clock — it does not restart all 30 days from zero.',
          evidenceRef: 'Clause 1 & Clause 2.',
          ruleCitation: 'Section 7(1) & 7(3)(a), RTI Act, 2005',
        },
      ],
    },
  ],
  calculationChallenge: {
    prompt:
      'Select the verified RTI rule, enter Event Date 2026-10-01, Period 30 calendar days, and Excluded Pause Days = 6.',
    plainLanguagePrompt:
      'Use the verified RTI rule with Event Date 2026-10-01, 30 calendar days, and 6 excluded gap days.',
    expectedRuleId: 'rti-central-sec7-verified',
    expectedEventDate: '2026-10-01',
    expectedPeriodDays: 30,
    expectedCountingMode: 'calendar_days',
    expectedExcludedGapDays: 6,
    expectedHolidays: [],
    expectedDueDate: '2026-11-06',
    hints: [
      '30 calendar days after 2026-10-01 is 2026-10-31.',
      'Adding the 6 excluded gap days moves the calculated reply date to 2026-11-06.',
    ],
    explain:
      '2026-10-01 + 30 calendar days + 6 excluded gap days = 2026-11-06. Note that if 2026-11-06 were a Sunday or holiday, the next open day would be shown beside it.',
    evidenceRef: 'Clause 1 (2026-10-01 receipt) + Clause 2 (6 excluded days).',
    ruleCitation: 'Section 7(1) & 7(3)(a), RTI Act, 2005 (v2026.1)',
    points: 20,
  },
  branching: {
    startNodeId: 'node-check-reply',
    nodes: {
      'node-check-reply': {
        id: 'node-check-reply',
        title: 'Branch 1: 2026-11-06 Arrives With No Reply',
        situation:
          'It is 2026-11-07. No information has arrived after paying the Rs. 24 fee. Arjun wants to file a First Appeal.',
        plainLanguageSituation:
          '2026-11-06 has passed and no reply arrived. What should Arjun check before filing a First Appeal?',
        evidenceClauseId: 'c3',
        hints: [
          'Check whether any Section 11 third-party notice or Section 6(3) transfer happened before assuming deemed refusal.',
        ],
        choices: [
          {
            id: 'verify-and-appeal',
            label: 'Check dispatch/postal status, attach the fee receipt & timeline log, and file a Section 19(1) First Appeal within 30 days of 2026-11-06.',
            plainLanguageLabel: 'Check postal status, attach your fee receipt, and file a First Appeal within 30 days.',
            nextNodeId: 'node-appeal-timing',
            isCareful: true,
            points: 20,
            outcomeExplain:
              'Accurate escalation. Including both the initial receipt (2026-10-01) and the fee payment receipt (2026-10-18) makes the timeline verifiable.',
            plainLanguageOutcome:
              'Smart! Showing both dates proves the excluded gap ended and the reply period expired.',
            evidenceRef: 'Clause 3: First Appeal within 30 days under Section 19(1).',
            ruleCitation: 'Section 19(1), RTI Act, 2005',
            addsChecklistIds: ['chk-rti-fee-receipt', 'chk-faa-draft'],
          },
          {
            id: 'skip-to-cic',
            label: 'Skip the First Appellate Authority and file a Second Appeal directly to the Information Commission.',
            plainLanguageLabel: 'Skip the First Appeal and go straight to a Second Appeal.',
            nextNodeId: 'terminal-premature-second',
            isCareful: false,
            points: 0,
            outcomeExplain:
              'Ordinarily a Section 19(1) First Appeal precedes a Section 19(3) Second Appeal; skipping can lead to remand or rejection.',
            plainLanguageOutcome:
              'Usually you need to try the First Appeal before filing a Second Appeal.',
            evidenceRef: 'Clause 3 directs appeals first to the First Appellate Authority.',
            ruleCitation: 'Section 19(1) & 19(3), RTI Act, 2005',
            addsChecklistIds: ['chk-faa-draft'],
          },
        ],
      },
      'node-appeal-timing': {
        id: 'node-appeal-timing',
        title: 'Branch 2: Delayed Decision & Condonation Check',
        situation:
          'Suppose Arjun was hospitalised and could only prepare the First Appeal 38 days after 2026-11-06. What does Section 19(1) allow?',
        plainLanguageSituation:
          'If Arjun files a First Appeal after 30 days due to illness, what should he include?',
        evidenceClauseId: 'c3',
        hints: ['Read the Section 19(1) proviso: a late appeal may be admitted if sufficient cause is shown.'],
        choices: [
          {
            id: 'include-sufficient-cause',
            label: 'Submit the First Appeal with a brief factual request for condonation explaining the sufficient cause (without oversharing sensitive medical records).',
            plainLanguageLabel: 'Explain the honest reason for the delay and ask to admit the late appeal.',
            nextNodeId: 'terminal-rti-complete',
            isCareful: true,
            points: 20,
            outcomeExplain:
              'Right. Under Section 19(1) proviso, the First Appellate Authority may admit an appeal after 30 days if satisfied there was sufficient cause.',
            plainLanguageOutcome:
              'Good choice. Explaining sufficient cause truthfully lets the authority consider a late appeal.',
            evidenceRef: 'Clause 3 & Section 19(1) sufficient-cause proviso.',
            ruleCitation: 'Section 19(1) Proviso, RTI Act, 2005',
            addsChecklistIds: ['chk-sufficient-cause'],
          },
          {
            id: 'give-up-appeal',
            label: 'Assume a late First Appeal is permanently barred and abandon the request without asking.',
            plainLanguageLabel: 'Give up completely because 30 days have passed.',
            nextNodeId: 'terminal-premature-second',
            isCareful: false,
            points: 0,
            outcomeExplain:
              'Section 19(1) expressly includes a sufficient-cause proviso; you may still submit a factual condonation request or file a fresh RTI request.',
            plainLanguageOutcome:
              'Do not assume you are permanently barred; the law allows explaining sufficient cause for a delay.',
            evidenceRef: 'Clause 3 & Section 19(1) proviso.',
            ruleCitation: 'Section 19(1) Proviso, RTI Act, 2005',
            addsChecklistIds: ['chk-sufficient-cause'],
          },
        ],
      },
      'terminal-rti-complete': {
        id: 'terminal-rti-complete',
        title: 'Outcome: Verified RTI Timeline & Appeal Packet Ready',
        situation: 'Arjun accurately computed the Section 7(3)(a) pause and prepared an evidence-backed First Appeal.',
        plainLanguageSituation: 'Timeline ready: excluded fee days were counted properly and First Appeal steps are clear.',
        terminal: true,
        pathQuality: 'careful',
        outcomeSummary:
          'You accounted for the 6 excluded fee days (2026-11-06) and followed the verified Section 19(1) appeal pathway.',
        recommendedChecklistIds: ['chk-rti-fee-receipt', 'chk-faa-draft', 'chk-sufficient-cause'],
      },
      'terminal-premature-second': {
        id: 'terminal-premature-second',
        title: 'Outcome: Escalation Order Needs Adjustment',
        situation: 'Skipping the First Appellate Authority conflicts with the standard Section 19(1) to Section 19(3) order.',
        plainLanguageSituation: 'Skipping the First Appeal can delay your request. Start with the First Appellate Authority.',
        terminal: true,
        pathQuality: 'needs_review',
        outcomeSummary:
          'Your timeline math was helpful, but follow the First Appeal step under Section 19(1) before approaching the Information Commission.',
        recommendedChecklistIds: ['chk-faa-draft'],
      },
    },
  },
  checklistTemplates: [
    {
      id: 'chk-rti-ack',
      label: 'Retain the dated RTI application acknowledgement showing receipt on 2026-10-01.',
      plainLanguageLabel: 'Keep the dated RTI receipt from 2026-10-01.',
      category: 'Evidence',
      alwaysInclude: true,
      evidenceRef: 'Clause 1',
      ruleCitation: 'Section 7(1), RTI Act, 2005',
    },
    {
      id: 'chk-rti-fee-receipt',
      label: 'Keep the further-fee intimation (2026-10-12) and Rs. 24 payment receipt (2026-10-18) together to prove the 6-day gap.',
      plainLanguageLabel: 'Keep the fee notice and payment receipt together to show the 6 paused days.',
      category: 'Timeline',
      alwaysInclude: true,
      evidenceRef: 'Clause 2',
      ruleCitation: 'Section 7(3)(a), RTI Act, 2005',
    },
    {
      id: 'chk-faa-draft',
      label: 'Note the First Appellate Authority address from Clause 3 and attach copies of the application and fee receipt.',
      plainLanguageLabel: 'Copy the First Appeal address and attach your application and fee receipt.',
      category: 'Escalation',
      alwaysInclude: true,
      evidenceRef: 'Clause 3',
      ruleCitation: 'Section 19(1), RTI Act, 2005',
    },
    {
      id: 'chk-sufficient-cause',
      label: 'If filing after 30 days from 2026-11-06, include a concise, factual condonation note showing sufficient cause.',
      plainLanguageLabel: 'If filing late, add a short honest note explaining why it was delayed.',
      category: 'Escalation',
      alwaysInclude: false,
      evidenceRef: 'Clause 3',
      ruleCitation: 'Section 19(1) Proviso, RTI Act, 2005',
    },
  ],
};
