export const healthRationSupersessionScenario = {
  schemaVersion: '1.0.0',
  id: 'health-ration-supersession',
  slug: 'health-ration-supersession',
  synthetic: true,
  level: {
    id: 'level-4-supersession',
    levelNumber: 4,
    tier: 'Advanced',
    label: 'Level 4: Draft vs Signed Record',
    plainLabel: 'Level 4: Unsigned Draft vs Signed Record',
    estimatedMinutes: 8,
    difficultyNote: 'Spot an unverified unsigned draft that conflicts with the signed minutes and ATR.',
  },
  fictionalBody: 'Haritpur Urban Health & Ration Monitoring Panel (Fictional)',
  meetingTitle: 'Ward Health Camp & Fair-Price Weighing Audit Sitting',
  jurisdiction: 'Haritpur Municipal Monitoring Guidelines (Fictional Practice)',
  scenarioDate: '2026-10-05',
  syntheticCaseRef: 'DEMO-MIN-412',
  title: 'Unsigned Draft Conflict & Weighing Audit Sitting',
  plainTitle: 'Unsigned Draft vs Signed Health & Ration Minutes',
  subtitle:
    'Detect when a circulated unsigned draft conflicts with the signed minutes and ATR, and verify which decisions truly stand.',
  plainSubtitle:
    'Catch an unsigned draft note that disagrees with the signed decision book and follow-up report.',
  briefing:
    'An unnumbered draft note (HR-DRAFT-12) is circulating in a chat group claiming the ration weighing scale audit was already completed. Inspect all five records — including the unsigned draft — to separate valid signed decisions from unverified claims.',
  plainBriefing:
    'An unsigned note (HR-DRAFT-12) is being shared claiming the ration scale check is done. Check all 5 papers to see what the signed decision book and follow-up report actually say.',
  officialSources: [
    {
      id: 'src-l4-panel-signed',
      title: 'Haritpur Panel Signed Minutes & ATR Extract (Synthetic)',
      publisher: 'Haritpur Municipal Monitoring Desk (Fictional)',
      jurisdiction: 'Haritpur Ward 11 (Fictional)',
      sourceVersion: 'v1.0-synthetic',
      effectiveDate: '2026-10-05',
      lastVerifiedOn: '2026-10-12',
      verified: false,
      url: null,
      verificationNote: 'Fictional training extract; confirm real ration/health panel minutes with district civil supplies or health offices.',
      staleNote: 'Unverified synthetic record created for practice.',
    },
    {
      id: 'src-l4-draft-leak',
      title: 'Unnumbered Circulated Draft Sheet HR-DRAFT-12 (Unverified)',
      publisher: 'Unknown / Unsigned Pre-Meeting Note (Fictional)',
      jurisdiction: 'Haritpur Ward 11 (Fictional)',
      sourceVersion: 'draft-unsigned',
      effectiveDate: '2026-10-03',
      lastVerifiedOn: '2026-10-03',
      verified: false,
      url: null,
      verificationNote: 'FLAGGED UNVERIFIED: Unsigned pre-meeting draft superseded by signed minutes HR-RES-12.',
      staleNote: 'Unsigned draft — do not cite as an official decision.',
    },
  ],
  records: [
    {
      id: 'rec-l4-agenda',
      recordType: 'agenda',
      recordCode: 'HR-AG-12',
      title: 'Panel Meeting Agenda (HR-AG-12)',
      plainTitle: 'Panel Meeting Plan (HR-AG-12)',
      issuedDate: '2026-09-28',
      authorityRole: 'Panel Nodal Officer (Fictional)',
      sourceRefId: 'src-l4-panel-signed',
      summary:
        'Listed three topics: (1) Monthly mobile health camp roster, (2) Fair-price shop weighing scale calibration audit, and (3) Ward nutrition bulletin board.',
      plainSummary:
        'Planned three items: mobile health camp dates, checking ration shop weighing scales, and a nutrition notice board.',
      excerptLines: [
        'Item 1: Approve October-November mobile health camp dates across 4 clusters.',
        'Item 2: Schedule joint weighing scale calibration audit at 3 fair-price shops.',
        'Item 3: Install new printed nutrition bulletin board near Ward Office.',
      ],
    },
    {
      id: 'rec-l4-attendance',
      recordType: 'attendance',
      recordCode: 'HR-ATT-12',
      title: 'Panel Attendance Sheet (HR-ATT-12)',
      plainTitle: 'Who Attended Sheet (HR-ATT-12)',
      issuedDate: '2026-10-05',
      authorityRole: 'Panel Chairperson (Fictional)',
      sourceRefId: 'src-l4-panel-signed',
      summary:
        '9 of 12 panel members attended (quorum: 7 — MET). Weights & Measures inspector sent apologies; requested rescheduling.',
      plainSummary:
        '9 of 12 members attended (7 needed). The Weights & Measures inspector could not attend and asked to reschedule.',
      excerptLines: [
        'Present: 9 / 12 | Quorum (7): MET.',
        'Apologies: Weights & Measures Inspector unavailable on 2026-10-05.',
      ],
    },
    {
      id: 'rec-l4-draft-note',
      recordType: 'resolution',
      recordCode: 'HR-DRAFT-12 (Unsigned)',
      title: 'Circulated Pre-Meeting Draft Note (HR-DRAFT-12 — Unverified)',
      plainTitle: 'Unsigned Draft Note (HR-DRAFT-12 — Unverified)',
      issuedDate: '2026-10-03',
      authorityRole: 'Unattributed Draft (Unsigned)',
      sourceRefId: 'src-l4-draft-leak',
      summary:
        'Pre-meeting working draft dated 2 days BEFORE the sitting! Claimed the weighing scale audit was "approved and completed." Bears no chair signature or final resolution number.',
      plainSummary:
        'An unsigned draft written 2 days BEFORE the meeting even happened! It wrongly claims the weighing scale check was approved and done.',
      excerptLines: [
        'Date: 2026-10-03 (2 days prior to actual sitting) | Signature: NONE.',
        'Draft Text: "Weighing scale calibration audit approved and completed." (Superseded / unverified).',
      ],
    },
    {
      id: 'rec-l4-resolution',
      recordType: 'resolution',
      recordCode: 'HR-RES-12 (Signed)',
      title: 'Signed Final Minutes & Resolutions (HR-RES-12)',
      plainTitle: 'Signed Final Decisions Book (HR-RES-12)',
      issuedDate: '2026-10-05',
      authorityRole: 'Panel Chairperson & Nodal Officer (Fictional)',
      sourceRefId: 'src-l4-panel-signed',
      summary:
        'Signed minutes supersede all drafts: Resolution 12/1 approved the mobile health camp roster. Resolution 12/2 deferred the weighing scale audit pending Weights & Measures inspector availability. Resolution 12/3 noted the nutrition bulletin board was withdrawn (not adopted) because digital ward boards already exist.',
      plainSummary:
        'Signed final decisions: approved the mobile health camp dates. Put the ration scale audit on hold until the inspector can join. Withdrew the bulletin board plan (not adopted).',
      excerptLines: [
        'HR-RES-12/1 (Approved): Mobile health camp roster sanctioned for Oct-Nov.',
        'HR-RES-12/2 (Deferred): Weighing scale audit deferred pending Weights & Measures inspector date.',
        'HR-RES-12/3 (Withdrawn / Not Adopted): Nutrition bulletin board proposal withdrawn.',
      ],
    },
    {
      id: 'rec-l4-atr',
      recordType: 'action_taken',
      recordCode: 'HR-ATR-12',
      title: 'Action-Taken Report — Late October (HR-ATR-12)',
      plainTitle: 'Late October Follow-Up Report (HR-ATR-12)',
      issuedDate: '2026-10-28',
      authorityRole: 'Urban Health & Civil Supplies Desk (Fictional)',
      sourceRefId: 'src-l4-panel-signed',
      summary:
        'Mobile health camp schedule published and first 2 camps held. Formal request sent to Weights & Measures inspector; inspection visit still pending. Bulletin board closed as withdrawn.',
      plainSummary:
        'Health camp dates are out and 2 camps already ran. Still waiting for the inspector’s date for the weighing scales. Bulletin board closed.',
      excerptLines: [
        'HR-RES-12/1: Camp schedule published; 2 camps held in Oct.',
        'HR-RES-12/2: Calibration team visit requested; inspection still pending as of 2026-10-28.',
        'HR-RES-12/3: Closed (proposal withdrawn).',
      ],
    },
  ],
  reconstructionItems: [
    {
      id: 'item-health-camp',
      prompt: 'October–November mobile health camp roster across 4 clusters',
      plainPrompt: 'Mobile health camp schedule across 4 neighborhoods',
      correctStatus: 'decided',
      supportingRecordIds: ['rec-l4-attendance', 'rec-l4-resolution', 'rec-l4-atr'],
      explanation:
        'With quorum met (HR-ATT-12), signed HR-RES-12/1 approved the camp roster and HR-ATR-12 confirms camps are running.',
      plainExplanation:
        'Attendance was valid (HR-ATT-12), the signed book approved the camp dates (HR-RES-12/1), and the follow-up report shows camps already ran (HR-ATR-12).',
      wrongStatusFeedback: {
        pending:
          'HR-RES-12/1 already sanctioned the roster and camps started in HR-ATR-12.',
        not_adopted:
          'The camp roster was formally approved in signed minutes HR-RES-12/1.',
      },
    },
    {
      id: 'item-scale-audit',
      prompt: 'Fair-price shop weighing scale calibration audit',
      plainPrompt: 'Checking ration shop weighing scales',
      correctStatus: 'pending',
      supportingRecordIds: ['rec-l4-resolution', 'rec-l4-atr'],
      explanation:
        'HR-DRAFT-12 is an unsigned pre-meeting draft and is invalid. Signed minutes HR-RES-12/2 deferred the audit pending the inspector, and HR-ATR-12 confirms the visit is still pending.',
      plainExplanation:
        'Ignore the unsigned draft (HR-DRAFT-12)! The signed book (HR-RES-12/2) delayed the scale check until the inspector can join, and HR-ATR-12 says it is still waiting.',
      wrongStatusFeedback: {
        decided:
          'Watch out for HR-DRAFT-12! That sheet is dated 2 days before the meeting and has no signature. Signed HR-RES-12/2 and HR-ATR-12 prove the audit is still pending.',
        not_adopted:
          'The signed resolution kept the audit open as deferred pending the inspector’s schedule.',
      },
    },
    {
      id: 'item-bulletin-board',
      prompt: 'New printed nutrition bulletin board near Ward Office',
      plainPrompt: 'Putting up a new printed nutrition board near the Ward Office',
      correctStatus: 'not_adopted',
      supportingRecordIds: ['rec-l4-resolution', 'rec-l4-atr'],
      explanation:
        'HR-RES-12/3 recorded the proposal as withdrawn (not adopted), and HR-ATR-12 marks it closed.',
      plainExplanation:
        'HR-RES-12/3 notes the board plan was withdrawn (not passed), and HR-ATR-12 lists it closed.',
      wrongStatusFeedback: {
        decided:
          'Withdrawn proposals are not adopted and cannot be implemented.',
        pending:
          'HR-RES-12/3 and HR-ATR-12 confirm the proposal was withdrawn and closed rather than deferred.',
      },
    },
  ],
  branchRules: [
    {
      id: 'branch-l4-exact',
      matchType: 'exact_reconstruction',
      prompt:
        'You spotted that HR-DRAFT-12 was an unsigned pre-meeting draft contradicted by signed minutes HR-RES-12 and HR-ATR-12. How should a community observer document this discrepancy?',
      plainPrompt:
        'Sharp catch! You noticed the unsigned draft disagrees with the signed book. How should you document this clearly?',
      options: [
        {
          id: 'opt-l4-flag-draft',
          label: 'Cite signed HR-RES-12/2 and HR-ATR-12 as authoritative and explicitly label HR-DRAFT-12 as an unverified, superseded draft.',
          plainLabel: 'Use the signed book (HR-RES-12/2) and follow-up report (HR-ATR-12), and mark HR-DRAFT-12 as an unverified draft.',
          isRecommended: true,
          reasoning:
            'Flagging the unverified draft while citing signed minutes and the ATR protects the public from acting on premature or inaccurate text.',
          plainReasoning:
            'Marking the draft as unverified and showing the signed papers stops rumors from spreading.',
        },
        {
          id: 'opt-l4-blend-draft',
          label: 'Combine HR-DRAFT-12 and HR-RES-12 together and tell citizens the scale audit is already finished.',
          plainLabel: 'Mix the draft with the signed book and say the scale check is finished.',
          isRecommended: false,
          reasoning:
            'Pre-meeting unsigned drafts have zero authority once superseded by signed minutes.',
          plainReasoning:
            'An unsigned draft written before the meeting cannot overrule signed final minutes.',
        },
      ],
    },
    {
      id: 'branch-l4-fooled-by-draft',
      matchType: 'missed_item_status',
      targetItemId: 'item-scale-audit',
      prompt:
        'Careful! Why did HR-DRAFT-12 look like a valid approval of the weighing scale audit even though HR-ATR-12 says no inspection happened?',
      plainPrompt:
        'Look closely at HR-DRAFT-12: why can it not prove the scale check passed?',
      options: [
        {
          id: 'opt-l4-check-date-sig',
          label: 'HR-DRAFT-12 is dated 2 days before the meeting and carries no signature, whereas HR-RES-12 is signed on the meeting date.',
          plainLabel: 'HR-DRAFT-12 was written 2 days before the meeting and has no signature, unlike signed HR-RES-12.',
          isRecommended: true,
          reasoning:
            'Checking issue dates, signatures, and subsequent ATR entries catches stale or leaked drafts immediately.',
          plainReasoning:
            'Always check the date and signature! A note from before the meeting without a signature is not final.',
        },
        {
          id: 'opt-l4-drafts-override',
          label: 'Draft documents always override signed minutes when they sound more complete.',
          plainLabel: 'Drafts count more than signed minutes if they sound positive.',
          isRecommended: false,
          reasoning:
            'Only duly signed final resolutions and matching ATR records establish official outcomes.',
          plainReasoning:
            'Only signed decisions count — never unsigned drafts.',
        },
      ],
    },
    {
      id: 'branch-l4-default',
      matchType: 'default',
      prompt:
        'When two documents in a folder disagree on an outcome, what check settles which record governs?',
      plainPrompt:
        'When two papers in a folder say opposite things, what check tells you which one to trust?',
      options: [
        {
          id: 'opt-l4-check-provenance',
          label: 'Verify document dates, presiding signatures, and whether the later ATR confirms action on the signed resolution.',
          plainLabel: 'Check the dates, signatures, and whether the follow-up report matches the signed paper.',
          isRecommended: true,
          reasoning:
            'Provenance (dates, authority signatures, and ATR corroboration) separates valid records from unverified drafts.',
          plainReasoning:
            'Dates, signatures, and the follow-up report show which paper is real and which is an old draft.',
        },
        {
          id: 'opt-l4-pick-first',
          label: 'Trust whichever file was shared first in a messaging group.',
          plainLabel: 'Trust whichever paper was shared first in chat.',
          isRecommended: false,
          reasoning:
            'Circulation speed does not confer official validity.',
          plainReasoning:
            'Being shared first in chat does not make a draft official.',
        },
      ],
    },
  ],
  verificationStage: {
    prompt:
      'Both source records in this advanced level are flagged unverified/synthetic (including an unsigned draft). Pick the right governance step.',
    plainPrompt:
      'This level includes an unsigned draft and unverified practice files. Pick the right way to report them.',
    verificationActions: [
      {
        id: 'ver-l4-provenance-flag',
        label: 'Publish only signed HR-RES-12 / HR-ATR-12 findings, mark HR-DRAFT-12 as superseded/unverified, and request certified records from the official office.',
        plainLabel: 'Share only the signed book & follow-up report findings, warn that HR-DRAFT-12 is unverified, and ask the official office for certified copies.',
        isRecommended: true,
        reasoning:
          'Separating verified/signed provenance from unverified drafts prevents misinformation while respecting official record channels.',
        plainReasoning:
          'Separating signed papers from unsigned drafts prevents false claims.',
      },
      {
        id: 'ver-l4-certify-draft',
        label: 'Mark HR-DRAFT-12 as "Verified" so every file in the folder looks clean.',
        plainLabel: 'Mark the unsigned draft as "Verified" so all files look good.',
        isRecommended: false,
        reasoning:
          'Never mark unsigned or unverified material as verified.',
        plainReasoning:
          'Never label an unsigned draft as verified.',
      },
    ],
    checklist: [
      {
        id: 'chk-l4-check-signatures',
        label: 'Check date and presiding signature before treating any resolution text as final.',
        plainLabel: 'Check the date and signature on every resolution paper.',
        isRecommended: true,
        reasoning: 'Prevents pre-meeting drafts from being mistaken for adopted resolutions.',
      },
      {
        id: 'chk-l4-flag-unverified-sources',
        label: 'Keep unverified-material warnings clearly visible to every reader.',
        plainLabel: 'Keep unverified warnings clearly visible.',
        isRecommended: true,
        reasoning: 'Ensures readers confirm real-world actions through official public offices.',
      },
      {
        id: 'chk-l4-never-ask-ration-card-otp',
        label: 'Never collect ration card numbers, Aadhaar, passwords, or OTPs during record reviews.',
        plainLabel: 'Never ask for ration card numbers, Aadhaar, passwords, or OTPs.',
        isRecommended: true,
        reasoning: 'Meeting minutes verification never requires personal identity or credential data.',
      },
    ],
  },
  hints: [
    {
      id: 'hint-l4-records',
      tier: 'nudge',
      stageKey: 'records',
      text: 'Look closely at the dates and signature lines on HR-DRAFT-12 vs HR-RES-12.',
      plainText: 'Compare the date and signature on HR-DRAFT-12 with HR-RES-12.',
      relatedRecordIds: ['rec-l4-draft-note', 'rec-l4-resolution'],
    },
    {
      id: 'hint-l4-reconstruct',
      tier: 'evidence_pointer',
      stageKey: 'reconstruct',
      text: 'HR-DRAFT-12 is unsigned and predates the meeting. Signed HR-RES-12/2 and HR-ATR-12 show the weighing scale audit is still Pending.',
      plainText: 'HR-DRAFT-12 has no signature and is from before the meeting. Signed HR-RES-12/2 and HR-ATR-12 prove the scale check is Pending.',
      relatedRecordIds: ['rec-l4-draft-note', 'rec-l4-resolution', 'rec-l4-atr'],
    },
    {
      id: 'hint-l4-branch',
      tier: 'elimination',
      stageKey: 'branch',
      text: 'Discard any option that treats an unsigned draft as binding or blends it with signed minutes.',
      plainText: 'Skip any answer that trusts the unsigned draft or mixes it into the final count.',
      relatedRecordIds: ['rec-l4-draft-note', 'rec-l4-resolution'],
    },
    {
      id: 'hint-l4-verify',
      tier: 'nudge',
      stageKey: 'verify',
      text: 'Always separate signed records from superseded drafts, keep unverified warnings visible, and omit personal IDs.',
      plainText: 'Keep signed papers separate from drafts, show unverified warnings, and never ask for personal IDs.',
      relatedRecordIds: ['rec-l4-resolution', 'rec-l4-atr'],
    },
  ],
};
