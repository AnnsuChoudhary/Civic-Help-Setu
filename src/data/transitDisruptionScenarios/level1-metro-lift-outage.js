/**
 * Level 1 Fictional Scenario: Suryapur Metro Lift Outage & Platform Reroute
 * Synthetic educational simulation only — not live transit data.
 */
export const level1MetroLiftOutage = {
  id: 'suryapur-metro-lift-outage',
  slug: 'suryapur-metro-lift-outage',
  schemaVersion: '1.0.0',
  level: 1,
  levelLabel: 'Level 1 · Single-Corridor Accessibility Reroute',
  plainLevelLabel: 'Level 1 · Step-Free Metro & Bus Change',
  title: 'Suryapur Metro Lift Outage: Step-Free Clinic Transfer',
  plainTitle: 'Broken Station Lift: Find a Step-Free Bus & Metro Route',
  summary:
    'A fictional central metro interchange reports both platform lifts out of service during morning peak hours. Reroute a wheelchair user and an older commuter without triggering fare penalties or missed bus connections.',
  plainSummary:
    'Both lifts at a busy metro station are broken. Help a wheelchair user and an older rider switch to a safe, step-free bus without paying extra or missing their next connection.',
  synthetic: true,
  fictionalNetwork: 'Suryapur Metro Blue Line & Accessible City Bus Ring (Synthetic)',
  dataSourceMode: 'simulated_offline_fallback',
  jurisdiction: 'State Urban Transport Authority & Municipal Accessibility Cell (Illustrative)',
  sourceVersion: '2026.1-sim',
  effectiveDate: '2026-04-01',
  lastVerifiedOn: '2026-11-20',
  baselineJourney: {
    origin: 'Ashoka Park Metro Station (Step-Free)',
    destination: 'Janata Civil Hospital Gate 2',
    scheduledMinutes: 38,
    standardFareInr: 30,
    concessionPassNote: 'Fictional Municipal Divyangjan & Senior Monthly Smart Pass covers feeder transfers within 60 minutes.',
    plainConcessionPassNote: 'The fictional Disability & Senior Bus-Metro Pass covers free transfer rides within 60 minutes.',
  },
  passengerProfiles: [
    {
      id: 'pax-asha',
      name: 'Asha Devi (Fictional Commuter)',
      accessibilityNeed: 'Manual wheelchair user requiring level boarding and working station lifts (zero stairways).',
      plainAccessibilityNeed: 'Uses a wheelchair. Needs ramps or working lifts with zero stairs.',
      concessionStatus: 'Holds fictional State Accessible Transit Pass (zero surcharge on designated feeder shuttles).',
      maxWalkMeters: 150,
      maxFareBudgetInr: 30,
      connectionWindowMinutes: 20,
      medicalTimeSensitivity: 'Morning physiotherapy check-in window closes in 55 minutes (scheduling context only).',
    },
    {
      id: 'pax-raghav',
      name: 'Raghavendra Rao (Fictional Older Adult)',
      accessibilityNeed: 'Low vision and knee stiffness; needs audible stop announcements and seated waiting area.',
      plainAccessibilityNeed: 'Has low vision and sore knees. Needs clear spoken stop names and a seat.',
      concessionStatus: 'Holds fictional Senior Citizen Concession Card (50% stage-carriage fare cap).',
      maxWalkMeters: 220,
      maxFareBudgetInr: 25,
      connectionWindowMinutes: 18,
      medicalTimeSensitivity: 'Outpatient token counter closes in 60 minutes (scheduling context only).',
    },
  ],
  ruleSources: [
    {
      id: 'rpwd-transit-2016',
      title: 'Accessible Public Transport & Alternate Assistance Protocol (Illustrative Reference)',
      authority: 'Department of Empowerment of Persons with Disabilities / Urban Mobility Guidelines',
      jurisdiction: 'National Framework / State Municipal Transit Rules (Illustrative)',
      sourceVersion: 'v2026.1',
      effectiveDate: '2026-04-01',
      lastVerifiedOn: '2026-11-20',
      verified: true,
      referenceCode: 'RPwD-Sec41-Transit-2026',
      summary:
        'When a lift or ramp fails at an accessible transit hub, operators must publish accessible alternate routing and deploy low-floor feeder vehicles without imposing extra fare penalties.',
      plainSummary:
        'If a station lift breaks, transit staff must share a step-free alternate route and accessible bus without charging extra.',
      url: 'https://disabilityaffairs.gov.in',
    },
    {
      id: 'suryapur-fare-charter',
      title: 'Integrated Feeder Transfer & Missed-Connection Fare Charter (Fictional)',
      authority: 'Suryapur Unified Metropolitan Transport Authority (Fictional)',
      jurisdiction: 'Suryapur Municipal Area (Fictional)',
      sourceVersion: 'SMTA-FC-2026.2',
      effectiveDate: '2026-06-15',
      lastVerifiedOn: '2026-11-18',
      verified: true,
      referenceCode: 'SMTA-Transfer-Protection-04',
      summary:
        'Passengers rerouted due to operator-declared equipment failure retain concession pass validity and receive a 75-minute disruption transfer grace window.',
      plainSummary:
        'When a breakdown forces a detour, your pass stays valid and you get 75 minutes to make your connection without paying twice.',
      url: 'https://mohua.gov.in',
    },
    {
      id: 'stale-2024-flyer',
      title: 'Old 2024 Depot Printed Feeder Timetable Flyer',
      authority: 'Suryapur Bus Depot Archive (Superseded)',
      jurisdiction: 'Suryapur Municipal Area (Fictional)',
      sourceVersion: 'DEPOT-2024.1',
      effectiveDate: '2024-02-10',
      lastVerifiedOn: '2024-03-01',
      verified: true,
      referenceCode: 'DEPOT-ARCH-2024',
      staleNote: 'Last verified in March 2024 (>180 days ago); route numbers and low-floor schedules were revised in 2026.',
      summary:
        'Outdated printed route card from 2024 listing non-ramp high-floor shuttle frequency that has since been replaced.',
      plainSummary:
        'An old 2024 bus timetable. Schedules and wheelchair-ramp buses changed since then.',
    },
    {
      id: 'unverified-chat-shuttle',
      title: 'Unverified Commuter Group Forward About Private Tempo Bypass',
      authority: 'Unattributed Messaging Forward',
      jurisdiction: 'Unverified Local Claim',
      sourceVersion: 'UNVERIFIED-MSG',
      effectiveDate: '2026-11-19',
      lastVerifiedOn: '2026-11-19',
      verified: false,
      unverifiedReason:
        'No operator bulletin confirms this private tempo service, and surge pricing or step-free boarding is unverified.',
      referenceCode: 'UNVERIFIED-CHAT-01',
      summary:
        'Social chat claim stating private autos and tempos are honouring metro smart cards for INR 120 flat.',
      plainSummary:
        'An unchecked chat message claiming private autos take metro cards for INR 120.',
    },
  ],
  serviceAlerts: [
    {
      id: 'alert-lift-official',
      channel: 'official_station_board',
      headline: 'Verified Bulletin: Central Interchange Lifts L1 & L2 Out of Service',
      plainHeadline: 'Official Notice: Both Lifts Broken at Central Station',
      body: 'Suryapur Metro Operations confirms lifts L1 and L2 at Central Interchange are offline until 13:30. Low-floor accessible Shuttle B-12 departs Exit Gate 1 every 10 minutes at zero extra fare on transfer.',
      plainBody: 'Both lifts at Central Station are broken until 1:30 PM. Take free low-floor Bus B-12 from Exit 1 every 10 minutes.',
      issuedAt: '08:40 IST (Simulated)',
      isSimulatedLiveFeed: true,
      affectedSegment: 'Central Interchange Concourse -> Street Level',
      expectedClassification: 'verified_disruption',
      reasoning:
        'Matches the official SMTA disruption bulletin and cites the zero-surcharge accessible feeder protocol.',
      plainReasoning:
        'This is an official transit notice with clear step-free shuttle and fare protection details.',
      evidencePoints: [
        'Issued by Suryapur Metro Operations with replacement shuttle B-12 frequency.',
        'Confirms step-free low-floor boarding at Exit Gate 1 with transfer fee waiver.',
      ],
      ruleSourceId: 'rpwd-transit-2016',
    },
    {
      id: 'alert-chat-rumor',
      channel: 'commuter_chat_forward',
      headline: 'Forwarded Voice Note: "Metro Closed All Day, Pay INR 120 Private Tempo"',
      plainHeadline: 'Chat Forward: "Metro Closed All Day, Take INR 120 Private Tempo"',
      body: 'Unverified forward claims the entire Blue Line is shut down and commuters must pay INR 120 cash to private tempos outside Gate 4 with no smart card acceptance.',
      plainBody: 'A forwarded message says the whole metro is closed and tells riders to pay INR 120 cash to private tempos.',
      issuedAt: '08:43 IST (Simulated)',
      isSimulatedLiveFeed: false,
      affectedSegment: 'Blue Line Corridor',
      expectedClassification: 'unverified_rumor',
      reasoning:
        'Contradicts the official bulletin (only lifts at Central Interchange are out) and directs riders to unverified cash-only vehicles without ramps.',
      plainReasoning:
        'Only the lifts are broken, not the whole line. Private tempos may lack ramps and overcharge.',
      evidencePoints: [
        'No operator bulletin supports a full Blue Line shutdown.',
        'Cash-only INR 120 demand exceeds the INR 30 fare budget and bypasses concession protection.',
      ],
      ruleSourceId: 'unverified-chat-shuttle',
    },
    {
      id: 'alert-stale-flyer',
      channel: 'cached_route_poster',
      headline: '2024 Depot Poster: "High-Floor Shuttle 9A Stops at South Footbridge"',
      plainHeadline: 'Old 2024 Poster: "Bus 9A Stops Near South Footbridge"',
      body: 'Cached 2024 wall poster directs hospital riders to South Footbridge stairs to catch Shuttle 9A.',
      plainBody: 'An old 2024 sign tells riders to climb South Footbridge stairs for Bus 9A.',
      issuedAt: '2024-03-01 (Cached)',
      isSimulatedLiveFeed: false,
      affectedSegment: 'South Footbridge Transfer',
      expectedClassification: 'stale_advisory',
      reasoning:
        'Over 180 days old and requires climbing footbridge stairs, violating step-free access for wheelchair and low-vision passengers.',
      plainReasoning:
        'This poster is from 2024 and sends riders up stairs, which blocks wheelchair users.',
      evidencePoints: [
        'Verification date is from March 2024 (>180 days stale).',
        'Footbridge access has no ramp or lift.',
      ],
      ruleSourceId: 'stale-2024-flyer',
    },
  ],
  routeOptions: [
    {
      id: 'route-b12-accessible',
      title: 'Exit 1 Accessible Shuttle B-12 -> Civic Hospital Low-Floor Feeder',
      plainTitle: 'Low-Floor Bus B-12 from Exit 1 -> Hospital Gate 2',
      modes: ['Metro (prior stop alighting)', 'Low-Floor Electric Bus B-12'],
      stepFreeAccessible: true,
      accessibilityFeatures: [
        'Hydraulic wheelchair ramp & securement bay',
        'Audio + high-contrast LED next-stop display',
        'Priority seating near front door',
      ],
      accessibilityGaps: [],
      estimatedMinutes: 44,
      transferCount: 1,
      connectionBufferMinutes: 14,
      missedConnectionRisk: 'low',
      fareInr: 30,
      concessionEligible: true,
      concessionFareInr: 15,
      baselineFareDeltaInr: 0,
      fareProtectionNote: 'Transfer fee waived under SMTA 75-minute disruption grace window; senior/disability pass honoured.',
      plainFareProtectionNote: 'No extra fee. Your transit pass works on Bus B-12.',
      requiresBackupOption: true,
      isRecommended: true,
      isUnverifiedOperator: false,
      reasoning:
        'Maintains full step-free access, preserves concession fare protection (INR 15–30), and provides a 14-minute connection buffer.',
      plainReasoning:
        'Keeps the whole trip step-free, respects concession passes, and leaves enough time to catch the transfer.',
      evidencePoints: [
        'Low-floor ramp + audio announcements satisfy both Asha Devi and Raghavendra Rao.',
        'Zero fare penalty vs baseline INR 30 journey.',
      ],
      ruleSourceId: 'suryapur-fare-charter',
    },
    {
      id: 'route-footbridge-9a',
      title: 'Central South Footbridge -> Express Bus 9A (Tight 3-Min Connection)',
      plainTitle: 'South Footbridge Stairs -> Express Bus 9A (3-Min Gap)',
      modes: ['Metro', 'Footbridge Stairs', 'Standard High-Floor Bus'],
      stepFreeAccessible: false,
      accessibilityFeatures: ['Frequent peak departures'],
      accessibilityGaps: [
        '26-step footbridge with no lift',
        'High-floor bus entry without wheelchair ramp',
      ],
      estimatedMinutes: 36,
      transferCount: 2,
      connectionBufferMinutes: 3,
      missedConnectionRisk: 'high',
      fareInr: 45,
      concessionEligible: false,
      concessionFareInr: 45,
      baselineFareDeltaInr: 15,
      fareProtectionNote: 'Separate ticket required (+INR 15 above baseline) and no grace window if 3-min connection is missed.',
      plainFareProtectionNote: 'Costs INR 15 extra and has only 3 minutes to switch buses.',
      requiresBackupOption: true,
      isRecommended: false,
      isUnverifiedOperator: false,
      reasoning:
        'Fails step-free accessibility due to footbridge stairs and high-floor steps, and a 3-minute buffer creates high missed-connection risk.',
      plainReasoning:
        'Has stairs that block wheelchairs, costs more, and only gives 3 minutes to transfer.',
      evidencePoints: [
        'Violates zero-stair requirement for Asha Devi.',
        '3-minute buffer falls far below the 15-minute safe mobility transfer window.',
      ],
      ruleSourceId: 'stale-2024-flyer',
    },
    {
      id: 'route-private-tempo',
      title: 'Unverified Gate 4 Private Tempo Direct',
      plainTitle: 'Unchecked Private Tempo Outside Gate 4',
      modes: ['Private Tempo (Unverified)'],
      stepFreeAccessible: false,
      accessibilityFeatures: ['Direct curb drop'],
      accessibilityGaps: [
        'No wheelchair ramp or securement',
        'No audio stop cues or fare receipt',
      ],
      estimatedMinutes: 35,
      transferCount: 0,
      connectionBufferMinutes: 0,
      missedConnectionRisk: 'moderate',
      fareInr: 120,
      concessionEligible: false,
      concessionFareInr: 120,
      baselineFareDeltaInr: 90,
      fareProtectionNote: '4x baseline fare (+INR 90); rejects municipal concession passes.',
      plainFareProtectionNote: 'Costs INR 120 (4x normal price) and refuses transit passes.',
      requiresBackupOption: false,
      isRecommended: false,
      isUnverifiedOperator: true,
      reasoning:
        'Relies on an unverified operator charging 4x normal fare without wheelchair boarding or pass protection.',
      plainReasoning:
        'Comes from an unchecked chat rumor, costs INR 120, and cannot carry a wheelchair safely.',
      evidencePoints: [
        'Source is flagged unverified.',
        'Exceeds passenger fare budgets (INR 25–30) by 300%.',
      ],
      ruleSourceId: 'unverified-chat-shuttle',
    },
  ],
  backupContingencies: [
    {
      id: 'backup-hold-dispatch',
      label: 'Activate 75-minute disruption transfer grace & reserve next B-12 low-floor departure (every 10 min)',
      plainLabel: 'Turn on free 75-minute transfer pass & hold a spot on the next B-12 bus',
      addsMinutes: 10,
      fareImpactInr: 0,
      preventsMissedConnection: true,
      isRecommended: true,
      reasoning:
        'Guarantees that even if boarding takes extra minutes, neither passenger pays a second fare or gets stranded.',
      plainReasoning:
        'If boarding takes longer, the next accessible bus arrives in 10 minutes at no extra cost.',
      ruleSourceId: 'suryapur-fare-charter',
    },
    {
      id: 'backup-none',
      label: 'Skip backup plan and tell passengers to pay cash if they miss the bus',
      plainLabel: 'No backup plan — riders pay cash if they miss the bus',
      addsMinutes: 25,
      fareImpactInr: 40,
      preventsMissedConnection: false,
      isRecommended: false,
      reasoning:
        'Leaves vulnerable passengers exposed to extra out-of-pocket fares and unassisted waiting.',
      plainReasoning:
        'Riders lose fare protection and may be stranded without step-free help.',
      ruleSourceId: 'rpwd-transit-2016',
    },
  ],
  branchRules: [
    {
      id: 'branch-unverified-fare-dispute',
      priority: 1,
      condition: { type: 'route_attribute', key: 'isUnverifiedOperator', equals: true },
      twistTitle: 'Branch Twist: Gate 4 Tempo Refuses Wheelchair Boarding & Demands INR 150',
      plainTwistTitle: 'Twist: The Private Tempo Cannot Fit a Wheelchair & Asks for INR 150',
      twistSituation:
        'At Gate 4, the unverified tempo driver refuses to carry a folding wheelchair without an extra luggage fee and rejects Senior/Divyangjan passes.',
      plainTwistSituation:
        'The private tempo has high steps, no ramp, and asks for INR 150 cash.',
      affectedPassengerId: 'pax-asha',
      options: [
        {
          id: 'opt-pivot-official-b12',
          label: 'Abort unverified tempo, escort both passengers to Exit 1 official Low-Floor Shuttle B-12, and log fare-overcharge warning',
          plainLabel: 'Leave the private tempo, guide riders to official free Bus B-12 at Exit 1, and note the overcharge',
          isOptimal: true,
          outcomeScoreDelta: 15,
          fareProtectionOk: true,
          accessibilityMaintained: true,
          missedConnectionResolved: true,
          reasoning:
            'Recovers step-free boarding and zero-surcharge transfer protection under the official disruption charter.',
          plainReasoning:
            'Moves riders back to the safe, step-free official bus without extra charges.',
          evidencePoints: ['Uses Exit 1 low-floor ramp.', 'Preserves pass validity.'],
          ruleSourceId: 'rpwd-transit-2016',
        },
        {
          id: 'opt-negotiate-cash',
          label: 'Ask passengers to pay INR 150 cash and lift the wheelchair manually up three steps',
          plainLabel: 'Pay INR 150 cash and lift the wheelchair up high steps',
          isOptimal: false,
          outcomeScoreDelta: -20,
          fareProtectionOk: false,
          accessibilityMaintained: false,
          missedConnectionResolved: false,
          reasoning:
            'Unsafe manual lifting risks injury and violates fare-protection and accessibility standards.',
          plainReasoning:
            'Lifting a wheelchair up steep steps is unsafe and wastes riders’ money.',
          evidencePoints: ['High fall hazard.', 'Exceeds fare budget by 5x.'],
          ruleSourceId: 'unverified-chat-shuttle',
        },
      ],
    },
    {
      id: 'branch-missed-connection-stairs',
      priority: 2,
      condition: { type: 'route_attribute', key: 'missedConnectionRisk', equals: 'high' },
      twistTitle: 'Branch Twist: 3-Minute Connection Missed & Footbridge Blocked for Repairs',
      plainTwistTitle: 'Twist: Bus 9A Left Early and Footbridge Stairs Are Too Steep',
      twistSituation:
        'Express Bus 9A departs before Raghavendra Rao and Asha Devi can cross the concourse, and the South Footbridge has zero step-free path.',
      plainTwistSituation:
        'Bus 9A already left, and the footbridge has only stairs with no ramp.',
      affectedPassengerId: 'pax-raghav',
      options: [
        {
          id: 'opt-reroute-to-b12',
          label: 'Request station accessibility marshal to issue disruption transfer slip and board next Exit 1 Shuttle B-12',
          plainLabel: 'Ask station staff for a free transfer slip and board Bus B-12 at Exit 1',
          isOptimal: true,
          outcomeScoreDelta: 12,
          fareProtectionOk: true,
          accessibilityMaintained: true,
          missedConnectionResolved: true,
          reasoning:
            'Corrects the missed connection and restores step-free boarding without double-charging.',
          plainReasoning:
            'Station staff can switch you to the step-free bus without charging again.',
          evidencePoints: ['Activates 75-min disruption grace.', 'Avoids stairs completely.'],
          ruleSourceId: 'suryapur-fare-charter',
        },
        {
          id: 'opt-wait-unassisted',
          label: 'Tell riders to buy a fresh full-fare ticket at the street kiosk without staff assistance',
          plainLabel: 'Tell riders to buy another full-price ticket on their own',
          isOptimal: false,
          outcomeScoreDelta: -18,
          fareProtectionOk: false,
          accessibilityMaintained: false,
          missedConnectionResolved: false,
          reasoning:
            'Forces double payment and leaves wheelchair/low-vision passengers without step-free guidance.',
          plainReasoning:
            'Riders pay twice and still have no accessible route.',
          evidencePoints: ['Unnecessary double fare.', 'No accessibility support.'],
          ruleSourceId: 'rpwd-transit-2016',
        },
      ],
    },
    {
      id: 'branch-b12-boarding-delay',
      priority: 3,
      condition: { type: 'default' },
      twistTitle: 'Branch Twist: Feeder Bus B-12 Bay Temporarily Shifted 60m to Curb Bay C',
      plainTwistTitle: 'Twist: Bus B-12 Pickup Spot Moved 60 Metres to Curb Bay C',
      twistSituation:
        'A delivery van blocks Bay A at Exit 1, so Shuttle B-12 boards at nearby flat Curb Bay C. The hospital feeder wait extends by 6 minutes.',
      plainTwistSituation:
        'A parked van blocked Bay A, so Bus B-12 stops at flat Bay C nearby. The bus will take 6 extra minutes.',
      affectedPassengerId: 'pax-asha',
      options: [
        {
          id: 'opt-marshal-bay-c',
          label: 'Confirm tactile/curb-cut path to Bay C, announce gate change aloud for low-vision riders, and apply the 75-min grace pass',
          plainLabel: 'Check the flat path to Bay C, speak the update aloud, and use the 75-minute free transfer pass',
          isOptimal: true,
          outcomeScoreDelta: 15,
          fareProtectionOk: true,
          accessibilityMaintained: true,
          missedConnectionResolved: true,
          reasoning:
            'Proactively checks curb-cut pathing, gives audio guidance for low-vision commuters, and prevents a missed-connection fare penalty.',
          plainReasoning:
            'Keeps the path wheelchair-safe, helps low-vision riders hear the change, and protects the free transfer.',
          evidencePoints: [
            'Curb Bay C keeps distance under 150m.',
            'Spoken announcement bridges visual signage gaps.',
          ],
          ruleSourceId: 'rpwd-transit-2016',
        },
        {
          id: 'opt-silent-sign-only',
          label: 'Post a small paper note on Bay A without spoken guidance or transfer grace confirmation',
          plainLabel: 'Stick a small paper note on Bay A without telling riders aloud',
          isOptimal: false,
          outcomeScoreDelta: -10,
          fareProtectionOk: true,
          accessibilityMaintained: false,
          missedConnectionResolved: false,
          reasoning:
            'A small paper note misses low-vision commuters and increases missed-bus risk.',
          plainReasoning:
            'Riders with low vision may miss a small sign and miss the bus.',
          evidencePoints: ['Fails multi-format accessibility check.'],
          ruleSourceId: 'rpwd-transit-2016',
        },
      ],
    },
  ],
  coordinationChecklist: [
    {
      id: 'chk-step-free',
      label: 'Confirmed zero stairs and working ramp/curb-cut at both boarding and hospital drop-off.',
      plainLabel: 'Checked that there are no stairs and a working ramp at both stops.',
      requiredForSafeHandoff: true,
      reasoning: 'Prevents last-metre stranding for wheelchair and mobility-aid users.',
      plainReasoning: 'Ensures riders can get on and off safely.',
      ruleSourceId: 'rpwd-transit-2016',
    },
    {
      id: 'chk-fare-grace',
      label: 'Confirmed concession pass & 75-minute disruption transfer grace apply (no extra ticket fee).',
      plainLabel: 'Checked that concession pass and free transfer window are active.',
      requiredForSafeHandoff: true,
      reasoning: 'Protects low-income, senior, and disabled riders from disruption surcharges.',
      plainReasoning: 'Stops riders from being charged twice during a breakdown.',
      ruleSourceId: 'suryapur-fare-charter',
    },
    {
      id: 'chk-no-pii',
      label: 'Verified no Aadhaar, bank/UPI details, or medical files were requested for rerouting.',
      plainLabel: 'Checked that no Aadhaar, bank details, or private papers were asked for.',
      requiredForSafeHandoff: true,
      reasoning: 'Transit rerouting assistance never requires sensitive identity or financial credentials.',
      plainReasoning: 'You never need Aadhaar or bank info to get detour help.',
      ruleSourceId: 'rpwd-transit-2016',
    },
  ],
  hints: {
    alerts: [
      {
        id: 'hint-l1-a1',
        title: 'Compare source channels & dates',
        body: 'Check which alert comes from the transit operator with a clear shuttle number, versus an unverified chat forward or a 2024 poster.',
        plainBody: 'Official station boards give exact shuttle numbers. Old 2024 posters and chat forwards are unreliable.',
      },
      {
        id: 'hint-l1-a2',
        title: 'Watch for hidden stairs',
        body: 'Even if a bus sounds fast, a footbridge without a lift breaks step-free continuity for Asha Devi.',
        plainBody: 'Footbridges usually have stairs that block wheelchairs.',
      },
    ],
    reroute: [
      {
        id: 'hint-l1-r1',
        title: 'Check buffer time vs walk distance',
        body: 'A 3-minute connection leaves almost no margin when transferring with a wheelchair or knee stiffness. Look for >= 12 minutes buffer.',
        plainBody: 'Pick a route with at least 12 minutes between buses so nobody has to rush.',
      },
      {
        id: 'hint-l1-r2',
        title: 'Activate disruption fare protection',
        body: 'Choosing the 75-minute transfer grace backup ensures a missed bus does not double the fare.',
        plainBody: 'Turn on the free 75-minute transfer backup so missed buses cost nothing extra.',
      },
    ],
    branching: [
      {
        id: 'hint-l1-b1',
        title: 'Accessible communication needs audio + flat path',
        body: 'For a low-vision passenger and wheelchair user, pair flat curb-cut access with spoken guidance.',
        plainBody: 'Check for a flat path and tell riders out loud so low-vision passengers do not miss updates.',
      },
    ],
    debrief: [
      {
        id: 'hint-l1-d1',
        title: 'Practice reflection',
        body: 'Review each pillar score alongside its rule citation; try re-running with a different route to compare fare and missed-connection outcomes.',
        plainBody: 'Look at why each score happened, then try another route to see how fares and connections change.',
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

export default level1MetroLiftOutage;
