export const nirmalJalSubsidyAmendment = {
  id: 'nirmal-jal-subsidy-amendment',
  slug: 'nirmal-jal-subsidy-amendment',
  schemaVersion: '1.0.0',
  isSynthetic: true,
  syntheticBadge: 'Fictional Municipal Scheme · Level 1 Amendment',
  level: 'level1',
  levelLabel: 'Level 1 · Core Rule Update',
  plainLevelLabel: 'Level 1 · Basic Rule Change',
  title: 'Nirmal Jal Household Water Subsidy: Digital Meter & Income Ceiling Amendment',
  plainTitle: 'Practice Case 1: Updated Rules for the Household Water Subsidy',
  summary:
    'Fictional Suryapur Municipal Corporation updates its Nirmal Jal Water Subsidy from version NJ-2024.1 to NJ-2026.2. Compare preserved prior rules with the amended rules across eligibility, documents, deadlines, and pending applications.',
  plainSummary:
    'Suryapur City updated its water bill discount rules on 1 Oct 2026. Practise checking who qualifies, which papers changed, new deadlines, and what happens to pending forms.',
  jurisdiction: 'Fictional Suryapur Municipal Corporation (Water Supply & Welfare Wing)',
  sourceVersion: 'NJ-2026.2 (supersedes NJ-2024.1)',
  effectiveDate: '2026-10-01',
  lastReviewedOn: '2026-11-25',
  verificationStatus: 'verified',
  estimatedMinutes: 6,
  tags: ['Water Subsidy', 'Grandfathering', 'Document Simplification', 'Pending Queue'],
  sources: [
    {
      id: 'src-nj-2024',
      title: 'Fictional Nirmal Jal Water Subsidy Scheme Guidelines (Original)',
      jurisdiction: 'Suryapur Municipal Corporation (Fictional)',
      sourceVersion: 'NJ-2024.1',
      effectiveDate: '2024-04-01',
      checkedOn: '2026-11-25',
      verificationStatus: 'verified',
      referenceCode: 'SMC-WS-2024-01',
      summary:
        'Baseline rulebook setting the annual household income ceiling at ₹2.40 lakh, requiring a ward-officer paper certificate, and allowing 30 days to cure incomplete forms.',
    },
    {
      id: 'src-nj-2026',
      title: 'Fictional Nirmal Jal First Amendment Notification (2026)',
      jurisdiction: 'Suryapur Municipal Corporation (Fictional)',
      sourceVersion: 'NJ-2026.2',
      effectiveDate: '2026-10-01',
      checkedOn: '2026-11-25',
      verificationStatus: 'verified',
      referenceCode: 'SMC-WS-2026-14',
      summary:
        'Raises income ceiling to ₹3.00 lakh, replaces ward-officer paper certificates with a meter photo plus self-declaration, shortens new cure windows to 15 days, and grandfathers pre-effective-date pending files.',
    },
  ],
  versions: {
    prior: {
      versionCode: 'NJ-2024.1',
      effectiveDate: '2024-04-01',
      label: 'Prior Rule Version (NJ-2024.1)',
      plainLabel: 'Old Rules (Started 1 Apr 2024)',
      summary:
        'Applied to applications filed between 1 April 2024 and 30 September 2026. Preserved for pending queue evaluation and audit trails.',
      rules: [
        {
          id: 'rule-nj-elig',
          domain: 'eligibility',
          title: 'Household Income & Metered Connection',
          plainTitle: 'Who Can Apply',
          statement:
            'Annual household income must not exceed ₹2,40,000, and the dwelling must hold an active domestic water meter connection.',
          plainStatement:
            'Family income up to ₹2.40 lakh per year with an active home water meter.',
          sourceId: 'src-nj-2024',
        },
        {
          id: 'rule-nj-docs',
          domain: 'documents',
          title: 'Paper Ward-Officer Verification Certificate',
          plainTitle: 'Required Papers',
          statement:
            'Applicants had to attach a signed paper residence-and-income certificate countersigned by the Ward Revenue Officer plus 3 monthly paper bills.',
          plainStatement:
            'Needed a signed paper certificate from the ward officer and 3 paper water bills.',
          sourceId: 'src-nj-2024',
        },
        {
          id: 'rule-nj-deadlines',
          domain: 'deadlines',
          title: '30-Day Objection & Cure Window',
          plainTitle: 'Submission & Fix Deadlines',
          statement:
            'Applicants notified of missing papers had 30 calendar days from the defect notice to submit corrections; annual renewal closed on 31 October.',
          plainStatement:
            'Had 30 days to fix missing papers; yearly renewal closed on 31 Oct.',
          sourceId: 'src-nj-2024',
        },
        {
          id: 'rule-nj-pending',
          domain: 'pending',
          title: 'Standard FIFO Queue Processing',
          plainTitle: 'Waiting Applications',
          statement:
            'All pending applications were evaluated strictly under NJ-2024.1 checklist rules with manual ward-counter verification.',
          plainStatement:
            'All waiting forms followed the 2024 paper checklist in order of receipt.',
          sourceId: 'src-nj-2024',
        },
      ],
    },
    amended: {
      versionCode: 'NJ-2026.2',
      effectiveDate: '2026-10-01',
      label: 'Amended Rule Version (NJ-2026.2)',
      plainLabel: 'New Rules (Starts 1 Oct 2026)',
      summary:
        'Governs new applications filed on or after 1 October 2026, with explicit transitional protection for applications filed before that date.',
      rules: [
        {
          id: 'rule-nj-elig',
          domain: 'eligibility',
          title: 'Raised Ceiling + Tenant Sub-Meter Inclusion',
          plainTitle: 'Who Can Apply Now',
          statement:
            'Annual household income ceiling rises to ₹3,00,000, and registered low-income tenants with a landlord-verified sub-meter become eligible.',
          plainStatement:
            'Income limit rises to ₹3.00 lakh per year, and tenants with a sub-meter can now apply.',
          impactType: 'expanded',
          sourceId: 'src-nj-2026',
        },
        {
          id: 'rule-nj-docs',
          domain: 'documents',
          title: 'Self-Declaration & Meter Photo Replaces Officer Paperwork',
          plainTitle: 'Required Papers Now',
          statement:
            'Ward-officer paper certificate is removed; applicants submit a signed self-declaration and one dated photo of the water meter serial plate (no real personal ID numbers requested here).',
          plainStatement:
            'No ward officer paper needed now. Submit a signed self-declaration and a photo of the water meter.',
          impactType: 'simplified',
          sourceId: 'src-nj-2026',
        },
        {
          id: 'rule-nj-deadlines',
          domain: 'deadlines',
          title: '15-Day Cure Window for New Filings; 15 Nov Renewal',
          plainTitle: 'New Deadlines',
          statement:
            'New filings after 1 Oct 2026 receive a shorter 15-day defect-cure window, while annual renewal shifts from 31 Oct to 15 Nov.',
          plainStatement:
            'New forms get 15 days (down from 30) to fix errors; yearly renewal extends to 15 Nov.',
          impactType: 'modified',
          sourceId: 'src-nj-2026',
        },
        {
          id: 'rule-nj-pending',
          domain: 'pending',
          title: 'Grandfathered Pre-Oct-1 Queue with 30-Day Meter Bridge',
          plainTitle: 'What Happens to Waiting Forms',
          statement:
            'Applications submitted before 1 Oct 2026 keep their 30-day cure window and need NOT re-file; if missing a meter photo, staff grant a 30-day transitional bridge.',
          plainStatement:
            'Forms sent before 1 Oct 2026 stay valid without re-applying and keep the 30-day fix window.',
          impactType: 'grandfathered',
          sourceId: 'src-nj-2026',
        },
      ],
    },
  },
  stages: [
    {
      id: 'stage-nj-diff-audit',
      kind: 'diff_audit',
      title: 'Step 1 · Audit the Versioned Rule Amendment',
      plainTitle: 'Step 1 · Check What Changed Between 2024 and 2026',
      prompt:
        'Compare NJ-2024.1 (Effective 2024-04-01) and NJ-2026.2 (Effective 2026-10-01) above. Which statement accurately describes how pending applications filed on 25 September 2026 are treated?',
      plainPrompt:
        'Look at the old and new rules above. If a family sent their form on 25 September 2026 (before the 1 Oct switch), what happens to it?',
      hints: [
        {
          id: 'hint-nj-1a',
          text: 'Check the Pending Applications row in Amended Version NJ-2026.2 (Effective 2026-10-01) and reference SMC-WS-2026-14.',
          plainText: 'Look at the "What Happens to Waiting Forms" box under the new 2026 rules.',
        },
        {
          id: 'hint-nj-1b',
          text: 'Grandfathering preserves prior filing rights instead of cancelling queues on the effective date.',
          plainText: 'Waiting forms do not get cancelled on 1 Oct—they keep their old rights.',
        },
      ],
      options: [
        {
          id: 'opt-nj-1-correct',
          label: 'They stay in the active queue without re-filing and keep the 30-day cure window under the transitional bridge.',
          plainLabel: 'Their form stays valid, they do not need to apply again, and they keep 30 days to fix errors.',
          isRecommended: true,
          scoreDelta: 25,
          outcomeTitle: 'Accurate Version-Transition Reading',
          explanation:
            'Correct. SMC-WS-2026-14 explicitly preserves pre-2026-10-01 applications in the queue, retains their 30-day cure window from NJ-2024.1, and provides a 30-day bridge if a meter photo is still needed.',
          plainExplanation:
            'Correct! Forms filed before 1 October 2026 are protected so families do not lose their place in line.',
          sourceIds: ['src-nj-2024', 'src-nj-2026'],
          nextStageId: 'stage-nj-impact-map',
        },
        {
          id: 'opt-nj-1-reject',
          label: 'They are automatically rejected on 1 October 2026 so applicants must submit fresh forms under NJ-2026.2.',
          plainLabel: 'All waiting forms are cancelled on 1 October and everyone must apply again.',
          isRecommended: false,
          scoreDelta: 5,
          outcomeTitle: 'Missed Transitional Grandfathering Clause',
          explanation:
            'Not quite. Cancelling pending filings on an amendment effective date would violate SMC-WS-2026-14, which explicitly grandfathers pre-1 October 2026 filings.',
          plainExplanation:
            'Not quite. The 2026 rule protects waiting forms so people do not have to start over.',
          sourceIds: ['src-nj-2026'],
          nextStageId: 'stage-nj-impact-map',
        },
        {
          id: 'opt-nj-1-paper',
          label: 'They must still obtain a signed Ward Revenue Officer paper certificate even after 1 October 2026.',
          plainLabel: 'They must still visit the ward officer for a paper certificate.',
          isRecommended: false,
          scoreDelta: 10,
          outcomeTitle: 'Overlooked Document Simplification',
          explanation:
            'NJ-2026.2 removes the Ward Revenue Officer paper certificate requirement and lets pending cases cure missing verification with a meter photo.',
          plainExplanation:
            'The new 2026 rule removed the paper certificate from the ward officer to save trips.',
          sourceIds: ['src-nj-2026'],
          nextStageId: 'stage-nj-impact-map',
        },
      ],
    },
    {
      id: 'stage-nj-impact-map',
      kind: 'impact_mapping',
      title: 'Step 2 · Classify Case Impacts Across Four Pillars',
      plainTitle: 'Step 2 · Match Each Household Case to the Right Rule Effect',
      prompt:
        'Assign each fictional household case below to the primary rule impact triggered by NJ-2026.2 (Effective 2026-10-01).',
      plainPrompt:
        'For each fictional family below, pick how the 1 Oct 2026 rule update affects them.',
      hints: [
        {
          id: 'hint-nj-2a',
          text: 'Compare the application filing date against 2026-10-01 before picking between prior (15/30-day) deadlines and grandfathered queues.',
          plainText: 'Check the date the family applied—before 1 Oct uses old protections; on or after 1 Oct uses new rules.',
        },
      ],
      targets: [
        { id: 'tgt-nj-elig', label: 'Eligibility Expanded (Newly Included)', plainLabel: 'Now Eligible Under New Rules' },
        { id: 'tgt-nj-doc', label: 'Document Simplified (No Paper Cert)', plainLabel: 'Easier Papers (Meter Photo Only)' },
        { id: 'tgt-nj-dead', label: 'Shortened 15-Day Cure Deadline', plainLabel: 'Shorter 15-Day Fix Window' },
        { id: 'tgt-nj-pend', label: 'Pending File Grandfathered', plainLabel: 'Old Form Protected in Queue' },
      ],
      items: [
        {
          id: 'item-nj-1',
          caseLabel: 'Rao Household (Applied 12 Oct 2026 · Income ₹2.75 lakh · Tenant Sub-Meter)',
          plainCaseLabel: 'Rao Family (Applied 12 Oct 2026 · Income ₹2.75 lakh · Tenant)',
          detail: 'Previously above the ₹2.40 lakh ceiling and excluded as tenants under NJ-2024.1.',
          correctTargetId: 'tgt-nj-elig',
          sourceId: 'src-nj-2026',
          explanation: 'NJ-2026.2 raises the ceiling to ₹3.00 lakh and includes tenants with landlord-verified sub-meters.',
        },
        {
          id: 'item-nj-2',
          caseLabel: 'Mehta Household (Preparing New Form on 5 Oct 2026)',
          plainCaseLabel: 'Mehta Family (Starting a New Form on 5 Oct 2026)',
          detail: 'Asking whether they still need to queue at the Ward Revenue Officer counter for a paper stamp.',
          correctTargetId: 'tgt-nj-doc',
          sourceId: 'src-nj-2026',
          explanation: 'NJ-2026.2 replaces the ward-officer paper certificate with a self-declaration and meter photo.',
        },
        {
          id: 'item-nj-3',
          caseLabel: 'Ansari Household (Applied 4 Oct 2026 · Received Defect Alert 10 Oct)',
          plainCaseLabel: 'Ansari Family (Applied 4 Oct 2026 · Got Error Notice 10 Oct)',
          detail: 'Blurry meter photo flagged on an application filed after the effective date.',
          correctTargetId: 'tgt-nj-dead',
          sourceId: 'src-nj-2026',
          explanation: 'New applications filed on or after 2026-10-01 get 15 calendar days (not 30) to cure defects.',
        },
        {
          id: 'item-nj-4',
          caseLabel: 'Devi Household (Applied 18 Sep 2026 · Still Pending Verification)',
          plainCaseLabel: 'Devi Family (Applied 18 Sep 2026 · Still Waiting)',
          detail: 'Submitted under NJ-2024.1 before the effective date; ward counter has not cleared the backlog.',
          correctTargetId: 'tgt-nj-pend',
          sourceId: 'src-nj-2024',
          explanation: 'Pre-effective-date filings remain valid in the queue and retain the 30-day NJ-2024.1 cure guarantee.',
        },
      ],
      nextStageId: 'stage-nj-branch-queue',
    },
    {
      id: 'stage-nj-branch-queue',
      kind: 'branching_decision',
      title: 'Step 3 · Handle Pending Backlog at the Cutover Date',
      plainTitle: 'Step 3 · Decide What to Do with Waiting Paper Forms',
      prompt:
        'It is 1 October 2026. 180 households applied in September under NJ-2024.1 without a meter photo (only paper bills). What operational transition should the fictional helpdesk apply?',
      plainPrompt:
        'On 1 Oct 2026, 180 families are still waiting with September forms that only have paper bills. What should the helpdesk do?',
      hints: [
        {
          id: 'hint-nj-3a',
          text: 'SMC-WS-2026-14 requires preserving queue position while offering a 30-day bridge to add missing meter photos.',
          plainText: 'Keep their spot in line and give them 30 days to add a meter photo.',
        },
      ],
      options: [
        {
          id: 'opt-nj-3-bridge',
          label: 'Keep all 180 files in queue, honour NJ-2024.1 rules, and send a 30-day bridge request for a meter photo.',
          plainLabel: 'Keep all 180 forms in line and give them 30 days to send a meter photo.',
          isRecommended: true,
          scoreDelta: 25,
          outcomeTitle: 'Continuity-Preserving Transition Selected',
          explanation:
            'By honouring NJ-2024.1 rights and opening a 30-day meter bridge, zero applicants lose queue seniority while records align with NJ-2026.2.',
          plainExplanation:
            'Good choice! Families keep their place in line and have 30 days to add the photo.',
          sourceIds: ['src-nj-2024', 'src-nj-2026'],
          nextStageId: 'stage-nj-branch-comms',
        },
        {
          id: 'opt-nj-3-reapply',
          label: 'Close the 180 pending files as "outdated rule version" and ask households to re-apply from scratch.',
          plainLabel: 'Close the 180 waiting forms and tell families to apply all over again.',
          isRecommended: false,
          scoreDelta: 5,
          outcomeTitle: 'Avoidable Queue Disruption Risk',
          explanation:
            'Closing pre-effective-date applications contradicts SMC-WS-2026-14 grandfathering and creates unnecessary repeat visits and missed subsidy cycles.',
          plainExplanation:
            'Closing waiting forms breaks the 2026 protection rule and forces families to make extra trips.',
          sourceIds: ['src-nj-2026'],
          nextStageId: 'stage-nj-branch-comms',
        },
      ],
    },
    {
      id: 'stage-nj-branch-comms',
      kind: 'branching_decision',
      title: 'Step 4 · Plain-Language Notice & Renewal Deadline Alignment',
      plainTitle: 'Step 4 · Warn Citizens Clearly About the Shorter Fix Window',
      prompt:
        'A citizen portal banner still displays the old 2024 text ("30 days to fix errors · Renew by 31 October"). What update prevents accidental rejections under NJ-2026.2?',
      plainPrompt:
        'The website still shows old 2024 dates ("30 days to fix errors"). What update helps new applicants avoid missing deadlines?',
      branchContext: {
        'opt-nj-3-bridge':
          'Because you preserved the 180 grandfathered September applications, the notice must distinguish pre-Oct-1 (30-day cure) from post-Oct-1 (15-day cure) filings.',
        'opt-nj-3-reapply':
          'Because closing September files risked forcing citizens into the post-Oct-1 queue, accurate deadline labels are even more critical to avoid sudden 15-day rejections.',
      },
      hints: [
        {
          id: 'hint-nj-4a',
          text: 'Always pair changed deadlines with the exact effective date (2026-10-01) and preserve a link to prior-version rules for pending cases.',
          plainText: 'Show both dates side by side with "Before 1 Oct 2026" and "From 1 Oct 2026".',
        },
      ],
      options: [
        {
          id: 'opt-nj-4-dual-label',
          label: 'Publish dual-dated labels: NJ-2024.1 (pre-2026-10-01 filings: 30-day cure) and NJ-2026.2 (from 2026-10-01: 15-day cure, renewal by 15 Nov).',
          plainLabel: 'Show clear dates for both versions: 30 days for forms before 1 Oct, and 15 days for forms from 1 Oct onward.',
          isRecommended: true,
          scoreDelta: 25,
          outcomeTitle: 'Clear Versioned Notice Published',
          explanation:
            'Labeling both effective dates prevents pre-amendment applicants from panicking while alerting new applicants to the 15-day cure deadline under SMC-WS-2026-14.',
          plainExplanation:
            'Great! Showing both dates keeps old applicants calm and helps new applicants meet the 15-day deadline.',
          sourceIds: ['src-nj-2024', 'src-nj-2026'],
          nextStageId: 'stage-nj-debrief',
        },
        {
          id: 'opt-nj-4-overwrite',
          label: 'Delete all mentions of NJ-2024.1 immediately and display only "15 days to fix errors".',
          plainLabel: 'Erase the 2024 rules completely and only show "15 days".',
          isRecommended: false,
          scoreDelta: 5,
          outcomeTitle: 'Prior Version Context Lost',
          explanation:
            'Erasing prior rule versions hides the 30-day protection owed to grandfathered September applicants and breaks audit traceability.',
          plainExplanation:
            'Hiding the old 2024 rules makes waiting families think they lost their 30-day protection.',
          sourceIds: ['src-nj-2024'],
          nextStageId: 'stage-nj-debrief',
        },
      ],
    },
    {
      id: 'stage-nj-debrief',
      kind: 'debrief',
      title: 'Step 5 · Amendment Impact Debrief & Citation Log',
      plainTitle: 'Step 5 · Practice Summary & Rule Sources',
      prompt:
        'Review how version NJ-2026.2 changed eligibility, documents, deadlines, and pending applications while preserving NJ-2024.1.',
      plainPrompt:
        'Look back at your choices and see which fictional rules backed each answer.',
    },
  ],
};
