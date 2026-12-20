export const gramSabhaQuorumAdjournmentScenario = {
  schemaVersion: '1.0.0',
  id: 'gram-sabha-quorum-adjournment',
  slug: 'gram-sabha-quorum-adjournment',
  synthetic: true,
  level: {
    id: 'level-2-quorum',
    levelNumber: 2,
    tier: 'Intermediate',
    label: 'Level 2: Quorum & Adjournment',
    plainLabel: 'Level 2: Attendance Rules',
    estimatedMinutes: 6,
    difficultyNote: 'Trace how a quorum failure adjourned the first sitting and shifted valid decisions to the adjourned sitting.',
  },
  fictionalBody: 'Kaveri Gram Panchayat — Gram Sabha (Fictional)',
  meetingTitle: 'Quarterly Gram Sabha Works & Streetlight Review',
  jurisdiction: 'State Panchayati Raj Model Standing Orders (Fictional Practice)',
  scenarioDate: '2026-07-18',
  syntheticCaseRef: 'DEMO-MIN-204',
  title: 'Quorum Adjournment & Solar Streetlight Sitting',
  plainTitle: 'Missing Quorum & Second-Day Village Meeting',
  subtitle:
    'Spot why the first sitting lacked quorum, which decisions validly passed at the adjourned sitting, and what remains pending.',
  plainSubtitle:
    'See why Day 1 had to stop for low attendance, what passed on Day 2, and what is still waiting.',
  briefing:
    'A rumor says all three items failed because Day 1 lacked quorum. Examine both attendance sheets (ATT-04A and ATT-04B), the adjourned resolution register, and the ATR to reconstruct the true record.',
  plainBriefing:
    'Some people think nothing passed because Day 1 had too few attendees. Check both attendance sheets, the signed decisions, and the follow-up report to find the truth.',
  officialSources: [
    {
      id: 'src-l2-gram-sabha-pack',
      title: 'Kaveri Gram Sabha Sitting & Adjournment Register (Synthetic)',
      publisher: 'Kaveri Panchayat Secretary Desk (Fictional)',
      jurisdiction: 'Kaveri Block (Fictional)',
      sourceVersion: 'v1.0-synthetic',
      effectiveDate: '2026-07-18',
      lastVerifiedOn: '2026-07-19',
      verified: false,
      url: null,
      verificationNote: 'Fictional training record; state-specific Gram Sabha quorum rules vary by Panchayati Raj Act.',
      staleNote: 'Unverified synthetic record created for practice.',
    },
    {
      id: 'src-l2-panchayat-portal',
      title: 'Ministry of Panchayati Raj — eGramSwaraj Public Meeting Record Overview',
      publisher: 'Ministry of Panchayati Raj (Reference Portal)',
      jurisdiction: 'India (Central Reference)',
      sourceVersion: '2025.1 (Archived Snapshot)',
      effectiveDate: '2025-01-15',
      lastVerifiedOn: '2025-08-10',
      verified: true,
      url: 'https://egramswaraj.gov.in/',
      verificationNote: 'Verified reference portal URL, but last verification date is older than 180 days so current state circulars should be re-checked.',
      staleNote: 'Last verified more than 180 days ago; check latest state Gram Sabha quorum notification.',
    },
  ],
  records: [
    {
      id: 'rec-l2-agenda',
      recordType: 'agenda',
      recordCode: 'GS-AG-04',
      title: 'Gram Sabha Notice & Agenda (GS-AG-04)',
      plainTitle: 'Village Meeting Plan (GS-AG-04)',
      issuedDate: '2026-07-04',
      authorityRole: 'Panchayat Secretary (Fictional)',
      sourceRefId: 'src-l2-gram-sabha-pack',
      summary:
        'Listed 3 proposals: (A) 6 solar streetlights at market junctions, (B) School Lane culvert widening, and (C) Community seed-bank shed.',
      plainSummary:
        'Listed 3 proposals: 6 solar streetlights, widening the School Lane culvert, and building a seed-bank shed.',
      excerptLines: [
        'Proposal A: Install 6 solar LED streetlights at high-footfall junctions.',
        'Proposal B: Widen School Lane culvert for monsoon runoff.',
        'Proposal C: Construct new community seed-bank shed near Panchayat Bhavan.',
      ],
    },
    {
      id: 'rec-l2-attendance-1',
      recordType: 'attendance',
      recordCode: 'ATT-04A',
      title: 'First Sitting Attendance Sheet (ATT-04A)',
      plainTitle: 'Day 1 Attendance Sheet (ATT-04A)',
      issuedDate: '2026-07-11',
      authorityRole: 'Sarpanch & Panchayat Secretary (Fictional)',
      sourceRefId: 'src-l2-gram-sabha-pack',
      summary:
        'Only 38 of 320 registered voters attended (required quorum: 64). No binding vote could take place; sitting was adjourned to 18 July with notice.',
      plainSummary:
        'Only 38 voters came on Day 1 (64 were needed). So no votes could happen, and the meeting moved to 18 July.',
      excerptLines: [
        'Registered Voters: 320 | Required Quorum: 64 | Present: 38.',
        'Procedural Ruling: Adjourned for want of quorum to 2026-07-18 at 10:30 AM.',
      ],
    },
    {
      id: 'rec-l2-attendance-2',
      recordType: 'attendance',
      recordCode: 'ATT-04B',
      title: 'Adjourned Sitting Attendance Sheet (ATT-04B)',
      plainTitle: 'Day 2 Re-Scheduled Attendance Sheet (ATT-04B)',
      issuedDate: '2026-07-18',
      authorityRole: 'Sarpanch & Panchayat Secretary (Fictional)',
      sourceRefId: 'src-l2-gram-sabha-pack',
      summary:
        '52 voters attended the duly notified adjourned sitting. Under the fictional standing rule for adjourned sittings (50+ voters present with prior notice), quorum was recorded as valid.',
      plainSummary:
        '52 voters came on Day 2. Under the adjourned-meeting rule (50+ needed after notice), the meeting was valid to vote.',
      excerptLines: [
        'Adjourned Sitting (Prior Notice Verified): Present = 52.',
        'Standing Rule Note: Adjourned sitting quorum threshold (50) MET.',
      ],
    },
    {
      id: 'rec-l2-resolution',
      recordType: 'resolution',
      recordCode: 'GS-RES-04',
      title: 'Adjourned Sitting Resolution Register (GS-RES-04)',
      plainTitle: 'Day 2 Signed Decisions Book (GS-RES-04)',
      issuedDate: '2026-07-18',
      authorityRole: 'Gram Sabha Chair & Secretary (Fictional)',
      sourceRefId: 'src-l2-gram-sabha-pack',
      summary:
        'Proposal A (6 solar streetlights) approved under untied ward grant. Proposal B (School Lane culvert) deferred pending Block Engineer safety drawing. Proposal C (seed-bank shed) dropped / not adopted because a duplicate state block facility was already sanctioned.',
      plainSummary:
        'Approved the 6 solar streetlights. Delayed the School Lane culvert until the Block Engineer sends a safety drawing. Dropped the seed-bank shed because another block shed was already planned.',
      excerptLines: [
        'GS-RES-04/1 (Approved): 6 solar streetlights sanctioned under untied grant.',
        'GS-RES-04/2 (Deferred): Culvert widening awaiting Block Engineer structural drawing.',
        'GS-RES-04/3 (Not Adopted): Seed-bank shed dropped due to existing duplicate sanction.',
      ],
    },
    {
      id: 'rec-l2-atr',
      recordType: 'action_taken',
      recordCode: 'GS-ATR-04',
      title: 'Action-Taken Report — August Update (GS-ATR-04)',
      plainTitle: 'August Follow-Up Report (GS-ATR-04)',
      issuedDate: '2026-08-20',
      authorityRole: 'Block Panchayat Works Desk (Fictional)',
      sourceRefId: 'src-l2-gram-sabha-pack',
      summary:
        '4 of 6 solar lights installed; remaining 2 poles awaiting electricity utility clearance. Block Engineer drawing for culvert still pending. Seed-bank shed marked closed (not adopted).',
      plainSummary:
        '4 of 6 solar lights are up (2 waiting on pole permission). The culvert is still waiting on the engineer drawing. Seed-bank shed stays closed.',
      excerptLines: [
        'Proposal A: 4 lights installed; 2 awaiting pole clearance (decision valid).',
        'Proposal B: Block Engineer drawing reminder issued 2026-08-12; still pending.',
        'Proposal C: Closed as Not Adopted per GS-RES-04/3.',
      ],
    },
  ],
  reconstructionItems: [
    {
      id: 'item-solar-lights',
      prompt: 'Installation of 6 solar LED streetlights at junctions',
      plainPrompt: 'Putting up 6 solar streetlights at village junctions',
      correctStatus: 'decided',
      supportingRecordIds: ['rec-l2-attendance-2', 'rec-l2-resolution', 'rec-l2-atr'],
      explanation:
        'Even though Day 1 adjourned for low quorum (ATT-04A), Day 2 met the adjourned quorum rule (ATT-04B), passed GS-RES-04/1, and GS-ATR-04 shows 4 lights already installed.',
      plainExplanation:
        'Day 1 stopped, but Day 2 had valid attendance (ATT-04B), signed the approval (GS-RES-04/1), and already put up 4 lights (GS-ATR-04).',
      wrongStatusFeedback: {
        pending:
          'Having 2 lights await pole clearance in implementation does not undo the resolution itself — GS-RES-04/1 formally decided and sanctioned the project.',
        not_adopted:
          'Day 1’s quorum failure only adjourned the meeting; Day 2 (ATT-04B) validly adopted the streetlights in GS-RES-04/1.',
      },
    },
    {
      id: 'item-culvert-widening',
      prompt: 'School Lane culvert widening work',
      plainPrompt: 'Widening the School Lane drain culvert',
      correctStatus: 'pending',
      supportingRecordIds: ['rec-l2-resolution', 'rec-l2-atr'],
      explanation:
        'GS-RES-04/2 deferred the culvert until the Block Engineer submits a structural drawing, and GS-ATR-04 confirms that drawing is still pending.',
      plainExplanation:
        'The Day 2 decision book delayed this for an engineer safety drawing (GS-RES-04/2), and the August report says it is still waiting (GS-ATR-04).',
      wrongStatusFeedback: {
        decided:
          'The Gram Sabha did not approve construction yet; GS-RES-04/2 deferred it pending a safety drawing.',
        not_adopted:
          'Unlike the seed-bank shed, the culvert was deferred for technical drawings rather than dropped.',
      },
    },
    {
      id: 'item-seed-shed',
      prompt: 'New community seed-bank shed near Panchayat Bhavan',
      plainPrompt: 'Building a new seed-bank shed near the Panchayat office',
      correctStatus: 'not_adopted',
      supportingRecordIds: ['rec-l2-resolution', 'rec-l2-atr'],
      explanation:
        'GS-RES-04/3 explicitly dropped the proposal due to duplication with an existing block facility, and GS-ATR-04 marks it closed.',
      plainExplanation:
        'The Day 2 decision book dropped this item (GS-RES-04/3) because another shed was already planned, and GS-ATR-04 lists it closed.',
      wrongStatusFeedback: {
        decided:
          'GS-RES-04/3 turned down the proposal rather than approving it.',
        pending:
          'This item is closed rather than waiting for future drawings — GS-RES-04/3 and GS-ATR-04 confirm it was not adopted.',
      },
    },
  ],
  branchRules: [
    {
      id: 'branch-l2-exact',
      matchType: 'exact_reconstruction',
      prompt:
        'You tracked how quorum shifted from ATT-04A to ATT-04B and separated decided, pending, and dropped items. Suppose a resident only sees ATT-04A and claims the streetlights are illegal. Which record resolves that dispute?',
      plainPrompt:
        'Nice work! If someone only sees Day 1’s low attendance sheet (ATT-04A) and says the lights are illegal, which papers clear it up?',
      options: [
        {
          id: 'opt-l2-show-adjourned',
          label: 'Cite ATT-04B (adjourned sitting quorum) together with GS-RES-04/1 to show valid re-convened approval.',
          plainLabel: 'Show Day 2’s valid attendance sheet (ATT-04B) and signed decision (GS-RES-04/1).',
          isRecommended: true,
          reasoning:
            'Showing both ATT-04A (adjournment) and ATT-04B (valid adjourned quorum) proves the decision was not taken in an inquorate sitting.',
          plainReasoning:
            'Showing Day 2’s attendance sheet proves enough voters were there when the lights were approved.',
        },
        {
          id: 'opt-l2-show-agenda-only',
          label: 'Send only Agenda GS-AG-04 since it was published two weeks earlier.',
          plainLabel: 'Show only the meeting plan (GS-AG-04).',
          isRecommended: false,
          reasoning:
            'An agenda cannot prove quorum or adoption.',
          plainReasoning:
            'The meeting plan does not prove who showed up or how anyone voted.',
        },
      ],
    },
    {
      id: 'branch-l2-missed-solar',
      matchType: 'missed_item_status',
      targetItemId: 'item-solar-lights',
      prompt:
        'Notice why the solar streetlights looked confusing: ATT-04A failed quorum on 11 July, yet 4 lights were installed by August. Which paper bridges that gap?',
      plainPrompt:
        'Day 1 stopped for low attendance, yet lights went up by August! Which paper explains how that happened?',
      options: [
        {
          id: 'opt-l2-bridge-att04b',
          label: 'Adjourned Sitting Attendance ATT-04B (18 July) + Resolution GS-RES-04/1, which legally re-convened and approved the lights.',
          plainLabel: 'Day 2’s Attendance Sheet (ATT-04B) and Day 2’s Decision Book (GS-RES-04/1).',
          isRecommended: true,
          reasoning:
            'Reading only the first sitting’s attendance sheet misses the adjourned sitting where valid quorum was reached.',
          plainReasoning:
            'Reading Day 1 alone misses the Day 2 meeting where enough people attended and voted yes.',
        },
        {
          id: 'opt-l2-assume-no-quorum',
          label: 'Assume any adjourned meeting permanently cancels all agenda items.',
          plainLabel: 'Assume moving a meeting to another day cancels every topic forever.',
          isRecommended: false,
          reasoning:
            'Adjournment preserves the agenda for the notified adjourned sitting.',
          plainReasoning:
            'Moving a meeting to a new date lets the village vote on those topics at the next sitting.',
        },
      ],
    },
    {
      id: 'branch-l2-default',
      matchType: 'default',
      prompt:
        'What is the key lesson from comparing Day 1 (ATT-04A) and Day 2 (ATT-04B) records?',
      plainPrompt:
        'What is the main lesson from comparing Day 1 and Day 2 attendance sheets?',
      options: [
        {
          id: 'opt-l2-verify-quorum-date',
          label: 'Always match a resolution’s date against the attendance/quorum sheet from that exact sitting (or adjourned sitting).',
          plainLabel: 'Always match the decision’s date with the attendance sheet from that exact day.',
          isRecommended: true,
          reasoning:
            'Date-matching prevents mixing up an adjourned sitting with the valid sitting where the resolution passed.',
          plainReasoning:
            'Checking the date stops you from mixing up Day 1’s failed attendance with Day 2’s valid vote.',
        },
        {
          id: 'opt-l2-ignore-attendance',
          label: 'Ignore attendance sheets whenever an ATR already exists.',
          plainLabel: 'Skip reading attendance sheets if a follow-up report exists.',
          isRecommended: false,
          reasoning:
            'Quorum compliance determines whether a resolution had procedural authority.',
          plainReasoning:
            'Attendance sheets show whether the meeting followed the rules to make decisions.',
        },
      ],
    },
  ],
  verificationStage: {
    prompt:
      'One reference in this scenario (eGramSwaraj snapshot) was last verified over 180 days ago. Pick the right verification step.',
    plainPrompt:
      'One reference link here has not been checked in over 180 days. Pick the right way to handle old or unverified links.',
    verificationActions: [
      {
        id: 'ver-l2-flag-stale',
        label: 'Flag the >180-day reference for fresh state-rule verification and keep the synthetic Gram Sabha records clearly labeled as fictional practice.',
        plainLabel: 'Mark the old reference to be re-checked against current state rules, and keep synthetic papers labeled as practice.',
        isRecommended: true,
        reasoning:
          'Flagging stale sources protects learners from relying on outdated quorum thresholds.',
        plainReasoning:
          'Warning about old links reminds people to check the latest local attendance rules.',
      },
      {
        id: 'ver-l2-hide-stale',
        label: 'Remove the verification date so the source looks newly verified.',
        plainLabel: 'Delete the old date so the link looks brand new.',
        isRecommended: false,
        reasoning:
          'Hiding or altering verification dates breaks source provenance and misleads users.',
        plainReasoning:
          'Never hide old dates — honest provenance shows what still needs checking.',
      },
    ],
    checklist: [
      {
        id: 'chk-l2-quorum-proof',
        label: 'Verify whether an adjourned sitting had prior notice and met its quorum rule.',
        plainLabel: 'Check that the Day 2 meeting had notice and met attendance rules.',
        isRecommended: true,
        reasoning: 'Procedural validity depends on proper notice and quorum.',
      },
      {
        id: 'chk-l2-stale-flag',
        label: 'Keep stale (>180d) and unverified flags visible in the debrief.',
        plainLabel: 'Keep old (>180 days) and unverified warnings visible.',
        isRecommended: true,
        reasoning: 'Transparency about stale sources ensures safe real-world follow-up.',
      },
      {
        id: 'chk-l2-collect-voter-ids',
        label: 'Ask readers to upload voter IDs or Aadhaar before viewing the ATR summary.',
        plainLabel: 'Ask readers for voter IDs or Aadhaar to see the report.',
        isRecommended: false,
        reasoning: 'Never collect sensitive IDs for public record literacy.',
      },
    ],
  },
  hints: [
    {
      id: 'hint-l2-records',
      tier: 'nudge',
      stageKey: 'records',
      text: 'Check both ATT-04A (11 July) and ATT-04B (18 July) — the dates tell the story of an adjourned sitting.',
      plainText: 'Look at the dates on ATT-04A (11 July) and ATT-04B (18 July).',
      relatedRecordIds: ['rec-l2-attendance-1', 'rec-l2-attendance-2'],
    },
    {
      id: 'hint-l2-reconstruct',
      tier: 'evidence_pointer',
      stageKey: 'reconstruct',
      text: 'GS-RES-04/1 approved the solar lights (with 4 installed in GS-ATR-04), while GS-RES-04/2 deferred the culvert and GS-RES-04/3 dropped the seed shed.',
      plainText: 'GS-RES-04/1 passed the lights, GS-RES-04/2 delayed the culvert, and GS-RES-04/3 dropped the shed.',
      relatedRecordIds: ['rec-l2-resolution', 'rec-l2-atr'],
    },
    {
      id: 'hint-l2-branch',
      tier: 'elimination',
      stageKey: 'branch',
      text: 'Eliminate options that rely only on Agenda GS-AG-04 or ignore ATT-04B.',
      plainText: 'Skip answers that only use the meeting plan or ignore Day 2’s attendance sheet.',
      relatedRecordIds: ['rec-l2-attendance-2', 'rec-l2-resolution'],
    },
    {
      id: 'hint-l2-verify',
      tier: 'nudge',
      stageKey: 'verify',
      text: 'Flag sources older than 180 days honestly instead of hiding verification dates.',
      plainText: 'Keep old-date warnings visible and never ask for voter ID or Aadhaar.',
      relatedRecordIds: ['rec-l2-atr'],
    },
  ],
};
