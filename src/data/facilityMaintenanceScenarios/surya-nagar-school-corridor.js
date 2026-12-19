/**
 * Synthetic Practice Scenario (Level 2 — Accessibility & School Corridor):
 * Surya Nagar Block B — Safe School & Transit Corridor
 *
 * 100% fictional ward, facilities, and metrics for educational practice.
 */
export const suryaNagarSchoolCorridorScenario = {
  id: 'surya-nagar-school-corridor',
  level: 2,
  levelLabel: 'Level 2 · School & Accessibility Corridor',
  slug: 'surya-nagar-school-corridor',
  title: 'Surya Nagar Block B: School Zone & Access Corridor',
  plainTitle: 'Surya Nagar Block B: Make the school road, lights, drain, and toilets safe',
  synthetic: true,
  fictionalWard: 'Surya Nagar Block B (Fictional Practice Ward)',
  jurisdiction: 'Fictional Municipal Practice Model (School Zone Safety & Barrier-Free Building Norms)',
  summary:
    'Allocate ₹22 Lakh across a sinking school-crossing road, an open roadside drain with missing slab covers, blackout junction streetlights, a non-accessible school building toilet & ramp, and a decorative park boundary paint request.',
  plainSummary:
    'You have ₹22 Lakh for fictional Surya Nagar. Protect school children, disabled students, and commuters first using checked evidence.',
  disclaimer:
    'Fictional training scenario with synthetic data. Practice scores are educational feedback only and are never a legal determination, eligibility decision, or official engineering risk assessment.',
  budgetLakhs: 22,
  estimatedMinutes: '10–14 min (untimed)',
  ruleSources: [
    {
      id: 'rule-school-zone',
      title: 'School Zone Road Safety & Pedestrian Crossing Design Note (Practice Reference)',
      jurisdiction: 'Model State Road Safety Council (India)',
      sourceVersion: 'v2026.1',
      effectiveDate: '2026-01-15',
      lastVerifiedOn: '2026-11-10',
      verified: true,
      url: 'https://morth.nic.in/',
      summary: 'Prioritises sunken pedestrian crossings, tactile warning strips, and covered roadside drains within 200m of school gates.',
    },
    {
      id: 'rule-school-wash-access',
      title: 'Accessible School Sanitation & Barrier-Free Campus Standard',
      jurisdiction: 'Government of India (Samagra Shiksha / RPwD Reference)',
      sourceVersion: 'v2025.3',
      effectiveDate: '2025-07-01',
      lastVerifiedOn: '2026-10-02',
      verified: true,
      url: 'https://dsel.education.gov.in/',
      summary: 'Requires functional accessible toilets, grab bars, and unobstructed ramp paths in public school buildings.',
    },
    {
      id: 'rule-ward-beautification',
      title: 'Municipal Discretionary Park Aesthetics Circular',
      jurisdiction: 'Fictional Municipal Standing Order (Practice Sample)',
      sourceVersion: 'v2023.1',
      effectiveDate: '2023-02-01',
      lastVerifiedOn: '2024-09-12',
      verified: false,
      staleNote: 'Circular is older than 180 days and marked unverified — discretionary aesthetics must never displace safety or accessibility works.',
      url: 'https://mohua.gov.in/',
      summary: 'Non-essential painting or decorative work is secondary to active road, drain, lighting, and sanitation hazards.',
    },
  ],
  evidenceItems: [
    {
      id: 'ev-surya-road-audit',
      facilityId: 'fac-surya-road',
      title: 'School Gate Traffic & Road Subsidence Report #SN-22',
      sourceType: 'Verified safety audit',
      expectedClassification: 'verified_field',
      verified: true,
      isStale: false,
      recordedOn: '2026-12-01',
      ruleSourceId: 'rule-school-zone',
      detail:
        'A 12 cm pavement drop and faded zebra crossing sit directly outside Surya Nagar Govt High School gate, used by 1,450 students and morning buses.',
      plainDetail:
        'A checked road report shows a deep dip and faded crossing right outside the school gate for 1,450 students.',
      explanation:
        'Recent safety audit data confirms high collision and trip risk for children and commuters.',
    },
    {
      id: 'ev-surya-building-wash',
      facilityId: 'fac-surya-building',
      title: 'Accessible School Toilet & Ramp Inspection #SN-27',
      sourceType: 'Verified accessibility audit',
      expectedClassification: 'verified_field',
      verified: true,
      isStale: false,
      recordedOn: '2026-11-25',
      ruleSourceId: 'rule-school-wash-access',
      detail:
        'Water supply valve failure and broken ramp threshold prevent wheelchair-using and adolescent girl students from using the school’s accessible toilet block.',
      plainDetail:
        'Inspection confirms the school’s accessible toilet water line and ramp edge are broken.',
      explanation:
        'Verified campus inspection demonstrates immediate exclusion of disabled students and sanitation impact.',
    },
    {
      id: 'ev-surya-drain-slabs',
      facilityId: 'fac-surya-drain',
      title: 'Parent Committee & Ward Photo Log of Missing Drain Slabs',
      sourceType: 'Verified field inspection',
      expectedClassification: 'verified_field',
      verified: true,
      isStale: false,
      recordedOn: '2026-12-03',
      ruleSourceId: 'rule-school-zone',
      detail:
        'Six concrete drain cover slabs along the 120m school footpath collapsed, exposing a 1.1m drop beside the pedestrian walkway.',
      plainDetail:
        'Verified photos and ward check show 6 missing drain covers leaving a deep open trench beside the school footpath.',
      explanation:
        'Verified photographic inspection of an uncovered pedestrian-side drain represents an acute fall hazard.',
    },
    {
      id: 'ev-surya-park-rumor',
      facilityId: 'fac-surya-park-wall',
      title: 'Unverified Petition for Park Boundary Decorative Repainting',
      sourceType: 'Unverified request',
      expectedClassification: 'unverified_claim',
      verified: false,
      isStale: false,
      recordedOn: '2026-12-04',
      ruleSourceId: 'rule-ward-beautification',
      detail:
        'Unsigned flyer requests decorative mural repainting on an intact park boundary wall; no structural crack or safety defect recorded.',
      plainDetail:
        'An unsigned flyer asks to repaint an intact park wall with no safety problem.',
      explanation:
        'Unverified cosmetic requests have low urgency and should not crowd out student safety or barrier-free sanitation.',
    },
  ],
  facilities: [
    {
      id: 'fac-surya-drain',
      assetType: 'drain',
      name: 'School Footpath Open Drain Slab Replacement',
      shortLabel: 'Open School Drain',
      wardZone: 'School Approach Footpath',
      summary:
        'Replace 6 broken concrete drain slabs exposing a 1.1m open drop directly beside the student footpath.',
      plainSummary:
        'Replace 6 broken drain covers beside the footpath so children and visually impaired walkers do not fall in.',
      severity: 5,
      safety: 5,
      accessibility: 5,
      servicePopulation: 1600,
      estimatedCostLakhs: 6,
      verificationStatus: 'verified',
      evidenceIds: ['ev-surya-drain-slabs'],
      ruleSourceIds: ['rule-school-zone'],
      fundingOutcome:
        'Closes the open fall hazard and restores a continuous, level footpath for students and blind or low-vision pedestrians.',
      deferOutcome:
        'Leaving the 1.1m trench uncovered along a school footpath creates an immediate daily fall hazard.',
    },
    {
      id: 'fac-surya-building',
      assetType: 'public_building',
      name: 'High School Accessible Toilet & Ramp Restoration',
      shortLabel: 'School Toilet & Ramp',
      wardZone: 'Surya Nagar Govt High School',
      summary:
        'Repair water supply line, grab bars, and entry ramp threshold for the public school’s accessible toilet wing.',
      plainSummary:
        'Fix the school’s broken accessible toilet water pipe, grab bars, and ramp edge.',
      severity: 4,
      safety: 4,
      accessibility: 5,
      servicePopulation: 1450,
      estimatedCostLakhs: 7,
      verificationStatus: 'verified',
      evidenceIds: ['ev-surya-building-wash'],
      ruleSourceIds: ['rule-school-wash-access'],
      fundingOutcome:
        'Restores dignity, sanitation, and barrier-free school attendance for disabled students and all learners.',
      deferOutcome:
        'Deferring accessible sanitation forces students with disabilities to miss classes or face unsafe facilities.',
    },
    {
      id: 'fac-surya-road',
      assetType: 'road',
      name: 'School Gate Crossing & Subsidence Leveling',
      shortLabel: 'School Crossing Road',
      wardZone: 'Main Gate Carriageway',
      summary:
        'Level 12 cm pavement drop, install raised speed-calming table, and repaint high-visibility school crossing.',
      plainSummary:
        'Fix the sunk road dip and repaint the raised zebra crossing outside the school gate.',
      severity: 4,
      safety: 5,
      accessibility: 4,
      servicePopulation: 1900,
      estimatedCostLakhs: 9,
      verificationStatus: 'verified',
      evidenceIds: ['ev-surya-road-audit'],
      ruleSourceIds: ['rule-school-zone'],
      fundingOutcome:
        'Slows passing traffic and gives wheelchair and stroller users a level, visible crossing at peak school hours.',
      deferOutcome:
        'Vehicles continue hitting the sunken edge at speed while pedestrians weave around pooled water.',
    },
    {
      id: 'fac-surya-streetlight',
      assetType: 'streetlight',
      name: 'Evening Coaching Stop Junction LED Pole Repair',
      shortLabel: 'Junction Streetlights',
      wardZone: 'North Bus Stop Corner',
      summary:
        'Replace 5 failed LED fixtures at the evening bus junction 300m north of the school.',
      plainSummary:
        'Fix 5 dark streetlights at the evening bus corner near the school.',
      severity: 3,
      safety: 4,
      accessibility: 3,
      servicePopulation: 850,
      estimatedCostLakhs: 4,
      verificationStatus: 'verified',
      evidenceIds: ['ev-surya-road-audit'],
      ruleSourceIds: ['rule-school-zone'],
      fundingOutcome:
        'Improves dusk visibility at the bus junction for evening students and shift workers.',
      deferOutcome:
        'Evening bus commuters wait in low light until maintenance crew reaches the north corner.',
    },
    {
      id: 'fac-surya-park-wall',
      assetType: 'public_building',
      name: 'Community Park Decorative Boundary Repainting',
      shortLabel: 'Park Wall Repaint',
      wardZone: 'South Park Perimeter',
      summary:
        'Cosmetic mural repainting requested via unsigned flyer on a structurally sound park wall.',
      plainSummary:
        'Cosmetic paint job on a safe park wall requested by an unsigned flyer.',
      severity: 1,
      safety: 1,
      accessibility: 1,
      servicePopulation: 300,
      estimatedCostLakhs: 5,
      verificationStatus: 'unverified',
      evidenceIds: ['ev-surya-park-rumor'],
      ruleSourceIds: ['rule-ward-beautification'],
      fundingOutcome:
        'Spending ₹5 Lakh on decorative paint consumes scarce safety funds needed for drains, school toilets, or crossings.',
      deferOutcome:
        'Deferring decorative repainting preserves budget for verified student safety and accessibility works.',
    },
  ],
  hints: {
    'evidence-audit': [
      'Notice the park wall request comes from an unsigned flyer with no safety defect, while the school drain, toilet, and crossing have dated inspections.',
    ],
    'priority-budget': [
      'With ₹22 Lakh, you can fund Open School Drain (₹6L) + School Toilet & Ramp (₹7L) + School Crossing Road (₹9L) = ₹22L!',
      'Cosmetic park repainting scores lowest on severity, safety, and accessibility and lacks verified need.',
    ],
    'branch-decision': [
      'Look for interim measures (reflective cones, marshals, or temporary solar lights) that protect vulnerable pedestrians without blowing the budget.',
    ],
    'explain-prioritisation': [
      'Explain why child safety, open-drain fall prevention, and accessible school sanitation outranked decorative painting.',
    ],
  },
  branchRules: [
    {
      id: 'branch-drain-or-toilet-missed',
      condition: { type: 'any_not_funded', facilityIds: ['fac-surya-drain', 'fac-surya-building'] },
      title: 'School Reopening Inspection Flagged Unresolved Gate Hazard',
      plainTitle: 'School safety check flagged an unfixed drain or broken accessible toilet',
      situation:
        'Ahead of Monday’s school reopening, parents and teachers flag that either the uncovered footpath drain or the broken accessible school toilet remains unresolved.',
      plainSituation:
        'Before school opens Monday, parents flagged that the open drain or broken accessible toilet is still unfixed.',
      ruleSourceIds: ['rule-school-zone', 'rule-school-wash-access'],
      options: [
        {
          id: 'opt-reallocate-safety',
          label: 'Reallocate discretionary park/contingency line to fix the drain cover or accessible toilet before school opens',
          plainLabel: 'Move non-urgent money to fix the open drain or accessible toilet before school opens',
          isRecommended: true,
          scoreDelta: 15,
          outcome:
            'Eliminates immediate student safety and exclusion risks using existing ward contingency without delaying classes.',
          ruleSourceIds: ['rule-school-zone', 'rule-school-wash-access'],
        },
        {
          id: 'opt-paint-instead',
          label: 'Use leftover funds to paint a warning slogan on the park wall instead',
          plainLabel: 'Spend remaining money painting the park wall instead',
          isRecommended: false,
          scoreDelta: 0,
          outcome:
            'Warning slogans do not close a 1.1m drain drop or restore water to an accessible toilet.',
          ruleSourceIds: ['rule-ward-beautification'],
        },
      ],
    },
    {
      id: 'branch-junction-dark',
      condition: { type: 'default' },
      title: 'Dusk Visibility Check at the North Bus Junction',
      plainTitle: 'Evening bus stop still needs temporary light after core school works',
      situation:
        'All ₹22 Lakh is committed to the open drain, accessible school toilet, and gate crossing. Evening coaching students ask for safer dusk visibility at the north bus corner until LED fixtures arrive.',
      plainSituation:
        'Your ₹22 Lakh covered the drain, school toilet, and crossing. How will you keep the evening bus corner safe until new LEDs arrive?',
      ruleSourceIds: ['rule-school-zone'],
      options: [
        {
          id: 'opt-interim-solar-beacon',
          label: 'Install ward-stock solar blinkers and high-visibility reflective strips while scheduling LED replacement in next tranche',
          plainLabel: 'Put up temporary solar blinkers and reflective tape now, and schedule the LEDs next',
          isRecommended: true,
          scoreDelta: 20,
          outcome:
            'Keeps the ₹22 Lakh priority package intact while providing immediate low-cost visibility for evening commuters.',
          ruleSourceIds: ['rule-school-zone'],
        },
        {
          id: 'opt-cancel-crossing',
          label: 'Cancel the school gate raised crossing to buy decorative park lights',
          plainLabel: 'Cancel the school crossing to buy park lights',
          isRecommended: false,
          scoreDelta: 3,
          outcome:
            'Cancelling a high-volume raised crossing compromises pedestrian safety outside the school gate.',
          ruleSourceIds: ['rule-school-zone'],
        },
      ],
    },
  ],
  justificationPillars: [
    { id: 'pillar-child-safety', label: 'Eliminated open-drain and gate crossing hazards for students' },
    { id: 'pillar-accessible-wash', label: 'Restored barrier-free school toilet & ramp access' },
    { id: 'pillar-rejected-cosmetic', label: 'Deferred unverified cosmetic work in favour of urgent need' },
    { id: 'pillar-budget-discipline', label: 'Maximised safety & accessibility impact inside ₹22 Lakh' },
  ],
};
