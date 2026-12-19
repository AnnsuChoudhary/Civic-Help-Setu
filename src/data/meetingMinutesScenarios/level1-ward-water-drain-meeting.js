export const wardWaterDrainMeetingScenario = {
  schemaVersion: '1.0.0',
  id: 'ward-water-drain-meeting',
  slug: 'ward-water-drain-meeting',
  synthetic: true,
  level: {
    id: 'level-1-foundation',
    levelNumber: 1,
    tier: 'Foundation',
    label: 'Level 1: Foundation',
    plainLabel: 'Level 1: Starter',
    estimatedMinutes: 5,
    difficultyNote: 'Match a single sitting’s agenda, quorum sheet, resolution register, and action-taken report.',
  },
  fictionalBody: 'Neempur Nagar Panchayat — Ward 4 Committee (Fictional)',
  meetingTitle: 'Monthly Monsoon Drain & Water Supply Sitting',
  jurisdiction: 'State Municipal Model Rules (Fictional Practice Jurisdiction)',
  scenarioDate: '2026-06-12',
  syntheticCaseRef: 'DEMO-MIN-101',
  title: 'Monsoon Drain Desilting & Water Valve Sitting',
  plainTitle: 'Rain Drain Cleaning & Water Valve Meeting',
  subtitle:
    'Separate a binding repair approval, a survey-pending deferral, and an unrecorded oral request across four synthetic ward records.',
  plainSubtitle:
    'Find out which repair was approved, which one is still waiting, and which request was never voted on.',
  briefing:
    'Residents asked what Ward 4 actually decided at its June sitting. Inspect the Agenda, Attendance Register, Signed Resolution Register, and Action-Taken Report (ATR) to recover each outcome and cite the exact records that prove it.',
  plainBriefing:
    'Neighbors want to know what the Ward 4 meeting decided. Read the 4 meeting papers below to sort what was approved, what is still waiting, and which papers prove each answer.',
  officialSources: [
    {
      id: 'src-l1-ward-minutes',
      title: 'Neempur Ward 4 Minute Book & ATR Extract (Synthetic)',
      publisher: 'Neempur Nagar Panchayat Records Desk (Fictional)',
      jurisdiction: 'Neempur Municipal Area (Fictional)',
      sourceVersion: 'v1.0-synthetic',
      effectiveDate: '2026-06-12',
      lastVerifiedOn: '2026-06-12',
      verified: false,
      url: null,
      verificationNote: 'Fictional training extract; never treat as an official municipal order.',
      staleNote: 'Unverified synthetic record created for offline practice.',
    },
    {
      id: 'src-l1-rti-disclosure',
      title: 'Right to Information Act, 2005 — Section 4 Proactive Record Disclosure Principle',
      publisher: 'India Code / Public Records Framework (Reference Summary)',
      jurisdiction: 'India (General Statutory Principle)',
      sourceVersion: 'Act 22 of 2005 (Summary)',
      effectiveDate: '2005-10-12',
      lastVerifiedOn: '2026-10-15',
      verified: true,
      url: 'https://www.indiacode.nic.in/',
      verificationNote: 'Statutory portal reference for proactive disclosure principles; local municipal standing orders still govern meeting rules.',
      staleNote: null,
    },
  ],
  records: [
    {
      id: 'rec-l1-agenda',
      recordType: 'agenda',
      recordCode: 'AG-01',
      title: 'Circulated Meeting Agenda (Notice AG-01)',
      plainTitle: 'Meeting Plan Sheet (AG-01)',
      issuedDate: '2026-06-05',
      authorityRole: 'Ward Secretary (Fictional)',
      sourceRefId: 'src-l1-ward-minutes',
      summary:
        'Listed two formal agenda items: (1) Monsoon storm-drain desilting tender and (2) Overhead tank sluice-valve repair. Item 3 was left blank for "Any other matter with Chair’s permission."',
      plainSummary:
        'Planned two main topics: (1) cleaning rain drains and (2) fixing the water tank valve. No tea-stall request was listed ahead of time.',
      excerptLines: [
        'Item 1: Approval of Ward 4 monsoon drain desilting work before July rains.',
        'Item 2: Inspection and repair of North Overhead Tank main sluice valve.',
        'Note: Additional verbal remarks require formal tabling and resolution entry to take effect.',
      ],
    },
    {
      id: 'rec-l1-attendance',
      recordType: 'attendance',
      recordCode: 'ATT-01',
      title: 'Attendance & Quorum Register (ATT-01)',
      plainTitle: 'Who Attended & Quorum Sheet (ATT-01)',
      issuedDate: '2026-06-12',
      authorityRole: 'Presiding Ward Chairperson (Fictional)',
      sourceRefId: 'src-l1-ward-minutes',
      summary:
        '11 of 14 committee members signed present before 11:05 AM (minimum quorum: 8). Meeting declared validly constituted.',
      plainSummary:
        '11 out of 14 members showed up (8 needed). The meeting had enough members to make valid decisions.',
      excerptLines: [
        'Total Strength: 14 | Present: 11 | Quorum Required: 8 | Quorum Status: MET.',
        'Junior Engineer (Water Works) marked absent on field duty; written note awaited.',
      ],
    },
    {
      id: 'rec-l1-resolution',
      recordType: 'resolution',
      recordCode: 'RES-01',
      title: 'Signed Resolution Register (RES-01)',
      plainTitle: 'Signed Official Decisions Book (RES-01)',
      issuedDate: '2026-06-12',
      authorityRole: 'Ward Chairperson & Secretary (Fictional)',
      sourceRefId: 'src-l1-ward-minutes',
      summary:
        'Resolution 01/A unanimously approved Rs 1,80,000 for storm-drain desilting. Resolution 01/B deferred the tank valve repair pending a technical cost estimate from the Junior Engineer. An oral request to build a permanent shade near Bus Stand Tea Stall was noted as "informal mention only — not tabled for vote."',
      plainSummary:
        'Approved Rs 1.8 lakh to clean the rain drains. Put the water tank valve repair on hold until the engineer sends a cost report. A spoken request about a tea-stall shade was NOT voted on.',
      excerptLines: [
        'RES-01/A (Decided): Drain desilting sanctioned up to Rs 1,80,000; work order to issue within 7 days.',
        'RES-01/B (Deferred): Tank sluice-valve repair pending Junior Engineer site measurement and estimate.',
        'Closing Note: Oral request regarding Bus Stand shade was not admitted as a resolution.',
      ],
    },
    {
      id: 'rec-l1-atr',
      recordType: 'action_taken',
      recordCode: 'ATR-01',
      title: 'Action-Taken Report — 30-Day Follow-Up (ATR-01)',
      plainTitle: 'Follow-Up Work Report (ATR-01)',
      issuedDate: '2026-07-10',
      authorityRole: 'Municipal Works Desk (Fictional)',
      sourceRefId: 'src-l1-ward-minutes',
      summary:
        'Confirms drain desilting work order #WO-44 issued on 18 June and 85% cleared. Confirms tank sluice-valve estimate is still pending submission. Lists no action for the unapproved tea-stall remark.',
      plainSummary:
        'Shows drain cleaning actually started (work order issued). Shows the water tank valve is still waiting for the engineer’s report. Nothing done on the tea-stall remark.',
      excerptLines: [
        'Action 1 (RES-01/A): Work Order #WO-44 issued 2026-06-18; desilting underway.',
        'Action 2 (RES-01/B): Reminder sent to Junior Engineer; estimate still awaited as of 2026-07-10.',
        'Action 3: No resolution on file for Bus Stand shade request; no municipal action.',
      ],
    },
  ],
  reconstructionItems: [
    {
      id: 'item-drain-desilting',
      prompt: 'Monsoon storm-drain desilting tender in Ward 4',
      plainPrompt: 'Cleaning the Ward 4 rain drains before monsoon',
      correctStatus: 'decided',
      supportingRecordIds: ['rec-l1-attendance', 'rec-l1-resolution', 'rec-l1-atr'],
      explanation:
        'Quorum was met (ATT-01), Resolution RES-01/A formally sanctioned Rs 1,80,000, and ATR-01 confirms work order #WO-44 was issued.',
      plainExplanation:
        'Enough members were present (ATT-01), the signed decision book approved the money (RES-01/A), and the follow-up report shows work started (ATR-01).',
      wrongStatusFeedback: {
        pending:
          'RES-01/A already sanctioned the funds and ATR-01 confirms work order #WO-44 was issued, so this is decided rather than pending.',
        not_adopted:
          'This was formally adopted with quorum in RES-01/A and acted upon in ATR-01.',
      },
    },
    {
      id: 'item-tank-valve',
      prompt: 'North Overhead Tank sluice-valve repair',
      plainPrompt: 'Fixing the North Water Tank main valve',
      correctStatus: 'pending',
      supportingRecordIds: ['rec-l1-resolution', 'rec-l1-atr'],
      explanation:
        'RES-01/B explicitly deferred the repair pending a technical estimate from the absent Junior Engineer, and ATR-01 confirms the estimate is still awaited.',
      plainExplanation:
        'The decision book put this on hold until the engineer checks the cost (RES-01/B), and the follow-up report says the cost sheet is still missing (ATR-01).',
      wrongStatusFeedback: {
        decided:
          'Appearing on the agenda (AG-01) does not mean approved: RES-01/B deferred it and ATR-01 shows it is still waiting for an estimate.',
        not_adopted:
          'It was not rejected — RES-01/B kept it open as deferred pending a technical estimate.',
      },
    },
    {
      id: 'item-tea-stall-shade',
      prompt: 'Permanent municipal shade near Bus Stand Tea Stall',
      plainPrompt: 'Building a permanent roof shade near the Bus Stand Tea Stall',
      correctStatus: 'not_adopted',
      supportingRecordIds: ['rec-l1-agenda', 'rec-l1-resolution'],
      explanation:
        'It was never listed on Agenda AG-01 and RES-01 explicitly recorded it as an informal oral mention not admitted as a resolution.',
      plainExplanation:
        'It was not on the meeting plan (AG-01) and the signed decision book notes it was only a spoken remark, never voted on (RES-01).',
      wrongStatusFeedback: {
        decided:
          'Informal remarks made during a meeting do not become binding decisions unless tabled and recorded in the resolution register.',
        pending:
          'Unlike the tank valve, no deferred resolution was opened for this remark; it was never admitted onto the record.',
      },
    },
  ],
  branchRules: [
    {
      id: 'branch-l1-exact',
      matchType: 'exact_reconstruction',
      prompt:
        'You accurately separated the decided drain work, the pending valve estimate, and the unrecorded oral remark. Which follow-up step helps residents track the pending valve repair responsibly?',
      plainPrompt:
        'Great job sorting all three items! What is the best way for residents to follow up on the waiting water tank valve repair?',
      options: [
        {
          id: 'opt-l1-track-estimate',
          label: 'Request the next monthly ATR update citing RES-01/B and ask when the Junior Engineer’s estimate will be tabled.',
          plainLabel: 'Ask for the next follow-up report using code RES-01/B to see if the engineer sent the cost estimate.',
          isRecommended: true,
          reasoning:
            'Citing the exact deferred resolution code (RES-01/B) targets the real bottleneck identified in ATR-01 without claiming an approval that never happened.',
          plainReasoning:
            'Using code RES-01/B asks directly about the missing engineer report instead of assuming the repair was already approved.',
        },
        {
          id: 'opt-l1-claim-approved',
          label: 'Tell residents the valve repair was already approved because it appeared on Agenda AG-01.',
          plainLabel: 'Tell neighbors the valve repair was approved because it was printed on the meeting plan.',
          isRecommended: false,
          reasoning:
            'An agenda item is only a topic for discussion. Claiming approval contradicts RES-01/B and ATR-01.',
          plainReasoning:
            'Being on the meeting plan does not mean it passed. The signed book shows it is still waiting.',
        },
        {
          id: 'opt-l1-demand-shade',
          label: 'File a works complaint demanding the Bus Stand shade be built under Work Order #WO-44.',
          plainLabel: 'Complain that the tea-stall shade was skipped in Work Order #WO-44.',
          isRecommended: false,
          reasoning:
            'Work Order #WO-44 covers drain desilting only (RES-01/A), and the shade remark was never adopted as a resolution.',
          plainReasoning:
            'Work Order #WO-44 is only for cleaning drains, and the tea-stall shade was never passed.',
        },
      ],
    },
    {
      id: 'branch-l1-missed-pending',
      matchType: 'missed_item_status',
      targetItemId: 'item-tank-valve',
      prompt:
        'Look closely at the tank valve repair: Agenda AG-01 listed it, yet ATR-01 says no repair started. What record check settles whether an agenda item was decided or merely deferred?',
      plainPrompt:
        'Look again at the water tank valve: it was on the plan (AG-01), but no work started. Which paper tells you if it passed or was put on hold?',
      options: [
        {
          id: 'opt-l1-check-res-atr',
          label: 'Check the Signed Resolution Register (RES-01/B) alongside the ATR rather than assuming Agenda AG-01 equals approval.',
          plainLabel: 'Check the Signed Decisions Book (RES-01/B) and the Follow-Up Report (ATR-01) instead of guessing from the meeting plan.',
          isRecommended: true,
          reasoning:
            'Agenda items show proposals, while the Resolution Register and ATR show whether a vote passed or was deferred for missing technical inputs.',
          plainReasoning:
            'The meeting plan only shows ideas. The signed book and follow-up report tell you what really passed or waited.',
        },
        {
          id: 'opt-l1-rely-on-agenda',
          label: 'Assume every item on a circulated agenda automatically passes if quorum is met.',
          plainLabel: 'Assume every item on the meeting plan automatically passes when enough people attend.',
          isRecommended: false,
          reasoning:
            'Quorum allows a committee to decide, but each item still requires a recorded resolution and may be deferred.',
          plainReasoning:
            'Having enough people only lets the meeting happen; items can still be delayed or turned down.',
        },
      ],
    },
    {
      id: 'branch-l1-default',
      matchType: 'default',
      prompt:
        'When summarizing a public meeting for neighbors, what rule keeps your reconstruction faithful to the record?',
      plainPrompt:
        'When sharing what happened at a public meeting, what rule keeps your summary accurate?',
      options: [
        {
          id: 'opt-l1-cite-signed',
          label: 'Distinguish agenda proposals, quorum validity, signed resolutions, and follow-up ATR status before labeling anything decided.',
          plainLabel: 'Check attendance, signed decisions, and follow-up reports before calling any item decided.',
          isRecommended: true,
          reasoning:
            'Linking each claim to quorum, resolution text, and ATR avoids confusing proposals or informal remarks with binding decisions.',
          plainReasoning:
            'Checking all three keeps proposals and spoken comments separate from real decisions.',
        },
        {
          id: 'opt-l1-treat-oral-binding',
          label: 'Treat any verbal request heard in the room as an official municipal resolution.',
          plainLabel: 'Treat any spoken request from the meeting room as an official decision.',
          isRecommended: false,
          reasoning:
            'Unrecorded oral comments lack formal resolution status and cannot be enforced as approved works.',
          plainReasoning:
            'Spoken requests that are not voted on and signed do not count as official decisions.',
        },
      ],
    },
  ],
  verificationStage: {
    prompt:
      'Before sharing a public summary of this Ward 4 meeting, choose the most accurate record-verification step and check the safe civic practices.',
    plainPrompt:
      'Before sharing your summary with neighbors, pick the safest way to verify the records and tick the good habits below.',
    verificationActions: [
      {
        id: 'ver-l1-cross-check',
        label: 'Publish the summary with exact record codes (ATT-01, RES-01, ATR-01) and note that the synthetic local extract needs official municipal confirmation.',
        plainLabel: 'Share the summary with the exact paper codes (ATT-01, RES-01, ATR-01) and mark unverified extracts clearly.',
        isRecommended: true,
        reasoning:
          'Attaching record codes lets anyone verify each claim, and flagging unverified material prevents false certainty.',
        plainReasoning:
          'Listing the exact paper codes helps others check your work, and warning about unverified drafts avoids confusion.',
      },
      {
        id: 'ver-l1-post-personal-ids',
        label: 'Collect residents’ Aadhaar numbers and phone numbers before letting them read the public meeting summary.',
        plainLabel: 'Ask neighbors for Aadhaar or bank details before showing them the meeting summary.',
        isRecommended: false,
        reasoning:
          'Public meeting summaries never require personal identity documents, Aadhaar numbers, OTPs, or financial details.',
        plainReasoning:
          'Never ask for Aadhaar, passwords, OTPs, or bank details to view public meeting notes.',
      },
    ],
    checklist: [
      {
        id: 'chk-l1-date-jurisdiction',
        label: 'Include meeting date, ward/jurisdiction, and record codes in every summary.',
        plainLabel: 'Write down the meeting date, ward name, and paper codes.',
        isRecommended: true,
        reasoning: 'Date, jurisdiction, and codes let readers trace which sitting and version a decision came from.',
      },
      {
        id: 'chk-l1-flag-unverified',
        label: 'Flag unverified or stale extracts instead of presenting them as certified copies.',
        plainLabel: 'Warn readers if a paper is unverified or old.',
        isRecommended: true,
        reasoning: 'Explicitly marking unverified material prevents misleading the community.',
      },
      {
        id: 'chk-l1-hide-pending',
        label: 'Delete pending items from the summary so the report looks simpler.',
        plainLabel: 'Leave out waiting items so the list looks shorter.',
        isRecommended: false,
        reasoning: 'Hiding deferred items obscures what still needs follow-up and misleads residents.',
      },
    ],
  },
  hints: [
    {
      id: 'hint-l1-records',
      tier: 'nudge',
      stageKey: 'records',
      text: 'Compare what Agenda AG-01 proposed with what RES-01 actually signed and what ATR-01 reported 30 days later.',
      plainText: 'Compare the meeting plan (AG-01) with the signed book (RES-01) and the follow-up report (ATR-01).',
      relatedRecordIds: ['rec-l1-agenda', 'rec-l1-resolution', 'rec-l1-atr'],
    },
    {
      id: 'hint-l1-reconstruct',
      tier: 'evidence_pointer',
      stageKey: 'reconstruct',
      text: 'Check RES-01/B: an item deferred for a missing Junior Engineer estimate is Pending, while an informal oral note never tabled is Not Adopted.',
      plainText: 'In RES-01/B, the valve repair is waiting on an engineer estimate (Pending). The tea-stall remark was never voted on (Not Adopted).',
      relatedRecordIds: ['rec-l1-resolution', 'rec-l1-atr'],
    },
    {
      id: 'hint-l1-branch',
      tier: 'elimination',
      stageKey: 'branch',
      text: 'Rule out any option that claims Work Order #WO-44 covers the tank valve or tea-stall shade — #WO-44 is strictly for drain desilting.',
      plainText: 'Drop any answer that says Work Order #WO-44 covers the valve or tea-stall — #WO-44 is only for drain cleaning.',
      relatedRecordIds: ['rec-l1-atr'],
    },
    {
      id: 'hint-l1-verify',
      tier: 'nudge',
      stageKey: 'verify',
      text: 'Good public record verification keeps personal IDs out, cites exact document codes, and preserves pending items.',
      plainText: 'Never ask for personal IDs, always cite the paper codes, and keep pending items visible.',
      relatedRecordIds: ['rec-l1-resolution'],
    },
  ],
};
