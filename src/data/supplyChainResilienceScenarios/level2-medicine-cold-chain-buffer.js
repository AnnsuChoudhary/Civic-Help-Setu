export const level2MedicineColdChainBuffer = {
  id: 'sc-l2-medicine-cold-chain-buffer',
  slug: 'meera-nagar-medicine-cold-chain-buffer',
  schemaVersion: '1.0.0',
  level: 2,
  levelLabel: 'Level 2 · Essential Medicine & Cold-Chain Logistics',
  plainLevelLabel: 'Level 2 · Medicine Storage & Delivery',
  domain: 'medicine',
  title: 'Meera Nagar Grid Outage: Essential Supply Kits & Cold-Chain Buffer',
  plainTitle: 'Power Cut in Meera Nagar: Keep Medicine Storage Cool & Stocked',
  summary:
    'A regional transformer fault disrupts cold-chain power and highway resupply to three public clinics for 36 hours. Model inventory days-of-cover, cold-box routing, equity for remote sub-centres, and District Drug Warehouse escalation—strictly logistics only, with zero clinical advice.',
  plainSummary:
    'A power cut and blocked road hit three local clinics in Meera Nagar. Plan backup cold-boxes and supply kits fairly without giving medical advice.',
  synthetic: true,
  fictionalAuthority: 'Meera Nagar District Health Logistics Cell (Fictional)',
  dataSourceMode: 'simulated_offline_fallback',
  jurisdiction: 'Meera Nagar District · State Medical Supplies Logistics Reference (Synthetic)',
  sourceVersion: '2026.5',
  effectiveDate: '2026-08-15',
  lastVerifiedOn: '2026-11-25',
  disruptionContext: {
    incidentHeadline:
      'Feeder substation fault causes 36-hour intermittent power; bridge landslide delays regular weekly pharmacy van by 24 hours.',
    plainIncidentHeadline:
      'A power fault and road block delayed the weekly clinic supply van by 1 day.',
    disruptionDurationHours: 36,
    affectedPopulation: 19200,
    criticalFacilities: [
      'Hilltop Remote PHC Sub-Centre (Fictional)',
      'Meera Nagar Maternal & Elder Outreach Desk (Fictional)',
      'Town Bus-Gate Dispensing Counter (Fictional)',
    ],
    operationalConstraint:
      'Simulation models packaging, cold-box ice-pack holdover, and stock-out days only—never drug selection, clinical dosing, or patient diagnosis.',
    plainOperationalConstraint:
      'This level only practises moving boxes, ice-packs, and stock counts—it never recommends medicines or treatment.',
  },
  inventoryProfile: {
    supplyUnitLabel: 'Standardised Essential Supply & Cold-Box Kits',
    plainSupplyUnitLabel: 'Sealed Supply & Cold-Box Kits',
    availableUnits: 20,
    reserveBufferUnits: 5,
    minimumSafeReserveUnits: 4,
    baselineDailyDemandUnits: 16,
    coldChainRequired: true,
    shelfLifeHours: 48,
    storageNote:
      'Depot holds 20 sealed non-clinical supply & passive cold-box kits (48h insulated holdover), plus 5 District Drug Warehouse buffer kits unlocked via escalation.',
    plainStorageNote:
      '20 insulated supply kits are ready at the storehouse, plus 5 backup kits at the district warehouse.',
  },
  demandZones: [
    {
      id: 'zone-hilltop-phc',
      name: 'Hilltop Remote Sub-Centre (Fictional)',
      plainName: 'Far Hilltop Clinic (Made-Up)',
      vulnerabilityTier: 'high',
      vulnerabilityNote:
        'Cut off by main road slip; zero backup diesel generator and down to <12h cold-box holdover.',
      plainVulnerabilityNote:
        'Road is blocked and the clinic has no backup generator; cold boxes last under 12 hours.',
      requiredUnits: 8,
      equityWeight: 3,
      minimumFloorUnits: 6,
      defaultUnits: 6,
    },
    {
      id: 'zone-outreach-desk',
      name: 'Elder & Disability Outreach Logistics Desk (Fictional)',
      plainName: 'Homebound & Elder Delivery Desk (Made-Up)',
      vulnerabilityTier: 'high',
      vulnerabilityNote:
        'Coordinates sealed ORS & chronic-refill parcel handoffs to homebound residents via health workers (no clinical prescribing).',
      plainVulnerabilityNote:
        'Helps health workers deliver sealed refill packs to older residents who cannot walk far.',
      requiredUnits: 7,
      equityWeight: 3,
      minimumFloorUnits: 5,
      defaultUnits: 5,
    },
    {
      id: 'zone-town-counter',
      name: 'Town Bus-Gate Dispensing Counter (Fictional)',
      plainName: 'Town Centre Clinic Counter (Made-Up)',
      vulnerabilityTier: 'standard',
      vulnerabilityNote:
        'Connected to solar-inverter backup and holds 24-hour buffer stock on shelf.',
      plainVulnerabilityNote:
        'Has solar battery backup and 1 day of stock still on the shelf.',
      requiredUnits: 5,
      equityWeight: 1,
      minimumFloorUnits: 3,
      defaultUnits: 5,
    },
  ],
  ruleSources: [
    {
      id: 'src-mohfw-coldchain-sop',
      title: 'Public Health Supply Chain & Passive Cold-Box Holdover SOP (Simulated Ref)',
      authority: 'State Medical Supplies Corporation & Health Logistics Desk (Simulated)',
      jurisdiction: 'State / District Essential Supply Logistics',
      referenceCode: 'SMSC-LOG-2026-08',
      effectiveDate: '2026-08-15',
      lastVerifiedOn: '2026-11-25',
      verified: true,
      officialUrl: 'https://www.mohfw.gov.in/',
      summary:
        'Establishes 20% depot safety buffer, priority dispatch to remote zero-generator sub-centres, and temperature-indicator strip checks for passive cold boxes.',
      plainSummary:
        'Keep a 20% backup buffer, send cold boxes first to clinics without power backup, and check temperature strips.',
    },
    {
      id: 'src-old-2024-drug-roster',
      title: '2024 Monsoon Supply Route Map (Superseded Archive)',
      authority: 'Regional Depot Archive (Simulated)',
      jurisdiction: 'Meera Nagar Block',
      referenceCode: 'MNB-ARC-2024-11',
      effectiveDate: '2024-06-01',
      lastVerifiedOn: '2024-09-15',
      verified: true,
      officialUrl: 'https://nhm.gov.in/',
      summary:
        'Archived 2024 route sheet referencing a closed ferry crossing and old depot phone extension (>180 days old).',
      plainSummary:
        'Old 2024 map with a closed crossing and outdated phone numbers.',
    },
    {
      id: 'src-unverified-social-stockout',
      title: 'Unverified Social Post: "All Public Clinics Out of ORS & Cold-Chain Stock"',
      authority: 'Unverified Community Forum Post (Flagged Synthetic Source)',
      jurisdiction: 'Unverified Social Media',
      referenceCode: 'UNVERIFIED-POST-219',
      effectiveDate: '2026-11-24',
      lastVerifiedOn: '2026-11-24',
      verified: false,
      unverifiedReason:
        'Unverified claim posted without depot batch log; risks triggering panic hoarding at town counters.',
      officialUrl: '',
      summary:
        'Unverified panic post claiming zero stock across the entire district.',
      plainSummary:
        'Unchecked post causing worry about empty clinics without proof.',
    },
  ],
  supplySignals: [
    {
      id: 'sig-l2-hilltop-temp-alert',
      headline: 'Verified Cold-Chain Telemetry: Hilltop Sub-Centre ice-pack holdover drops below 10 hours',
      plainHeadline: 'Verified Alert: Far Hilltop clinic cold boxes have under 10 hours of cooling left',
      reportedSource: 'District Cold-Chain Temperature Logger (Simulated Live Board)',
      expectedClassification: 'verified_shortage',
      ruleSourceId: 'src-mohfw-coldchain-sop',
      reasoning:
        'Authenticated logger reading shows time-sensitive passive cold-box replenishment is needed before temperature excursion occurs.',
      plainReasoning:
        'Real sensor warning showing the hilltop clinic needs fresh ice-packs and cold boxes soon.',
    },
    {
      id: 'sig-l2-panic-post',
      headline: 'Unverified Forward: "District storehouse shut for a week; collect extra double-packs now"',
      plainHeadline: 'Unchecked Forward: "Main storehouse closed for a week—take double packs"',
      reportedSource: 'Unverified social media screenshot',
      expectedClassification: 'unverified_rumor',
      ruleSourceId: 'src-unverified-social-stockout',
      reasoning:
        'False closure claim encourages panic hoarding and uneven depletion; flag and verify via District Drug Warehouse bulletin.',
      plainReasoning:
        'Unverified rumor that could make people hoard supplies. Always check official bulletins first.',
    },
    {
      id: 'sig-l2-old-ferry-sheet',
      headline: '2024 Route Sheet directing vans via Decommissioned Timber Bridge & Old Depot Desk',
      plainHeadline: 'Old 2024 route paper sending vans over a closed wooden bridge',
      reportedSource: 'Legacy binder PDF (2024)',
      expectedClassification: 'stale_ledger',
      ruleSourceId: 'src-old-2024-drug-roster',
      reasoning:
        'Superseded 2024 document (>180 days old) listing an unusable route; following it risks cold-chain spoilage in transit.',
      plainReasoning:
        'Very old 2024 route list. Using it could trap the delivery van and spoil cold boxes.',
    },
  ],
  escalationProtocols: [
    {
      id: 'esc-l2-warehouse-courier',
      label: 'Escalate to District Drug Warehouse: Unlock 5 Reserve Kits + Two-Wheeler Cold-Box Relay',
      plainLabel: 'Call District Warehouse: Unlock 5 Backup Kits & Bike Relay for Blocked Road',
      reserveUnlockUnits: 5,
      leadTimeHours: 5,
      equityBonus: 20,
      isRecommended: true,
      ruleSourceId: 'src-mohfw-coldchain-sop',
      reasoning:
        'Uses verified warehouse escalation to unlock buffer kits and routes light two-wheeler cold-box carriers past the landslide delay.',
      plainReasoning:
        'Best plan: gets 5 backup kits from the district storehouse and uses bikes to bypass the blocked road.',
    },
    {
      id: 'esc-l2-wait-highway',
      label: 'Wait for Highway Crew to Clear Main Landslide Before Requesting Reserve Kits',
      plainLabel: 'Wait Until the Main Road Clears Before Asking for Backup',
      reserveUnlockUnits: 0,
      leadTimeHours: 24,
      equityBonus: -14,
      isRecommended: false,
      ruleSourceId: 'src-mohfw-coldchain-sop',
      reasoning:
        'Waiting 24 hours exceeds Hilltop Sub-Centre holdover time and risks stockout for homebound outreach kits.',
      plainReasoning:
        'Too slow: waiting 24 hours means hilltop cold boxes warm up before help arrives.',
    },
    {
      id: 'esc-l2-unsealed-local-buy',
      label: 'Procure Unverified Loose Kits Without Batch Seals or Temperature Strip Logs',
      plainLabel: 'Buy Unchecked Loose Kits Without Batch Seals or Cooling Checks',
      reserveUnlockUnits: 2,
      leadTimeHours: 6,
      equityBonus: -18,
      isRecommended: false,
      ruleSourceId: 'src-mohfw-coldchain-sop',
      reasoning:
        'Bypassing batch traceability and cold-chain temperature verification violates public supply safety standards.',
      plainReasoning:
        'Unsafe: supplies without batch seals or cooling checks cannot be safely handed to clinics.',
    },
  ],
  allocationPresets: [
    {
      id: 'preset-l2-remote-priority',
      label: 'Remote & Outreach First + 4-Kit Buffer (8 / 6 / 2, keep 4 reserve)',
      plainLabel: 'Help Remote Clinic & Elders First + Keep 4 Backup (8 / 6 / 2)',
      allocations: { 'zone-hilltop-phc': 8, 'zone-outreach-desk': 6, 'zone-town-counter': 2 },
    },
    {
      id: 'preset-l2-town-heavy',
      label: 'Town Counter Heavy (5 / 5 / 8, only 2 reserve)',
      plainLabel: 'Send Most to Town Counter (5 / 5 / 8, small backup)',
      allocations: { 'zone-hilltop-phc': 5, 'zone-outreach-desk': 5, 'zone-town-counter': 8 },
    },
  ],
  branchRules: [
    {
      id: 'branch-l2-reserve-breach',
      priority: 1,
      condition: { type: 'reserve_below_min' },
      twistHeadline: 'Secondary Power Surge Trips Depot Freezer Circuit',
      plainTwistHeadline: 'Second Power Trip Affects Storehouse Cooling',
      twistDetail:
        'Because depot reserve fell below 4 kits, a sudden freezer circuit trip leaves minimal buffer to swap warm ice-packs.',
      plainTwistDetail:
        'Too few backup kits remained when a second power trip hit the storehouse.',
      options: [
        {
          id: 'opt-l2-res-swap',
          label: 'Transfer Kits to Solar-Backed Town Hub & Request District Ice-Pack Replenishment',
          plainLabel: 'Move Kits to Solar-Powered Town Hub & Call District Backup',
          scoreDelta: 20,
          isOptimal: true,
          ruleSourceId: 'src-mohfw-coldchain-sop',
          reasoning:
            'Protects cold-chain integrity using verified solar backup and official district replenishment.',
          evidencePoints: [
            'Preserves temperature strip compliance without clinical guesswork.',
          ],
        },
        {
          id: 'opt-l2-res-skip-check',
          label: 'Dispatch Kits Anyway Without Recording Temperature Indicator Strip Status',
          plainLabel: 'Send Boxes Without Checking Temperature Strips',
          scoreDelta: -18,
          isOptimal: false,
          ruleSourceId: 'src-mohfw-coldchain-sop',
          reasoning:
            'Omitting temperature strip verification hides potential cold-chain breaks from receiving clinics.',
          evidencePoints: [
            'Breaks mandatory logistics traceability.',
          ],
        },
      ],
    },
    {
      id: 'branch-l2-equity-shortfall',
      priority: 2,
      condition: { type: 'high_vuln_shortfall' },
      twistHeadline: 'Outreach Health Workers Report Empty Sealed-Kit Shelves for Remote Hamlets',
      plainTwistHeadline: 'Remote Clinics & Home Delivery Teams Run Short of Kits',
      twistDetail:
        'Hilltop Sub-Centre or Outreach Desk received less than their safe floor while Town Counter still held solar-backed stock.',
      plainTwistDetail:
        'The far hilltop clinic or home delivery desk did not get enough kits.',
      options: [
        {
          id: 'opt-l2-eq-rebalance',
          label: 'Shift 2 Kits from Solar-Backed Town Buffer to Outreach & Hilltop via Verified Carrier',
          plainLabel: 'Move 2 Kits from Town Hub to Hilltop & Elder Delivery Team',
          scoreDelta: 22,
          isOptimal: true,
          ruleSourceId: 'src-mohfw-coldchain-sop',
          reasoning:
            'Restores equity to cut-off zones using town solar buffer while keeping cold-chain seals intact.',
          evidencePoints: [
            'Prevents stockout at remote sub-centres without clinical interference.',
          ],
        },
        {
          id: 'opt-l2-eq-substitute',
          label: 'Tell Outreach Staff to Advise Residents on Alternate Remedies Instead of Supplying Kits',
          plainLabel: 'Tell Staff to Give Home Remedy Advice Instead of Sending Kits',
          scoreDelta: -22,
          isOptimal: false,
          ruleSourceId: 'src-mohfw-coldchain-sop',
          reasoning:
            'Logistics coordinators must never substitute supply continuity with clinical/medical advice.',
          evidencePoints: [
            'Violates non-clinical logistics boundary and leaves physical supply unmet.',
          ],
        },
      ],
    },
    {
      id: 'branch-l2-default-ok',
      priority: 3,
      condition: { type: 'default' },
      twistHeadline: 'Footpath Carrier Request: Extra Thermal Liners Needed for Last-Mile Hilltop Climb',
      plainTwistHeadline: 'Delivery Team Needs Extra Cooling Liners for Uphill Walk',
      twistDetail:
        'Your reserve buffer and fair distribution held steady. The carrier reaching Hilltop Sub-Centre requests verified thermal liners and batch receipts.',
      plainTwistDetail:
        'Your plan is working well! The hilltop delivery rider needs extra cooling liners and a batch checklist.',
      options: [
        {
          id: 'opt-l2-ok-liners',
          label: 'Issue Sealed Reserve Liners + Batch Handover Sheet (Zero Patient PII)',
          plainLabel: 'Send Sealed Cooling Liners & Simple Box Checklist (No Patient Names)',
          scoreDelta: 25,
          isOptimal: true,
          ruleSourceId: 'src-mohfw-coldchain-sop',
          reasoning:
            'Completes last-mile cold-chain protection while strictly protecting resident privacy.',
          evidencePoints: [
            'Uses aggregate facility batch IDs only—zero personal health or Aadhaar data.',
          ],
        },
        {
          id: 'opt-l2-ok-collect-ids',
          label: 'Ask Health Workers to Photograph Patient Aadhaar Cards to Prove Delivery',
          plainLabel: 'Ask Workers to Take Photos of Patient ID Cards as Proof',
          scoreDelta: -20,
          isOptimal: false,
          ruleSourceId: 'src-mohfw-coldchain-sop',
          reasoning:
            'Supply-chain proof of delivery uses depot/facility batch sign-offs, never patient Aadhaar photos.',
          evidencePoints: [
            'Protects sensitive citizen identity and health privacy.',
          ],
        },
      ],
    },
  ],
  coordinationChecklist: [
    {
      id: 'chk-l2-nonclinical',
      label: 'Confirm communications state logistics & stock arrival only—zero clinical or dosage advice.',
      plainLabel: 'Check that updates only share delivery times, never medical or dose advice.',
      required: true,
    },
    {
      id: 'chk-l2-tempstrip',
      label: 'Verify passive cold-box freeze/heat indicator strips and batch seal numbers on dispatch.',
      plainLabel: 'Check cooling indicator strips and box seals before dispatch.',
      required: true,
    },
    {
      id: 'chk-l2-no-pii',
      label: 'Use facility batch codes only—never log patient names, ABHA, or Aadhaar numbers.',
      plainLabel: 'Use clinic box codes only—never write down citizen ID numbers.',
      required: true,
    },
  ],
  hints: {
    inventory: [
      'Temperature-logger alerts from the district cold-chain telemetry are verified; 2024 route PDFs are stale.',
      'Social media panic posts claiming full district shutdowns without batch proof should be flagged as unverified rumors.',
    ],
    distribution: [
      'Town Counter has solar backup and 24h shelf stock; prioritize Hilltop Sub-Centre and Elder Outreach first.',
      'Keep at least 4 kits in reserve buffer so a secondary power trip does not break cold-chain continuity.',
    ],
    branching: [
      'Never ask health workers for patient Aadhaar photos, and never substitute logistics with medical advice.',
    ],
    debrief: [
      'This simulation evaluates logistics buffer and equity awareness only—it never evaluates clinical appropriateness or legal eligibility.',
    ],
  },
  scoringWeights: {
    inventoryResilience: 25,
    distributionEquity: 30,
    escalationTiming: 25,
    signalVerification: 20,
  },
};
