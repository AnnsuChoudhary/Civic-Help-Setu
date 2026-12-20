/**
 * Synthetic Practice Scenario (Level 1 — Foundation):
 * Nandapur Ward 7 — Monsoon Preparedness Triage
 *
 * All people, wards, budgets, and assets are 100% fictional for educational practice.
 * Rule references cite real public standards metadata for learning provenance only.
 */
export const nandapurMonsoonWardScenario = {
  id: 'nandapur-monsoon-ward',
  level: 1,
  levelLabel: 'Level 1 · Foundation Ward',
  slug: 'nandapur-monsoon-ward',
  title: 'Nandapur Ward 7: Pre-Monsoon Facility Triage',
  plainTitle: 'Nandapur Ward 7: Which repairs come first before the rains?',
  synthetic: true,
  fictionalWard: 'Nandapur Municipal Ward 7 (Fictional Practice Ward)',
  jurisdiction: 'Fictional Municipal Practice Model (referencing Indian Urban Local Body & RPwD practice norms)',
  summary:
    'Balance a ₹24 Lakh ward repair budget across a sunken culvert road, a choked stormwater drain, dark clinic-lane streetlights, and an accessible ramp & roof leak at a fictional primary health centre.',
  plainSummary:
    'You have ₹24 Lakh for fictional Ward 7. Pick which road, drain, streetlight, and clinic building repairs to fund first using checked facts.',
  disclaimer:
    'Fictional training scenario with synthetic data. Practice scores are educational feedback only and are never a legal determination, eligibility decision, or official engineering risk assessment.',
  budgetLakhs: 24,
  estimatedMinutes: '8–12 min (untimed)',
  ruleSources: [
    {
      id: 'rule-ulb-safety',
      title: 'Municipal Monsoon Drain & Culvert Safety Protocol (Practice Reference)',
      jurisdiction: 'Model Urban Local Body Guidelines (India)',
      sourceVersion: 'v2025.2',
      effectiveDate: '2025-04-01',
      lastVerifiedOn: '2026-10-15',
      verified: true,
      url: 'https://mohua.gov.in/',
      summary: 'Prioritises blocked outfall drains and structural road collapses near essential services before cosmetic surfacing.',
    },
    {
      id: 'rule-rpwd-access',
      title: 'Harmonised Guidelines & Standards for Universal Accessibility in India',
      jurisdiction: 'Government of India (RPwD Act 2016 Framework)',
      sourceVersion: '2021-Rev2',
      effectiveDate: '2021-12-21',
      lastVerifiedOn: '2026-09-20',
      verified: true,
      url: 'https://disabilityaffairs.gov.in/',
      summary: 'Requires barrier-free entry ramps, non-slip surfaces, and accessible toilets at public health and civic buildings.',
    },
    {
      id: 'rule-irc-lighting',
      title: 'Urban Street Lighting & Pedestrian Visibility Practice Note',
      jurisdiction: 'Model State Urban Transport Advisory',
      sourceVersion: 'v1.4-draft',
      effectiveDate: '2023-06-10',
      lastVerifiedOn: '2025-11-01',
      verified: false,
      staleNote: 'Last verified over 180 days ago and marked draft — confirm current municipal illumination norms before real-world use.',
      url: 'https://morth.nic.in/',
      summary: 'Addresses night-time visibility at transit stops and health-centre lanes, especially for women, elders, and low-vision pedestrians.',
    },
  ],
  evidenceItems: [
    {
      id: 'ev-nandapur-drain-log',
      facilityId: 'fac-nandapur-drain',
      title: 'Ward Junior Engineer Drain Desilting Inspection #N7-14',
      sourceType: 'Verified field inspection',
      expectedClassification: 'verified_field',
      verified: true,
      isStale: false,
      recordedOn: '2026-11-28',
      ruleSourceId: 'rule-ulb-safety',
      detail:
        'Measured 80% silt blockage at the Sector B box drain feeding the Anganwadi and 1,800 ground-floor homes. Water backed up 35 cm during last week’s shower.',
      plainDetail:
        'An engineer checked the drain on 28 Nov 2026: it is 80% blocked near a daycare and 1,800 homes.',
      explanation:
        'Dated engineering measurements from a named ward inspection carry verified evidentiary weight for flood-safety urgency.',
    },
    {
      id: 'ev-nandapur-phc-audit',
      facilityId: 'fac-nandapur-phc',
      title: 'Disability Access & Clinic Maintenance Log #PHC-09',
      sourceType: 'Verified accessibility audit',
      expectedClassification: 'verified_field',
      verified: true,
      isStale: false,
      recordedOn: '2026-12-02',
      ruleSourceId: 'rule-rpwd-access',
      detail:
        'The fictional Nandapur Primary Health Centre ramp handrail sheared off and roof water leaks near the vaccination room serving 420 patients daily, including wheelchair users and older adults.',
      plainDetail:
        'A checked clinic report shows a broken wheelchair ramp rail and a leaking roof above the vaccine room.',
      explanation:
        'Direct facility accessibility and clinical-continuity audit confirms both life-safety and RPwD barrier-free access impact.',
    },
    {
      id: 'ev-nandapur-road-rumor',
      facilityId: 'fac-nandapur-road',
      title: 'Unverified Social Media Forward About Market Lane Paver Blocks',
      sourceType: 'Unverified social post',
      expectedClassification: 'unverified_claim',
      verified: false,
      isStale: false,
      recordedOn: '2026-12-05',
      ruleSourceId: 'rule-ulb-safety',
      detail:
        'Anonymous chat forward claims "the entire Market Lane is sinking and closed to ambulances", but no ward inspection ticket, photo timestamp, or traffic diversion log exists.',
      plainDetail:
        'An anonymous chat forward says Market Lane is sinking, but no inspector has checked it yet.',
      explanation:
        'Unverified forwards must be flagged for field verification rather than treated as confirmed structural failure.',
    },
    {
      id: 'ev-nandapur-light-stale',
      facilityId: 'fac-nandapur-streetlight',
      title: '2024 Pole Count Spreadsheet for Bus-Stand Approach',
      sourceType: 'Outdated maintenance sheet',
      expectedClassification: 'stale_source',
      verified: false,
      isStale: true,
      recordedOn: '2024-03-18',
      ruleSourceId: 'rule-irc-lighting',
      detail:
        'Spreadsheet from March 2024 lists 14 sodium lamps along the clinic bus-stand lane, but 6 poles were partially converted last year and current outage count is unconfirmed.',
      plainDetail:
        'This streetlight list is from March 2024 and is outdated, so the exact broken pole count needs a fresh check.',
      explanation:
        'Records older than 180 days can misstate cost and scope; flagging them prevents misallocating funds.',
    },
  ],
  facilities: [
    {
      id: 'fac-nandapur-drain',
      assetType: 'drain',
      name: 'Sector B Main Stormwater Drain & Grate',
      shortLabel: 'Stormwater Drain',
      wardZone: 'Sector B (Anganwadi & Low-Lying Homes)',
      summary:
        '80% silted box drain with broken cast-iron safety grates outside the fictional Anganwadi and 1,800 ground-floor residents.',
      plainSummary:
        'Blocked drain with broken grates near a daycare and 1,800 ground-floor homes.',
      severity: 5,
      safety: 5,
      accessibility: 4,
      servicePopulation: 1800,
      estimatedCostLakhs: 10,
      verificationStatus: 'verified',
      evidenceIds: ['ev-nandapur-drain-log'],
      ruleSourceIds: ['rule-ulb-safety'],
      fundingOutcome:
        'Clearing the drain and replacing safety grates prevents sewage backflow into homes and protects children and elders walking past open catch-pits.',
      deferOutcome:
        'Deferring drain desilting leaves ground-floor homes and the Anganwadi vulnerable to flash flooding at the first heavy shower.',
    },
    {
      id: 'fac-nandapur-phc',
      assetType: 'public_building',
      name: 'Nandapur Primary Health Centre Ramp & Roof Repair',
      shortLabel: 'Health Centre Building',
      wardZone: 'Central Clinic Compound',
      summary:
        'Sheared wheelchair ramp handrail, slippery entrance steps, and active roof seepage above the maternal & vaccination room.',
      plainSummary:
        'Broken wheelchair ramp rail and leaking roof at the local health clinic.',
      severity: 4,
      safety: 4,
      accessibility: 5,
      servicePopulation: 1200,
      estimatedCostLakhs: 9,
      verificationStatus: 'verified',
      evidenceIds: ['ev-nandapur-phc-audit'],
      ruleSourceIds: ['rule-rpwd-access'],
      fundingOutcome:
        'Restores barrier-free clinic entry for wheelchair users, pregnant patients, and elders while keeping vaccine storage dry.',
      deferOutcome:
        'Deferring clinic repairs cuts off safe step-free access and risks rain damage to essential public health equipment.',
    },
    {
      id: 'fac-nandapur-streetlight',
      assetType: 'streetlight',
      name: 'Clinic Bus-Stand Lane LED Streetlight Overhaul',
      shortLabel: 'Bus-Stand Streetlights',
      wardZone: 'Bus-Stand to Clinic Stretch (450m)',
      summary:
        'Dark pedestrian stretch used by evening shift nurses and bus commuters; pole count from 2024 sheet needs fresh verification.',
      plainSummary:
        'Dark 450m lane between the bus stop and clinic; old 2024 pole list needs a quick re-check.',
      severity: 3,
      safety: 4,
      accessibility: 3,
      servicePopulation: 950,
      estimatedCostLakhs: 5,
      verificationStatus: 'stale',
      evidenceIds: ['ev-nandapur-light-stale'],
      ruleSourceIds: ['rule-irc-lighting'],
      fundingOutcome:
        'Improves night-time pedestrian safety and visibility for clinic staff, women commuters, and low-vision walkers (subject to fresh pole audit).',
      deferOutcome:
        'Deferring full cabling leaves the lane dim at night unless temporary solar beacons are placed at key crossings.',
    },
    {
      id: 'fac-nandapur-road',
      assetType: 'road',
      name: 'Market Lane Paver Resurfacing (Unverified Claim)',
      shortLabel: 'Market Lane Road',
      wardZone: 'East Market Stretch',
      summary:
        'Resurfacing request triggered by an unverified chat forward alleging road collapse; no engineering inspection on file yet.',
      plainSummary:
        'Road resurfacing request based only on an unverified chat forward; not yet checked by an engineer.',
      severity: 2,
      safety: 2,
      accessibility: 2,
      servicePopulation: 700,
      estimatedCostLakhs: 11,
      verificationStatus: 'unverified',
      evidenceIds: ['ev-nandapur-road-rumor'],
      ruleSourceIds: ['rule-ulb-safety'],
      fundingOutcome:
        'Spending ₹11 Lakh before a field inspection risks funding cosmetic work based on an unverified forward while urgent drains or clinic ramps wait.',
      deferOutcome:
        'Holding Market Lane funds pending a 24-hour field check protects budget for verified life-safety and accessibility repairs.',
    },
  ],
  hints: {
    'evidence-audit': [
      'Check dates and who recorded each item: engineer or accessibility logs with recent dates are verified; anonymous forwards and 2024 spreadsheets are not.',
      'Flag the 2024 streetlight spreadsheet as a stale record and the anonymous Market Lane forward as an unverified claim.',
    ],
    'priority-budget': [
      'Your ₹24 Lakh budget cannot cover all ₹35 Lakh of requests. Compare verified life-safety & accessibility impact per Lakh first.',
      'Funding Sector B Drain (₹10L) + Health Centre Ramp & Roof (₹9L) + Streetlight Overhaul (₹5L) totals exactly ₹24L while holding the unverified ₹11L road claim for inspection.',
    ],
    'branch-decision': [
      'Pick an action that uses verified evidence, keeps emergency access open for disabled and elderly residents, and stays within remaining contingency.',
      'Never authorise full capital works on unverified claims before a documented field check.',
    ],
    'explain-prioritisation': [
      'Mention severity, safety, barrier-free accessibility, population served, budget fit, and why unverified/stale claims were held back.',
    ],
  },
  branchRules: [
    {
      id: 'branch-drain-deferred',
      condition: { type: 'not_funded', facilityId: 'fac-nandapur-drain' },
      title: 'Early Downpour Flash-Flood Alert in Sector B',
      plainTitle: 'Rain hits Sector B before the blocked drain was funded',
      situation:
        'Because Sector B Drain was deferred in Stage 2, a 45-minute pre-monsoon shower pushes ankle-deep stormwater toward the fictional Anganwadi gate and ground-floor homes.',
      plainSituation:
        'Heavy rain fell and the un-cleared drain started flooding near the daycare and ground-floor homes.',
      ruleSourceIds: ['rule-ulb-safety', 'rule-rpwd-access'],
      options: [
        {
          id: 'opt-emergency-desilt',
          label: 'Trigger emergency manual desilting + portable grate barriers and verify Market Lane before releasing road funds',
          plainLabel: 'Clear the drain right away with safety barriers, and check Market Lane before spending road money',
          isRecommended: true,
          scoreDelta: 15,
          outcome:
            'Rapid desilting reduces waterlogging within hours and prevents unverified road spending from locking up emergency funds.',
          ruleSourceIds: ['rule-ulb-safety'],
        },
        {
          id: 'opt-sandbag-only',
          label: 'Place sandbags only at the main road and wait for next month’s tender cycle',
          plainLabel: 'Put sandbags only on the main road and wait until next month',
          isRecommended: false,
          scoreDelta: 5,
          outcome:
            'Main road stays passable, but water continues pooling around the Anganwadi entrance and ground-floor households.',
          ruleSourceIds: ['rule-ulb-safety'],
        },
        {
          id: 'opt-pave-market',
          label: 'Proceed with Market Lane paving immediately to divert pedestrian traffic',
          plainLabel: 'Pave Market Lane right away even though nobody checked it yet',
          isRecommended: false,
          scoreDelta: 0,
          outcome:
            'Capital budget is locked into an unverified road stretch while drain overflow worsens near vulnerable residents.',
          ruleSourceIds: ['rule-ulb-safety'],
        },
      ],
    },
    {
      id: 'branch-phc-deferred',
      condition: { type: 'not_funded', facilityId: 'fac-nandapur-phc' },
      title: 'Clinic Accessibility & Vaccine Room Leakage Escalation',
      plainTitle: 'Rain leaks into the health clinic and wheelchair users cannot enter safely',
      situation:
        'With the Health Centre repair deferred, morning rain wets the steps and a wheelchair user and an elderly patient face an unsafe entry without a handrail.',
      plainSituation:
        'Rain made the clinic steps slippery and people using wheelchairs do not have a safe ramp.',
      ruleSourceIds: ['rule-rpwd-access'],
      options: [
        {
          id: 'opt-interim-ramp-tarp',
          label: 'Deploy temporary non-slip ramp rails, waterproof roof sealing, and reprioritise the full RPwD ramp repair next',
          plainLabel: 'Add safe temporary ramp rails and roof waterproofing now, and put the full ramp repair next in line',
          isRecommended: true,
          scoreDelta: 15,
          outcome:
            'Protects vaccine storage and restores step-free entry safely while scheduling permanent compliant reconstruction.',
          ruleSourceIds: ['rule-rpwd-access'],
        },
        {
          id: 'opt-redirect-clinic',
          label: 'Ask wheelchair users to visit a clinic 4 km away until the next quarter',
          plainLabel: 'Tell wheelchair users to travel 4 km to another clinic for 3 months',
          isRecommended: false,
          scoreDelta: 2,
          outcome:
            'Creates an avoidable accessibility barrier and burdens patients with mobility needs and caregivers.',
          ruleSourceIds: ['rule-rpwd-access'],
        },
      ],
    },
    {
      id: 'branch-balanced-default',
      condition: { type: 'default' },
      title: 'Field Verification Check on Unverified Market Lane Claim',
      plainTitle: 'Time to verify the unverified Market Lane chat forward',
      situation:
        'Your core safety and access repairs are scheduled within budget. A ward supervisor now offers a 2-hour field slot: how should the team handle the unverified Market Lane forward and the stale 2024 streetlight list?',
      plainSituation:
        'Your main drain and clinic repairs are funded. How should the team handle the unchecked road forward and old 2024 light list?',
      ruleSourceIds: ['rule-ulb-safety', 'rule-irc-lighting'],
      options: [
        {
          id: 'opt-verify-both',
          label: 'Run a rapid same-day engineering check on Market Lane and recount working LED poles before contractor payout',
          plainLabel: 'Do a quick same-day check on Market Lane and recount the streetlights before paying anyone',
          isRecommended: true,
          scoreDelta: 20,
          outcome:
            'Prevents overpaying for already-converted poles and confirms whether Market Lane has a genuine pothole or only minor wear.',
          ruleSourceIds: ['rule-ulb-safety', 'rule-irc-lighting'],
        },
        {
          id: 'opt-trust-2024',
          label: 'Pay the streetlight contractor using the 2024 spreadsheet without recounting poles',
          plainLabel: 'Pay the streetlight bill using the old 2024 list without checking',
          isRecommended: false,
          scoreDelta: 4,
          outcome:
            'Paying from an outdated 2024 inventory risks paying twice for poles converted last year.',
          ruleSourceIds: ['rule-irc-lighting'],
        },
        {
          id: 'opt-ignore-complaints',
          label: 'Close both items without inspection because the main budget is spent',
          plainLabel: 'Close both requests without checking them',
          isRecommended: false,
          scoreDelta: 2,
          outcome:
            'Closing unverified complaints without inspection misses potential hidden hazards and weakens public trust.',
          ruleSourceIds: ['rule-ulb-safety'],
        },
      ],
    },
  ],
  justificationPillars: [
    { id: 'pillar-safety', label: 'Life-safety & flood prevention first' },
    { id: 'pillar-accessibility', label: 'Barrier-free clinic & public access (RPwD)' },
    { id: 'pillar-evidence', label: 'Verified field logs prioritised over unverified rumors' },
    { id: 'pillar-population', label: 'High daily resident & patient population served' },
    { id: 'pillar-budget', label: 'Stayed within ₹24 Lakh ward budget without waste' },
  ],
};
