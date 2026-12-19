export const level3SanitationCompoundDisruption = {
  id: 'sc-l3-sanitation-compound-disruption',
  slug: 'kaveri-basin-sanitation-compound-disruption',
  schemaVersion: '1.0.0',
  level: 3,
  levelLabel: 'Level 3 · Compound Water, Sanitation & Hygiene Escalation',
  plainLevelLabel: 'Level 3 · Flood Sanitation & Hygiene Supplies',
  domain: 'sanitation',
  title: 'Kaveri Basin Waterlogging: Sanitation Consumables & Relief Logistics',
  plainTitle: 'Flooded Wards in Kaveri Basin: Keep Toilets, Hygiene & Clean Water Running',
  summary:
    'Heavy waterlogging cuts road access to low-lying shelters and public toilet blocks across Kaveri Basin. Coordinate bleaching powder, dignity/hygiene kits, desludging fuel/spares, and multi-department escalation under compound rumors and stale inventories.',
  plainSummary:
    'Heavy rain flooded streets near shelters and public toilets in Kaveri Basin. Share hygiene kits, cleaning supplies, and safe water packets fairly, check old lists, and call regional backup.',
  synthetic: true,
  fictionalAuthority: 'Kaveri Basin Municipal Sanitation & Relief Logistics Desk (Fictional)',
  dataSourceMode: 'simulated_offline_fallback',
  jurisdiction: 'Kaveri Basin Municipal Zone · State Disaster Supply & Sanitation Reference (Synthetic)',
  sourceVersion: '2026.7',
  effectiveDate: '2026-09-01',
  lastVerifiedOn: '2026-12-01',
  disruptionContext: {
    incidentHeadline:
      '72-hour monsoon waterlogging isolates riverfront ward toilet blocks and shelter camps; vendor warehouse access partially submerged.',
    plainIncidentHeadline:
      'Three days of floodwater blocked trucks from reaching riverside shelters and public toilets.',
    disruptionDurationHours: 72,
    affectedPopulation: 26400,
    criticalFacilities: [
      'Ghat-Side Temporary Relief Shelter & Accessible Toilets (Fictional)',
      'Low-Lying Ward-9 Public Sanitation & Women/Disability Block (Fictional)',
      'Upland Dry Transit Hall & Depot Staging Point (Fictional)',
    ],
    operationalConstraint:
      'Compound disruption requires maintaining at least 4 reserve hygiene/sanitation bundle units and coordinating inter-departmental mutual aid without demanding resident IDs.',
    plainOperationalConstraint:
      'Keep at least 4 backup supply bundles safe for surprises and coordinate help across departments without asking people for ID cards.',
  },
  inventoryProfile: {
    supplyUnitLabel: 'Integrated Sanitation, Bleaching & Hygiene Bundle Pallets',
    plainSupplyUnitLabel: 'Toilet Cleaning, Hygiene & Safe Water Bundles',
    availableUnits: 24,
    reserveBufferUnits: 6,
    minimumSafeReserveUnits: 4,
    baselineDailyDemandUnits: 20,
    coldChainRequired: false,
    shelfLifeHours: 168,
    storageNote:
      'Elevated upland store holds 24 dry-sealed sanitation & hygiene pallets (bleaching powder, soap, menstrual/dignity kits, desludging pump spares, water-purification tablets—logistics quantities only) plus 6 regional mutual-aid pallets via escalation.',
    plainStorageNote:
      '24 dry supply bundles are safe at the high-ground store, plus 6 extra regional backup bundles.',
  },
  demandZones: [
    {
      id: 'zone-ghat-shelter',
      name: 'Ghat-Side Flood Shelter & Accessible Toilet Block (Fictional)',
      plainName: 'Riverside Flood Shelter & Accessible Toilets (Made-Up)',
      vulnerabilityTier: 'high',
      vulnerabilityNote:
        'Houses displaced families, infants, and wheelchair users; rapid sanitation turnover requires immediate disinfectant, dignity kits, and safe water packets.',
      plainVulnerabilityNote:
        'Families and wheelchair users are staying here; needs cleaning supplies, hygiene kits, and safe water packets now.',
      requiredUnits: 10,
      equityWeight: 3,
      minimumFloorUnits: 8,
      defaultUnits: 8,
    },
    {
      id: 'zone-ward9-sanitation',
      name: 'Ward-9 Waterlogged Public Sanitation & Women/Caregiver Block (Fictional)',
      plainName: 'Flooded Ward-9 Public Toilets & Caregiver Block (Made-Up)',
      vulnerabilityTier: 'high',
      vulnerabilityNote:
        'Overflow risk without desludging pump fuel/spares and lime/bleaching supplies.',
      plainVulnerabilityNote:
        'Needs pump parts and cleaning powder quickly so flooded toilets stay clean and safe.',
      requiredUnits: 8,
      equityWeight: 3,
      minimumFloorUnits: 6,
      defaultUnits: 6,
    },
    {
      id: 'zone-upland-hall',
      name: 'Upland Transit Hall & Dry Staging Point (Fictional)',
      plainName: 'High-Ground Community Hall (Made-Up)',
      vulnerabilityTier: 'standard',
      vulnerabilityNote:
        'Dry elevation with working municipal mains and 36-hour hygiene inventory already stocked.',
      plainVulnerabilityNote:
        'Stays dry with working taps and enough hygiene packs for 36 hours.',
      requiredUnits: 6,
      equityWeight: 1,
      minimumFloorUnits: 2,
      defaultUnits: 5,
    },
  ],
  ruleSources: [
    {
      id: 'src-sbm-disaster-sanitation',
      title: 'Urban Flood Sanitation, Accessible Relief Toilet & Hygiene Kit SOP (Simulated Ref)',
      authority: 'State Urban Sanitation & Disaster Logistics Authority (Simulated)',
      jurisdiction: 'State Urban Local Bodies · Monsoon Relief',
      referenceCode: 'SULB-SAN-2026-22',
      effectiveDate: '2026-09-01',
      lastVerifiedOn: '2026-12-01',
      verified: true,
      officialUrl: 'https://sbmurban.org/',
      summary:
        'Mandates barrier-free accessible relief toilet servicing, dignity/menstrual hygiene inclusion, safe water-tablet instructions on sealed packs, and regional mutual-aid escalation triggers.',
      plainSummary:
        'Keep accessible toilets clean, include hygiene and menstrual kits, and call regional backup early during floods.',
    },
    {
      id: 'src-stale-2025-pump-inventory',
      title: 'Pre-2026 Desludging Spare-Parts & Contractor List (Archived)',
      authority: 'Kaveri Zone Engineering Archive (Simulated)',
      jurisdiction: 'Kaveri Basin Zone',
      referenceCode: 'KBZ-ENG-2025-04',
      effectiveDate: '2025-02-15',
      lastVerifiedOn: '2025-03-01',
      verified: true,
      officialUrl: 'https://ndma.gov.in/',
      summary:
        'Outdated 2025 contractor rate sheet (>180 days old) listing expired vendor contracts and unserviced pumps.',
      plainSummary:
        'Old 2025 parts and contractor list that is no longer valid.',
    },
    {
      id: 'src-unverified-shelter-hoard',
      title: 'Unverified Rumor: "Ghat-Side Shelter Sealed; Redirect All Hygiene Pallets to Private Godown"',
      authority: 'Unverified Voice Note Forward (Flagged Synthetic Source)',
      jurisdiction: 'Unverified Local Forward',
      referenceCode: 'UNVERIFIED-VN-308',
      effectiveDate: '2026-12-02',
      lastVerifiedOn: '2026-12-02',
      verified: false,
      unverifiedReason:
        'Unverified diversion claim with no Disaster Control Officer docket number; risks diverting relief pallets away from displaced residents.',
      officialUrl: '',
      summary:
        'Unverified voice-note claim attempting to divert relief pallets to an unlisted private godown.',
      plainSummary:
        'Unchecked message trying to send relief boxes to a private warehouse instead of the shelter.',
    },
  ],
  supplySignals: [
    {
      id: 'sig-l3-ghat-dignity-need',
      headline: 'Verified Shelter Warden Log: Ghat-Side accessible toilet block & hygiene kit bin at 1-day cover',
      plainHeadline: 'Verified Report: Riverside shelter toilets and hygiene kits will run out in 1 day',
      reportedSource: 'Kaveri Flood Control Room Docket #88 (Simulated Live Board)',
      expectedClassification: 'verified_shortage',
      ruleSourceId: 'src-sbm-disaster-sanitation',
      reasoning:
        'Official control-room docket confirms urgent sanitation and accessible hygiene bundle replenishment at the active shelter.',
      plainReasoning:
        'Verified report from the flood control room showing the riverside shelter needs supplies now.',
    },
    {
      id: 'sig-l3-diversion-rumor',
      headline: 'Unverified Voice Forward: "Ghat-Side shelter closed; drop all pallets at private godown"',
      plainHeadline: 'Unchecked Voice Note: "Shelter closed—drop supplies at a private store"',
      reportedSource: 'Unverified messaging audio clip',
      expectedClassification: 'unverified_rumor',
      ruleSourceId: 'src-unverified-shelter-hoard',
      reasoning:
        'Diversion instruction without a verified control-room docket risks supply loss; must be flagged and rejected.',
      plainReasoning:
        'Unchecked rumor trying to move relief supplies away from families. Never divert supplies without official verification.',
    },
    {
      id: 'sig-l3-stale-contractor-list',
      headline: 'March 2025 Contractor & Pump Spares Sheet recommending uninspected expired vendor depot',
      plainHeadline: 'Old 2025 parts sheet pointing to an expired vendor warehouse',
      reportedSource: 'Archived 2025 PDF',
      expectedClassification: 'stale_ledger',
      ruleSourceId: 'src-stale-2025-pump-inventory',
      reasoning:
        'More than 180 days old and superseded by current 2026 monsoon standby agreements.',
      plainReasoning:
        'Outdated 2025 list that could send drivers to a closed warehouse.',
    },
  ],
  escalationProtocols: [
    {
      id: 'esc-l3-interdept-mutual-aid',
      label: 'Escalate to District Disaster Supply Cell: Unlock 6 Mutual-Aid Pallets + Shallow-Draft Boat Relay',
      plainLabel: 'Call District Relief Cell: Unlock 6 Backup Bundles & Shallow Boat Delivery',
      reserveUnlockUnits: 6,
      leadTimeHours: 6,
      equityBonus: 22,
      isRecommended: true,
      ruleSourceId: 'src-sbm-disaster-sanitation',
      reasoning:
        'Coordinates Sanitation, Water, and Civil Defence boats to unlock 6 verified mutual-aid pallets for isolated wards within 6 hours.',
      plainReasoning:
        'Best plan: unlocks 6 backup bundles and uses shallow boats to reach flooded neighborhoods in 6 hours.',
    },
    {
      id: 'esc-l3-single-dept-wait',
      label: 'Wait for Ward Sanitation Truck Alone Without Escalating for Boat/Mutual-Aid Support',
      plainLabel: 'Wait for One Regular Truck Without Calling Regional Backup',
      reserveUnlockUnits: 0,
      leadTimeHours: 30,
      equityBonus: -16,
      isRecommended: false,
      ruleSourceId: 'src-sbm-disaster-sanitation',
      reasoning:
        'Standard trucks cannot cross submerged approach roads, causing severe sanitation backlog at isolated shelters.',
      plainReasoning:
        'Regular trucks cannot pass flooded roads; waiting 30 hours leaves shelter toilets overflowing.',
    },
    {
      id: 'esc-l3-private-diversion',
      label: 'Drop Supplies at Unlisted Private Godown Based on Forwarded Voice Note',
      plainLabel: 'Leave Supplies at Unchecked Private Warehouse From Voice Note',
      reserveUnlockUnits: 0,
      leadTimeHours: 12,
      equityBonus: -22,
      isRecommended: false,
      ruleSourceId: 'src-unverified-shelter-hoard',
      reasoning:
        'Diverting public relief stock to unverified private locations violates chain-of-custody and leaves shelters unserved.',
      plainReasoning:
        'Dangerous: sending supplies to an unchecked private store keeps help away from flooded families.',
    },
  ],
  allocationPresets: [
    {
      id: 'preset-l3-equity-reserve',
      label: 'Shelter & Flooded Block First + 4-Pallet Reserve (10 / 7 / 3, keep 4 reserve)',
      plainLabel: 'Shelter & Flooded Toilets First + Keep 4 Backup (10 / 7 / 3)',
      allocations: { 'zone-ghat-shelter': 10, 'zone-ward9-sanitation': 7, 'zone-upland-hall': 3 },
    },
    {
      id: 'preset-l3-upland-heavy',
      label: 'Dry Staging Focus (7 / 6 / 9, only 2 reserve)',
      plainLabel: 'Send More to Dry Hall (7 / 6 / 9, small backup)',
      allocations: { 'zone-ghat-shelter': 7, 'zone-ward9-sanitation': 6, 'zone-upland-hall': 9 },
    },
  ],
  branchRules: [
    {
      id: 'branch-l3-reserve-depleted',
      priority: 1,
      condition: { type: 'reserve_below_min' },
      twistHeadline: 'Second River Crest Floods Ward-9 Access Culvert',
      plainTwistHeadline: 'Rising River Floods the Road to Ward-9 Toilets',
      twistDetail:
        'Your upland reserve dropped below 4 pallets just as rising water submerged the Ward-9 culvert, requiring emergency waterproof repacking.',
      plainTwistDetail:
        'Less than 4 backup bundles were left when floodwater rose over the Ward-9 road.',
      options: [
        {
          id: 'opt-l3-res-boat-chain',
          label: 'Activate Inter-Departmental Mutual-Aid Reserve & Waterproof Boat Transfer',
          plainLabel: 'Use Regional Backup Bundles & Waterproof Boat Transfer',
          scoreDelta: 22,
          isOptimal: true,
          ruleSourceId: 'src-sbm-disaster-sanitation',
          reasoning:
            'Recovers safe sanitation logistics through verified regional mutual aid without compromising barrier-free shelter access.',
          evidencePoints: [
            'Protects waterproof packaging and accessible toilet servicing.',
          ],
        },
        {
          id: 'opt-l3-res-skip-shelter',
          label: 'Suspend Accessible Toilet & Dignity Kit Dispatch to Save Remaining Pallets',
          plainLabel: 'Stop Sending Accessible Toilet & Hygiene Kits to Save Stock',
          scoreDelta: -18,
          isOptimal: false,
          ruleSourceId: 'src-sbm-disaster-sanitation',
          reasoning:
            'Suspending essential sanitation & dignity kits at an active shelter causes immediate public-hygiene hazards.',
          evidencePoints: [
            'Violates minimum inclusive relief sanitation standards.',
          ],
        },
      ],
    },
    {
      id: 'branch-l3-equity-gap',
      priority: 2,
      condition: { type: 'high_vuln_shortfall' },
      twistHeadline: 'Caregivers & Wheelchair Users at Ghat-Side Shelter Report Unmet Kit Floor',
      plainTwistHeadline: 'Shelter Families & Wheelchair Users Do Not Have Enough Hygiene Kits',
      twistDetail:
        'Ghat-Side Shelter or Ward-9 Sanitation Block received less than its minimum floor while dry Upland Hall held extra pallets.',
      plainTwistDetail:
        'The flooded shelter or Ward-9 toilets received too few supplies compared to the dry upland hall.',
      options: [
        {
          id: 'opt-l3-eq-shift',
          label: 'Re-route 3 Surplus Upland Pallets to Ghat-Side Shelter & Ward-9 via Verified Boat Roster',
          plainLabel: 'Move 3 Extra Bundles from Dry Hall to Shelter & Flooded Ward via Official Boat',
          scoreDelta: 24,
          isOptimal: true,
          ruleSourceId: 'src-sbm-disaster-sanitation',
          reasoning:
            'Corrects spatial inequity cleanly by drawing down surplus at the dry upland site.',
          evidencePoints: [
            'Restores accessible toilet cleaning and dignity-kit floor.',
          ],
        },
        {
          id: 'opt-l3-eq-ration-id',
          label: 'Restrict Hygiene Kits Only to Residents Carrying Printed Ration/Aadhaar Slips',
          plainLabel: 'Give Hygiene Kits Only to People With Printed Ration or Aadhaar Cards',
          scoreDelta: -22,
          isOptimal: false,
          ruleSourceId: 'src-sbm-disaster-sanitation',
          reasoning:
            'Flood-displaced residents frequently lose paper documents; emergency sanitation kits must never require Aadhaar or ration proof.',
          evidencePoints: [
            'Violates universal humanitarian hygiene access and zero-PII policy.',
          ],
        },
      ],
    },
    {
      id: 'branch-l3-default-compound',
      priority: 3,
      condition: { type: 'default' },
      twistHeadline: 'Compound Request: Shelter Needs Water-Purification Tablets + Accessible Ramp Matting',
      plainTwistHeadline: 'Shelter Needs Safe Water Tablets & Non-Slip Matting for Wheelchair Toilet',
      twistDetail:
        'Your reserve and equity split kept both flooded zones stable. The shelter warden requests reserve water-purification packs and non-slip matting.',
      plainTwistDetail:
        'Your supply plan worked! Now the shelter asks for safe water tablets and non-slip toilet mats.',
      options: [
        {
          id: 'opt-l3-ok-release',
          label: 'Dispatch 2 Reserve Bundles with Plain-Language Pictorial Pack Instructions (No Clinical Claims)',
          plainLabel: 'Send 2 Backup Bundles With Simple Picture Instructions',
          scoreDelta: 25,
          isOptimal: true,
          ruleSourceId: 'src-sbm-disaster-sanitation',
          reasoning:
            'Leverages healthy reserve buffer to address compound water-sanitation needs inclusively and plainly.',
          evidencePoints: [
            'Pictorial pack guides assist low-literacy and multilingual residents.',
            'Maintains >=2 pallets in reserve for overnight rain.',
          ],
        },
        {
          id: 'opt-l3-ok-refuse',
          label: 'Decline Release to Keep Reserve Untouched Until Floodwater Fully Recedes',
          plainLabel: 'Refuse Backup Release Until Floods End Completely',
          scoreDelta: -10,
          isOptimal: false,
          ruleSourceId: 'src-sbm-disaster-sanitation',
          reasoning:
            'Holding excess reserve while an active verified shelter lacks safe water-purification supplies reduces resilience.',
          evidencePoints: [
            'Misses safe threshold for partial reserve activation.',
          ],
        },
      ],
    },
  ],
  coordinationChecklist: [
    {
      id: 'chk-l3-chain-custody',
      label: 'Record verified depot-to-shelter dispatch manifest (batch counts only, no personal resident IDs).',
      plainLabel: 'Write down box counts at the shelter only—no citizen ID numbers.',
      required: true,
    },
    {
      id: 'chk-l3-accessibility',
      label: 'Confirm accessible toilet blocks and dignity/menstrual hygiene kits are included in first boat load.',
      plainLabel: 'Make sure wheelchair-accessible toilets and hygiene kits go in the first boat.',
      required: true,
    },
    {
      id: 'chk-l3-nonclinical',
      label: 'Ensure all bulletins cover sanitation & safe-water pack logistics only (no clinical diagnoses).',
      plainLabel: 'Keep notices focused on supplies and safe water packs—never medical advice.',
      required: true,
    },
  ],
  hints: {
    inventory: [
      'Flood control-room dockets are verified; voice notes asking you to drop relief pallets at private godowns are unverified rumors.',
      '2025 spare-parts spreadsheets (>180 days old) are stale and must not guide emergency dispatch.',
    ],
    distribution: [
      'Keep at least 4 reserve pallets at the dry upland store in case water rises again.',
      'Upland Transit Hall already holds 36-hour supplies; prioritize Ghat-Side Shelter and Ward-9 Sanitation Block.',
    ],
    branching: [
      'Never ask flood-displaced residents for Aadhaar or paper ration cards to receive hygiene kits.',
      'Multi-department boat mutual aid resolves access cutoffs much faster than waiting for standard road trucks.',
    ],
    debrief: [
      'Inspect every pillar score and provenance citation—remember scores are strictly educational.',
    ],
  },
  scoringWeights: {
    inventoryResilience: 25,
    distributionEquity: 30,
    escalationTiming: 25,
    signalVerification: 20,
  },
};
