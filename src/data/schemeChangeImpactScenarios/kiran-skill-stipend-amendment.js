export const kiranSkillStipendAmendment = {
  id: 'kiran-skill-stipend-amendment',
  slug: 'kiran-skill-stipend-amendment',
  schemaVersion: '1.0.0',
  isSynthetic: true,
  syntheticBadge: 'Fictional State Scheme · Level 2 Draft & Stale Source Alert',
  level: 'level2',
  levelLabel: 'Level 2 · Draft & Stale Rules',
  plainLevelLabel: 'Level 2 · Unverified & Old Rules',
  title: 'Kiran Youth Skill Stipend: Unverified Draft Addendum & Stale Circular Challenge',
  plainTitle: 'Practice Case 2: Handling Draft Rules & Outdated Circulars in a Skill Stipend',
  summary:
    'Fictional Devbhumi Directorate of Skill & Livelihoods proposes updating Kiran Skill Stipend from KS-2025.1 to KS-2026.3. Practise spotting an unverified draft addendum and a stale (>180 days) baseline circular while protecting pending trainees.',
  plainSummary:
    'Devbhumi State is updating a youth training stipend. One rule note is still an unverified draft and another is over 180 days old. Practise checking how rules change safely.',
  jurisdiction: 'Fictional Devbhumi Directorate of Skill & Livelihoods',
  sourceVersion: 'KS-2026.3-DRAFT (amends KS-2025.1)',
  effectiveDate: '2026-11-15',
  lastReviewedOn: '2026-12-01',
  verificationStatus: 'unverified',
  estimatedMinutes: 8,
  tags: ['Skill Stipend', 'Unverified Draft', 'Stale Source', 'Pending Trainees'],
  sources: [
    {
      id: 'src-ks-2025-stale',
      title: 'Fictional Kiran Skill Stipend Master Circular (Baseline)',
      jurisdiction: 'Devbhumi Directorate of Skill & Livelihoods (Fictional)',
      sourceVersion: 'KS-2025.1',
      effectiveDate: '2025-01-15',
      checkedOn: '2025-04-10',
      verificationStatus: 'verified',
      referenceCode: 'DDSL-KS-2025-01',
      summary:
        'Original baseline circular (last checked >180 days ago — requires re-verification): covers full-time day trainees aged 18–25, requires notarized employer bond, and sets quarterly attendance submission.',
    },
    {
      id: 'src-ks-2026-draft',
      title: 'Fictional Kiran Stipend Draft Amendment Addendum (Unverified)',
      jurisdiction: 'Devbhumi Directorate of Skill & Livelihoods (Fictional)',
      sourceVersion: 'KS-2026.3-DRAFT',
      effectiveDate: '2026-11-15',
      checkedOn: '2026-12-01',
      verificationStatus: 'unverified',
      referenceCode: 'DDSL-KS-DRAFT-03',
      summary:
        'Draft unverified addendum proposing evening-batch inclusion, replacing notarized bonds with a digital portal undertaking, shortening claim windows to 10 days, and pausing unreviewed pending stipends.',
    },
  ],
  versions: {
    prior: {
      versionCode: 'KS-2025.1',
      effectiveDate: '2025-01-15',
      label: 'Prior Rule Version (KS-2025.1)',
      plainLabel: 'Old Rules (Started 15 Jan 2025)',
      summary:
        'Active verified ruleset until final gazette notification of any replacement. Last verification check was 2025-04-10 (stale >180 days).',
      rules: [
        {
          id: 'rule-ks-elig',
          domain: 'eligibility',
          title: 'Full-Time Day Batch Trainees (Ages 18–25)',
          plainTitle: 'Who Can Apply',
          statement:
            'Eligible trainees must be enrolled in accredited full-time day courses aged 18 to 25 with 80% monthly attendance.',
          plainStatement:
            'Day-batch trainees aged 18–25 with at least 80% attendance.',
          sourceId: 'src-ks-2025-stale',
        },
        {
          id: 'rule-ks-docs',
          domain: 'documents',
          title: 'Notarized Employer Apprenticeship Bond',
          plainTitle: 'Required Papers',
          statement:
            'Trainees submit a notarized 3-page paper apprenticeship bond signed by the host workshop and institute.',
          plainStatement:
            'Needed a notarized paper bond signed by the workshop and school.',
          sourceId: 'src-ks-2025-stale',
        },
        {
          id: 'rule-ks-deadlines',
          domain: 'deadlines',
          title: '25-Day Post-Quarter Claim Filing Window',
          plainTitle: 'Submission Deadlines',
          statement:
            'Quarterly attendance sheets and stipend claims may be uploaded within 25 calendar days after quarter close.',
          plainStatement:
            'Had 25 days after each quarter to upload attendance and claim forms.',
          sourceId: 'src-ks-2025-stale',
        },
        {
          id: 'rule-ks-pending',
          domain: 'pending',
          title: 'Continuous Stipend Release During Verification',
          plainTitle: 'Waiting Applications',
          statement:
            'Ongoing enrolled cohorts continue receiving verified monthly releases unless a formal discrepancy notice is issued.',
          plainStatement:
            'Ongoing students keep getting monthly support while routine checks finish.',
          sourceId: 'src-ks-2025-stale',
        },
      ],
    },
    amended: {
      versionCode: 'KS-2026.3-DRAFT',
      effectiveDate: '2026-11-15',
      label: 'Proposed Draft Amendment (KS-2026.3-DRAFT · Unverified)',
      plainLabel: 'Proposed Draft Rules (15 Nov 2026 · Not Yet Official)',
      summary:
        'Unverified draft proposal circulated for consultation. Must be visibly flagged as unverified until officially signed and published.',
      rules: [
        {
          id: 'rule-ks-elig',
          domain: 'eligibility',
          title: 'Adds Evening-Batch ITI Trainees (Ages 18–29)',
          plainTitle: 'Who Could Apply Under Draft',
          statement:
            'Proposes expanding eligibility to accredited evening-batch ITI trainees and raising upper age limit from 25 to 29.',
          plainStatement:
            'Draft proposes adding evening ITI students and raising the age limit to 29.',
          impactType: 'expanded',
          sourceId: 'src-ks-2026-draft',
        },
        {
          id: 'rule-ks-docs',
          domain: 'documents',
          title: 'Portal E-Undertaking Replaces Notarized Bond',
          plainTitle: 'Required Papers Under Draft',
          statement:
            'Proposes replacing the notarized paper bond with an institute-countersigned digital undertaking (never collecting private credentials or PINs).',
          plainStatement:
            'Draft removes the notarized paper bond and uses a simple institute sign-off.',
          impactType: 'simplified',
          sourceId: 'src-ks-2026-draft',
        },
        {
          id: 'rule-ks-deadlines',
          domain: 'deadlines',
          title: 'Tightened 10-Day Post-Quarter Claim Window',
          plainTitle: 'Tighter Deadline Under Draft',
          statement:
            'Shortens the claim filing window from 25 days to 10 calendar days after quarter close, creating high missed-deadline risk for rural institutes.',
          plainStatement:
            'Draft cuts the upload deadline from 25 days to just 10 days.',
          impactType: 'tightened',
          sourceId: 'src-ks-2026-draft',
        },
        {
          id: 'rule-ks-pending',
          domain: 'pending',
          title: 'Proposed Verification Freeze on Pending Q3 Cohorts',
          plainTitle: 'Draft Pause on Waiting Forms',
          statement:
            'Unverified draft proposes pausing pending Q3 stipend claims until institutes re-verify under the new template.',
          plainStatement:
            'Unverified draft suggests pausing waiting Q3 forms until schools re-submit.',
          impactType: 'tightened',
          sourceId: 'src-ks-2026-draft',
        },
      ],
    },
  },
  stages: [
    {
      id: 'stage-ks-diff-audit',
      kind: 'diff_audit',
      title: 'Step 1 · Spot Unverified & Stale Rule Metadata',
      plainTitle: 'Step 1 · Check Whether These Rules Are Verified and Fresh',
      prompt:
        'Before advising fictional trainees on KS-2026.3-DRAFT (Effective 2026-11-15), inspect the source provenance panel. What must an accurate simulator show?',
      plainPrompt:
        'Look at the rule dates and badges. Before trusting the draft changes, what warning must be shown?',
      hints: [
        {
          id: 'hint-ks-1a',
          text: 'Check both sources: DDSL-KS-2025-01 was checked in April 2025 (>180 days ago) and DDSL-KS-DRAFT-03 has verificationStatus: unverified.',
          plainText: 'One rule is older than 180 days, and the 2026 addendum is still marked "Unverified Draft".',
        },
      ],
      options: [
        {
          id: 'opt-ks-1-flag',
          label: 'Flag DDSL-KS-DRAFT-03 as Unverified Draft, flag DDSL-KS-2025-01 as Stale (>180 days), and avoid treating the draft as final law.',
          plainLabel: 'Show warnings that the 2026 draft is unverified and the 2025 rule needs a fresh check.',
          isRecommended: true,
          scoreDelta: 25,
          outcomeTitle: 'Accurate Provenance & Stale-Source Handling',
          explanation:
            'Correct. Both warnings are required: DDSL-KS-2025-01 has exceeded the 180-day freshness threshold, and DDSL-KS-DRAFT-03 is unverified draft material.',
          plainExplanation:
            'Correct! Citizens should always see when a rule is an unverified draft or has not been checked recently.',
          sourceIds: ['src-ks-2025-stale', 'src-ks-2026-draft'],
          nextStageId: 'stage-ks-impact-map',
        },
        {
          id: 'opt-ks-1-final',
          label: 'Treat KS-2026.3-DRAFT as final binding law immediately because it lists a 2026-11-15 effective date.',
          plainLabel: 'Treat the 2026 draft as official right away because it has a November date.',
          isRecommended: false,
          scoreDelta: 5,
          outcomeTitle: 'Premature Reliance on Unverified Draft',
          explanation:
            'A proposed effective date inside a draft document does not make it verified. Unverified content must always be clearly flagged.',
          plainExplanation:
            'An unverified draft should never be shown as final official rules.',
          sourceIds: ['src-ks-2026-draft'],
          nextStageId: 'stage-ks-impact-map',
        },
      ],
    },
    {
      id: 'stage-ks-impact-map',
      kind: 'impact_mapping',
      title: 'Step 2 · Map Draft Impacts Across Eligibility, Documents & Deadlines',
      plainTitle: 'Step 2 · Match Each Trainee Case to the Draft Rule Change',
      prompt:
        'Map each fictional trainee situation to the impact that KS-2026.3-DRAFT would cause if enacted without modification.',
      plainPrompt:
        'Match each student case below to what the proposed draft change would do.',
      hints: [
        {
          id: 'hint-ks-2a',
          text: 'Notice that eligibility expands (evening batch + age 29) and notarized bonds simplify, while deadlines tighten (25d -> 10d) and pending Q3 claims risk freezing.',
          plainText: 'Evening students gain eligibility and bonds get simpler, but deadlines shrink to 10 days.',
        },
      ],
      targets: [
        { id: 'tgt-ks-elig', label: 'Expanded Eligibility (Evening / Age 29)', plainLabel: 'Newly Included Student' },
        { id: 'tgt-ks-doc', label: 'Document Simplified (No Notarized Bond)', plainLabel: 'Easier Paperwork' },
        { id: 'tgt-ks-dead', label: 'Tightened Deadline Risk (25d → 10d)', plainLabel: 'Much Shorter 10-Day Deadline' },
        { id: 'tgt-ks-pend', label: 'Pending Q3 Freeze Risk', plainLabel: 'Waiting Claim Could Be Paused' },
      ],
      items: [
        {
          id: 'item-ks-1',
          caseLabel: 'Farhan (Age 27 · Evening-Batch Electrician Trainee)',
          plainCaseLabel: 'Farhan (Age 27 · Evening ITI Student)',
          detail: 'Excluded under KS-2025.1 age/day-batch limits; covered under KS-2026.3-DRAFT.',
          correctTargetId: 'tgt-ks-elig',
          sourceId: 'src-ks-2026-draft',
          explanation: 'Draft expands upper age to 29 and includes accredited evening ITI batches.',
        },
        {
          id: 'item-ks-2',
          caseLabel: 'Kavita (Struggling to Afford Stamp Paper & Notary Fee)',
          plainCaseLabel: 'Kavita (Cannot Afford Notary Stamp Fee)',
          detail: 'Required to bring a 3-page notarized bond under KS-2025.1.',
          correctTargetId: 'tgt-ks-doc',
          sourceId: 'src-ks-2026-draft',
          explanation: 'Draft replaces the notarized bond with an institute-countersigned undertaking.',
        },
        {
          id: 'item-ks-3',
          caseLabel: 'Remote Block ITI (Submits Attendance Sheets 14 Days After Quarter)',
          plainCaseLabel: 'Village Training Center (Uploads Attendance on Day 14)',
          detail: 'Previously safe within 25 days under KS-2025.1.',
          correctTargetId: 'tgt-ks-dead',
          sourceId: 'src-ks-2026-draft',
          explanation: 'Cutting the window from 25 to 10 days would put Day-14 uploads in late default.',
        },
        {
          id: 'item-ks-4',
          caseLabel: 'Pending Q3 Cohort (42 Trainees Awaiting Monthly Stipend Clearance)',
          plainCaseLabel: '42 Students Waiting for Q3 Stipend Check',
          detail: 'Submitted under verified KS-2025.1 prior to 15 Nov 2026.',
          correctTargetId: 'tgt-ks-pend',
          sourceId: 'src-ks-2026-draft',
          explanation: 'Draft freezes pending Q3 claims pending template re-verification unless amended.',
        },
      ],
      nextStageId: 'stage-ks-branch-freeze',
    },
    {
      id: 'stage-ks-branch-freeze',
      kind: 'branching_decision',
      title: 'Step 3 · Decide Consultation Feedback on Pending Q3 Freeze',
      plainTitle: 'Step 3 · Recommend How to Protect Waiting Q3 Students',
      prompt:
        'During public consultation on KS-2026.3-DRAFT, which rule adjustment protects the 42 pending Q3 trainees while adopting the simpler e-undertaking?',
      plainPrompt:
        'How should the state protect the 42 waiting students while moving to simpler paperwork?',
      hints: [
        {
          id: 'hint-ks-3a',
          text: 'Preserving prior KS-2025.1 processing for already-filed Q3 cohorts avoids sudden stipend interruption.',
          plainText: 'Let Q3 students finish under the 2025 rules instead of pausing their stipends.',
        },
      ],
      options: [
        {
          id: 'opt-ks-3-protect',
          label: 'Process pending Q3 claims under verified KS-2025.1 without freezing, and apply KS-2026.3 only after official gazette verification.',
          plainLabel: 'Keep paying waiting Q3 students under 2025 rules and wait for official approval before starting 2026 rules.',
          isRecommended: true,
          scoreDelta: 25,
          outcomeTitle: 'Protected Pending Cohort & Version Discipline',
          explanation:
            'Protecting already-enrolled Q3 cohorts under KS-2025.1 avoids abrupt payment freezes and prevents applying an unverified draft retroactively.',
          plainExplanation:
            'Good call! Waiting students do not lose support, and draft rules wait until they are officially verified.',
          sourceIds: ['src-ks-2025-stale', 'src-ks-2026-draft'],
          nextStageId: 'stage-ks-branch-deadline',
        },
        {
          id: 'opt-ks-3-freeze',
          label: 'Enforce the unverified Q3 freeze immediately and cut the claim window to 10 days retroactively.',
          plainLabel: 'Pause all Q3 payments now and apply the 10-day limit to past forms.',
          isRecommended: false,
          scoreDelta: 5,
          outcomeTitle: 'Retroactive Tightening Risk',
          explanation:
            'Applying an unverified draft retroactively harms trainees who followed KS-2025.1 timelines in good faith.',
          plainExplanation:
            'Pausing payments using an unverified draft creates unfair delays for students.',
          sourceIds: ['src-ks-2026-draft'],
          nextStageId: 'stage-ks-branch-deadline',
        },
      ],
    },
    {
      id: 'stage-ks-branch-deadline',
      kind: 'branching_decision',
      title: 'Step 4 · Refresh Stale Reference & Deadline Communication',
      plainTitle: 'Step 4 · Fix the Stale 2025 Reference & 10-Day Deadline Notice',
      prompt:
        'What follow-up action resolves the >180-day stale-source warning on DDSL-KS-2025-01 and lowers the 10-day rejection risk?',
      plainPrompt:
        'What step fixes the old 2025 warning and helps rural centers avoid missing deadlines?',
      branchContext: {
        'opt-ks-3-protect':
          'Because you kept Q3 trainees on KS-2025.1, re-verifying DDSL-KS-2025-01 ensures your baseline rulebook is accurate and up to date.',
        'opt-ks-3-freeze':
          'Because freezing Q3 claims under an unverified draft creates backlog pressure, verifying baseline rules and adding transition grace periods becomes urgent.',
      },
      hints: [
        {
          id: 'hint-ks-4a',
          text: 'Re-verify the 2025 baseline circular date and propose a 15-day grace bridge before any 10-day cutoff takes effect.',
          plainText: 'Re-check the 2025 rule source and ask for a grace period before shortening deadlines.',
        },
      ],
      options: [
        {
          id: 'opt-ks-4-verify',
          label: 'Log a verification check for KS-2025.1, keep the Unverified badge on KS-2026.3-DRAFT, and recommend a 25-to-15-day phased transition.',
          plainLabel: 'Re-check the 2025 rule, keep the Draft badge on 2026 rules, and recommend a gradual deadline change.',
          isRecommended: true,
          scoreDelta: 25,
          outcomeTitle: 'Audit-Ready Governance Recommendation',
          explanation:
            'Keeping source provenance transparent and proposing a phased deadline transition balances administrative efficiency with trainee fairness.',
          plainExplanation:
            'Well done! Transparent badges and a gradual deadline change prevent surprises.',
          sourceIds: ['src-ks-2025-stale', 'src-ks-2026-draft'],
          nextStageId: 'stage-ks-debrief',
        },
        {
          id: 'opt-ks-4-hide',
          label: 'Hide the "checkedOn" date and remove the unverified warning so the page looks cleaner.',
          plainLabel: 'Hide the old check date and draft warning so the screen looks simpler.',
          isRecommended: false,
          scoreDelta: 5,
          outcomeTitle: 'Hidden Provenance Risks Misinformation',
          explanation:
            'Concealing stale dates and unverified status violates civic transparency and exposes applicants to relying on unconfirmed rules.',
          plainExplanation:
            'Hiding draft warnings and dates makes it easy for people to trust unconfirmed rules.',
          sourceIds: ['src-ks-2026-draft'],
          nextStageId: 'stage-ks-debrief',
        },
      ],
    },
    {
      id: 'stage-ks-debrief',
      kind: 'debrief',
      title: 'Step 5 · Amendment Impact Debrief & Citation Log',
      plainTitle: 'Step 5 · Practice Summary & Rule Sources',
      prompt:
        'Review how unverified drafts and stale circulars affect eligibility, documents, deadlines, and pending trainees.',
      plainPrompt:
        'Review your choices and see the exact fictional rule versions cited.',
    },
  ],
};
