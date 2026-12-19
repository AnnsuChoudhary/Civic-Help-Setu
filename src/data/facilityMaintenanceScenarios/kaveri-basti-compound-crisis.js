/**
 * Synthetic Practice Scenario (Level 3 — Compound Infrastructure Crisis):
 * Kaveri Basti Sector 3 — Compound Drainage, Access Road, Lighting & Shelter Audit
 *
 * 100% fictional ward, facilities, and metrics for educational practice.
 */
export const kaveriBastiCompoundCrisisScenario = {
  id: 'kaveri-basti-compound-crisis',
  level: 3,
  levelLabel: 'Level 3 · Compound Crisis Trade-off',
  slug: 'kaveri-basti-compound-crisis',
  title: 'Kaveri Basti Sector 3: Tight-Budget Compound Triage',
  plainTitle: 'Kaveri Basti Sector 3: Handle four urgent failures with a tight budget',
  synthetic: true,
  fictionalWard: 'Kaveri Basti Sector 3 (Fictional Practice Ward)',
  jurisdiction: 'Fictional Municipal Practice Model (Emergency Access & Community Shelter Maintenance)',
  summary:
    'With only ₹20 Lakh available against ₹36 Lakh in demands, weigh an ambulance-access road washout, a flooded outfall culvert, dark shelter-corridor streetlights, and an accessible community shelter roof & toilet repair.',
  plainSummary:
    'You only have ₹20 Lakh for ₹36 Lakh of fictional repair requests. Choose what protects lives, disabled residents, and the most people first.',
  disclaimer:
    'Fictional training scenario with synthetic data. Practice scores are educational feedback only and are never a legal determination, eligibility decision, or official engineering risk assessment.',
  budgetLakhs: 20,
  estimatedMinutes: '12–15 min (untimed)',
  ruleSources: [
    {
      id: 'rule-emergency-corridor',
      title: 'Emergency Access Road & Drainage Continuity Practice Guide',
      jurisdiction: 'Model State Disaster & Municipal Works Framework (India)',
      sourceVersion: 'v2026.2',
      effectiveDate: '2026-03-01',
      lastVerifiedOn: '2026-11-30',
      verified: true,
      url: 'https://ndma.gov.in/',
      summary: 'Prioritises restoring single-entry ambulance/fire access roads and primary outfall drains protecting dense settlements.',
    },
    {
      id: 'rule-shelter-access',
      title: 'Public Community Shelter Accessibility & Sanitation Checklist',
      jurisdiction: 'Model Urban Shelter Operations Reference',
      sourceVersion: 'v2025.4',
      effectiveDate: '2025-09-15',
      lastVerifiedOn: '2026-11-18',
      verified: true,
      url: 'https://mohua.gov.in/',
      summary: 'Requires dry shelter roofs, safe electrical isolation, and accessible washrooms before peak weather.',
    },
    {
      id: 'rule-unverified-contractor-quote',
      title: 'Undated Vendor Lighting Estimate (Unverified)',
      jurisdiction: 'Unverified Field Memo',
      sourceVersion: 'unverified-0.1',
      effectiveDate: '2024-01-10',
      lastVerifiedOn: '2024-01-10',
      verified: false,
      staleNote: 'Unverified and older than 180 days — requires independent municipal electrical inspection before work order.',
      url: 'https://mohua.gov.in/',
      summary: 'Unverified lump-sum lighting quotes must be audited by ward electrical engineers before release.',
    },
  ],
  evidenceItems: [
    {
      id: 'ev-kaveri-road-washout',
      facilityId: 'fac-kaveri-road',
      title: 'Ambulance Access Road Edge-Washout Survey #KB-41',
      sourceType: 'Verified field inspection',
      expectedClassification: 'verified_field',
      verified: true,
      isStale: false,
      recordedOn: '2026-12-06',
      ruleSourceId: 'rule-emergency-corridor',
      detail:
        'Only paved ambulance & wheelchair-van entry into Kaveri Basti (3,200 residents) lost 1.5m of shoulder width due to culvert undermining.',
      plainDetail:
        'Engineer check confirms the only ambulance road into Kaveri Basti (3,200 people) has partially washed away.',
      explanation:
        'Single-access emergency corridor failure threatens emergency medical transport for 3,200 residents.',
    },
    {
      id: 'ev-kaveri-drain-outfall',
      facilityId: 'fac-kaveri-drain',
      title: 'Outfall Drain & Cross-Culvert Blockage Gauge #KB-44',
      sourceType: 'Verified field inspection',
      expectedClassification: 'verified_field',
      verified: true,
      isStale: false,
      recordedOn: '2026-12-07',
      ruleSourceId: 'rule-emergency-corridor',
      detail:
        'Collapsed culvert slab blocks the main outfall drain directly beneath the washed-out access road; repairing the road without clearing the culvert will wash it out again.',
      plainDetail:
        'A broken drain pipe sits right under that road; if the drain is not fixed too, the road will wash away again.',
      explanation:
        'Root-cause drainage evidence shows road stability depends on clearing the underlying culvert.',
    },
    {
      id: 'ev-kaveri-shelter-audit',
      facilityId: 'fac-kaveri-building',
      title: 'Community Relief Shelter Roof & Accessible Toilet Inspection #KB-48',
      sourceType: 'Verified accessibility audit',
      expectedClassification: 'verified_field',
      verified: true,
      isStale: false,
      recordedOn: '2026-12-04',
      ruleSourceId: 'rule-shelter-access',
      detail:
        'Water drips near the main distribution board and the step-free toilet door frame is jammed at the 24-hour community shelter serving 600 elders and migrant workers.',
      plainDetail:
        'Inspection at the community shelter shows rain dripping near the electric board and a jammed accessible toilet door.',
      explanation:
        'Verified electrical-moisture hazard and blocked accessible sanitation at an active public shelter.',
    },
    {
      id: 'ev-kaveri-light-memo',
      facilityId: 'fac-kaveri-streetlight',
      title: 'Undated Lump-Sum Streetlight Replacement Quote (Unverified)',
      sourceType: 'Unverified quote',
      expectedClassification: 'stale_source',
      verified: false,
      isStale: true,
      recordedOn: '2024-01-10',
      ruleSourceId: 'rule-unverified-contractor-quote',
      detail:
        '2024 vendor sheet proposes ₹9 Lakh full pole replacement for the riverfront lane without an electrical fault test or verified outage count.',
      plainDetail:
        'An old 2024 vendor quote asks ₹9 Lakh to replace all riverfront poles without an electrical test.',
      explanation:
        'Stale, unverified vendor quotes risk severe overspending compared to targeted lamp/driver repairs.',
    },
  ],
  facilities: [
    {
      id: 'fac-kaveri-drain',
      assetType: 'drain',
      name: 'Outfall Culvert Rebuild Under Entry Road',
      shortLabel: 'Outfall Culvert Drain',
      wardZone: 'Basti Main Entry Culvert',
      summary:
        'Clear and brace the collapsed outfall culvert underneath the entry road so stormwater drains without undermining the carriageway.',
      plainSummary:
        'Fix the broken main drain under the entry road so water drains and does not wash out the road.',
      severity: 5,
      safety: 5,
      accessibility: 4,
      servicePopulation: 3200,
      estimatedCostLakhs: 7,
      verificationStatus: 'verified',
      evidenceIds: ['ev-kaveri-drain-outfall'],
      ruleSourceIds: ['rule-emergency-corridor'],
      fundingOutcome:
        'Resolves the root cause of road erosion and protects 3,200 residents from sewage and rainwater backup.',
      deferOutcome:
        'Leaving the underlying culvert blocked causes new road patches to fail rapidly during rain.',
    },
    {
      id: 'fac-kaveri-road',
      assetType: 'road',
      name: 'Single-Entry Ambulance & Transit Road Stabilisation',
      shortLabel: 'Ambulance Entry Road',
      wardZone: 'Kaveri Basti Main Spine',
      summary:
        'Stabilise washed-out shoulder and kerb ramps so ambulances, water tankers, and wheelchair users can enter safely.',
      plainSummary:
        'Repair the washed-out edge of the only ambulance and bus road into the settlement.',
      severity: 5,
      safety: 5,
      accessibility: 5,
      servicePopulation: 3200,
      estimatedCostLakhs: 7,
      verificationStatus: 'verified',
      evidenceIds: ['ev-kaveri-road-washout'],
      ruleSourceIds: ['rule-emergency-corridor'],
      fundingOutcome:
        'Restores uninterrupted ambulance, fire, and accessible transit entry for 3,200 residents.',
      deferOutcome:
        'Emergency vehicles and step-free vans risk getting cut off if the shoulder erodes further.',
    },
    {
      id: 'fac-kaveri-building',
      assetType: 'public_building',
      name: 'Community Shelter Roof Seal, Fuse Safety & Accessible Toilet',
      shortLabel: 'Shelter Building & Toilet',
      wardZone: 'Sector 3 Shelter Hall',
      summary:
        'Stop roof leak near electrical board and refit jammed accessible toilet door at the public shelter.',
      plainSummary:
        'Fix the shelter roof leak near electric wires and repair the jammed accessible toilet door.',
      severity: 4,
      safety: 5,
      accessibility: 5,
      servicePopulation: 900,
      estimatedCostLakhs: 6,
      verificationStatus: 'verified',
      evidenceIds: ['ev-kaveri-shelter-audit'],
      ruleSourceIds: ['rule-shelter-access'],
      fundingOutcome:
        'Prevents electrical short-circuit risk and keeps the shelter’s accessible washroom usable for elderly and disabled residents.',
      deferOutcome:
        'Electrical dampness and a jammed accessible toilet make the public shelter unsafe during storms.',
    },
    {
      id: 'fac-kaveri-streetlight',
      assetType: 'streetlight',
      name: 'Riverfront Lane Full Pole Replacement (Unverified 2024 Quote)',
      shortLabel: 'Riverfront Streetlights',
      wardZone: 'South Riverfront Path',
      summary:
        '₹9 Lakh full pole replacement based on an undated 2024 vendor quote; actual fixture fault count unverified.',
      plainSummary:
        'Expensive ₹9 Lakh pole replacement based on an old 2024 quote that has not been tested.',
      severity: 2,
      safety: 3,
      accessibility: 2,
      servicePopulation: 550,
      estimatedCostLakhs: 9,
      verificationStatus: 'stale',
      evidenceIds: ['ev-kaveri-light-memo'],
      ruleSourceIds: ['rule-unverified-contractor-quote'],
      fundingOutcome:
        'Commits ₹9 Lakh to an unverified 2024 quote, forcing you to defer critical culvert, road, or shelter safety works.',
      deferOutcome:
        'Holding the ₹9 Lakh quote pending an electrical fault test allows all three verified life-safety repairs (₹20L) to fit inside budget.',
    },
  ],
  hints: {
    'evidence-audit': [
      'Notice the culvert and ambulance road are linked: fixing the road without the culvert causes repeat washouts, and the ₹9 Lakh lighting quote is from Jan 2024.',
    ],
    'priority-budget': [
      'Outfall Culvert (₹7L) + Ambulance Entry Road (₹7L) + Community Shelter Safety & Access (₹6L) = ₹20 Lakh exact!',
      'Hold the unverified ₹9 Lakh lighting replacement quote for an actual lamp-by-lamp electrical check.',
    ],
    'branch-decision': [
      'Choose a targeted electrical fault audit and temporary solar lights over blind lump-sum replacement.',
    ],
    'explain-prioritisation': [
      'Explain root-cause sequencing (culvert before/with road), single-entry ambulance access, shelter electrical & RPwD safety, and rejecting stale vendor quotes.',
    ],
  },
  branchRules: [
    {
      id: 'branch-road-without-drain',
      condition: { type: 'funded_and_not_funded', fundedId: 'fac-kaveri-road', notFundedId: 'fac-kaveri-drain' },
      title: 'Sub-Base Seepage Beneath Newly Patched Entry Road',
      plainTitle: 'Water from the unfixed culvert is soaking under your road repair',
      situation:
        'Road crews arrive at Kaveri Basti entry and report that blocked culvert water is seeping under the roadbed. Patching the top surface alone may wash out in the next rain.',
      plainSituation:
        'Road workers report that water from the blocked drain is undermining the road surface.',
      ruleSourceIds: ['rule-emergency-corridor'],
      options: [
        {
          id: 'opt-sequence-culvert',
          label: 'Pause top asphalt, clear the collapsed outfall culvert first, then stabilise the roadbed',
          plainLabel: 'Clear the broken drain under the road first, then finish the road',
          isRecommended: true,
          scoreDelta: 15,
          outcome:
            'Proper engineering sequencing prevents repeat road failure and protects emergency vehicle access.',
          ruleSourceIds: ['rule-emergency-corridor'],
        },
        {
          id: 'opt-patch-over-water',
          label: 'Lay fresh asphalt directly over the wet sub-base to finish quickly',
          plainLabel: 'Pave right over the wet drain anyway',
          isRecommended: false,
          scoreDelta: 0,
          outcome:
            'Asphalt laid over active culvert seepage breaks apart within weeks, wasting public funds.',
          ruleSourceIds: ['rule-emergency-corridor'],
        },
      ],
    },
    {
      id: 'branch-shelter-missed',
      condition: { type: 'not_funded', facilityId: 'fac-kaveri-building' },
      title: 'Shelter Electrical Breaker Trips During Rain',
      plainTitle: 'Rain near the shelter fuse board caused a power trip',
      situation:
        'Because the shelter roof leak and jammed accessible toilet were deferred, storm drizzle trips the shelter’s lighting circuit and blocks wheelchair users from the washroom.',
      plainSituation:
        'Because the shelter was deferred, rain tripped the shelter lights and the accessible toilet is still jammed.',
      ruleSourceIds: ['rule-shelter-access'],
      options: [
        {
          id: 'opt-isolate-and-fix',
          label: 'Isolate wet circuit safely, install emergency roof flashing, and unlock/repair the accessible toilet hinge immediately',
          plainLabel: 'Shut off the wet wire safely, patch the roof leak, and fix the accessible toilet door now',
          isRecommended: true,
          scoreDelta: 15,
          outcome:
            'Eliminates electrocution hazard and restores barrier-free shelter sanitation.',
          ruleSourceIds: ['rule-shelter-access'],
        },
        {
          id: 'opt-lock-shelter',
          label: 'Lock the entire shelter hall for the week',
          plainLabel: 'Lock the whole shelter for a week',
          isRecommended: false,
          scoreDelta: 1,
          outcome:
            'Displaces 600 shelter users instead of performing targeted low-cost isolation and door repair.',
          ruleSourceIds: ['rule-shelter-access'],
        },
      ],
    },
    {
      id: 'branch-riverfront-audit',
      condition: { type: 'default' },
      title: 'Riverfront Lighting Fault Check After Core ₹20L Package',
      plainTitle: 'Check which riverfront lights actually need repair',
      situation:
        'Your ₹20 Lakh budget secured the culvert, ambulance road, and community shelter. An electrical technician offers to inspect the riverfront poles that had the stale ₹9 Lakh quote.',
      plainSituation:
        'The culvert, road, and shelter are funded. A technician can test the riverfront poles from that old ₹9 Lakh quote.',
      ruleSourceIds: ['rule-unverified-contractor-quote', 'rule-shelter-access'],
      options: [
        {
          id: 'opt-targeted-driver-swap',
          label: 'Audit each pole: if only LED drivers/fuses failed, replace those for ~₹1.5 Lakh and place temporary solar lanterns at crossings',
          plainLabel: 'Test each pole and replace only the broken bulbs/fuses cheaply, using temporary solar lights meanwhile',
          isRecommended: true,
          scoreDelta: 20,
          outcome:
            'Saves ~₹7.5 Lakh over the stale lump-sum quote while restoring safe lighting quickly.',
          ruleSourceIds: ['rule-unverified-contractor-quote'],
        },
        {
          id: 'opt-accept-stale-quote',
          label: 'Approve the unverified 2024 ₹9 Lakh full-pole replacement quote anyway',
          plainLabel: 'Approve the old ₹9 Lakh quote without testing poles',
          isRecommended: false,
          scoreDelta: 2,
          outcome:
            'Approving unverified 2024 vendor quotes without inspection risks major over-expenditure.',
          ruleSourceIds: ['rule-unverified-contractor-quote'],
        },
      ],
    },
  ],
  justificationPillars: [
    { id: 'pillar-root-cause', label: 'Sequenced culvert drain with ambulance road to prevent washout' },
    { id: 'pillar-shelter-safety', label: 'Fixed electrical roof leak & accessible shelter toilet' },
    { id: 'pillar-stale-quote', label: 'Rejected stale, unverified vendor quote in favour of inspection' },
    { id: 'pillar-population-reach', label: 'Protected 3,200+ residents’ single emergency access spine' },
  ],
};
