export const suhanaSeniorPassAmendment = {
  id: 'suhana-senior-pass-amendment',
  slug: 'suhana-senior-pass-amendment',
  schemaVersion: '1.0.0',
  isSynthetic: true,
  syntheticBadge: 'Fictional Metropolitan Scheme · Level 3 Multi-Rule Transition',
  level: 'level3',
  levelLabel: 'Level 3 · Complex Transition',
  plainLevelLabel: 'Level 3 · Multi-Step Rule Switch',
  title: 'Suhana Senior Mobility & Caregiver Pass: Multi-Rule Split-Queue Amendment',
  plainTitle: 'Practice Case 3: Complex Rule Switch for Senior & Caregiver Bus Passes',
  summary:
    'Fictional Indrapur Metropolitan Transit & Social Welfare Board amends Suhana Senior Pass from SM-2023.2 to SM-2026.4. Navigate caregiver companion eligibility, accessible proxy document rules, split paper/digital renewal deadlines, and 90-day pass transition bridges.',
  plainSummary:
    'Indrapur City updated senior bus passes on 1 Dec 2026 to cover companions and proxy renewals, with split deadlines for paper and online queues.',
  jurisdiction: 'Fictional Indrapur Metropolitan Transit & Social Welfare Board',
  sourceVersion: 'SM-2026.4 (supersedes SM-2023.2)',
  effectiveDate: '2026-12-01',
  lastReviewedOn: '2026-12-10',
  verificationStatus: 'verified',
  estimatedMinutes: 9,
  tags: ['Senior Mobility', 'Caregiver Companion', 'Split Deadlines', 'Accessibility'],
  sources: [
    {
      id: 'src-sm-2023',
      title: 'Fictional Suhana Senior Citizen Transit Pass Rules (2023 Edition)',
      jurisdiction: 'Indrapur Transit & Social Welfare Board (Fictional)',
      sourceVersion: 'SM-2023.2',
      effectiveDate: '2023-06-01',
      checkedOn: '2026-12-10',
      verificationStatus: 'verified',
      referenceCode: 'IMTSB-SP-2023-02',
      summary:
        'Covered residents aged 65+ only (no companion pass), required in-person biometric counter renewal every 12 months, and closed appeals 14 days after expiry.',
    },
    {
      id: 'src-sm-2026',
      title: 'Fictional Suhana Senior & Caregiver Mobility Amendment Order (2026)',
      jurisdiction: 'Indrapur Transit & Social Welfare Board (Fictional)',
      sourceVersion: 'SM-2026.4',
      effectiveDate: '2026-12-01',
      checkedOn: '2026-12-10',
      verificationStatus: 'verified',
      referenceCode: 'IMTSB-SP-2026-09',
      summary:
        'Lowers senior eligibility to 60+, adds a companion rider endorsement for seniors needing mobility support, allows caregiver proxy paper renewal without in-person visit, sets a 45-day renewal grace period, and grants a 90-day bridge for pending paper/digital queues.',
    },
  ],
  versions: {
    prior: {
      versionCode: 'SM-2023.2',
      effectiveDate: '2023-06-01',
      label: 'Prior Rule Version (SM-2023.2)',
      plainLabel: 'Old Rules (Started 1 Jun 2023)',
      summary:
        'Preserved for existing passes issued up to 30 November 2026 and for pending November counter renewals.',
      rules: [
        {
          id: 'rule-sm-elig',
          domain: 'eligibility',
          title: 'Age 65+ Individual Pass Only',
          plainTitle: 'Who Could Apply',
          statement:
            'Restricted to city residents aged 65 or older; accompanying caregivers had to buy full-fare tickets.',
          plainStatement:
            'Only people aged 65 or older qualified; companions paid full bus fare.',
          sourceId: 'src-sm-2023',
        },
        {
          id: 'rule-sm-docs',
          domain: 'documents',
          title: 'Mandatory In-Person Counter Visit & Passbook Stamp',
          plainTitle: 'Required Papers & Visit',
          statement:
            'Required the senior applicant to appear in person at a zonal depot counter with two photographs for annual stamping.',
          plainStatement:
            'Seniors had to visit a depot counter in person every year with two photos.',
          sourceId: 'src-sm-2023',
        },
        {
          id: 'rule-sm-deadlines',
          domain: 'deadlines',
          title: '14-Day Post-Expiry Renewal Grace',
          plainTitle: 'Renewal Deadlines',
          statement:
            'Expired passes lost continuity if not renewed within 14 calendar days of the expiry date.',
          plainStatement:
            'Had only 14 days after expiry to renew before the pass stopped working.',
          sourceId: 'src-sm-2023',
        },
        {
          id: 'rule-sm-pending',
          domain: 'pending',
          title: 'Manual Paper Queue With No Proxy Option',
          plainTitle: 'Waiting Applications',
          statement:
            'Pending depot paper forms sat on hold until the senior appeared personally at the counter.',
          plainStatement:
            'Waiting paper forms stayed stuck until the senior visited in person.',
          sourceId: 'src-sm-2023',
        },
      ],
    },
    amended: {
      versionCode: 'SM-2026.4',
      effectiveDate: '2026-12-01',
      label: 'Amended Rule Version (SM-2026.4)',
      plainLabel: 'New Rules (Starts 1 Dec 2026)',
      summary:
        'Effective 1 December 2026 with accessibility accommodations, caregiver companion coverage, and a 90-day transitional validity bridge.',
      rules: [
        {
          id: 'rule-sm-elig',
          domain: 'eligibility',
          title: 'Age 60+ Plus Caregiver Companion Endorsement',
          plainTitle: 'Who Qualifies Now',
          statement:
            'Lowers eligibility age to 60+ and adds a zero-fare companion endorsement when a mobility or visual support need is noted.',
          plainStatement:
            'Now covers people aged 60+ and includes a free companion ride for seniors needing support.',
          impactType: 'expanded',
          sourceId: 'src-sm-2026',
        },
        {
          id: 'rule-sm-docs',
          domain: 'documents',
          title: 'Accessible Caregiver Proxy Authorization Form',
          plainTitle: 'New Proxy Option (No Forced Visit)',
          statement:
            'Homebound seniors may authorize a named caregiver using a signed proxy consent slip and one ward-clinic/post-office verification tick—no in-person depot queue needed.',
          plainStatement:
            'Seniors who cannot travel can let a caregiver submit a simple signed proxy slip instead.',
          impactType: 'simplified',
          sourceId: 'src-sm-2026',
        },
        {
          id: 'rule-sm-deadlines',
          domain: 'deadlines',
          title: '45-Day Renewal Grace + Split Digital/Paper Cutover',
          plainTitle: 'Longer Grace & Split Deadlines',
          statement:
            'Extends renewal grace from 14 to 45 days; online proxy renewals process within 5 working days while legacy paper depot packets receive until 28 Feb 2027.',
          plainStatement:
            'Grace period grows from 14 to 45 days; paper depot forms stay accepted until 28 Feb 2027.',
          impactType: 'modified',
          sourceId: 'src-sm-2026',
        },
        {
          id: 'rule-sm-pending',
          domain: 'pending',
          title: '90-Day Validity Bridge & Auto-Migration to Age 60+ Tier',
          plainTitle: 'Bridge for Waiting & Old Cards',
          statement:
            'All pending November counter packets and active SM-2023.2 cards remain valid for 90 days through 28 Feb 2027 and convert without re-applying.',
          plainStatement:
            'Old cards and waiting November forms stay valid for 90 days (until 28 Feb 2027) automatically.',
          impactType: 'grandfathered',
          sourceId: 'src-sm-2026',
        },
      ],
    },
  },
  stages: [
    {
      id: 'stage-sm-diff-audit',
      kind: 'diff_audit',
      title: 'Step 1 · Audit Multi-Rule Accessibility & Transition Changes',
      plainTitle: 'Step 1 · Check How the Dec 2026 Rules Help Homebound Seniors',
      prompt:
        'Review SM-2023.2 (Effective 2023-06-01) vs SM-2026.4 (Effective 2026-12-01). Which statement accurately reflects how homebound seniors with pending November renewals are handled?',
      plainPrompt:
        'Look at the old and new rules. How does the Dec 2026 update help a homebound senior whose November renewal form is still waiting?',
      hints: [
        {
          id: 'hint-sm-1a',
          text: 'Check both Documents (proxy authorization) and Pending Applications (90-day validity bridge through 2027-02-28).',
          plainText: 'Look at the "New Proxy Option" and "Bridge for Waiting & Old Cards" rules under 2026.',
        },
      ],
      options: [
        {
          id: 'opt-sm-1-bridge',
          label: 'Their SM-2023.2 card stays valid under the 90-day bridge until 28 Feb 2027, and a caregiver can complete the proxy slip.',
          plainLabel: 'Their old card stays valid until 28 Feb 2027 and a caregiver can finish the renewal for them.',
          isRecommended: true,
          scoreDelta: 25,
          outcomeTitle: 'Accurate Accessibility & Bridge Interpretation',
          explanation:
            'IMTSB-SP-2026-09 grants a 90-day validity bridge for pending November renewals and active SM-2023.2 cards while removing the mandatory in-person visit.',
          plainExplanation:
            'Correct! Both the 90-day validity bridge and the caregiver proxy rule protect homebound seniors.',
          sourceIds: ['src-sm-2023', 'src-sm-2026'],
          nextStageId: 'stage-sm-impact-map',
        },
        {
          id: 'opt-sm-1-inperson',
          label: 'They must still visit the depot counter in person within 14 days of expiry or lose the pass.',
          plainLabel: 'They must still go to the bus depot in person within 14 days.',
          isRecommended: false,
          scoreDelta: 5,
          outcomeTitle: 'Applied Superseded SM-2023.2 Rule',
          explanation:
            'The 14-day expiry cap and mandatory in-person visit were replaced on 1 Dec 2026 by the 45-day grace period, proxy option, and 90-day bridge.',
          plainExplanation:
            'That was the old 2023 rule! The new 2026 rule removes the forced depot visit.',
          sourceIds: ['src-sm-2026'],
          nextStageId: 'stage-sm-impact-map',
        },
      ],
    },
    {
      id: 'stage-sm-impact-map',
      kind: 'impact_mapping',
      title: 'Step 2 · Map Four Rider Scenarios to Amendment Rules',
      plainTitle: 'Step 2 · Match Each Rider Situation to the Rule Change',
      prompt:
        'Classify each fictional rider or caregiver scenario under SM-2026.4 (Effective 2026-12-01).',
      plainPrompt:
        'For each rider below, pick the rule change from 1 Dec 2026 that applies.',
      hints: [
        {
          id: 'hint-sm-2a',
          text: 'Age 62 riders and companion endorsements map to Eligibility; proxy slips map to Documents; 45-day grace maps to Deadlines; November cards map to Pending Bridge.',
          plainText: 'Age 60+ & companions = Eligibility; Proxy slip = Documents; 45-day window = Deadlines.',
        },
      ],
      targets: [
        { id: 'tgt-sm-elig', label: 'Expanded Age 60+ / Companion Eligibility', plainLabel: 'New Age 60+ or Companion Rule' },
        { id: 'tgt-sm-doc', label: 'Caregiver Proxy Document Route', plainLabel: 'Caregiver Proxy Paper Option' },
        { id: 'tgt-sm-dead', label: 'Extended 45-Day Renewal Grace', plainLabel: 'Longer 45-Day Grace Window' },
        { id: 'tgt-sm-pend', label: '90-Day Pending / Legacy Bridge', plainLabel: '90-Day Validity Bridge' },
      ],
      items: [
        {
          id: 'item-sm-1',
          caseLabel: 'Nandini (Age 62 · Applying for First Pass) + Companion Aide',
          plainCaseLabel: 'Nandini (Age 62) + Her Caregiver Helper',
          detail: 'Previously ineligible below age 65 under SM-2023.2.',
          correctTargetId: 'tgt-sm-elig',
          sourceId: 'src-sm-2026',
          explanation: 'SM-2026.4 lowers eligibility to 60+ and covers companion riders when support is needed.',
        },
        {
          id: 'item-sm-2',
          caseLabel: 'Shankar (Age 78 · Uses Wheelchair · Cannot Queue at Depot)',
          plainCaseLabel: 'Shankar (Age 78 · Uses Wheelchair · Homebound)',
          detail: 'Needs renewal without an exhausting in-person bus depot trip.',
          correctTargetId: 'tgt-sm-doc',
          sourceId: 'src-sm-2026',
          explanation: 'Accessible caregiver proxy authorization replaces mandatory in-person appearance.',
        },
        {
          id: 'item-sm-3',
          caseLabel: 'Kesar (Pass Expired 22 Days Ago · Renewing on 12 Dec 2026)',
          plainCaseLabel: 'Kesar (Pass Expired 22 Days Ago)',
          detail: 'Would have lost pass continuity after day 14 under SM-2023.2.',
          correctTargetId: 'tgt-sm-dead',
          sourceId: 'src-sm-2026',
          explanation: 'The extended 45-day renewal grace period keeps Kesar eligible for continuous renewal.',
        },
        {
          id: 'item-sm-4',
          caseLabel: '140 November Depot Paper Packets Still Awaiting Entry',
          plainCaseLabel: '140 Paper Forms Sent in November Still Waiting',
          detail: 'Filed before 1 Dec 2026 under SM-2023.2.',
          correctTargetId: 'tgt-sm-pend',
          sourceId: 'src-sm-2026',
          explanation: 'Pending November filings remain covered under the 90-day transition bridge through 28 Feb 2027.',
        },
      ],
      nextStageId: 'stage-sm-branch-cutover',
    },
    {
      id: 'stage-sm-branch-cutover',
      kind: 'branching_decision',
      title: 'Step 3 · Coordinate Bus Conductors & Depot Counters on Cutover Day',
      plainTitle: 'Step 3 · Help Bus Conductors Honour Both Old and New Passes',
      prompt:
        'On 1 December 2026, bus conductors have handheld scanners programmed only for SM-2023.2 expiry dates. How should the fictional transit desk prevent boarding denials during the 90-day bridge?',
      plainPrompt:
        'On 1 Dec 2026, bus scanners only recognize old pass rules. How do we stop seniors from being wrongly turned away?',
      hints: [
        {
          id: 'hint-sm-3a',
          text: 'Pairing conductor circular updates with the 90-day grace flag protects valid legacy passes without blocking paper-queue seniors.',
          plainText: 'Send a clear rule update to conductors so old cards work during the 90-day bridge.',
        },
      ],
      options: [
        {
          id: 'opt-sm-3-bulletin',
          label: 'Issue a conductor bridge bulletin honouring SM-2023.2 passes through 28 Feb 2027 and update scanner grace rules.',
          plainLabel: 'Tell all conductors that 2023 passes stay valid until 28 Feb 2027 and update the scanners.',
          isRecommended: true,
          scoreDelta: 25,
          outcomeTitle: 'Frontline Transit Continuity Secured',
          explanation:
            'Syncing frontline conductors with the 90-day bridge prevents wrongful fare charges or boarding refusals for seniors waiting in the paper queue.',
          plainExplanation:
            'Great! Conductors know to accept old cards during the 90-day bridge.',
          sourceIds: ['src-sm-2023', 'src-sm-2026'],
          nextStageId: 'stage-sm-branch-privacy',
        },
        {
          id: 'opt-sm-3-charge',
          label: 'Instruct conductors to charge full fare on all SM-2023.2 passes until new 2026 cards arrive.',
          plainLabel: 'Tell conductors to charge full ticket price until new cards are printed.',
          isRecommended: false,
          scoreDelta: 5,
          outcomeTitle: 'Violated 90-Day Validity Bridge',
          explanation:
            'Charging full fare contradicts IMTSB-SP-2026-09, which keeps prior passes valid through 28 Feb 2027.',
          plainExplanation:
            'Charging full fare breaks the 90-day transition guarantee.',
          sourceIds: ['src-sm-2026'],
          nextStageId: 'stage-sm-branch-privacy',
        },
      ],
    },
    {
      id: 'stage-sm-branch-privacy',
      kind: 'branching_decision',
      title: 'Step 4 · Data-Minimal Proxy Verification Design',
      plainTitle: 'Step 4 · Check Proxy Forms Without Asking for Private IDs',
      prompt:
        'Under the new caregiver proxy option, what verification rule keeps citizen data minimal and safe?',
      plainPrompt:
        'When a caregiver submits a proxy form, what check protects privacy while confirming consent?',
      branchContext: {
        'opt-sm-3-bulletin':
          'With conductor grace rules active, smooth proxy processing ensures homebound seniors transition before 28 Feb 2027.',
        'opt-sm-3-charge':
          'After frontline fare friction, fast and privacy-safe proxy onboarding is crucial to restore senior trust.',
      },
      hints: [
        {
          id: 'hint-sm-4a',
          text: 'Never request sensitive identity numbers, passwords, or financial details when a simple signed proxy slip and pass reference suffice.',
          plainText: 'Use the signed proxy slip and pass reference—never ask for private IDs, OTPs, or bank info.',
        },
      ],
      options: [
        {
          id: 'opt-sm-4-minimal',
          label: 'Use only the senior’s existing pass reference number plus signed caregiver proxy slip (no sensitive ID numbers, OTPs, or bank details).',
          plainLabel: 'Ask only for the old pass number and signed proxy slip—never private IDs, OTPs, or bank info.',
          isRecommended: true,
          scoreDelta: 25,
          outcomeTitle: 'Data-Minimal Proxy Verification Confirmed',
          explanation:
            'Collecting only the minimum pass reference and caregiver consent slip prevents unnecessary exposure of personal identity or financial information.',
          plainExplanation:
            'Excellent! Collecting only what is needed keeps seniors and caregivers safe.',
          sourceIds: ['src-sm-2026'],
          nextStageId: 'stage-sm-debrief',
        },
        {
          id: 'opt-sm-4-excess',
          label: 'Require photocopies of family bank passbooks and portal passwords before accepting a caregiver slip.',
          plainLabel: 'Ask caregivers to hand over bank passbook copies and portal passwords.',
          isRecommended: false,
          scoreDelta: 0,
          outcomeTitle: 'Unsafe Over-Collection Rejected',
          explanation:
            'Requesting passwords or financial details is unsafe and completely unnecessary for transit pass proxy verification.',
          plainExplanation:
            'Never ask for passwords or bank details—that puts citizens at risk.',
          sourceIds: ['src-sm-2026'],
          nextStageId: 'stage-sm-debrief',
        },
      ],
    },
    {
      id: 'stage-sm-debrief',
      kind: 'debrief',
      title: 'Step 5 · Amendment Impact Debrief & Citation Log',
      plainTitle: 'Step 5 · Practice Summary & Rule Sources',
      prompt:
        'Review how version SM-2026.4 preserves SM-2023.2 rights during the 90-day transition while updating eligibility, proxy documents, and deadlines.',
      plainPrompt:
        'Review your choices and inspect the fictional rule versions and dates.',
    },
  ],
};
