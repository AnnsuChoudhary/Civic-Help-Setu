/**
 * Level 3 Fictional Scenario: Suburban Rail Signal Failure & Multi-Agency Fare Protection
 * Synthetic educational simulation only — not live transit data.
 */
export const level3SuburbanRailSurgeDisruption = {
  id: 'kaveri-suburban-rail-disruption',
  slug: 'kaveri-suburban-rail-disruption',
  schemaVersion: '1.0.0',
  level: 3,
  levelLabel: 'Level 3 · Compound Rail Failure & Fare-Protection Escalation',
  plainLevelLabel: 'Level 3 · Train Signal Breakdown & Multi-Step Reroute',
  title: 'Kaveri Suburban Rail Signal Failure: Multi-Modal Vulnerable Reroute',
  plainTitle: 'Train Signal Failure: Plan a Safe Step-Free Bus & Ferry Detour',
  summary:
    'A compound signal fault suspends fictional suburban rail platforms 2 & 3 while private shuttle operators attempt illegal surge fares. Coordinate three vulnerable commuters across verified accessible buses, electric ferry, and station helpdesk fare-vouchers.',
  plainSummary:
    'A train signal fault stopped trains at two platforms while private vans try to overcharge riders. Guide three vulnerable riders safely using accessible buses, ferry, and free transfer vouchers.',
  synthetic: true,
  fictionalNetwork: 'Kaveri Suburban Rail, Accessible River Ferry & Ring Bus (Synthetic)',
  dataSourceMode: 'simulated_offline_fallback',
  jurisdiction: 'Kaveri Regional Rail & Urban Mobility Coordination Authority (Illustrative)',
  sourceVersion: '2026.3-sim',
  effectiveDate: '2026-08-15',
  lastVerifiedOn: '2026-12-02',
  baselineJourney: {
    origin: 'Kaveri Junction Platform 1',
    destination: 'West Bank Polytechnic & District Clinic',
    scheduledMinutes: 52,
    standardFareInr: 20,
    concessionPassNote: 'Fictional Suburban Monthly Season & Divyangjan Escort Pass remains valid on designated Rail-Replacement Buses.',
    plainConcessionPassNote: 'The fictional Season & Disability Escort Pass works free on official rail-replacement buses.',
  },
  passengerProfiles: [
    {
      id: 'pax-arjun',
      name: 'Arjun & Escort (Fictional Commuters)',
      accessibilityNeed: 'Electric wheelchair user travelling with caregiver; needs heavy-duty ramp (>300 kg capacity) and companion seating.',
      plainAccessibilityNeed: 'Uses a heavy electric wheelchair with a helper; needs a strong bus ramp and two seats together.',
      concessionStatus: 'Holds fictional Divyangjan + Escort Season Pass (zero extra fare for both).',
      maxWalkMeters: 160,
      maxFareBudgetInr: 20,
      connectionWindowMinutes: 22,
      medicalTimeSensitivity: 'Morning lab registration closes in 75 minutes (scheduling context only).',
    },
    {
      id: 'pax-lakshmi',
      name: 'Lakshmi Amma (Fictional Older Adult)',
      accessibilityNeed: '74-year-old commuter with cognitive fatigue and mild hearing loss; needs simple plain-language escort card and step-free transfer.',
      plainAccessibilityNeed: '74 years old, tires easily, and has mild hearing loss; needs clear written cards and no stairs.',
      concessionStatus: 'Senior Season Pass (INR 10 cap).',
      maxWalkMeters: 180,
      maxFareBudgetInr: 15,
      connectionWindowMinutes: 20,
      medicalTimeSensitivity: 'Needs direct connection before afternoon heat advisory (scheduling context only).',
    },
  ],
  ruleSources: [
    {
      id: 'rail-replacement-voucher-2026',
      title: 'Rail Disruption Mutual Acceptance & Accessible Replacement Bus Charter (Fictional)',
      authority: 'Kaveri Regional Rail & Urban Mobility Coordination Authority (Fictional)',
      jurisdiction: 'Kaveri Metropolitan Rail Zone (Fictional)',
      sourceVersion: 'KRM-CHARTER-2026.3',
      effectiveDate: '2026-08-15',
      lastVerifiedOn: '2026-12-02',
      verified: true,
      referenceCode: 'KRM-MutualAcceptance-09',
      summary:
        'During signal faults exceeding 20 minutes, rail season & concession tickets (including escort passes) are accepted at zero extra charge on municipal Rail-Replacement Low-Floor Buses and Accessible River Ferry.',
      plainSummary:
        'When trains stop for over 20 minutes, your train pass works free on official replacement buses and the accessible ferry.',
      url: 'https://indianrailways.gov.in',
    },
    {
      id: 'divyangjan-escort-parity',
      title: 'Accessible Transport & Escort Concession Parity Notice (Illustrative)',
      authority: 'State Disability & Transport Coordination Cell (Illustrative)',
      jurisdiction: 'Statewide Transit Concession Rules (Illustrative)',
      sourceVersion: 'SDTC-2026.1',
      effectiveDate: '2026-04-01',
      lastVerifiedOn: '2026-11-22',
      verified: true,
      referenceCode: 'SDTC-Escort-Parity-03',
      summary:
        'Replacement accessible transit must honour companion/escort concession parity and cannot charge an electric wheelchair as excess luggage.',
      plainSummary:
        'Replacement buses must let the helper travel under the escort pass and cannot charge extra for a wheelchair.',
      url: 'https://disabilityaffairs.gov.in',
    },
    {
      id: 'unverified-van-syndicate',
      title: 'Unverified Station Forecourt Van Operator Flyer',
      authority: 'Unregistered Forecourt Van Tout',
      jurisdiction: 'Unverified Street Claim',
      sourceVersion: 'UNVERIFIED-TOUT',
      effectiveDate: '2026-12-01',
      lastVerifiedOn: '2026-12-01',
      verified: false,
      unverifiedReason:
        'Illegal INR 100 per seat + INR 80 "wheelchair luggage surcharge" demand; not authorised by rail or municipal transit.',
      referenceCode: 'UNVERIFIED-VAN-03',
      summary:
        'Printed flyer handed out at Exit B claiming replacement buses are full and demanding INR 100/person plus INR 80 wheelchair fee.',
      plainSummary:
        'A street flyer charging INR 100 per person plus INR 80 extra for a wheelchair.',
    },
    {
      id: 'stale-2024-ferry-pier',
      title: '2024 Old Wooden Jetty Repair Notice',
      authority: 'Port Maintenance Board (Superseded)',
      jurisdiction: 'Kaveri Riverbank Zone (Fictional)',
      sourceVersion: 'PMB-2024-JETTY',
      effectiveDate: '2024-06-01',
      lastVerifiedOn: '2024-06-15',
      verified: true,
      referenceCode: 'PMB-OLD-2024',
      staleNote: 'Last verified June 2024 (>180 days ago); Old Wooden Jetty was replaced by the step-free Floating Pontoon Pier in 2026.',
      summary:
        'Legacy 2024 notice claiming river ferries lack wheelchair ramps; superseded by the 2026 accessible Floating Pontoon Pier.',
      plainSummary:
        'An old 2024 notice saying ferries have no ramps; a new step-free floating pier opened in 2026.',
    },
  ],
  serviceAlerts: [
    {
      id: 'alert-signal-official',
      channel: 'official_station_board',
      headline: 'Verified Bulletin: Signal Fault Platforms 2–3; Rail-Replacement Bus R-1 & Accessible Ferry Active',
      plainHeadline: 'Official Notice: Train Signal Fault — Free Replacement Bus R-1 & Accessible Ferry Running',
      body: 'Signal outage suspends Westbound trains for ~50 min. Show rail/concession pass at Helpdesk Window 1 for mutual-acceptance sticker valid on Low-Floor Bus R-1 (350 kg power-chair ramp) and Floating Pier Ferry.',
      plainBody: 'Trains are paused for about 50 minutes. Get a free transfer sticker at Window 1 to ride Low-Floor Bus R-1 (strong wheelchair ramp) and the step-free Ferry.',
      issuedAt: '09:15 IST (Simulated)',
      isSimulatedLiveFeed: true,
      affectedSegment: 'Kaveri Junction -> West Bank',
      expectedClassification: 'verified_disruption',
      reasoning:
        'Issued by KRM authority with mutual-acceptance fare protection, escort parity, and 350 kg ramp specification.',
      plainReasoning:
        'Official bulletin guaranteeing free replacement rides and a heavy-duty wheelchair ramp.',
      evidencePoints: [
        'Confirms 350 kg ramp capacity for electric wheelchairs.',
        'Confirms escort pass parity at Helpdesk Window 1.',
      ],
      ruleSourceId: 'rail-replacement-voucher-2026',
    },
    {
      id: 'alert-van-tout',
      channel: 'commuter_chat_forward',
      headline: 'Exit B Tout Flyer: "Replacement Buses Cancelled — INR 100/Seat + INR 80 Wheelchair Fee"',
      plainHeadline: 'Street Flyer: "No Free Buses — Pay INR 100 Each + INR 80 Wheelchair Fee"',
      body: 'Private van flyer tells riders rail replacement buses will not run and demands INR 100 per person plus an INR 80 wheelchair surcharge.',
      plainBody: 'A street flyer falsely says free buses are cancelled and tries to charge INR 80 extra for a wheelchair.',
      issuedAt: '09:17 IST (Simulated)',
      isSimulatedLiveFeed: false,
      affectedSegment: 'Kaveri Junction Exit B',
      expectedClassification: 'unverified_rumor',
      reasoning:
        'Unverified tout demand violating both mutual-acceptance fare protection and the ban on wheelchair luggage surcharges.',
      plainReasoning:
        'False claim trying to overcharge riders and illegally charge extra for a wheelchair.',
      evidencePoints: [
        'Official station board confirms Bus R-1 is running.',
        'Charging extra for a wheelchair violates SDTC-Escort-Parity-03.',
      ],
      ruleSourceId: 'unverified-van-syndicate',
    },
    {
      id: 'alert-stale-jetty',
      channel: 'cached_route_poster',
      headline: 'June 2024 Notice: "River Ferry Jetty Closed to Wheelchairs"',
      plainHeadline: 'Old 2024 Sign: "Ferry Has No Wheelchair Ramp"',
      body: 'Archived 2024 port poster states river crossing is steps-only at Old Wooden Jetty.',
      plainBody: 'An old 2024 poster says the ferry only has stairs.',
      issuedAt: '2024-06-15 (Cached)',
      isSimulatedLiveFeed: false,
      affectedSegment: 'Kaveri River Pier',
      expectedClassification: 'stale_advisory',
      reasoning:
        'Superseded >180-day-old notice from 2024; the 2026 Floating Pontoon Pier provides full step-free boarding.',
      plainReasoning:
        'Old 2024 sign; the new 2026 floating pier is fully step-free.',
      evidencePoints: [
        'Last verified June 2024 (>180 days ago).',
        'Current official bulletin confirms Accessible Floating Pier Ferry.',
      ],
      ruleSourceId: 'stale-2024-ferry-pier',
    },
  ],
  routeOptions: [
    {
      id: 'route-r1-bus-and-ferry',
      title: 'Window 1 Mutual Pass Sticker -> Rail-Replacement Bus R-1 -> Step-Free Ferry',
      plainTitle: 'Free Window 1 Sticker -> Bus R-1 -> Step-Free River Ferry',
      modes: ['Rail-Replacement Low-Floor Bus R-1', 'Accessible Electric Ferry'],
      stepFreeAccessible: true,
      accessibilityFeatures: [
        '350 kg heavy-duty electric wheelchair ramp',
        'Paired companion seating + plain-language printed route card',
        'Step-free floating pontoon pier',
      ],
      accessibilityGaps: [],
      estimatedMinutes: 58,
      transferCount: 1,
      connectionBufferMinutes: 16,
      missedConnectionRisk: 'low',
      fareInr: 20,
      concessionEligible: true,
      concessionFareInr: 0,
      baselineFareDeltaInr: 0,
      fareProtectionNote: '100% covered by Season & Escort mutual-acceptance sticker (zero extra fare for rider or escort).',
      plainFareProtectionNote: 'Completely covered by existing train passes — INR 0 extra.',
      requiresBackupOption: true,
      isRecommended: true,
      isUnverifiedOperator: false,
      reasoning:
        'Supports heavy electric wheelchair weight, keeps Arjun & escort together, provides Lakshmi Amma a printed plain-language transfer card, and prevents double fares.',
      plainReasoning:
        'Strong wheelchair ramp, companion seats together, clear printed card, and zero extra fare.',
      evidencePoints: [
        '350 kg ramp fits electric wheelchair safely.',
        '16-minute buffer prevents missed ferry connection.',
      ],
      ruleSourceId: 'rail-replacement-voucher-2026',
    },
    {
      id: 'route-standard-ring-overbridge',
      title: 'East Foot Overbridge -> Standard Ring Bus 14 (5-Min Split Connection)',
      plainTitle: 'Foot Overbridge Stairs -> Ring Bus 14 (5-Min Gap)',
      modes: ['Foot Overbridge', 'Ring Bus 14'],
      stepFreeAccessible: false,
      accessibilityFeatures: ['Runs every 25 minutes'],
      accessibilityGaps: [
        '34-step foot overbridge without lift',
        'Standard 150 kg manual folding ramp unsuitable for electric wheelchair',
      ],
      estimatedMinutes: 54,
      transferCount: 2,
      connectionBufferMinutes: 5,
      missedConnectionRisk: 'high',
      fareInr: 40,
      concessionEligible: false,
      concessionFareInr: 40,
      baselineFareDeltaInr: 20,
      fareProtectionNote: 'Ring Bus 14 rejects rail season pass (+INR 20–40 out of pocket).',
      plainFareProtectionNote: 'Has stairs, weak ramp, costs extra, and risks missing the 5-minute transfer.',
      requiresBackupOption: true,
      isRecommended: false,
      isUnverifiedOperator: false,
      reasoning:
        'Overbridge stairs and 150 kg ramp limit exclude electric wheelchairs, and Ring Bus 14 does not honour rail season passes.',
      plainReasoning:
        'Stairs block wheelchairs, the bus ramp is too weak, and your train pass will not work.',
      evidencePoints: [
        'Fails 300 kg+ electric wheelchair requirement.',
        '5-minute transfer creates high missed-connection risk.',
      ],
      ruleSourceId: 'divyangjan-escort-parity',
    },
    {
      id: 'route-exit-b-van',
      title: 'Exit B Private Van Syndicate (INR 100/seat + INR 80 Wheelchair Fee)',
      plainTitle: 'Exit B Private Van (INR 100/Seat + INR 80 Wheelchair Fee)',
      modes: ['Private Van (Unverified)'],
      stepFreeAccessible: false,
      accessibilityFeatures: ['Curbside boarding'],
      accessibilityGaps: [
        'No wheelchair lock-down straps',
        'Illegal wheelchair surcharge demanded',
      ],
      estimatedMinutes: 49,
      transferCount: 0,
      connectionBufferMinutes: 0,
      missedConnectionRisk: 'moderate',
      fareInr: 280,
      concessionEligible: false,
      concessionFareInr: 280,
      baselineFareDeltaInr: 260,
      fareProtectionNote: 'Total INR 280 for group + illegal wheelchair fee; no concession protection.',
      plainFareProtectionNote: 'Charges INR 280 total with an unfair wheelchair fee.',
      requiresBackupOption: false,
      isRecommended: false,
      isUnverifiedOperator: true,
      reasoning:
        'Unverified operator attempting illegal wheelchair surcharge and unsafe unstrapped seating.',
      plainReasoning:
        'Unsafe unstrapped ride with an unfair INR 80 wheelchair fee.',
      evidencePoints: ['Violates SDTC-Escort-Parity-03.', 'Exceeds budgets by >10x.'],
      ruleSourceId: 'unverified-van-syndicate',
    },
  ],
  backupContingencies: [
    {
      id: 'backup-ferry-marshal-hold',
      label: 'Issue Window 1 mutual-acceptance sticker, request Pier Marshal escort, and reserve next 15-min Accessible Ferry slot',
      plainLabel: 'Get Window 1 free sticker, ask pier staff to guide riders, and reserve the next 15-min ferry',
      addsMinutes: 8,
      fareImpactInr: 0,
      preventsMissedConnection: true,
      isRecommended: true,
      reasoning:
        'Protects companion fare parity, prevents Lakshmi Amma from losing her way, and guarantees ferry boarding even if Bus R-1 hits traffic.',
      plainReasoning:
        'Keeps fares free, gives personal guidance at the pier, and locks in the next ferry.',
      ruleSourceId: 'rail-replacement-voucher-2026',
    },
    {
      id: 'backup-skip-sticker',
      label: 'Skip Helpdesk Window 1 and tell passengers to argue with the ferry conductor at the pier',
      plainLabel: 'Skip Window 1 and tell riders to argue at the ferry gate',
      addsMinutes: 30,
      fareImpactInr: 60,
      preventsMissedConnection: false,
      isRecommended: false,
      reasoning:
        'Without the mutual-acceptance sticker, passengers face boarding delays, denied passes, and missed connections.',
      plainReasoning:
        'Without the free sticker, riders may be turned away or charged again.',
      ruleSourceId: 'rail-replacement-voucher-2026',
    },
  ],
  branchRules: [
    {
      id: 'branch-tout-surcharge',
      priority: 1,
      condition: { type: 'route_attribute', key: 'isUnverifiedOperator', equals: true },
      twistTitle: 'Branch Twist: Van Driver Demands Extra INR 80 Wheelchair Fee & Splits Escort',
      plainTwistTitle: 'Twist: Van Driver Refuses Escort Seat Unless Paid INR 80 Extra',
      twistSituation:
        'At Exit B, the private van driver refuses to seat Arjun’s caregiver nearby and demands an extra INR 80 "equipment fee" in cash.',
      plainTwistSituation:
        'The private van driver wants INR 80 extra for the electric wheelchair and splits up the helper.',
      affectedPassengerId: 'pax-arjun',
      options: [
        {
          id: 'opt-return-window1-r1',
          label: 'Decline van, escort all riders to Helpdesk Window 1 for free mutual-acceptance stickers, and board Bus R-1',
          plainLabel: 'Say no to the van, get free stickers at Window 1, and board official Bus R-1',
          isOptimal: true,
          outcomeScoreDelta: 15,
          fareProtectionOk: true,
          accessibilityMaintained: true,
          missedConnectionResolved: true,
          reasoning:
            'Restores escort parity, heavy-duty ramp access, and INR 0 mutual-acceptance transfer.',
          plainReasoning:
            'Gets everyone onto the free, safe replacement bus with companion seats together.',
          evidencePoints: ['Uses 350 kg ramp.', 'Honours escort pass parity.'],
          ruleSourceId: 'divyangjan-escort-parity',
        },
        {
          id: 'opt-pay-wheelchair-fee',
          label: 'Pay the INR 80 wheelchair surcharge and let the caregiver stand in the aisle',
          plainLabel: 'Pay the extra INR 80 wheelchair fee and make the helper stand',
          isOptimal: false,
          outcomeScoreDelta: -25,
          fareProtectionOk: false,
          accessibilityMaintained: false,
          missedConnectionResolved: false,
          reasoning:
            'Accepts an unlawful disability surcharge and creates an unsafe unrestrained ride.',
          plainReasoning:
            'Unfair extra fee and unsafe standing without straps.',
          evidencePoints: ['Violates escort parity.', 'Unsafe wheelchair transport.'],
          ruleSourceId: 'unverified-van-syndicate',
        },
      ],
    },
    {
      id: 'branch-missed-ring14',
      priority: 2,
      condition: { type: 'route_attribute', key: 'missedConnectionRisk', equals: 'high' },
      twistTitle: 'Branch Twist: Ring Bus 14 Rejects Rail Pass & Ramp Cannot Hold Power Chair',
      plainTwistTitle: 'Twist: Bus 14 Rejects Train Pass and Ramp Is Too Weak for Power Chair',
      twistSituation:
        'After crossing the concourse late, Ring Bus 14’s manual ramp is rated only 150 kg and the conductor rejects rail season tickets.',
      plainTwistSituation:
        'Bus 14’s ramp cannot hold a heavy electric wheelchair, and the conductor refuses train passes.',
      affectedPassengerId: 'pax-arjun',
      options: [
        {
          id: 'opt-issue-r1-diversion',
          label: 'Coordinate station supervisor to issue Window 1 mutual-acceptance voucher and transfer to Low-Floor Bus R-1',
          plainLabel: 'Ask station staff for a Window 1 free voucher and switch to Bus R-1',
          isOptimal: true,
          outcomeScoreDelta: 12,
          fareProtectionOk: true,
          accessibilityMaintained: true,
          missedConnectionResolved: true,
          reasoning:
            'Provides the 350 kg ramp needed for electric wheelchairs and restores zero-cost season-pass acceptance.',
          plainReasoning:
            'Bus R-1 has a strong ramp and accepts the free train pass sticker.',
          evidencePoints: ['350 kg ramp capacity.', 'Escort parity restored.'],
          ruleSourceId: 'rail-replacement-voucher-2026',
        },
        {
          id: 'opt-leave-pax-behind',
          label: 'Put Lakshmi Amma on Ring Bus 14 alone and tell Arjun to wait indefinitely',
          plainLabel: 'Send Lakshmi Amma alone and leave Arjun waiting',
          isOptimal: false,
          outcomeScoreDelta: -20,
          fareProtectionOk: false,
          accessibilityMaintained: false,
          missedConnectionResolved: false,
          reasoning:
            'Strands a wheelchair user and sends an older adult with cognitive fatigue without escort guidance.',
          plainReasoning:
            'Never split or strand vulnerable riders without safe guidance.',
          evidencePoints: ['Abandons wheelchair rider.', 'No escort card for older adult.'],
          ruleSourceId: 'divyangjan-escort-parity',
        },
      ],
    },
    {
      id: 'branch-ferry-pier-gate-change',
      priority: 3,
      condition: { type: 'default' },
      twistTitle: 'Branch Twist: Bus R-1 Delayed 8 Min; Ferry Gate Attendant Questions Escort Sticker',
      plainTwistTitle: 'Twist: Bus R-1 Is 8 Minutes Late and Ferry Staff Check the Escort Sticker',
      twistSituation:
        'Traffic slows Bus R-1 by 8 minutes, so the original ferry sails. At Floating Pier Gate 2, a temporary attendant asks whether Arjun’s escort needs a separate ferry ticket.',
      plainTwistSituation:
        'Bus R-1 is 8 minutes late, so you take the next ferry. A gate helper asks if the wheelchair helper must buy a separate ticket.',
      affectedPassengerId: 'pax-lakshmi',
      options: [
        {
          id: 'opt-cite-charter-and-card',
          label: 'Show Window 1 mutual-acceptance voucher citing Escort Parity (SDTC-Escort-Parity-03), hand Lakshmi Amma her large-print gate card, and board next 15-min ferry',
          plainLabel: 'Show the Window 1 sticker & escort rule, give Lakshmi Amma her large-print card, and board the next ferry free',
          isOptimal: true,
          outcomeScoreDelta: 15,
          fareProtectionOk: true,
          accessibilityMaintained: true,
          missedConnectionResolved: true,
          reasoning:
            'Resolves the missed ferry via reserved 15-min slot, enforces escort parity without paying twice, and keeps Lakshmi Amma oriented.',
          plainReasoning:
            'Protects free escort boarding, gives a clear large-print card, and boards the next step-free ferry.',
          evidencePoints: [
            'Enforces Escort Parity rule.',
            'Large-print card supports mild hearing loss and cognitive ease.',
          ],
          ruleSourceId: 'divyangjan-escort-parity',
        },
        {
          id: 'opt-pay-extra-escort-ticket',
          label: 'Pay for an extra full-price escort ticket and rush aboard without orienting Lakshmi Amma',
          plainLabel: 'Pay extra for the helper’s ticket and rush without helping Lakshmi Amma',
          isOptimal: false,
          outcomeScoreDelta: -14,
          fareProtectionOk: false,
          accessibilityMaintained: false,
          missedConnectionResolved: true,
          reasoning:
            'Pays an unnecessary surcharge contrary to escort parity and risks disorienting an older passenger.',
          plainReasoning:
            'Costs extra money needlessly and rushes an older rider.',
          evidencePoints: ['Violates fare protection.', 'No plain-language guidance.'],
          ruleSourceId: 'divyangjan-escort-parity',
        },
      ],
    },
  ],
  coordinationChecklist: [
    {
      id: 'chk-ramp-weight',
      label: 'Verified replacement vehicle ramp supports 350 kg electric wheelchair and companion seating.',
      plainLabel: 'Checked that the bus ramp holds a heavy electric wheelchair and seats the helper nearby.',
      requiredForSafeHandoff: true,
      reasoning: 'Manual 150 kg ramps fail safely carrying heavy powered wheelchairs.',
      plainReasoning: 'Prevents ramp failure or refusal at the curb.',
      ruleSourceId: 'divyangjan-escort-parity',
    },
    {
      id: 'chk-escort-parity',
      label: 'Issued Window 1 mutual-acceptance sticker covering both season-pass holder and escort.',
      plainLabel: 'Got the free Window 1 sticker covering both the rider and helper.',
      requiredForSafeHandoff: true,
      reasoning: 'Prevents gate disputes and illegal wheelchair/escort fees.',
      plainReasoning: 'Stops extra ticket charges at the ferry gate.',
      ruleSourceId: 'rail-replacement-voucher-2026',
    },
    {
      id: 'chk-large-print-no-pii',
      label: 'Provided large-print step card and confirmed zero Aadhaar, bank, or OTP details collected.',
      plainLabel: 'Gave a large-print route card and collected zero Aadhaar, bank, or OTP details.',
      requiredForSafeHandoff: true,
      reasoning: 'Supports older riders with hearing/cognitive fatigue while upholding data minimization.',
      plainReasoning: 'Keeps directions clear and rider data private.',
      ruleSourceId: 'rail-replacement-voucher-2026',
    },
  ],
  hints: {
    alerts: [
      {
        id: 'hint-l3-a1',
        title: 'Watch for illegal wheelchair fees',
        body: 'Any private flyer demanding an extra fee for a wheelchair or splitting escorts contradicts official parity rules.',
        plainBody: 'Official rules ban extra fees for wheelchairs or helpers.',
      },
    ],
    reroute: [
      {
        id: 'hint-l3-r1',
        title: 'Check ramp weight capacity',
        body: 'An electric wheelchair needs a heavy-duty ramp (350 kg), not a 150 kg folding manual ramp.',
        plainBody: 'Electric wheelchairs are heavy — choose Bus R-1 with the 350 kg ramp.',
      },
    ],
    branching: [
      {
        id: 'hint-l3-b1',
        title: 'Use the Window 1 voucher & escort rule',
        body: 'Pair the mutual-acceptance sticker with a large-print cue card so neither fare protection nor orientation is lost.',
        plainBody: 'Show the Window 1 sticker so the helper rides free, and give a clear large-print card.',
      },
    ],
    debrief: [
      {
        id: 'hint-l3-d1',
        title: 'Review multi-agency provenance',
        body: 'Notice how both the 2024 jetty notice (stale) and the Exit B flyer (unverified) are flagged separately.',
        plainBody: 'Check how old signs and fake flyers are marked differently in the source list.',
      },
    ],
  },
  scoringWeights: {
    accessibility: 30,
    connections: 25,
    fareProtection: 25,
    alertVerification: 20,
  },
};

export default level3SuburbanRailSurgeDisruption;
