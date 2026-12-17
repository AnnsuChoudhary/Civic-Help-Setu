/**
 * Synthetic Scenario 1 (Level 1 · Foundation):
 * Fictional Municipal Stall Removal & Appeal Notice (#3579).
 */
export default {
  slug: 'municipal-stall-notice',
  issue: 3579,
  level: 'foundation',
  available: true,
  title: 'Municipal Market Stall Notice: Event Date & Appeal Window',
  summary:
    'Read a fictional municipal notice to spot who issued it, which date starts the clock, why unverified hearsay rules cannot set a deadline, and how branching choices affect your action checklist.',
  fictionalDisclaimer:
    'Riverbend Municipal Council, Officer R. Verma, Market Lane, and Stall Holder Meena are completely invented. No real notice or statute is adjudicated here.',
  notice: {
    issuer: 'Riverbend Municipal Council — Estate Section (Fictional)',
    title: 'Show-Cause & Footpath Clearance Notice',
    referenceNumber: 'RMC/EST/2026/041',
    issuedDate: '2026-11-02',
    serviceMode: 'Delivered by hand at Stall No. 11 on 2026-11-04',
    plainLanguageSummary:
      'A fictional town council asks Market Lane stalls 1 to 14 to respond within 15 calendar days of receipt, and mentions a 30-day written appeal route to the Commissioner.',
    clauses: [
      {
        id: 'c1',
        label: 'Clause 1 — Heading & Scope',
        text: 'Notice to occupiers of Market Lane stalls numbered 1 to 14. Issued by order of the Executive Officer, Riverbend Municipal Council.',
        plainLanguageText:
          'This notice is from the Municipal Council and names stalls numbered 1 to 14 on Market Lane.',
      },
      {
        id: 'c2',
        label: 'Clause 2 — Trigger Event & Response Window',
        text: 'Notice dated 2026-11-02 (handed over on 2026-11-04). Written reply showing vending certificate must reach the Estate Section within 15 calendar days from the date of receipt.',
        plainLanguageText:
          'Even though the paper was printed on 2026-11-02, the 15-day response window in this notice starts from the date it was received (2026-11-04).',
      },
      {
        id: 'c3',
        label: 'Clause 3 — Appeal Line',
        text: 'Any occupier aggrieved by an estate order may submit a written appeal to the Municipal Commissioner within 30 calendar days under the State Street Vendors Framework.',
        plainLanguageText:
          'If you disagree with an order, you can send a written appeal to the Municipal Commissioner within 30 days using the rule named on the notice.',
      },
    ],
  },
  rules: [
    {
      id: 'rmc-street-vending-verified',
      title: 'Street Vendors Act & Municipal Appeal Window (Verified Framework)',
      jurisdiction: 'India — Central Street Vendors Framework (rules & committees vary by State)',
      authority: 'Ministry of Housing and Urban Affairs / Street Vendors Act, 2014',
      citation: 'Section 20 (Redressal & Appeals) & Notice Clause 2–3',
      sourceVersion: 'Act No. 7 of 2014 (Framework v2026.1)',
      effectiveDate: '2014-05-01',
      lastVerifiedDate: '2026-12-10',
      verificationStatus: 'verified',
      sourceUrl: 'https://www.indiacode.nic.in/handle/123456789/2126',
      countingMode: 'calendar_days',
      defaultPeriodDays: 15,
      excludeStartDay: true,
      plainLanguageSummary:
        'Counts 15 calendar days starting the day after receipt (2026-11-04), while noting that State Town Vending Committee rules control real local timelines.',
      assumptions: [
        'Uses receipt date (2026-11-04) because Clause 2 specifies "from the date of receipt".',
        'Real municipal notice periods differ across States and Urban Local Bodies.',
      ],
      caveats: [
        'Verify with the Estate Section in writing whether weekends or local holidays extend the filing window.',
      ],
    },
    {
      id: 'rmc-ward-rumour-unverified',
      title: 'Market Association WhatsApp Note (45-Day Automatic Stay)',
      jurisdiction: 'Unverified Local Hearsay — No Official Jurisdiction',
      authority: 'Unattributed social message',
      citation: 'Unverified claim (no circular number)',
      sourceVersion: 'Unversioned',
      effectiveDate: '',
      lastVerifiedDate: '',
      verificationStatus: 'unverified',
      sourceUrl: '',
      countingMode: 'calendar_days',
      defaultPeriodDays: 45,
      excludeStartDay: true,
      plainLanguageSummary:
        'Claims everyone automatically gets 45 days without replying. This is unverified and must not be relied on.',
      assumptions: ['None verified — illustrative bad example.'],
      caveats: ['Do not rely on unverified circulars or word-of-mouth extensions.'],
    },
  ],
  interpretations: [
    {
      id: 'interp-trigger-date',
      prompt: 'Which date should Meena treat as the trigger event date for the 15-day written reply?',
      plainLanguagePrompt: 'Which date starts the 15-day countdown in this fictional notice?',
      clauseId: 'c2',
      hints: [
        'Read Clause 2 carefully: check whether it says "from date of notice" or "from date of receipt".',
        'Hand delivery happened on 2026-11-04, two days after the notice was printed.',
      ],
      options: [
        {
          id: 'receipt-date',
          text: '2026-11-04 (date of receipt), because Clause 2 explicitly starts counting from receipt, while noting 2026-11-02 as the print date.',
          plainLanguageText: '2026-11-04, the day Meena actually received the notice, because Clause 2 says "from the date of receipt".',
          isCareful: true,
          points: 20,
          outcomeTitle: 'Careful date identification',
          outcomeExplain:
            'Right. Clause 2 ties the 15-day reply to the date of receipt (2026-11-04). Recording both the print date (2026-11-02) and receipt proof prevents confusion.',
          plainLanguageOutcome:
            'Good catch. Always match the notice wording ("from receipt" vs "from notice date") and keep proof of when you received it.',
          evidenceRef: 'Clause 2: "within 15 calendar days from the date of receipt" (handed over 2026-11-04).',
          ruleCitation: 'Street Vendors Framework — Notice Clause 2',
        },
        {
          id: 'print-only',
          text: 'Assume every notice starts on the day a neighbour tells you about it.',
          plainLanguageText: 'Wait until a neighbour mentions it and count from that day.',
          isCareful: false,
          points: 5,
          outcomeTitle: 'Risky assumption',
          outcomeExplain:
            'Informal word-of-mouth dates are not recognised on a notice timeline. Counting must follow the verified rule and the written notice trigger.',
          plainLanguageOutcome:
            'Counting from when someone else told you can make you miss the real date.',
          evidenceRef: 'Clause 2 gives concrete dates (printed 2026-11-02, delivered 2026-11-04).',
          ruleCitation: 'Notice Clause 2',
        },
      ],
    },
    {
      id: 'interp-unverified-rule',
      prompt: 'A neighbouring vendor forwards an unverified message claiming a 45-day automatic stay. How should Meena handle it?',
      plainLanguagePrompt: 'Should Meena use the unverified 45-day message instead of the verified 15-day rule?',
      clauseId: 'c3',
      hints: [
        'Check whether the message names a jurisdiction, source version, effective date, or official circular.',
      ],
      options: [
        {
          id: 'reject-unverified',
          text: 'Flag the 45-day claim as unverified, calculate using the verified rule, and confirm any local change directly with the Estate Section.',
          plainLanguageText: 'Treat the 45-day message as unverified, stick to the verified rule, and ask the office directly.',
          isCareful: true,
          points: 20,
          outcomeTitle: 'Unverified rule flagged',
          outcomeExplain:
            'Right. Unverified messages without a source version or effective date can never replace a verified jurisdiction rule.',
          plainLanguageOutcome:
            'Well done. Never trust an unverified extension without checking the official office.',
          evidenceRef: 'Clause 2 & Clause 3 specify 15-day reply and 30-day appeal; the 45-day claim has no source.',
          ruleCitation: 'Section 20, Street Vendors Act, 2014 (Framework v2026.1)',
        },
        {
          id: 'use-unverified',
          text: 'Rely on the 45-day message because longer timelines are safer.',
          plainLanguageText: 'Use the 45-day message since it gives more time.',
          isCareful: false,
          points: 0,
          outcomeTitle: 'Relied on unverified rule',
          outcomeExplain:
            'Relying on an unverified timeline risks missing the actual 15-day reply window on the notice.',
          plainLanguageOutcome:
            'Assuming a longer deadline from an unverified message can lead to a missed deadline.',
          evidenceRef: 'Clause 2 sets a 15-day window unless officially modified.',
          ruleCitation: 'Unverified claim (no official source)',
        },
      ],
    },
  ],
  calculationChallenge: {
    prompt:
      'Select the verified rule ("Street Vendors Act & Municipal Appeal Window"), set event date to 2026-11-04, period to 15 calendar days, and calculate the action timeline.',
    plainLanguagePrompt:
      'Use the verified rule with event date 2026-11-04 and 15 calendar days to find the target date.',
    expectedRuleId: 'rmc-street-vending-verified',
    expectedEventDate: '2026-11-04',
    expectedPeriodDays: 15,
    expectedCountingMode: 'calendar_days',
    expectedExcludedGapDays: 0,
    expectedHolidays: [],
    expectedDueDate: '2026-11-19',
    hints: [
      'Choose the verified rule, not the unverified WhatsApp note.',
      'Excluding the start day (2026-11-04), 15 calendar days later is 2026-11-19.',
    ],
    explain:
      'Starting after 2026-11-04 and counting 15 calendar days gives 2026-11-19 (a Thursday). Aiming for the suggested 3-day buffer (2026-11-16) leaves room for acknowledgement receipts.',
    evidenceRef: 'Clause 2: 15 calendar days from receipt on 2026-11-04.',
    ruleCitation: 'Street Vendors Act, 2014 (Framework v2026.1, verified 2026-12-10)',
    points: 20,
  },
  branching: {
    startNodeId: 'node-verify-coverage',
    nodes: {
      'node-verify-coverage': {
        id: 'node-verify-coverage',
        title: 'Branch 1: Confirming Whether Stall No. 11 Is Covered',
        situation:
          'Meena checks Clause 1 ("stalls numbered 1 to 14"). Her handwritten receipt says "Lane B — Stall 11", and the Estate Clerk is away until tomorrow.',
        plainLanguageSituation:
          'The notice names stalls 1 to 14, and Meena has a receipt for Stall 11. What should she do first?',
        evidenceClauseId: 'c1',
        hints: [
          'Written confirmation or a stamped reply receipt protects a timeline better than verbal guesses.',
          'Preparing a reply before 2026-11-16 gives buffer before 2026-11-19.',
        ],
        choices: [
          {
            id: 'confirm-in-writing',
            label: 'Prepare a dated written reply referencing RMC/EST/2026/041 and ask the Estate Section for a stamped receipt before 2026-11-19.',
            plainLanguageLabel: 'Write a dated reply now and get a stamped office receipt before 2026-11-19.',
            nextNodeId: 'node-appeal-path',
            isCareful: true,
            points: 20,
            outcomeExplain:
              'Strong step. A dated written reply with a stamped acknowledgement establishes proof inside the 15-day window.',
            plainLanguageOutcome:
              'Great move. Getting a stamped receipt proves you replied on time.',
            evidenceRef: 'Clause 2: written reply must reach Estate Section within 15 days.',
            ruleCitation: 'Street Vendors Framework — Section 20 & Clause 2',
            addsChecklistIds: ['chk-stamped-receipt', 'chk-vending-proof'],
          },
          {
            id: 'wait-for-inspection',
            label: 'Do nothing until the Estate Section sends a second reminder.',
            plainLanguageLabel: 'Wait and do nothing unless another notice arrives.',
            nextNodeId: 'node-missed-window',
            isCareful: false,
            points: 0,
            outcomeExplain:
              'Offices are not required to send a second reminder before acting after the 15-day reply period expires.',
            plainLanguageOutcome:
              'Waiting for a second notice can cause you to miss the reply window.',
            evidenceRef: 'Clause 2 does not promise a second reminder.',
            ruleCitation: 'Notice Clause 2',
            addsChecklistIds: ['chk-late-request'],
          },
        ],
      },
      'node-appeal-path': {
        id: 'node-appeal-path',
        title: 'Branch 2: Preparing for a Possible Adverse Order',
        situation:
          'When Meena submits her reply on 2026-11-16, the clerk mentions the Executive Officer may still issue an adverse removal order later. Meena wants to know how to keep her appeal option ready.',
        plainLanguageSituation:
          'Meena replied on time, and now wants to be ready in case an adverse order is issued later.',
        evidenceClauseId: 'c3',
        hints: [
          'Read Clause 3: appeals go to the Municipal Commissioner within 30 calendar days under the named framework.',
        ],
        choices: [
          {
            id: 'prepare-appeal-notes',
            label: 'Log the stamped reply date, note the 30-day appeal route to the Municipal Commissioner, and verify local Town Vending Committee rules.',
            plainLanguageLabel: 'Keep the stamped receipt and prepare notes for the 30-day Commissioner appeal route.',
            nextNodeId: 'terminal-timely-plan',
            isCareful: true,
            points: 20,
            outcomeExplain:
              'Complete preparation. Tracking both the immediate reply window and the separate 30-day appeal route keeps every milestone clear.',
            plainLanguageOutcome:
              'Excellent. You documented proof and verified the next appeal route without guessing.',
            evidenceRef: 'Clause 3: written appeal to Municipal Commissioner within 30 calendar days.',
            ruleCitation: 'Section 20, Street Vendors Act, 2014 (Framework v2026.1)',
            addsChecklistIds: ['chk-appeal-note'],
          },
          {
            id: 'assume-appeal-stays',
            label: 'Assume writing a reply automatically pauses any future order for 6 months.',
            plainLanguageLabel: 'Assume replying stops everything for 6 months automatically.',
            nextNodeId: 'terminal-review-needed',
            isCareful: false,
            points: 5,
            outcomeExplain:
              'Submitting a reply does not automatically grant a 6-month stay. Check any subsequent order for its own effective date and appeal line.',
            plainLanguageOutcome:
              'Do not assume an automatic 6-month pause; always read any new order you receive.',
            evidenceRef: 'Clause 3 mentions a 30-day appeal route, not an automatic 6-month stay.',
            ruleCitation: 'Notice Clause 3',
            addsChecklistIds: ['chk-legal-aid'],
          },
        ],
      },
      'node-missed-window': {
        id: 'node-missed-window',
        title: 'Branch 2: Recovering After Waiting Too Long',
        situation:
          '2026-11-19 has passed without a written reply. Meena wants to know the safest next step without guessing her legal rights.',
        plainLanguageSituation:
          'The 15-day window has passed. What is the safest next move?',
        evidenceClauseId: 'c3',
        hints: [
          'Do not forge dates or rely on unverified rumours; consult the Estate Section and District Legal Services Authority (DLSA).',
        ],
        choices: [
          {
            id: 'seek-dlSA-and-file',
            label: 'Submit a factual written representation explaining the delay, request a copy of any order passed, and ask District Legal Services Authority (NALSA) for guidance.',
            plainLanguageLabel: 'Ask the office for any order copy, file a truthful late note, and contact free legal aid (DLSA).',
            nextNodeId: 'terminal-recovery-plan',
            isCareful: true,
            points: 10,
            outcomeExplain:
              'Constructive recovery. Asking for the order copy and seeking free legal aid avoids making unverified assumptions.',
            plainLanguageOutcome:
              'Good recovery step. Get the official order copy and talk to legal aid instead of guessing.',
            evidenceRef: 'Clause 3 names the Commissioner appeal line.',
            ruleCitation: 'NALSA / Street Vendors Framework Section 20',
            addsChecklistIds: ['chk-legal-aid'],
          },
          {
            id: 'backdate-letter',
            label: 'Write an earlier date on the reply letter so it looks like it was prepared before 2026-11-19.',
            plainLanguageLabel: 'Put an older date on your letter so it looks on time.',
            nextNodeId: 'terminal-review-needed',
            isCareful: false,
            points: 0,
            outcomeExplain:
              'Never alter or backdate documents. Inward registry stamps record actual submission dates, and false dates harm credibility.',
            plainLanguageOutcome:
              'Never put a false date on a notice reply. Office stamps show the real date you submitted it.',
            evidenceRef: 'Clause 2 requires truthful written submission to the Estate Section.',
            ruleCitation: 'Notice Clause 2',
            addsChecklistIds: ['chk-legal-aid'],
          },
        ],
      },
      'terminal-timely-plan': {
        id: 'terminal-timely-plan',
        title: 'Outcome: Timely, Evidence-Backed Action Timeline Built',
        situation: 'Meena identified the receipt trigger, rejected unverified hearsay, and built a verifiable response plan.',
        plainLanguageSituation: 'Timeline ready: Meena replied inside the 15-day window with written proof.',
        terminal: true,
        pathQuality: 'careful',
        outcomeSummary:
          'You verified the jurisdiction rule, calculated 2026-11-19 from receipt date 2026-11-04, and documented written proof before the deadline.',
        recommendedChecklistIds: ['chk-stamped-receipt', 'chk-vending-proof', 'chk-appeal-note'],
      },
      'terminal-review-needed': {
        id: 'terminal-review-needed',
        title: 'Outcome: Reply Prepared, Appeal Assumptions Need Review',
        situation: 'Meena replied in time, but assumed an unverified 6-month stay.',
        plainLanguageSituation: 'Meena replied on time, though the assumed 6-month pause should be checked with legal aid.',
        terminal: true,
        pathQuality: 'needs_review',
        outcomeSummary:
          'Your initial timeline calculation was careful, but never assume an automatic stay without checking the State rule or legal aid.',
        recommendedChecklistIds: ['chk-stamped-receipt', 'chk-legal-aid'],
      },
      'terminal-recovery-plan': {
        id: 'terminal-recovery-plan',
        title: 'Outcome: Late-Stage Recovery Checklist Prepared',
        situation: 'The initial 15-day window passed, so the checklist shifts to obtaining order copies and legal aid.',
        plainLanguageSituation: 'Because the 15-day window passed, the focus is now getting order copies and free legal aid.',
        terminal: true,
        pathQuality: 'needs_review',
        outcomeSummary:
          'Waiting caused the initial window to pass, but requesting written records and contacting DLSA keeps the recovery grounded in facts.',
        recommendedChecklistIds: ['chk-late-request', 'chk-legal-aid'],
      },
    },
  },
  checklistTemplates: [
    {
      id: 'chk-notice-copy',
      label: 'Keep a clear copy of synthetic Notice RMC/EST/2026/041 showing print date (2026-11-02) and receipt date (2026-11-04).',
      plainLanguageLabel: 'Save a copy of the notice and write down the date you received it.',
      category: 'Evidence',
      alwaysInclude: true,
      evidenceRef: 'Clause 2',
      ruleCitation: 'Notice Clause 2',
    },
    {
      id: 'chk-verify-local-holidays',
      label: 'Check the municipal office holiday list for November 2026 before relying on the last day (2026-11-19).',
      plainLanguageLabel: 'Check local office holidays before waiting until the final day.',
      category: 'Timeline',
      alwaysInclude: true,
      evidenceRef: 'Clause 2',
      ruleCitation: 'Street Vendors Framework v2026.1',
    },
    {
      id: 'chk-stamped-receipt',
      label: 'Collect a dated and stamped acknowledgement slip when submitting the written reply at Estate Section.',
      plainLanguageLabel: 'Get a dated stamp on your copy when you hand in your reply.',
      category: 'Proof',
      alwaysInclude: false,
      evidenceRef: 'Clause 2',
      ruleCitation: 'Notice Clause 2',
    },
    {
      id: 'chk-vending-proof',
      label: 'Prepare non-sensitive synthetic reference notes (stall allocation serial number, prior fee receipts) — never upload real IDs here.',
      plainLanguageLabel: 'List your stall number and fee receipts in your own folder (never enter real IDs here).',
      category: 'Documents',
      alwaysInclude: false,
      evidenceRef: 'Clause 1 & 2',
      ruleCitation: 'Street Vendors Act Section 20',
    },
    {
      id: 'chk-appeal-note',
      label: 'Record the 30-day appeal contact (Municipal Commissioner) in case a formal adverse order is issued.',
      plainLanguageLabel: 'Keep the 30-day Commissioner appeal contact ready in case you receive an adverse order.',
      category: 'Escalation',
      alwaysInclude: false,
      evidenceRef: 'Clause 3',
      ruleCitation: 'Street Vendors Act Section 20',
    },
    {
      id: 'chk-late-request',
      label: 'Draft a factual explanation noting why the reply is late and request written confirmation of current status.',
      plainLanguageLabel: 'Write a short, truthful note explaining why the reply is late.',
      category: 'Recovery',
      alwaysInclude: false,
      evidenceRef: 'Clause 2',
      ruleCitation: 'Notice Clause 2',
    },
    {
      id: 'chk-legal-aid',
      label: 'Contact District Legal Services Authority (NALSA) if unsure whether an order is appealable.',
      plainLanguageLabel: 'Ask free legal aid (DLSA) if you are unsure about appeal options.',
      category: 'Support',
      alwaysInclude: false,
      evidenceRef: 'Clause 3',
      ruleCitation: 'https://nalsa.gov.in/',
    },
  ],
};
