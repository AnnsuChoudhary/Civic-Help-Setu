export const level1WaterChlorinationOutage = {
  id: 'sc-l1-water-chlorination-outage',
  slug: 'suryapur-water-chlorination-outage',
  schemaVersion: '1.0.0',
  level: 1,
  levelLabel: 'Level 1 · Water & Chlorination Continuity',
  plainLevelLabel: 'Level 1 · Clean Drinking Water',
  domain: 'water',
  title: 'Suryapur Feeder Line Break: Potable Water & Chlorine Buffer',
  plainTitle: 'Broken Water Pipe in Suryapur: Keep Safe Water Flowing',
  summary:
    'A fictional trunk main valve failure cuts piped water across three wards for 48 hours. Balance tanker dispatches, chlorine test kits, reserve buffers, and official escalation without leaving tail-end settlements dry.',
  plainSummary:
    'A made-up main water pipe broke in Suryapur. Share water tankers fairly across neighborhoods, keep a backup reserve, and check which water warnings are real.',
  synthetic: true,
  fictionalAuthority: 'Suryapur Municipal Water & Sanitation Board (Fictional)',
  dataSourceMode: 'simulated_offline_fallback',
  jurisdiction: 'Suryapur Municipal Corporation · State Public Health Engineering Reference (Synthetic)',
  sourceVersion: '2026.4',
  effectiveDate: '2026-07-01',
  lastVerifiedOn: '2026-11-18',
  disruptionContext: {
    incidentHeadline:
      '450mm trunk feeder valve ruptured near Sector 3 pump house; repair crew estimates 48-hour pressure shutdown.',
    plainIncidentHeadline:
      'A big water pipe broke near Sector 3. Repairs will take about 2 days.',
    disruptionDurationHours: 48,
    affectedPopulation: 14600,
    criticalFacilities: [
      'Ambedkar Basti Tail-End Standposts (Fictional)',
      'Ward-4 Primary Health Sub-Centre & Anganwadi (Fictional)',
      'Central Market & Bus Stand Cisterns (Fictional)',
    ],
    operationalConstraint:
      'Each dispatched tanker requires residual chlorine verification before public fill-point release; keep at least 3 units in emergency reserve unless escalated.',
    plainOperationalConstraint:
      'Water must be tested with chlorine strips before people fill buckets. Try to keep at least 3 backup tanker loads safe.',
  },
  inventoryProfile: {
    supplyUnitLabel: '1,000L Tested Water Tanker Loads',
    plainSupplyUnitLabel: '1,000L Safe Water Tanker Trips',
    availableUnits: 18,
    reserveBufferUnits: 4,
    minimumSafeReserveUnits: 3,
    baselineDailyDemandUnits: 15,
    coldChainRequired: false,
    shelfLifeHours: 72,
    storageNote:
      'Depot holds 18 tested tanker loads ready today plus 4 emergency reserve loads requiring Water Engineer sign-off. Chlorine reagent strips cover 24 loads.',
    plainStorageNote:
      '18 water tanker trips are ready now, plus 4 backup trips that need supervisor approval.',
  },
  demandZones: [
    {
      id: 'zone-tail-end',
      name: 'Ambedkar Basti Tail-End Standposts (Fictional)',
      plainName: 'Tail-End Neighborhood Taps (Made-Up)',
      vulnerabilityTier: 'high',
      vulnerabilityNote:
        'Zero piped pressure for 24h; 68% of households rely on shared standposts with no roof tanks.',
      plainVulnerabilityNote:
        'No tap water at all; most families have no storage tank at home.',
      requiredUnits: 8,
      equityWeight: 3,
      minimumFloorUnits: 6,
      defaultUnits: 6,
    },
    {
      id: 'zone-clinic-school',
      name: 'Ward-4 Sub-Centre & Primary School (Fictional)',
      plainName: 'Local Clinic & School (Made-Up)',
      vulnerabilityTier: 'high',
      vulnerabilityNote:
        'Essential sanitation, handwashing, and safe drinking water for young children and outpatients (logistics only).',
      plainVulnerabilityNote:
        'Needs clean water for school children and clinic handwashing.',
      requiredUnits: 6,
      equityWeight: 3,
      minimumFloorUnits: 5,
      defaultUnits: 5,
    },
    {
      id: 'zone-market-cistern',
      name: 'Central Market & Bus Stand Cisterns (Fictional)',
      plainName: 'Market & Bus Stand Tanks (Made-Up)',
      vulnerabilityTier: 'standard',
      vulnerabilityNote:
        'Overhead cisterns retain ~18 hours of reserve; lower immediate stockout urgency.',
      plainVulnerabilityNote:
        'Overhead tanks still have water for about 18 hours.',
      requiredUnits: 5,
      equityWeight: 1,
      minimumFloorUnits: 2,
      defaultUnits: 4,
    },
  ],
  ruleSources: [
    {
      id: 'src-jjm-water-continuity',
      title: 'Urban Drinking Water Emergency Tanker & Residual Chlorine SOP (Simulated Ref)',
      authority: 'State Public Health Engineering & Municipal Water Directorate (Simulated)',
      jurisdiction: 'State / Municipal Urban Water Supply',
      referenceCode: 'PHE-SOP-2026-W14',
      effectiveDate: '2026-07-01',
      lastVerifiedOn: '2026-11-18',
      verified: true,
      officialUrl: 'https://jaljeevanmission.gov.in/',
      summary:
        'Requires priority allocation to tail-end zero-storage habitations and schools/clinics, plus field residual chlorine check before tanker distribution.',
      plainSummary:
        'Send water first to neighborhoods without home tanks, schools, and clinics, and test water safety before handing it out.',
    },
    {
      id: 'src-ndma-heat-water-old',
      title: 'Legacy Pre-2025 Summer Tanker Roster Circular (Archived Draft)',
      authority: 'District Relief Desk (Archived Synthetic Copy)',
      jurisdiction: 'Suryapur District',
      referenceCode: 'DRD-ARC-2025-09',
      effectiveDate: '2025-03-10',
      lastVerifiedOn: '2025-04-01',
      verified: true,
      officialUrl: 'https://ndma.gov.in/',
      summary:
        'Historical summer dispatch schedule from 2025 listing decommissioned borewell fill points; older than 180 days and superseded.',
      plainSummary:
        'An old 2025 tanker list with closed water points. Do not use it without fresh confirmation.',
    },
    {
      id: 'src-unverified-chat-tanker',
      title: 'Forwarded Neighborhood Chat Claim: Private Paid Tankers Only',
      authority: 'Unverified Social Forward (Flagged Synthetic Source)',
      jurisdiction: 'Unverified Local Claim',
      referenceCode: 'UNVERIFIED-MSG-104',
      effectiveDate: '2026-11-19',
      lastVerifiedOn: '2026-11-19',
      verified: false,
      unverifiedReason:
        'Unofficial forwarded message claiming municipal tankers are suspended and demanding cash UPI deposits. Municipal water tankers during notified outages remain free.',
      officialUrl: '',
      summary:
        'Unverified message asking residents to pay upfront fees for municipal water tankers.',
      plainSummary:
        'Unchecked message asking people to pay money for free government water tankers.',
    },
  ],
  supplySignals: [
    {
      id: 'sig-l1-clinic-tank-low',
      headline: 'Verified Depot Telemetry: Ward-4 Sub-Centre & Anganwadi ground tank at 12% capacity',
      plainHeadline: 'Verified Check: Local clinic and preschool water tank is almost empty (12%)',
      reportedSource: 'Suryapur Water Control Room Bulletin #42 (Simulated Live Board)',
      expectedClassification: 'verified_shortage',
      ruleSourceId: 'src-jjm-water-continuity',
      reasoning:
        'Confirmed by official control-room log and tied to high-vulnerability community facilities requiring immediate safe water allocation.',
      plainReasoning:
        'Real verified report from the water control room showing the clinic and school need water right away.',
    },
    {
      id: 'sig-l1-paid-tanker-rumor',
      headline: 'Unverified Chat Forward: "Free municipal tankers cancelled; send UPI token to book private slots"',
      plainHeadline: 'Chat Forward: "Free tankers stopped; pay via UPI to book water"',
      reportedSource: 'Unknown messaging forward',
      expectedClassification: 'unverified_rumor',
      ruleSourceId: 'src-unverified-chat-tanker',
      reasoning:
        'Unverified message soliciting payments; conflicts with verified municipal free-tanker SOP and must be flagged as an unverified rumor.',
      plainReasoning:
        'Unchecked rumor asking for money. Do not trust or share it—verify with the official water board.',
    },
    {
      id: 'sig-l1-old-borewell-ledger',
      headline: '2025 Borewell Fill-Point Ledger listing closed Sector-1 standpipe as active reserve',
      plainHeadline: 'Old 2025 list saying a closed Sector-1 water pump is still open',
      reportedSource: 'Archived 2025 spreadsheet copy',
      expectedClassification: 'stale_ledger',
      ruleSourceId: 'src-ndma-heat-water-old',
      reasoning:
        'Dated April 2025 (>180 days old) and superseded; routing tankers to a decommissioned borewell wastes fuel and delays delivery.',
      plainReasoning:
        'Outdated 2025 paper. Routing trucks there wastes time because that pump is closed.',
    },
  ],
  escalationProtocols: [
    {
      id: 'esc-l1-mutual-aid-certified',
      label: 'Escalate to Water Works Control Room: Unlock 4 Reserve Loads + Neighbouring Zone Chlorine Lab',
      plainLabel: 'Call Water Control Room: Unlock 4 Backup Tankers & Safety Test Kits',
      reserveUnlockUnits: 4,
      leadTimeHours: 6,
      equityBonus: 18,
      isRecommended: true,
      ruleSourceId: 'src-jjm-water-continuity',
      reasoning:
        'Follows official municipal escalation chain, unlocks reserve tankers with verified residual chlorine testing, and keeps tail-end wards covered within 6 hours.',
      plainReasoning:
        'Best choice: calls the water control room early, unlocks 4 tested backup tankers, and reaches families in 6 hours.',
    },
    {
      id: 'esc-l1-delay-wait',
      label: 'Wait 24 Hours Before Escalating to See If Trunk Pipe Repairs Finish Early',
      plainLabel: 'Wait 24 Hours Before Calling for Backup',
      reserveUnlockUnits: 0,
      leadTimeHours: 24,
      equityBonus: -12,
      isRecommended: false,
      ruleSourceId: 'src-jjm-water-continuity',
      reasoning:
        'Delaying escalation leaves zero buffer when repair timelines slip, forcing emergency rationing on tail-end standposts.',
      plainReasoning:
        'Risky choice: if pipe repairs take longer, neighborhoods run completely out of water.',
    },
    {
      id: 'esc-l1-untested-vendor',
      label: 'Hire Unverified Cash Water Tankers Without Residual Chlorine Testing',
      plainLabel: 'Hire Untested Private Tankers Without Water Safety Checks',
      reserveUnlockUnits: 3,
      leadTimeHours: 4,
      equityBonus: -15,
      isRecommended: false,
      ruleSourceId: 'src-unverified-chat-tanker',
      reasoning:
        'Skipping residual chlorine checks and official rate verification creates public health contamination risk and bypasses municipal accountability.',
      plainReasoning:
        'Unsafe choice: untested water without official checks can make people sick and wastes public money.',
    },
  ],
  allocationPresets: [
    {
      id: 'preset-l1-equity-balanced',
      label: 'Equity-First + Safe Reserve (8 / 6 / 1, keep 3 reserve)',
      plainLabel: 'Fair Share + Keep Backup (8 / 6 / 1)',
      allocations: { 'zone-tail-end': 8, 'zone-clinic-school': 6, 'zone-market-cistern': 1 },
    },
    {
      id: 'preset-l1-equal-split',
      label: 'Equal Split Across All Zones (6 / 6 / 6, zero reserve)',
      plainLabel: 'Equal Split (6 / 6 / 6, no backup left)',
      allocations: { 'zone-tail-end': 6, 'zone-clinic-school': 6, 'zone-market-cistern': 6 },
    },
  ],
  branchRules: [
    {
      id: 'branch-l1-low-reserve',
      priority: 1,
      condition: { type: 'reserve_below_min' },
      twistHeadline: 'Valve Repair Delayed 12 Hours + Depot Buffer Exhausted',
      plainTwistHeadline: 'Pipe Repair Takes 12 Hours Longer and Backup Tankers Are Empty',
      twistDetail:
        'Because your initial dispatch left fewer than 3 reserve units, a secondary pump trip leaves zero buffer when repair crews request an extra 12 hours.',
      plainTwistDetail:
        'Because almost all backup water was sent out early, there is no reserve left when repairs are delayed.',
      options: [
        {
          id: 'opt-l1-low-res-escalate',
          label: 'Trigger Mutual-Aid District Tanker Reallocation & Issue Verified Free-Fill Timetable',
          plainLabel: 'Request Backup Tankers from Nearby District & Post Clear Free Schedule',
          scoreDelta: 20,
          isOptimal: true,
          ruleSourceId: 'src-jjm-water-continuity',
          reasoning:
            'Recovers continuity safely through verified inter-zone mutual aid and transparent free-standpost schedules.',
          evidencePoints: [
            'Protects tail-end households with published fill-window notices.',
            'Maintains chlorine testing protocol under mutual aid.',
          ],
        },
        {
          id: 'opt-l1-low-res-cut-basti',
          label: 'Cut Tail-End Standpost Trips First to Keep Market Cisterns Full',
          plainLabel: 'Stop Water to Tail-End Homes First to Keep Market Tanks Full',
          scoreDelta: -15,
          isOptimal: false,
          ruleSourceId: 'src-jjm-water-continuity',
          reasoning:
            'Markets still hold roof-tank reserves; cutting tail-end standposts deepens inequity for households with zero storage.',
          evidencePoints: [
            'Violates priority equity rule for zero-storage habitations.',
          ],
        },
      ],
    },
    {
      id: 'branch-l1-equity-gap',
      priority: 2,
      condition: { type: 'high_vuln_shortfall' },
      twistHeadline: 'Queue Congestion & Rumor Flare-Up at Ambedkar Basti Standpost',
      plainTwistHeadline: 'Long Queues & Confusion at Tail-End Neighborhood Taps',
      twistDetail:
        'Tail-end standposts or the clinic received fewer tanker loads than their minimum floor, sparking rumor-driven panic about paid tankers.',
      plainTwistDetail:
        'Tail-end homes or the clinic got too little water, causing long lines and rumors.',
      options: [
        {
          id: 'opt-l1-gap-rebalance',
          label: 'Reallocate 2 Market Trips to Tail-End Standposts + Post Official Control Room Helpline',
          plainLabel: 'Move 2 Tankers from Market to Tail-End Homes + Share Free Helpline',
          scoreDelta: 22,
          isOptimal: true,
          ruleSourceId: 'src-jjm-water-continuity',
          reasoning:
            'Rebalances capacity from a zone with existing roof-tank buffers to high-vulnerability standposts while countering paid-tanker rumors.',
          evidencePoints: [
            'Restores minimum daily safe water floor for vulnerable residents.',
            'Counters unverified fee rumors without asking residents for IDs.',
          ],
        },
        {
          id: 'opt-l1-gap-ask-id',
          label: 'Require Aadhaar/Voter ID Registration at Standposts to Ration Buckets',
          plainLabel: 'Ask People for Aadhaar Cards Before Giving Water',
          scoreDelta: -20,
          isOptimal: false,
          ruleSourceId: 'src-jjm-water-continuity',
          reasoning:
            'Emergency drinking water distribution must never exclude residents without identity documents or collect Aadhaar numbers in queues.',
          evidencePoints: [
            'Violates zero-barrier emergency water access and data minimisation.',
          ],
        },
      ],
    },
    {
      id: 'branch-l1-default-steady',
      priority: 3,
      condition: { type: 'default' },
      twistHeadline: 'Afternoon Heat Spike Increases Standpost Demand by 15%',
      plainTwistHeadline: 'Hot Afternoon Increases Need for Drinking Water',
      twistDetail:
        'Your safe reserve and equity-weighted allocation kept all priority zones stable, and an afternoon heat advisory increases drinking-water demand near the school and standposts.',
      plainTwistDetail:
        'Your backup plan worked well! Now a hot afternoon means the school and neighborhood taps need a little extra safe water.',
      options: [
        {
          id: 'opt-l1-steady-release-reserve',
          label: 'Release 2 Verified Reserve Loads to Clinic & Tail-End Standposts with Residual Chlorine Log',
          plainLabel: 'Send 2 Tested Backup Tankers to the Clinic & Neighborhood Taps',
          scoreDelta: 25,
          isOptimal: true,
          ruleSourceId: 'src-jjm-water-continuity',
          reasoning:
            'Preserved reserve buffer allows immediate, tested response to heat demand without depriving other wards.',
          evidencePoints: [
            'Maintains >=1 reserve load until main trunk pressure is restored.',
            'Logs chlorine residual and dispatch timestamp cleanly.',
          ],
        },
        {
          id: 'opt-l1-steady-hold-all',
          label: 'Hold All Reserve Loads Until Pipe Repair Completes Even as School Tanks Empty',
          plainLabel: 'Keep All Backup Tankers Locked Even If School Runs Dry',
          scoreDelta: -10,
          isOptimal: false,
          ruleSourceId: 'src-jjm-water-continuity',
          reasoning:
            'Unused reserve during a verified heat spike defeats the purpose of maintaining a buffer for vulnerable facilities.',
          evidencePoints: [
            'Over-hoarding reserve lowers effective service continuity.',
          ],
        },
      ],
    },
  ],
  coordinationChecklist: [
    {
      id: 'chk-l1-chlorine',
      label: 'Log residual chlorine test pass before opening tanker taps (non-clinical water safety check).',
      plainLabel: 'Check water chlorine test strip before opening tanker taps.',
      required: true,
    },
    {
      id: 'chk-l1-no-id',
      label: 'Confirm zero Aadhaar, ration card, or cash/UPI fee is demanded at public standposts.',
      plainLabel: 'Make sure no ID card or money is asked for free emergency water.',
      required: true,
    },
    {
      id: 'chk-l1-announce',
      label: 'Post verified next-tanker arrival window in plain language at ward notice boards.',
      plainLabel: 'Put up a clear notice showing when the next free water tanker arrives.',
      required: true,
    },
  ],
  hints: {
    inventory: [
      'Check dates and official attribution: 2025 archived spreadsheets (>180 days old) are stale, and chat forwards asking for UPI tokens are unverified rumors.',
      'Verified control-room telemetry on the Ward-4 Sub-Centre and tail-end standposts represents real demand.',
    ],
    distribution: [
      'Reserve at least 3 tanker loads in depot buffer so an unexpected repair delay does not exhaust supply.',
      'Market cisterns already have ~18h roof-tank storage; prioritize Ambedkar Basti and the Clinic/School first.',
    ],
    branching: [
      'Never gate emergency public drinking water behind Aadhaar or cash deposits.',
      'Use preserved reserves or verified mutual-aid channels when demand spikes.',
    ],
    debrief: [
      'Review how reserve buffers, equity weights, and verified escalation work together—practice scores never determine legal rights.',
    ],
  },
  scoringWeights: {
    inventoryResilience: 25,
    distributionEquity: 30,
    escalationTiming: 25,
    signalVerification: 20,
  },
};
