/**
 * Synthetic Practice Scenario (Level 1 — Foundation Assembly):
 * Amritpur Ward 4 — Monsoon & Neighbourhood Essentials Participatory Budget
 *
 * 100% fictional ward, proposals, resident voices, and cost estimates for educational practice.
 * Rule references cite public standards metadata for provenance demonstration only.
 */
export const amritpurWard4Scenario = {
  id: 'amritpur-ward-4-assembly',
  level: 1,
  levelLabel: 'Level 1 · Foundation Assembly',
  slug: 'amritpur-ward-4-assembly',
  title: 'Amritpur Ward 4: Monsoon & Neighbourhood Essentials Assembly',
  plainTitle: 'Amritpur Ward 4: Pick Essential Ward Projects Within ₹30 Lakh',
  synthetic: true,
  fictionalWard: 'Amritpur Municipal Ward 4 (Fictional Practice Ward)',
  jurisdiction: 'Fictional Municipal Practice Model (referencing Indian ULB & RPwD Act 2016 norms)',
  summary:
    'Guide fictional Amritpur Ward 4 residents through scrutinising 5 proposals, balancing a ₹30 Lakh budget for drainage, clinic accessibility, safe lighting, and transit access, resolving a ward sabha trade-off, and casting an anonymous practice ballot.',
  plainSummary:
    'You have ₹30 Lakh for fictional Ward 4. Check which project facts are verified, pick projects that fit the budget and help underserved families, and cast an anonymous practice vote.',
  disclaimer:
    'Fictional training scenario with synthetic data. Practice scores, equity reflections, and simulated ballots are educational feedback only and are never a legal determination, eligibility decision, or official municipal risk assessment.',
  budgetLakhs: 30,
  estimatedMinutes: '8–12 min (untimed)',
  ruleSources: [
    {
      id: 'rule-pb-charter',
      title: 'Model Ward Sabha Participatory Budgeting Charter (Practice Reference)',
      jurisdiction: 'Model State Municipal Rules (India)',
      sourceVersion: 'v2025.1',
      effectiveDate: '2025-04-01',
      lastVerifiedOn: '2026-10-20',
      verified: true,
      url: 'https://mohua.gov.in/',
      summary: 'Requires transparent cost schedules, ward cap discipline, and secret non-identifying citizen voting.',
    },
    {
      id: 'rule-rpwd-ward',
      title: 'Harmonised Guidelines for Universal Accessibility in Public Works',
      jurisdiction: 'Government of India (RPwD Framework)',
      sourceVersion: '2021-Rev2',
      effectiveDate: '2021-12-21',
      lastVerifiedOn: '2026-09-18',
      verified: true,
      url: 'https://disabilityaffairs.gov.in/',
      summary: 'Prioritises barrier-free clinic ramps, tactile footpaths, and accessible public toilets.',
    },
    {
      id: 'rule-cost-schedule-old',
      title: 'Legacy District Schedule of Decorative & Masonry Rates (2024 Draft)',
      jurisdiction: 'Model District Works Schedule',
      sourceVersion: 'v2024-draft',
      effectiveDate: '2024-02-15',
      lastVerifiedOn: '2025-08-10',
      verified: false,
      staleNote: 'Last verified over 180 days ago and unverified draft — material costs may have shifted.',
      url: 'https://cpwd.gov.in/',
      summary: 'Outdated unit rate table used as a warning example when checking proposal cost estimates.',
    },
  ],
  proposals: [
    {
      id: 'prop-amrit-drain',
      title: 'Nallah-B Desilting & Covered Culvert near Harijan Basti',
      plainTitle: 'Clear & Cover Flooded Drain in Lower Basti',
      category: 'drainage_water',
      pocket: 'Lower Basti Pocket (Underserved)',
      estimatedCostLakhs: 11,
      underservedReach: 5,
      accessibilityImpact: 4,
      publicSafetyNeed: 5,
      beneficiaryHouseholds: 640,
      verified: true,
      costEstimateStale: false,
      ruleSourceId: 'rule-pb-charter',
      summary:
        'Prevents knee-deep monsoon sewage backup across 640 low-lying homes and keeps the anganwadi approach passable.',
      plainSummary:
        'Stops dirty floodwater from entering 640 low-income homes and keeps the path to the child centre safe.',
      equityNote: 'Reaches the lowest-elevation pocket with no piped stormwater cover.',
    },
    {
      id: 'prop-amrit-clinic-ramp',
      title: 'Ward Health Sub-Centre Ramp, Tactile Path & Accessible Toilet',
      plainTitle: 'Build Clinic Wheelchair Ramp & Accessible Toilet',
      category: 'accessibility_health',
      pocket: 'Central Lane & Senior Cluster',
      estimatedCostLakhs: 9,
      underservedReach: 4,
      accessibilityImpact: 5,
      publicSafetyNeed: 4,
      beneficiaryHouseholds: 480,
      verified: true,
      costEstimateStale: false,
      ruleSourceId: 'rule-rpwd-ward',
      summary:
        'Adds 1:12 slope ramp, dual handrails, tactile guidance tiles, and wheelchair-accessible washroom at the ward clinic.',
      plainSummary:
        'Makes the local clinic usable for wheelchair users, elders, and parents with strollers.',
      equityNote: 'Addresses verified RPwD access gap affecting older adults and persons with disabilities.',
    },
    {
      id: 'prop-amrit-lights',
      title: 'Solar LED Streetlights on Night-Shift Women Workers Lane',
      plainTitle: 'Add Solar Streetlights on Evening Workers Path',
      category: 'street_lighting',
      pocket: 'East Textile Lane',
      estimatedCostLakhs: 8,
      underservedReach: 4,
      accessibilityImpact: 4,
      publicSafetyNeed: 5,
      beneficiaryHouseholds: 520,
      verified: true,
      costEstimateStale: false,
      ruleSourceId: 'rule-pb-charter',
      summary:
        'Installs 28 battery-backed LED poles along the dark 900m walk between the bus stop and East Textile Lane.',
      plainSummary:
        'Lights up the dark walk home from the evening bus stop for 520 families and shift workers.',
      equityNote: 'Improves night mobility for women commuters and low-vision pedestrians.',
    },
    {
      id: 'prop-amrit-shelter',
      title: 'Accessible Bus Shelter with Raised Boarding Kerb',
      plainTitle: 'Build Shaded Bus Stop with Step-Free Kerb',
      category: 'transit_safety',
      pocket: 'Market Crossing',
      estimatedCostLakhs: 10,
      underservedReach: 3,
      accessibilityImpact: 4,
      publicSafetyNeed: 3,
      beneficiaryHouseholds: 390,
      verified: false,
      costEstimateStale: true,
      ruleSourceId: 'rule-cost-schedule-old',
      summary:
        'Proposes a shaded waiting bay and raised kerb, but relies on a 2024 draft rate sheet and lacks traffic-police clearance.',
      plainSummary:
        'Shaded bus stop with a raised step, but its cost sheet is old and safety clearance is missing.',
      equityNote: 'Helpful transit upgrade once current costs and site survey are confirmed.',
    },
    {
      id: 'prop-amrit-arch',
      title: 'Decorative Entry Arch & Coloured Fountain at Main Chowk',
      plainTitle: 'Build Decorative Welcome Gate & Fountain',
      category: 'public_space',
      pocket: 'Main Commercial Chowk',
      estimatedCostLakhs: 12,
      underservedReach: 1,
      accessibilityImpact: 1,
      publicSafetyNeed: 1,
      beneficiaryHouseholds: 120,
      verified: false,
      costEstimateStale: false,
      ruleSourceId: 'rule-cost-schedule-old',
      summary:
        'Submitted via an anonymous chat forward without a site inspection, beneficiary survey, or maintenance plan.',
      plainSummary:
        'A decorative gate suggested in an unverified message with no checked site report.',
      equityNote: 'Minimal equity impact and no verified engineering or resident petition.',
    },
  ],
  scrutinyItems: [
    {
      id: 'scr-amrit-drain',
      proposalId: 'prop-amrit-drain',
      title: 'Junior Engineer Drain Survey #A4-12 (Nov 2026)',
      sourceType: 'Verified field estimate',
      expectedClassification: 'eligible_verified',
      verified: true,
      isStale: false,
      recordedOn: '2026-11-24',
      ruleSourceId: 'rule-pb-charter',
      detail:
        'Joint walk-through with Lower Basti residents measured 420m of silted drain and verified ₹11 Lakh schedule-of-rates estimate.',
      plainDetail:
        'Checked by ward engineer and residents in Nov 2026: ₹11 Lakh cost and flood risk are confirmed.',
      explanation:
        'Dated field survey + current unit rates make this proposal eligible for direct assembly voting.',
    },
    {
      id: 'scr-amrit-clinic',
      proposalId: 'prop-amrit-clinic-ramp',
      title: 'Ward Clinic Access Audit #RPWD-04 (Dec 2026)',
      sourceType: 'Verified accessibility audit',
      expectedClassification: 'eligible_verified',
      verified: true,
      isStale: false,
      recordedOn: '2026-12-01',
      ruleSourceId: 'rule-rpwd-ward',
      detail:
        'Accessibility checklist confirmed 3 steep steps with no ramp and verified ₹9 Lakh ramp + accessible toilet bill of quantities.',
      plainDetail:
        'Checked in Dec 2026: the clinic has 3 steep steps and no ramp, and the ₹9 Lakh price is verified.',
      explanation:
        'Verified RPwD accessibility audit confirms need and current cost schedule.',
    },
    {
      id: 'scr-amrit-shelter',
      proposalId: 'prop-amrit-shelter',
      title: 'Bus Shelter Quote Using 2024 Draft Rates',
      sourceType: 'Stale cost estimate',
      expectedClassification: 'stale_cost_estimate',
      verified: false,
      isStale: true,
      recordedOn: '2025-07-14',
      ruleSourceId: 'rule-cost-schedule-old',
      detail:
        'Steel and concrete prices come from a 2024 draft schedule last checked over 180 days ago, risking a mid-year cost overrun.',
      plainDetail:
        'The ₹10 Lakh bus stop price uses a 2024 draft list that is too old to trust without re-checking.',
      explanation:
        'Stale cost schedules (>180 days old) must be flagged for updated rate verification before locking ward funds.',
    },
    {
      id: 'scr-amrit-arch',
      proposalId: 'prop-amrit-arch',
      title: 'Unverified Chat Forward for Main Chowk Welcome Arch',
      sourceType: 'Unverified claim',
      expectedClassification: 'needs_verification',
      verified: false,
      isStale: false,
      recordedOn: '2026-12-06',
      ruleSourceId: 'rule-cost-schedule-old',
      detail:
        'Anonymous social post quotes ₹12 Lakh with no resident signatures, no site measurement, and no upkeep budget.',
      plainDetail:
        'An unsigned message asks for ₹12 Lakh for a welcome gate with no checked facts or site visit.',
      explanation:
        'Proposals without resident verification or site measurement must be held for verification.',
    },
  ],
  branchRules: [
    {
      id: 'branch-amrit-unverified',
      condition: { type: 'funded_unverified_or_stale' },
      title: 'Ward Sabha Flagged Unverified or Stale Cost Estimates',
      plainTitle: 'Residents Questioned Unchecked Costs in Your Budget',
      prompt:
        'During the assembly review, residents notice your draft includes a proposal with an unverified claim or >180-day stale cost schedule. A contractor warns steel prices rose 18%. How does the assembly respond?',
      plainPrompt:
        'People at the meeting point out that one of your picked projects has an old or unchecked price. It may cost 18% more. What do you do?',
      options: [
        {
          id: 'opt-amrit-defer-reverify',
          label: 'Hold the unverified/stale project for updated rates and shift funds to verified essentials',
          outcomeSummary:
            'Moving funds to verified drainage, clinic access, and streetlights avoids mid-year stalled works and keeps underserved homes protected.',
          ruleSourceId: 'rule-pb-charter',
          evidenceIds: ['scr-amrit-shelter', 'scr-amrit-arch'],
          practicePoints: 95,
        },
        {
          id: 'opt-amrit-keep-anyway',
          label: 'Lock the unverified estimate anyway without a contingency reserve',
          outcomeSummary:
            'Mid-year price escalation leaves the ward with an unfinished shell and delays Lower Basti drain work.',
          ruleSourceId: 'rule-cost-schedule-old',
          evidenceIds: ['scr-amrit-shelter'],
          practicePoints: 45,
        },
      ],
    },
    {
      id: 'branch-amrit-missed-drain',
      condition: { type: 'missed_proposal', proposalId: 'prop-amrit-drain' },
      title: 'Lower Basti Residents Raise Equity Objection at Assembly',
      plainTitle: 'Lower Basti Families Ask Why Their Flooded Drain Was Left Out',
      prompt:
        'Lower Basti delegates note their 640 households face annual sewage flooding, yet Nallah-B was omitted from the draft budget. How do you address the assembly floor?',
      plainPrompt:
        'Families from Lower Basti ask why the ₹11 Lakh drain fix was left out when 640 homes flood each year. What do you choose?',
      options: [
        {
          id: 'opt-amrit-rebalance',
          label: 'Re-open allocation to include Nallah-B desilting and document the equity trade-off',
          outcomeSummary:
            'Re-balancing around verified flood-safety and underserved-pocket metrics resolves the equity objection transparently.',
          ruleSourceId: 'rule-pb-charter',
          evidenceIds: ['scr-amrit-drain'],
          practicePoints: 90,
        },
        {
          id: 'opt-amrit-keep-omit',
          label: 'Keep Nallah-B unfunded this cycle and log only a verbal promise for next year',
          outcomeSummary:
            'Leaving a verified high-severity drain unfunded increases monsoon exposure in the ward’s most vulnerable pocket.',
          ruleSourceId: 'rule-pb-charter',
          evidenceIds: ['scr-amrit-drain'],
          practicePoints: 50,
        },
      ],
    },
    {
      id: 'branch-amrit-balanced',
      condition: { type: 'default' },
      title: 'Assembly Reviews Remaining ₹2 Lakh Unallocated Balance',
      plainTitle: 'Meeting Decides What to Do With Leftover Ward Money',
      prompt:
        'Your verified ₹28 Lakh package leaves ₹2 Lakh unallocated under the ₹30 Lakh cap. Ward volunteers ask how to assign this buffer before the anonymous ballot.',
      plainPrompt:
        'Your checked projects use ₹28 Lakh, leaving ₹2 Lakh under the ₹30 Lakh limit. How should the ward use that ₹2 Lakh buffer?',
      options: [
        {
          id: 'opt-amrit-contingency',
          label: 'Hold ₹2 Lakh as an accessible-maintenance & monsoon contingency reserve logged publicly',
          outcomeSummary:
            'Keeping a documented reserve protects completed clinic ramps and drains against minor monsoon damage without breaching the ₹30 Lakh ceiling.',
          ruleSourceId: 'rule-rpwd-ward',
          evidenceIds: ['scr-amrit-drain', 'scr-amrit-clinic'],
          practicePoints: 100,
        },
        {
          id: 'opt-amrit-unverified-addon',
          label: 'Spend ₹2 Lakh immediately on unverified decorative banners at Main Chowk',
          outcomeSummary:
            'Unverified spending reduces audit clarity and misses an opportunity to sustain accessibility upkeep.',
          ruleSourceId: 'rule-cost-schedule-old',
          evidenceIds: ['scr-amrit-arch'],
          practicePoints: 55,
        },
      ],
    },
  ],
  reasonTags: [
    { id: 'tag-underserved-equity', label: 'Protects underserved & flood-prone households' },
    { id: 'tag-rpwd-access', label: 'Closes disability & senior accessibility gaps' },
    { id: 'tag-verified-costs', label: 'Relies only on verified, current cost estimates' },
    { id: 'tag-women-safety', label: 'Improves night-time lighting & commuter safety' },
  ],
  hints: {
    'proposal-scrutiny': [
      'Check dates and rate sources: any 2024 draft schedule older than 180 days is a stale cost estimate.',
      'Unsigned chat forwards without an engineer survey or resident petition need verification before voting.',
    ],
    'budget-allocation': [
      'Total verified essentials (Nallah-B ₹11L + Clinic Ramp ₹9L + East Lane LEDs ₹8L) cost ₹28L—fitting cleanly under the ₹30L cap.',
      'Avoid spending scarce ward funds on unverified or stale-cost proposals when high-equity essentials are waiting.',
    ],
    'branch-deliberation': [
      'Transparent participatory budgets protect underserved households and keep a documented contingency rather than rushing unverified works.',
    ],
    'anonymous-ballot': [
      'Pick up to 3 verified proposals on your anonymous slip, select at least one decision-log tag, and never enter real IDs or phone numbers.',
    ],
  },
};
