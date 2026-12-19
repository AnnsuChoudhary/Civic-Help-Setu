/**
 * Synthetic Practice Scenario (Level 2 — Equity & School Access Assembly):
 * Shastri Basti Ward 11 — Drinking Water, School Corridor & Child Care Assembly
 *
 * 100% fictional ward, proposals, and cost estimates for educational practice.
 */
export const shastriBastiEquityScenario = {
  id: 'shastri-basti-equity-assembly',
  level: 2,
  levelLabel: 'Level 2 · Equity & School Access',
  slug: 'shastri-basti-equity-assembly',
  title: 'Shastri Basti Ward 11: Equity & School Access Budget Assembly',
  plainTitle: 'Shastri Basti Ward 11: Balance Water, School Paths & Child Care',
  synthetic: true,
  fictionalWard: 'Shastri Basti Ward 11 (Fictional Practice Ward)',
  jurisdiction: 'Fictional Municipal Practice Model (referencing Urban Water, School Safety & ICDS Norms)',
  summary:
    'Allocate a ₹28 Lakh participatory budget across a basti drinking-water kiosk, tactile school footpath, Anganwadi cooling/toilet retrofit, park fountain refurbishment, and contested market paving.',
  plainSummary:
    'You have ₹28 Lakh for fictional Ward 11. Compare projects for clean water, safe school walks, and child-centre cooling while spotting stale prices.',
  disclaimer:
    'Fictional training scenario with synthetic data. Practice scores, equity reflections, and simulated ballots are educational feedback only and are never a legal determination, eligibility decision, or official municipal risk assessment.',
  budgetLakhs: 28,
  estimatedMinutes: '10–14 min (untimed)',
  ruleSources: [
    {
      id: 'rule-equity-rubric',
      title: 'Municipal Equity-Weighted Participatory Budgeting Rubric (Practice Reference)',
      jurisdiction: 'Model Urban Local Body Guidelines (India)',
      sourceVersion: 'v2026.1',
      effectiveDate: '2026-01-15',
      lastVerifiedOn: '2026-11-05',
      verified: true,
      url: 'https://mohua.gov.in/',
      summary: 'Weights underserved household reach, child/elder safety, and barrier-free access above cosmetic works.',
    },
    {
      id: 'rule-school-icds',
      title: 'Safe School Zone & Anganwadi WASH Infrastructure Practice Guide',
      jurisdiction: 'Model State Education & WCD Advisory',
      sourceVersion: 'v2025.3',
      effectiveDate: '2025-07-01',
      lastVerifiedOn: '2026-10-12',
      verified: true,
      url: 'https://education.gov.in/',
      summary: 'Supports potable water, shaded cooling, and tactile pedestrian crossings near government schools and Anganwadis.',
    },
    {
      id: 'rule-park-memorandum',
      title: 'Unverified Park Beautification Cost Circular (2024)',
      jurisdiction: 'Model Ward Recreation Note',
      sourceVersion: 'v1.0-unverified',
      effectiveDate: '2024-05-01',
      lastVerifiedOn: '2025-09-01',
      verified: false,
      staleNote: 'Unverified circular over 180 days old; pump and electrical upkeep costs omitted.',
      url: 'https://mohua.gov.in/',
      summary: 'Illustrative stale circular missing ongoing electricity and water-pump maintenance estimates.',
    },
  ],
  proposals: [
    {
      id: 'prop-shastri-water',
      title: 'Filtered Drinking Water ATM & Tap Stand in Tin-Shed Colony',
      plainTitle: 'Install Clean Drinking Water Point in Tin-Shed Colony',
      category: 'drainage_water',
      pocket: 'Tin-Shed Settlement (Underserved)',
      estimatedCostLakhs: 10,
      underservedReach: 5,
      accessibilityImpact: 4,
      publicSafetyNeed: 5,
      beneficiaryHouseholds: 710,
      verified: true,
      costEstimateStale: false,
      ruleSourceId: 'rule-equity-rubric',
      summary:
        'Provides low-height wheelchair-accessible taps and metered clean drinking water for 710 households reliant on irregular tankers.',
      plainSummary:
        'Gives 710 families reliable clean drinking water with low taps easy for children and wheelchair users to reach.',
      equityNote: 'Directly reduces summer water-collection burden on women and girls.',
    },
    {
      id: 'prop-shastri-school-path',
      title: 'Raised Tactile Footpath & Zebra Crossing outside Govt Primary School',
      plainTitle: 'Build Safe Tactile Sidewalk Outside Primary School',
      category: 'transit_safety',
      pocket: 'Ward 11 School Corridor',
      estimatedCostLakhs: 9,
      underservedReach: 4,
      accessibilityImpact: 5,
      publicSafetyNeed: 5,
      beneficiaryHouseholds: 540,
      verified: true,
      costEstimateStale: false,
      ruleSourceId: 'rule-school-icds',
      summary:
        'Constructs 350m non-slip footpath, kerb ramps, tactile paving, and speed-calming table at the school gate.',
      plainSummary:
        'Creates a safe, step-free sidewalk and slow crossing outside the neighbourhood primary school.',
      equityNote: 'Protects children and students with visual or mobility disabilities.',
    },
    {
      id: 'prop-shastri-anganwadi',
      title: 'Anganwadi Cool-Roof Paint, Fans & Child-Friendly Accessible Toilet',
      plainTitle: 'Cool Down Child Care Centre & Fix Accessible Toilet',
      category: 'accessibility_health',
      pocket: 'North Lane Anganwadi',
      estimatedCostLakhs: 8,
      underservedReach: 5,
      accessibilityImpact: 5,
      publicSafetyNeed: 4,
      beneficiaryHouseholds: 360,
      verified: true,
      costEstimateStale: false,
      ruleSourceId: 'rule-school-icds',
      summary:
        'Lowers indoor peak heat by 4°C, adds solar fan backup, and repairs the child-height accessible toilet.',
      plainSummary:
        'Cools the child-care room for summer and repairs the accessible toilet for toddlers and caregivers.',
      equityNote: 'High heat-equity impact for infants, pregnant mothers, and nutrition workers.',
    },
    {
      id: 'prop-shastri-market-paving',
      title: 'Wholesale Market Lane Interlocking Tile Re-Laying',
      plainTitle: 'Re-Tile Main Market Lane',
      category: 'public_space',
      pocket: 'Central Bazaar',
      estimatedCostLakhs: 10,
      underservedReach: 2,
      accessibilityImpact: 3,
      publicSafetyNeed: 2,
      beneficiaryHouseholds: 220,
      verified: false,
      costEstimateStale: false,
      ruleSourceId: 'rule-equity-rubric',
      summary:
        'Market traders requested cosmetic tile replacement, but the existing paving was laid 14 months ago and no defect log was filed.',
      plainSummary:
        'Traders asked for new tiles, though the current tiles are only 14 months old and no damage report exists.',
      equityNote: 'Needs defect verification; overlaps with existing maintenance warranty.',
    },
    {
      id: 'prop-shastri-fountain',
      title: 'Heritage Park Ornamental Fountain & Arch Lighting',
      plainTitle: 'Repair Park Decorative Fountain & Lights',
      category: 'street_lighting',
      pocket: 'Central Park',
      estimatedCostLakhs: 7,
      underservedReach: 1,
      accessibilityImpact: 1,
      publicSafetyNeed: 1,
      beneficiaryHouseholds: 150,
      verified: false,
      costEstimateStale: true,
      ruleSourceId: 'rule-park-memorandum',
      summary:
        'Uses an unverified 2024 circular that omits recurring electricity and pump upkeep costs.',
      plainSummary:
        'Uses an old 2024 price note that leaves out electricity and repair bills.',
      equityNote: 'Low equity reach and outdated cost schedule.',
    },
  ],
  scrutinyItems: [
    {
      id: 'scr-shastri-water',
      proposalId: 'prop-shastri-water',
      title: 'Tin-Shed Colony Water Quality & Tap Survey #W11-08',
      sourceType: 'Verified field estimate',
      expectedClassification: 'eligible_verified',
      verified: true,
      isStale: false,
      recordedOn: '2026-11-29',
      ruleSourceId: 'rule-equity-rubric',
      detail:
        'Confirmed municipal pipeline pressure, ₹10 Lakh meter/filtration quote, and 710 resident household count.',
      plainDetail:
        'Water board check on 29 Nov 2026 confirmed pipeline supply and the ₹10 Lakh cost.',
      explanation:
        'Verified water-supply feasibility and current cost estimate support immediate inclusion.',
    },
    {
      id: 'scr-shastri-school',
      proposalId: 'prop-shastri-school-path',
      title: 'School Gate Pedestrian & Accessibility Audit #SC-19',
      sourceType: 'Verified safety & access audit',
      expectedClassification: 'eligible_verified',
      verified: true,
      isStale: false,
      recordedOn: '2026-12-03',
      ruleSourceId: 'rule-school-icds',
      detail:
        'Joint parent-teacher and engineer walk verified ₹9 Lakh footpath and tactile paving bill of quantities.',
      plainDetail:
        'Parents, teachers, and an engineer checked the school path and verified the ₹9 Lakh cost.',
      explanation:
        'Verified safety and accessibility metrics meet school-zone norms.',
    },
    {
      id: 'scr-shastri-market',
      proposalId: 'prop-shastri-market-paving',
      title: 'Market Paving Request Without Defect Inspection',
      sourceType: 'Unverified claim',
      expectedClassification: 'needs_verification',
      verified: false,
      isStale: false,
      recordedOn: '2026-12-04',
      ruleSourceId: 'rule-equity-rubric',
      detail:
        'No engineer defect measurement or warranty check is attached; existing pavement may still be under contractor defect-liability.',
      plainDetail:
        'No inspector checked whether the market tiles are broken or still covered by builder warranty.',
      explanation:
        'Unverified maintenance claims must be checked against warranty records before committing new ward funds.',
    },
    {
      id: 'scr-shastri-fountain',
      proposalId: 'prop-shastri-fountain',
      title: '2024 Park Fountain Cost Circular (Missing Pump Upkeep)',
      sourceType: 'Stale cost estimate',
      expectedClassification: 'stale_cost_estimate',
      verified: false,
      isStale: true,
      recordedOn: '2025-08-20',
      ruleSourceId: 'rule-park-memorandum',
      detail:
        'Quote is over 180 days old and leaves out recurring electricity and pump maintenance costs.',
      plainDetail:
        'Price list is older than 180 days and misses monthly electricity costs.',
      explanation:
        'Stale and incomplete lifecycle estimates should be flagged before voting.',
    },
  ],
  branchRules: [
    {
      id: 'branch-shastri-unverified',
      condition: { type: 'funded_unverified_or_stale' },
      title: 'Warranty & Lifecycle Cost Audit Interrupts Assembly',
      plainTitle: 'Audit Flags Missing Checks on Your Chosen Project',
      prompt:
        'Ward clerks flag that your draft includes either the unverified market paving (possibly still under warranty) or the stale 2024 park fountain quote. How should the assembly proceed?',
      plainPrompt:
        'Clerks warn that one project you picked has an unchecked warranty or an old 2024 price. What should the assembly do?',
      options: [
        {
          id: 'opt-shastri-shift-equity',
          label: 'Withdraw the unverified item and prioritise verified water, school-path, and Anganwadi upgrades',
          outcomeSummary:
            'Reallocating funds to verified Tin-Shed water, school footpath, and Anganwadi cooling reaches over 1,600 residents within ₹27 Lakh.',
          ruleSourceId: 'rule-equity-rubric',
          evidenceIds: ['scr-shastri-water', 'scr-shastri-school'],
          practicePoints: 95,
        },
        {
          id: 'opt-shastri-proceed-blind',
          label: 'Proceed without checking defect-liability warranty or recurring pump bills',
          outcomeSummary:
            'Duplicate spending on warranted paving triggers audit objections and stalls water access.',
          ruleSourceId: 'rule-park-memorandum',
          evidenceIds: ['scr-shastri-market', 'scr-shastri-fountain'],
          practicePoints: 40,
        },
      ],
    },
    {
      id: 'branch-shastri-missed-water',
      condition: { type: 'missed_proposal', proposalId: 'prop-shastri-water' },
      title: 'Tin-Shed Colony Women’s Group Challenges Water Omission',
      plainTitle: 'Residents Ask Why Clean Drinking Water Was Left Out',
      prompt:
        'During public deliberation, Tin-Shed Colony delegates highlight that 710 households wait 2+ hours daily for water tankers, yet the ₹10 Lakh water ATM was omitted.',
      plainPrompt:
        'Families in Tin-Shed Colony wait 2 hours a day for water tankers and ask why clean water was skipped. How do you respond?',
      options: [
        {
          id: 'opt-shastri-add-water',
          label: 'Re-prioritise the ₹10 Lakh water ATM using the equity rubric before opening the ballot',
          outcomeSummary:
            'Restoring the verified water project brings high-need household coverage into the final ballot.',
          ruleSourceId: 'rule-equity-rubric',
          evidenceIds: ['scr-shastri-water'],
          practicePoints: 90,
        },
        {
          id: 'opt-shastri-defer-water',
          label: 'Keep water deferred and forward the request to an external agency without ward funds',
          outcomeSummary:
            'Tin-Shed Colony continues facing seasonal water shortages with no guaranteed timeline.',
          ruleSourceId: 'rule-equity-rubric',
          evidenceIds: ['scr-shastri-water'],
          practicePoints: 45,
        },
      ],
    },
    {
      id: 'branch-shastri-default',
      condition: { type: 'default' },
      title: 'Inclusive Assembly Format & Accessibility Check',
      plainTitle: 'Check How Everyone Will Vote on the ₹27 Lakh Package',
      prompt:
        'Your verified package totals ₹27 Lakh (leaving ₹1 Lakh reserve). Volunteers ask how to conduct the anonymous ballot so low-literacy and visually impaired residents can participate equally.',
      plainPrompt:
        'Your checked projects cost ₹27 Lakh. How should the ward run the anonymous vote so elders and people with disabilities can vote safely?',
      options: [
        {
          id: 'opt-shastri-accessible-booth',
          label: 'Provide large-print, tactile symbol slips, audio read-out, and an untimed secret booth',
          outcomeSummary:
            'Accessible multi-format secret balloting lets every resident vote privately without sharing phone numbers or IDs.',
          ruleSourceId: 'rule-school-icds',
          evidenceIds: ['scr-shastri-school'],
          practicePoints: 100,
        },
        {
          id: 'opt-shastri-app-only',
          label: 'Require smartphone OTP login and close voting after 15 minutes',
          outcomeSummary:
            'Timed OTP-gated voting excludes elders, shared-phone households, and creates unnecessary privacy risk.',
          ruleSourceId: 'rule-equity-rubric',
          evidenceIds: ['scr-shastri-water'],
          practicePoints: 35,
        },
      ],
    },
  ],
  reasonTags: [
    { id: 'tag-water-access', label: 'Expands safe drinking water for underserved homes' },
    { id: 'tag-child-safety', label: 'Protects school & Anganwadi children’s safety' },
    { id: 'tag-warranty-check', label: 'Avoids duplicate spending & stale estimates' },
    { id: 'tag-accessible-vote', label: 'Supports accessible, secret citizen participation' },
  ],
  hints: {
    'proposal-scrutiny': [
      'Check if a road or market paving request might still be under builder defect-liability warranty.',
      'Any 2024 cost circular over 180 days old without upkeep estimates is a stale cost estimate.',
    ],
    'budget-allocation': [
      'Tin-Shed Water (₹10L) + School Tactile Path (₹9L) + Anganwadi Cooling & Toilet (₹8L) = ₹27L, cleanly within the ₹28L cap.',
    ],
    'branch-deliberation': [
      'Never require smartphone OTPs or tight timers for participatory community voting; accessible paper/audio slips protect inclusion and anonymity.',
    ],
    'anonymous-ballot': [
      'Choose up to 3 verified high-equity projects and record transparent decision tags without entering personal details.',
    ],
  },
};
