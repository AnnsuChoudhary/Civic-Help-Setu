export const schoolSanitationAmendmentScenario = {
  schemaVersion: '1.0.0',
  id: 'school-sanitation-amendment',
  slug: 'school-sanitation-amendment',
  synthetic: true,
  level: {
    id: 'level-3-amendment',
    levelNumber: 3,
    tier: 'Applied',
    label: 'Level 3: Amendments & Phasing',
    plainLabel: 'Level 3: Changed & Split Decisions',
    estimatedMinutes: 7,
    difficultyNote: 'Recover decisions that were amended (reduced count) or split into Phase 1 decided vs Phase 2 pending.',
  },
  fictionalBody: 'Vindhya Ward Education & Sanitation Committee (Fictional)',
  meetingTitle: 'School Hygiene & Roof Repair Review Sitting',
  jurisdiction: 'Vindhya Municipal Standing Orders (Fictional Practice)',
  scenarioDate: '2026-08-22',
  syntheticCaseRef: 'DEMO-MIN-309',
  title: 'Amended Bin Count & Phased School Roof Sitting',
  plainTitle: 'Changed Bin Count & Split School Roof Repair',
  subtitle:
    'Distinguish an amended approval (8 bins instead of 12), a split Phase 2 pending budget sanction, and a duplicate item not adopted.',
  plainSubtitle:
    'Spot when a plan was changed to a smaller number, split into Phase 1 & Phase 2, or turned down as a duplicate.',
  briefing:
    'Agenda SC-AG-09 proposed 12 bin stations, full school roof waterproofing, and soap refills. Read the attendance note, amended resolution, and ATR carefully so you do not mistake the original agenda numbers for the final decision.',
  plainBriefing:
    'The meeting plan asked for 12 bins, a full roof repair, and soap refills. Check the signed changes and follow-up report so you do not mix up the early plan with what was finally approved.',
  officialSources: [
    {
      id: 'src-l3-committee-pack',
      title: 'Vindhya Ward School Committee Minutes & ATR (Synthetic)',
      publisher: 'Vindhya Municipal Education Desk (Fictional)',
      jurisdiction: 'Vindhya Ward 7 (Fictional)',
      sourceVersion: 'v1.0-synthetic',
      effectiveDate: '2026-08-22',
      lastVerifiedOn: '2026-08-25',
      verified: false,
      url: null,
      verificationNote: 'Fictional training record; not an active school management order.',
      staleNote: 'Unverified synthetic record created for practice.',
    },
    {
      id: 'src-l3-samagra-handbook',
      title: 'Public School Infrastructure & SMC Record-Keeping Reference Note',
      publisher: 'Civic Help Setu Open Practice Library (Synthetic Summary)',
      jurisdiction: 'State Municipal & School Committees (Reference)',
      sourceVersion: '2026.1',
      effectiveDate: '2026-09-01',
      lastVerifiedOn: '2026-11-10',
      verified: true,
      url: 'https://www.education.gov.in/',
      verificationNote: 'General ministry portal reference; local School Management Committee rules govern exact budget sign-off.',
      staleNote: null,
    },
  ],
  records: [
    {
      id: 'rec-l3-agenda',
      recordType: 'agenda',
      recordCode: 'SC-AG-09',
      title: 'Committee Agenda & Proposals (SC-AG-09)',
      plainTitle: 'School Committee Plan (SC-AG-09)',
      issuedDate: '2026-08-14',
      authorityRole: 'Committee Convener (Fictional)',
      sourceRefId: 'src-l3-committee-pack',
      summary:
        'Proposed: (1) 12 twin-bin waste stations, (2) Full roof waterproofing of Ward Primary School, and (3) Monthly soap refill procurement.',
      plainSummary:
        'Proposed 12 twin waste bins, full school roof waterproofing, and buying monthly soap refills.',
      excerptLines: [
        'Proposal 1: Procure 12 twin-bin waste stations for school corridors and yard.',
        'Proposal 2: Complete roof waterproofing for Ward Primary School (estimated Rs 4.2L).',
        'Proposal 3: Separate ward purchase for monthly handwash soap refills.',
      ],
    },
    {
      id: 'rec-l3-attendance',
      recordType: 'attendance',
      recordCode: 'SC-ATT-09',
      title: 'Attendance & Officer Leave Note (SC-ATT-09)',
      plainTitle: 'Attendance & Missing Finance Officer Note (SC-ATT-09)',
      issuedDate: '2026-08-22',
      authorityRole: 'Committee Chairperson (Fictional)',
      sourceRefId: 'src-l3-committee-pack',
      summary:
        '7 of 9 members attended (quorum: 5 — MET). Finance Officer recorded absent on leave; any capital spend above Rs 1,00,000 requires Finance concurrence note.',
      plainSummary:
        '7 of 9 members attended (5 needed). However, the Finance Officer was away, and repairs above Rs 1 lakh need Finance approval.',
      excerptLines: [
        'Present: 7 / 9 | Quorum (5): MET.',
        'Note: Finance Officer on leave; capital sanctions > Rs 1,00,000 require Finance concurrence.',
      ],
    },
    {
      id: 'rec-l3-resolution',
      recordType: 'resolution',
      recordCode: 'SC-RES-09',
      title: 'Amended Resolution Register (SC-RES-09)',
      plainTitle: 'Signed Amended Decisions (SC-RES-09)',
      issuedDate: '2026-08-22',
      authorityRole: 'Committee Chair & Convener (Fictional)',
      sourceRefId: 'src-l3-committee-pack',
      summary:
        'Resolution 09/1 amended Proposal 1 from 12 bins to 8 twin-bin stations (approved). Resolution 09/2 split Proposal 2: Phase 1 urgent leak patching (Rs 75,000) approved; Phase 2 full roof waterproofing deferred pending Finance Officer concurrence. Resolution 09/3 declined soap purchase because Block Health Grant already supplies soap refills.',
      plainSummary:
        'Approved 8 waste bins (changed down from 12). Split the roof repair: urgent patching (Rs 75,000) approved now, full waterproofing put on hold for Finance approval. Turned down the soap purchase because another grant already covers soap.',
      excerptLines: [
        'SC-RES-09/1 (Approved with Amendment): 8 twin-bin stations approved (reduced from proposed 12).',
        'SC-RES-09/2 (Split): Phase 1 urgent patching (Rs 75,000) APPROVED; Phase 2 full waterproofing DEFERRED for Finance concurrence.',
        'SC-RES-09/3 (Not Adopted): Soap refill purchase declined — already covered under Block Health Grant.',
      ],
    },
    {
      id: 'rec-l3-atr',
      recordType: 'action_taken',
      recordCode: 'SC-ATR-09',
      title: 'Action-Taken Report — September Check (SC-ATR-09)',
      plainTitle: 'September Follow-Up Report (SC-ATR-09)',
      issuedDate: '2026-09-20',
      authorityRole: 'Ward Education & Sanitation Desk (Fictional)',
      sourceRefId: 'src-l3-committee-pack',
      summary:
        '8 twin-bin stations installed and inspected. Phase 1 roof patching completed. Phase 2 full waterproofing file awaiting Finance Officer budget concurrence.',
      plainSummary:
        '8 waste bins are installed. Phase 1 leak patching is done. Phase 2 full roof repair is still waiting on the Finance Officer.',
      excerptLines: [
        'SC-RES-09/1: 8 twin-bin stations delivered & placed (completed per amended count).',
        'SC-RES-09/2 Phase 1: Urgent patching completed. Phase 2: Awaiting Finance Officer concurrence.',
        'SC-RES-09/3: No ward purchase initiated (covered by Block Health Grant).',
      ],
    },
  ],
  reconstructionItems: [
    {
      id: 'item-twin-bins',
      prompt: 'Twin-bin waste stations for Ward Primary School (amended to 8 units)',
      plainPrompt: 'Twin waste bins for the school (changed from 12 to 8)',
      correctStatus: 'decided',
      supportingRecordIds: ['rec-l3-resolution', 'rec-l3-atr'],
      explanation:
        'SC-RES-09/1 formally approved the amended quantity of 8 twin-bin stations, and SC-ATR-09 confirms all 8 were delivered.',
      plainExplanation:
        'Even though the plan asked for 12, the signed decision approved 8 bins (SC-RES-09/1) and 8 were installed (SC-ATR-09).',
      wrongStatusFeedback: {
        pending:
          'The remaining 4 bins were amended out of the resolution, not left pending — 8 bins were fully decided and installed.',
        not_adopted:
          'Amending 12 down to 8 is an approved decision (with amendment), not a rejection.',
      },
    },
    {
      id: 'item-roof-phase2',
      prompt: 'Phase 2 full roof waterproofing of Ward Primary School',
      plainPrompt: 'Phase 2 full school roof waterproofing',
      correctStatus: 'pending',
      supportingRecordIds: ['rec-l3-attendance', 'rec-l3-resolution', 'rec-l3-atr'],
      explanation:
        'Because the Finance Officer was absent (SC-ATT-09) and spends above Rs 1,00,000 require Finance concurrence, SC-RES-09/2 split the roof job and deferred Phase 2; SC-ATR-09 confirms it is still awaiting concurrence.',
      plainExplanation:
        'Because the Finance Officer was away (SC-ATT-09), the big Phase 2 roof work was put on hold (SC-RES-09/2) and is still waiting in the follow-up report (SC-ATR-09).',
      wrongStatusFeedback: {
        decided:
          'Only Phase 1 urgent patching (Rs 75,000) was decided; Phase 2 full waterproofing was deferred pending Finance concurrence.',
        not_adopted:
          'Phase 2 was deferred for financial concurrence, not rejected.',
      },
    },
    {
      id: 'item-soap-duplicate',
      prompt: 'Separate ward procurement of monthly handwash soap refills',
      plainPrompt: 'Buying monthly handwash soap separately through the ward',
      correctStatus: 'not_adopted',
      supportingRecordIds: ['rec-l3-resolution'],
      explanation:
        'SC-RES-09/3 declined the separate ward purchase because soap refills are already supplied under the Block Health Grant.',
      plainExplanation:
        'SC-RES-09/3 turned down buying soap separately because the Block Health Grant already provides it.',
      wrongStatusFeedback: {
        decided:
          'SC-RES-09/3 explicitly declined this duplicate expenditure.',
        pending:
          'It was closed as unnecessary duplication rather than deferred.',
      },
    },
  ],
  branchRules: [
    {
      id: 'branch-l3-exact',
      matchType: 'exact_reconstruction',
      prompt:
        'You caught the 12-to-8 bin amendment and the Phase 1 vs Phase 2 roof split. If a parent counts 8 bins instead of 12 and suspects 4 bins are missing, what record explains the difference?',
      plainPrompt:
        'Great job! If a parent sees 8 bins instead of the 12 on the early plan and thinks 4 are missing, which record clears it up?',
      options: [
        {
          id: 'opt-l3-explain-amendment',
          label: 'Cite Amended Resolution SC-RES-09/1 showing the committee formally reduced the approved count from 12 to 8.',
          plainLabel: 'Show the signed amended decision SC-RES-09/1 reducing the count from 12 to 8.',
          isRecommended: true,
          reasoning:
            'Comparing Agenda SC-AG-09 with Amended Resolution SC-RES-09/1 proves the 8-bin delivery matches what was legally approved.',
          plainReasoning:
            'Showing SC-RES-09/1 proves 8 was the real approved number, not a delivery shortage.',
        },
        {
          id: 'opt-l3-cite-agenda-12',
          label: 'Report 4 bins missing based solely on Agenda SC-AG-09 without checking SC-RES-09/1.',
          plainLabel: 'Report 4 bins missing using only the early meeting plan (SC-AG-09).',
          isRecommended: false,
          reasoning:
            'Relying on an unamended agenda leads to a false discrepancy claim.',
          plainReasoning:
            'Using only the early plan ignores the signed change made during the meeting.',
        },
      ],
    },
    {
      id: 'branch-l3-missed-phase2',
      matchType: 'missed_item_status',
      targetItemId: 'item-roof-phase2',
      prompt:
        'School roof work had two parts: Phase 1 patching finished, while Phase 2 full waterproofing stalled. Which attendance record explains why Phase 2 could not be sanctioned on the spot?',
      plainPrompt:
        'Why could Phase 2 of the roof repair not be approved right away? Check the attendance sheet.',
      options: [
        {
          id: 'opt-l3-finance-note',
          label: 'SC-ATT-09 recorded the Finance Officer absent, blocking immediate sanction above Rs 1,00,000.',
          plainLabel: 'SC-ATT-09 shows the Finance Officer was away, so spending over Rs 1 lakh had to wait.',
          isRecommended: true,
          reasoning:
            'Attendance notes often explain procedural constraints — here, missing Finance concurrence forced a phased split.',
          plainReasoning:
            'The attendance note explains why only the smaller Rs 75,000 patch could pass right away.',
        },
        {
          id: 'opt-l3-soap-grant',
          label: 'Because the Block Health Grant covered roof waterproofing.',
          plainLabel: 'Because the soap grant paid for the roof.',
          isRecommended: false,
          reasoning:
            'The Block Health Grant covered soap refills (SC-RES-09/3), not roof waterproofing.',
          plainReasoning:
            'That grant only covered soap refills, not the school roof.',
        },
      ],
    },
    {
      id: 'branch-l3-default',
      matchType: 'default',
      prompt:
        'What is the golden rule when an agenda proposal is amended or split into phases in the final minutes?',
      plainPrompt:
        'What rule helps when a meeting changes a number or splits a project into two phases?',
      options: [
        {
          id: 'opt-l3-track-final-clauses',
          label: 'Track each clause separately against the signed resolution text rather than copying numbers from the original agenda.',
          plainLabel: 'Check each part separately in the signed decision book instead of copying early plan numbers.',
          isRecommended: true,
          reasoning:
            'Amendments change quantities and phased splits leave one part decided and another pending.',
          plainReasoning:
            'Checking each part separately keeps changed numbers and waiting phases clear.',
        },
        {
          id: 'opt-l3-all-or-nothing',
          label: 'Label the entire agenda proposal "Decided" if Phase 1 started.',
          plainLabel: 'Mark the whole project "Decided" as soon as Phase 1 starts.',
          isRecommended: false,
          reasoning:
            'Collapsing Phase 1 and Phase 2 hides that Phase 2 still awaits budget sanction.',
          plainReasoning:
            'Calling the whole thing finished hides that Phase 2 is still waiting for money.',
        },
      ],
    },
  ],
  verificationStage: {
    prompt:
      'Choose the most accurate verification step for phased school infrastructure records.',
    plainPrompt:
      'Pick the best way to check split or changed school meeting decisions.',
    verificationActions: [
      {
        id: 'ver-l3-phase-table',
        label: 'Publish amended quantities (8 bins) and Phase 1 vs Phase 2 status separately with SC-RES-09 and SC-ATR-09 citations.',
        plainLabel: 'List the changed number (8 bins) and Phase 1 vs Phase 2 status separately with their paper codes.',
        isRecommended: true,
        reasoning:
          'Separating amended scope and phases prevents false shortage claims while keeping Phase 2 accountability visible.',
        plainReasoning:
          'Separating the two phases prevents mix-ups and keeps Phase 2 visible until finished.',
      },
      {
        id: 'ver-l3-skip-atr',
        label: 'Publish only the initial agenda SC-AG-09 because it has the cleanest list of numbers.',
        plainLabel: 'Share only the early plan SC-AG-09 because it looks neater.',
        isRecommended: false,
        reasoning:
          'Agendas show proposals, not final amended resolutions or implementation status.',
        plainReasoning:
          'Early plans do not show what changed or what was actually built.',
      },
    ],
    checklist: [
      {
        id: 'chk-l3-note-amendment',
        label: 'Explicitly record amendments (e.g., 12 proposed -> 8 approved) in summaries.',
        plainLabel: 'Note any number changes (like 12 proposed -> 8 approved).',
        isRecommended: true,
        reasoning: 'Prevents misinterpreting lawful scope reductions as missing deliverables.',
      },
      {
        id: 'chk-l3-separate-phases',
        label: 'Keep Phase 1 (decided) distinct from Phase 2 (pending concurrence).',
        plainLabel: 'Keep finished Phase 1 separate from waiting Phase 2.',
        isRecommended: true,
        reasoning: 'Preserves accurate accountability for deferred phases.',
      },
      {
        id: 'chk-l3-no-staff-pii',
        label: 'Avoid listing personal phone numbers, Aadhaar, or bank details of committee members.',
        plainLabel: 'Leave out personal phone numbers, Aadhaar, or bank details.',
        isRecommended: true,
        reasoning: 'Only official role titles and public record codes belong in minutes summaries.',
      },
    ],
  },
  hints: [
    {
      id: 'hint-l3-records',
      tier: 'nudge',
      stageKey: 'records',
      text: 'Compare the numbers in Agenda SC-AG-09 against the signed edits in SC-RES-09 and SC-ATT-09.',
      plainText: 'Compare the early numbers in SC-AG-09 with the signed edits in SC-RES-09.',
      relatedRecordIds: ['rec-l3-agenda', 'rec-l3-resolution'],
    },
    {
      id: 'hint-l3-reconstruct',
      tier: 'evidence_pointer',
      stageKey: 'reconstruct',
      text: 'Phase 2 roof waterproofing was split out and deferred for Finance Officer concurrence (SC-ATT-09 + SC-RES-09/2 + SC-ATR-09).',
      plainText: 'Phase 2 roof work was put on hold waiting for the Finance Officer (SC-ATT-09, SC-RES-09/2, SC-ATR-09).',
      relatedRecordIds: ['rec-l3-attendance', 'rec-l3-resolution', 'rec-l3-atr'],
    },
    {
      id: 'hint-l3-branch',
      tier: 'elimination',
      stageKey: 'branch',
      text: 'Do not use Agenda SC-AG-09 alone to claim missing bins — always check whether SC-RES-09/1 amended the count.',
      plainText: 'Do not say bins are missing based only on the early plan — check the signed change in SC-RES-09/1.',
      relatedRecordIds: ['rec-l3-resolution'],
    },
    {
      id: 'hint-l3-verify',
      tier: 'nudge',
      stageKey: 'verify',
      text: 'Separate Phase 1 from Phase 2, show the 12 -> 8 amendment clearly, and keep personal details out.',
      plainText: 'Keep Phase 1 and Phase 2 separate, note the 12 -> 8 change, and leave out personal IDs.',
      relatedRecordIds: ['rec-l3-resolution', 'rec-l3-atr'],
    },
  ],
};
