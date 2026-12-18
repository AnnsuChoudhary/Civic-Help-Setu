/**
 * Synthetic Practice Scenario (Level 3 — Tight-Funds Compound Trade-Off Assembly):
 * Lohia Nagar Ward 19 — Scarcity, Stale Estimates & Competing Priorities
 *
 * 100% fictional ward, proposals, and cost estimates for educational practice.
 */
export const lohiaNagarTightFundsScenario = {
  id: 'lohia-nagar-tight-funds',
  level: 3,
  levelLabel: 'Level 3 · Tight-Funds Trade-Offs',
  slug: 'lohia-nagar-tight-funds',
  title: 'Lohia Nagar Ward 19: Tight-Funds Compound Trade-Off Assembly',
  plainTitle: 'Lohia Nagar Ward 19: Tough Choices With Only ₹22 Lakh',
  synthetic: true,
  fictionalWard: 'Lohia Nagar Ward 19 (Fictional Practice Ward)',
  jurisdiction: 'Fictional Municipal Practice Model (referencing Urban Resilience & Ward Finance Rules)',
  summary:
    'Navigate tough participatory trade-offs with only ₹22 Lakh across 6 competing proposals: urgent slum drain lining, accessible public toilet retrofit, blind-corner junction lighting, senior shade shelter, an unverified sports stage, and a stale-rate bridge.',
  plainSummary:
    'You only have ₹22 Lakh for 6 fictional projects. You cannot fund everything, so check facts carefully and pick what helps vulnerable residents most.',
  disclaimer:
    'Fictional training scenario with synthetic data. Practice scores, equity reflections, and simulated ballots are educational feedback only and are never a legal determination, eligibility decision, or official municipal risk assessment.',
  budgetLakhs: 22,
  estimatedMinutes: '12–16 min (untimed)',
  ruleSources: [
    {
      id: 'rule-scarcity-priority',
      title: 'Ward Finance & Essential Services Prioritisation Framework (Practice)',
      jurisdiction: 'Model Urban Local Body Guidelines (India)',
      sourceVersion: 'v2026.2',
      effectiveDate: '2026-03-01',
      lastVerifiedOn: '2026-11-18',
      verified: true,
      url: 'https://mohua.gov.in/',
      summary: 'Requires staying strictly inside ward ceiling, funding essential sanitation/safety first, and deferring unverified works.',
    },
    {
      id: 'rule-sbm-accessible',
      title: 'Accessible Public Sanitation & Barrier-Free Toilet Design Norm',
      jurisdiction: 'Government of India (SBM-U & RPwD Reference)',
      sourceVersion: 'v2024.1',
      effectiveDate: '2024-06-15',
      lastVerifiedOn: '2026-10-08',
      verified: true,
      url: 'https://mohua.gov.in/',
      summary: 'Specifies wide doors, grab bars, non-slip ramps, and safe lighting at community toilet blocks.',
    },
    {
      id: 'rule-legacy-bridge-sor',
      title: '2023 Footbridge Material Rate Sheet (Unverified Archive)',
      jurisdiction: 'Model Municipal Engineering Archive',
      sourceVersion: 'v2023-old',
      effectiveDate: '2023-01-10',
      lastVerifiedOn: '2025-04-02',
      verified: false,
      staleNote: 'Verified over 180 days ago (2025-04-02); outdated structural steel rates cannot anchor a tight ₹22L budget.',
      url: 'https://cpwd.gov.in/',
      summary: 'Archived 2023 cost estimate flagged as stale and unreliable under tight budget constraints.',
    },
  ],
  proposals: [
    {
      id: 'prop-lohia-drain',
      title: 'Lining & Grating of Overflowing Kacchi Basti Drain',
      plainTitle: 'Fix Overflowing Drain in Kacchi Basti',
      category: 'drainage_water',
      pocket: 'Kacchi Basti Zone C (Underserved)',
      estimatedCostLakhs: 9,
      underservedReach: 5,
      accessibilityImpact: 4,
      publicSafetyNeed: 5,
      beneficiaryHouseholds: 590,
      verified: true,
      costEstimateStale: false,
      ruleSourceId: 'rule-scarcity-priority',
      summary:
        'Eliminates open stagnant water and adds flush walkway gratings for elders and wheelchair users.',
      plainSummary:
        'Covers an overflowing open drain with safe flat grates for 590 families and wheelchair users.',
      equityNote: 'Highest combined health, flood, and equity impact in Ward 19.',
    },
    {
      id: 'prop-lohia-toilet',
      title: 'Accessible Women’s & Disability-Friendly Toilet Block Retrofit',
      plainTitle: 'Upgrade Community Toilet for Women & Wheelchair Access',
      category: 'accessibility_health',
      pocket: 'South Station Colony',
      estimatedCostLakhs: 7,
      underservedReach: 5,
      accessibilityImpact: 5,
      publicSafetyNeed: 4,
      beneficiaryHouseholds: 430,
      verified: true,
      costEstimateStale: false,
      ruleSourceId: 'rule-sbm-accessible',
      summary:
        'Replaces broken doors, adds 1:12 entry ramp, grab rails, water storage tank, and dusk-to-dawn porch lights.',
      plainSummary:
        'Fixes broken doors, adds a ramp and grab bars, and keeps water and lights working all night.',
      equityNote: 'Restores essential sanitation access for women and persons with disabilities.',
    },
    {
      id: 'prop-lohia-lighting',
      title: 'High-Mast LEDs & Pedestrian Refuge at Blind Railway Underpass',
      plainTitle: 'Light Up Dark Railway Underpass & Crossing',
      category: 'street_lighting',
      pocket: 'Underpass Corridor',
      estimatedCostLakhs: 6,
      underservedReach: 4,
      accessibilityImpact: 4,
      publicSafetyNeed: 5,
      beneficiaryHouseholds: 510,
      verified: true,
      costEstimateStale: false,
      ruleSourceId: 'rule-scarcity-priority',
      summary:
        'Eliminates zero-visibility choke point used by 510 daily commuters, students, and evening vendors.',
      plainSummary:
        'Adds bright safe lighting and a raised walking island at a dark underpass.',
      equityNote: 'Directly reduces pedestrian collision and night-time safety risk.',
    },
    {
      id: 'prop-lohia-bench-shade',
      title: 'Senior Citizen Shaded Seating & Hydration Point near Ration Shop',
      plainTitle: 'Add Shade Roof & Seating Outside Ration Shop',
      category: 'transit_safety',
      pocket: 'Central Ration Lane',
      estimatedCostLakhs: 5,
      underservedReach: 4,
      accessibilityImpact: 4,
      publicSafetyNeed: 3,
      beneficiaryHouseholds: 310,
      verified: true,
      costEstimateStale: false,
      ruleSourceId: 'rule-scarcity-priority',
      summary:
        'Protects elders queuing for monthly rations from 44°C afternoon heat.',
      plainSummary:
        'Gives older residents shade and water while waiting in line outside the ration shop.',
      equityNote: 'Verified high-value heat relief, though competing against sanitation/lighting inside ₹22L.',
    },
    {
      id: 'prop-lohia-footbridge',
      title: 'Timber-Steel Footbridge Upgrade Using 2023 Rate Sheet',
      plainTitle: 'Upgrade Small Footbridge (2023 Old Price)',
      category: 'public_space',
      pocket: 'Canal East',
      estimatedCostLakhs: 10,
      underservedReach: 3,
      accessibilityImpact: 3,
      publicSafetyNeed: 3,
      beneficiaryHouseholds: 260,
      verified: false,
      costEstimateStale: true,
      ruleSourceId: 'rule-legacy-bridge-sor',
      summary:
        'Relies on a 2023 archived rate sheet that understates steel fabrication by ~30%.',
      plainSummary:
        'Uses a 2023 price list that is likely 30% too low today.',
      equityNote: 'Needs fresh engineering re-estimation before ward budget commitment.',
    },
    {
      id: 'prop-lohia-stage',
      title: 'Open-Air Event Stage & Sound Canopy',
      plainTitle: 'Build Outdoor Event Stage',
      category: 'public_space',
      pocket: 'North Ground',
      estimatedCostLakhs: 8,
      underservedReach: 1,
      accessibilityImpact: 1,
      publicSafetyNeed: 1,
      beneficiaryHouseholds: 140,
      verified: false,
      costEstimateStale: false,
      ruleSourceId: 'rule-scarcity-priority',
      summary:
        'Submitted without ward committee verification, noise-impact note, or accessibility ramp design.',
      plainSummary:
        'Suggested online without a checked design, ramp plan, or resident sign-off.',
      equityNote: 'Unverified proposal with minimal daily equity impact.',
    },
  ],
  scrutinyItems: [
    {
      id: 'scr-lohia-drain',
      proposalId: 'prop-lohia-drain',
      title: 'Kacchi Basti Drain & Grating Verification #LN-21',
      sourceType: 'Verified field estimate',
      expectedClassification: 'eligible_verified',
      verified: true,
      isStale: false,
      recordedOn: '2026-11-30',
      ruleSourceId: 'rule-scarcity-priority',
      detail: 'Verified ₹9 Lakh bill of quantities covering 280m drain lining and wheelchair-safe grates.',
      plainDetail: 'Engineer checked the drain in Nov 2026 and confirmed the ₹9 Lakh price.',
      explanation: 'Confirmed unit rates and high flood/accessibility impact.',
    },
    {
      id: 'scr-lohia-toilet',
      proposalId: 'prop-lohia-toilet',
      title: 'South Station Toilet Access & Plumbing Audit #SBM-11',
      sourceType: 'Verified accessibility audit',
      expectedClassification: 'eligible_verified',
      verified: true,
      isStale: false,
      recordedOn: '2026-12-04',
      ruleSourceId: 'rule-sbm-accessible',
      detail: 'Confirmed water line pressure, ₹7 Lakh ramp/plumbing quote, and daily usage by 430 households.',
      plainDetail: 'Access check on 4 Dec 2026 confirmed water supply and the ₹7 Lakh repair price.',
      explanation: 'Verified sanitation & RPwD compliance upgrade.',
    },
    {
      id: 'scr-lohia-bridge',
      proposalId: 'prop-lohia-footbridge',
      title: 'Canal Footbridge Estimate Using 2023 Steel Rates',
      sourceType: 'Stale cost estimate',
      expectedClassification: 'stale_cost_estimate',
      verified: false,
      isStale: true,
      recordedOn: '2025-04-02',
      ruleSourceId: 'rule-legacy-bridge-sor',
      detail: 'Costing relies on a 2023 rate archive unverified for over 180 days.',
      plainDetail: 'Price sheet is from 2023 and has not been checked in over 180 days.',
      explanation: 'Must be flagged as stale before tight-budget allocation.',
    },
    {
      id: 'scr-lohia-stage',
      proposalId: 'prop-lohia-stage',
      title: 'Unverified Event Stage Proposal',
      sourceType: 'Unverified claim',
      expectedClassification: 'needs_verification',
      verified: false,
      isStale: false,
      recordedOn: '2026-12-07',
      ruleSourceId: 'rule-scarcity-priority',
      detail: 'No ward engineering inspection, no accessibility plan, and no resident endorsement.',
      plainDetail: 'No engineer or resident group has checked this ₹8 Lakh event stage.',
      explanation: 'Requires formal verification and public consultation before eligibility.',
    },
  ],
  branchRules: [
    {
      id: 'branch-lohia-over-budget',
      condition: { type: 'over_budget' },
      title: 'Budget Ceiling Exceeded Under ₹22 Lakh Cap',
      plainTitle: 'Your Draft Spends More Than the ₹22 Lakh Limit',
      prompt:
        'Your selected package exceeds the strict ₹22 Lakh ward cap. Under municipal rules, an over-budget packet cannot go straight to final ballot. How will the assembly trim or phase it?',
      plainPrompt:
        'You picked projects costing more than ₹22 Lakh. The ward cannot spend more than ₹22 Lakh. What do you change?',
      options: [
        {
          id: 'opt-lohia-trim-strict',
          label: 'Trim to ₹22 Lakh by funding Kacchi Basti Drain (₹9L), Toilet Retrofit (₹7L), and Underpass LEDs (₹6L)',
          outcomeSummary:
            'Exactly hits the ₹22 Lakh cap with 100% verified essential sanitation, drainage, and commuter-safety works.',
          ruleSourceId: 'rule-scarcity-priority',
          evidenceIds: ['scr-lohia-drain', 'scr-lohia-toilet'],
          practicePoints: 95,
        },
        {
          id: 'opt-lohia-cut-equity',
          label: 'Keep over-budget expectation and promise unfunded top-ups later',
          outcomeSummary:
            'Over-budget ballots risk rejection at municipal scrutiny, delaying all ward projects.',
          ruleSourceId: 'rule-scarcity-priority',
          evidenceIds: ['scr-lohia-drain'],
          practicePoints: 35,
        },
      ],
    },
    {
      id: 'branch-lohia-unverified',
      condition: { type: 'funded_unverified_or_stale' },
      title: 'Stale Bridge Quote or Unverified Stage Strains Tight ₹22L Pool',
      plainTitle: 'Old Price or Unchecked Project Threatens Tight ₹22 Lakh Budget',
      prompt:
        'Including the stale 2023 footbridge or unverified event stage in a tight ₹22 Lakh pool displaces essential sanitation and drain work. How do you resolve the objection?',
      plainPrompt:
        'Picking an unchecked stage or 2023 bridge price takes money away from toilets and drains. What do you decide?',
      options: [
        {
          id: 'opt-lohia-replace-verified',
          label: 'Replace unverified/stale items with verified drain, accessible toilet, and underpass lighting',
          outcomeSummary:
            'Switching to verified essentials eliminates price-overrun risk and serves 1,530 households across underserved zones.',
          ruleSourceId: 'rule-scarcity-priority',
          evidenceIds: ['scr-lohia-bridge', 'scr-lohia-stage'],
          practicePoints: 95,
        },
        {
          id: 'opt-lohia-keep-stale',
          label: 'Keep the stale 2023 rate project and cut sanitation',
          outcomeSummary:
            'A 30% steel cost jump stalls the footbridge while leaving the toilet block unaccessible.',
          ruleSourceId: 'rule-legacy-bridge-sor',
          evidenceIds: ['scr-lohia-bridge'],
          practicePoints: 40,
        },
      ],
    },
    {
      id: 'branch-lohia-default',
      condition: { type: 'default' },
      title: 'Ration-Shop Shade Request: Documented Next-Cycle Queue',
      plainTitle: 'Decide How to Handle the Ration-Shop Shade Request',
      prompt:
        'Your core package uses all ₹22 Lakh (Drain ₹9L + Accessible Toilet ₹7L + Underpass LEDs ₹6L). Senior residents ask how their verified ₹5 Lakh Ration-Shop Shade proposal will be tracked fairly.',
      plainPrompt:
        'All ₹22 Lakh is used for drain, toilet, and underpass lights. Elders ask what happens to the ₹5 Lakh ration-shop shade idea. What do you do?',
      options: [
        {
          id: 'opt-lohia-log-waitlist',
          label: 'Publish the Ration-Shop Shade as #1 Priority Carry-Forward in the transparent decision log',
          outcomeSummary:
            'Recording a cited carry-forward priority respects the ₹22 Lakh cap while preserving senior-citizen evidence for the next cycle.',
          ruleSourceId: 'rule-scarcity-priority',
          evidenceIds: ['scr-lohia-drain', 'scr-lohia-toilet'],
          practicePoints: 100,
        },
        {
          id: 'opt-lohia-drop-quietly',
          label: 'Drop the ration-shop request without recording why in the decision log',
          outcomeSummary:
            'Omitting why a verified request missed the cut reduces trust in the participatory process.',
          ruleSourceId: 'rule-sbm-accessible',
          evidenceIds: ['scr-lohia-toilet'],
          practicePoints: 50,
        },
      ],
    },
  ],
  reasonTags: [
    { id: 'tag-ceiling-discipline', label: 'Stayed strictly within ₹22 Lakh ceiling' },
    { id: 'tag-sanitation-access', label: 'Protected sanitation & RPwD accessibility' },
    { id: 'tag-waitlist-transparency', label: 'Logged deferred priorities transparently' },
    { id: 'tag-stale-rejected', label: 'Rejected stale 2023 rates & unverified claims' },
  ],
  hints: {
    'proposal-scrutiny': [
      'Spot the 2023 footbridge rate archive (stale >180 days) and the unverified event stage.',
    ],
    'budget-allocation': [
      'Exact fit: Kacchi Basti Drain (₹9L) + Accessible Toilet (₹7L) + Underpass LEDs (₹6L) = ₹22L.',
    ],
    'branch-deliberation': [
      'When funds run out cleanly, recording deferred verified proposals in the transparent decision log builds assembly trust.',
    ],
    'anonymous-ballot': [
      'Vote anonymously for your top verified picks and record transparent reason tags without any personal IDs.',
    ],
  },
};
