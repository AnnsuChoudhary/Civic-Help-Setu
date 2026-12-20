/**
 * Level 2 Fictional Scenario: Monsoon Bus Corridor Diversion & Missed Last Feeder
 * Synthetic educational simulation only — not live transit data.
 */
export const level2MonsoonBusDiversion = {
  id: 'nandini-monsoon-bus-diversion',
  slug: 'nandini-monsoon-bus-diversion',
  schemaVersion: '1.0.0',
  level: 2,
  levelLabel: 'Level 2 · Multi-Modal Diversion & Connection Protection',
  plainLevelLabel: 'Level 2 · Flooded Bus Road & Missed Last Connection',
  title: 'Nandini Nagar Waterlogging: Protect Last-Mile Feeder Connections',
  plainTitle: 'Flooded Bus Road: Keep Connections Safe Without Surge Fares',
  summary:
    'Simulated monsoon waterlogging closes two low-lying bus stops along a suburban corridor. Reroute a pregnant commuter and a deaf commuter who depend on timed evening feeder transfers without triggering missed-connection stranding.',
  plainSummary:
    'Rainwater closed two bus stops. Help a pregnant rider and a deaf rider make their evening transfer without missing the last feeder or paying surge fares.',
  synthetic: true,
  fictionalNetwork: 'Nandini Nagar Municipal Bus & Light Tram Network (Synthetic)',
  dataSourceMode: 'simulated_offline_fallback',
  jurisdiction: 'Nandini Nagar Regional Transport Authority (Illustrative)',
  sourceVersion: '2026.2-sim',
  effectiveDate: '2026-07-01',
  lastVerifiedOn: '2026-11-28',
  baselineJourney: {
    origin: 'East Canal Bus Terminal',
    destination: 'Vikas Colony Phase III',
    scheduledMinutes: 46,
    standardFareInr: 25,
    concessionPassNote: 'Fictional Municipal Women & Priority Commuter Smart Pass includes 1 free cross-mode transfer within 90 minutes.',
    plainConcessionPassNote: 'The fictional Priority Smart Pass includes 1 free transfer between bus and tram within 90 minutes.',
  },
  passengerProfiles: [
    {
      id: 'pax-meena',
      name: 'Meena Kumari (Fictional Commuter)',
      accessibilityNeed: 'Third-trimester pregnancy; requires guaranteed priority seat, dry sheltered boarding, and minimal walking (<180m).',
      plainAccessibilityNeed: 'Pregnant rider; needs a guaranteed seat, a covered dry stop, and short walks under 180m.',
      concessionStatus: 'Holds fictional Priority Commuter Card (capped at INR 25 max total fare).',
      maxWalkMeters: 180,
      maxFareBudgetInr: 25,
      connectionWindowMinutes: 15,
      medicalTimeSensitivity: 'Needs to reach home before evening feeder cutoff at 20:15 (scheduling context only).',
    },
    {
      id: 'pax-farhan',
      name: 'Farhan Siddiqui (Fictional Commuter)',
      accessibilityNeed: 'Deaf commuter; relies on visual LED route displays, SMS/text diversion notices, and clear platform bay signage.',
      plainAccessibilityNeed: 'Deaf rider; needs clear visual screens, text alerts, and visible bay signs instead of audio-only announcements.',
      concessionStatus: 'Standard commuter smart card eligible for free diversion transfer.',
      maxWalkMeters: 300,
      maxFareBudgetInr: 30,
      connectionWindowMinutes: 15,
      medicalTimeSensitivity: 'Last evening Feeder Ring F-7 departs at 20:15 (scheduling context only).',
    },
  ],
  ruleSources: [
    {
      id: 'nandini-monsoon-sop',
      title: 'Monsoon Diversion & Visual Passenger Information Standard (Fictional)',
      authority: 'Nandini Nagar Regional Transport Authority (Fictional)',
      jurisdiction: 'Nandini Nagar Urban District (Fictional)',
      sourceVersion: 'NNRTA-MON-2026',
      effectiveDate: '2026-07-01',
      lastVerifiedOn: '2026-11-28',
      verified: true,
      referenceCode: 'NNRTA-Diversion-11',
      summary:
        'During monsoon road diversions, buses must skip flooded curbs safely, push text/LED diversion cues, and hold evening last-mile feeders for delayed trunk arrivals.',
      plainSummary:
        'During flood detours, buses must show clear screen/text updates and hold the last evening feeder bus so riders are not stranded.',
      url: 'https://mohua.gov.in',
    },
    {
      id: 'mv-fare-cap-rule',
      title: 'Stage-Carriage Fare Cap & Diversion Surcharge Ban (Illustrative)',
      authority: 'State Transport Commissionerate (Illustrative Reference)',
      jurisdiction: 'Statewide Stage Carriage Rules (Illustrative)',
      sourceVersion: 'STC-FARE-2026',
      effectiveDate: '2026-05-10',
      lastVerifiedOn: '2026-11-15',
      verified: true,
      referenceCode: 'MVA-FareCap-Sec67',
      summary:
        'Operators cannot charge detour distance surcharges when a municipal road diversion forces a longer route; valid passes must be honoured across replacement buses.',
      plainSummary:
        'Buses cannot charge extra money just because a flooded road forced a longer detour.',
      url: 'https://morth.nic.in',
    },
    {
      id: 'unverified-aggregator-surge',
      title: 'Unverified Social Post Advertising "Monsoon Priority Cab Pool"',
      authority: 'Unverified Private Aggregator Ad',
      jurisdiction: 'Unverified Commercial Claim',
      sourceVersion: 'UNVERIFIED-AD',
      effectiveDate: '2026-11-25',
      lastVerifiedOn: '2026-11-25',
      verified: false,
      unverifiedReason:
        'Dynamic surge pricing (INR 180–240) and unverified driver compliance; not part of municipal concession network.',
      referenceCode: 'UNVERIFIED-CAB-02',
      summary:
        'Social post promoting cash-upfront ride-share cabs claiming 3x surge is "government approved during rain".',
      plainSummary:
        'An unchecked social post claiming 3x cab surge prices are government approved.',
    },
    {
      id: 'stale-summer-loop',
      title: 'Pre-Monsoon May 2025 Night Feeder Cutoff Poster',
      authority: 'East Canal Depot Archive (Superseded)',
      jurisdiction: 'Nandini Nagar Urban District (Fictional)',
      sourceVersion: 'EC-2025-MAY',
      effectiveDate: '2025-05-01',
      lastVerifiedOn: '2025-05-12',
      verified: true,
      referenceCode: 'EC-OLD-2025',
      staleNote: 'Last verified May 2025 (>180 days ago); evening feeder cutoff moved from 21:00 to 20:15 under monsoon timetable.',
      summary:
        'Outdated summer timetable indicating Feeder F-7 runs until 21:00; relying on it risks missing the actual 20:15 monsoon departure.',
      plainSummary:
        'An old May 2025 timetable showing 9:00 PM last bus, which is now outdated (8:15 PM in monsoon).',
    },
  ],
  serviceAlerts: [
    {
      id: 'alert-canal-diversion',
      channel: 'official_station_board',
      headline: 'Verified Advisory: Route 42 Diverted via Elevated Flyover; Tram Link T-2 Running',
      plainHeadline: 'Official Notice: Bus 42 Uses Flyover; Light Tram T-2 Is Running',
      body: 'Stops 4 & 5 are submerged. Route 42 runs non-stop over the flyover (+9 min). Light Tram T-2 connects East Canal directly to sheltered Feeder Hub North with LED displays and 15-min Feeder F-7 hold guarantee.',
      plainBody: 'Two flooded stops are closed. Bus 42 takes a 9-minute flyover detour. Light Tram T-2 goes straight to the dry Feeder Hub with screen signs and holds Feeder F-7.',
      issuedAt: '19:10 IST (Simulated)',
      isSimulatedLiveFeed: true,
      affectedSegment: 'East Canal -> Feeder Hub North',
      expectedClassification: 'verified_disruption',
      reasoning:
        'Verified NNRTA bulletin with clear diversion path, visual LED support, and confirmed Feeder F-7 hold.',
      plainReasoning:
        'Official transit update showing a dry, visual-sign route and feeder hold.',
      evidencePoints: [
        'Confirms sheltered transfer and visual LED screens for deaf passengers.',
        'Confirms 15-minute Feeder F-7 hold.',
      ],
      ruleSourceId: 'nandini-monsoon-sop',
    },
    {
      id: 'alert-cab-surge-claim',
      channel: 'commuter_chat_forward',
      headline: 'Viral Post: "All Municipal Buses Cancelled — Book INR 210 Rain Pool Cab"',
      plainHeadline: 'Viral Post: "All Buses Cancelled — Book INR 210 Cab"',
      body: 'Unverified social post claims municipal transit stopped completely and promotes an INR 210 cash-first cab pool.',
      plainBody: 'An unchecked social post claims all buses stopped and tells riders to pay INR 210 for a private cab.',
      issuedAt: '19:12 IST (Simulated)',
      isSimulatedLiveFeed: false,
      affectedSegment: 'East Canal Corridor',
      expectedClassification: 'unverified_rumor',
      reasoning:
        'False shutdown claim paired with illegal surge-fee representation (3x+ budget) and zero operator verification.',
      plainReasoning:
        'Buses and trams are still running on detour. The INR 210 cab claim is unverified and overpriced.',
      evidencePoints: [
        'Official board confirms Tram T-2 and diverted Bus 42 are active.',
        'INR 210 violates fare cap expectations.',
      ],
      ruleSourceId: 'unverified-aggregator-surge',
    },
    {
      id: 'alert-stale-summer-cutoff',
      channel: 'cached_route_poster',
      headline: 'May 2025 Poster: "Feeder F-7 Last Bus Leaves at 21:00"',
      plainHeadline: 'Old May 2025 Sign: "Last Bus F-7 at 9:00 PM"',
      body: 'Faded timetable sticker states Feeder F-7 departs until 21:00 regardless of season.',
      plainBody: 'An old 2025 sticker says the last feeder leaves at 9:00 PM.',
      issuedAt: '2025-05-12 (Cached)',
      isSimulatedLiveFeed: false,
      affectedSegment: 'Feeder Hub North',
      expectedClassification: 'stale_advisory',
      reasoning:
        'More than 180 days old; monsoon schedule moved the last feeder to 20:15, so trusting 21:00 causes stranding.',
      plainReasoning:
        'This 2025 sticker is outdated. The real monsoon last bus is at 8:15 PM.',
      evidencePoints: [
        'Verified date May 2025 (>180 days stale).',
        'Risk of missing the 20:15 final departure.',
      ],
      ruleSourceId: 'stale-summer-loop',
    },
  ],
  routeOptions: [
    {
      id: 'route-tram-t2-feeder',
      title: 'Light Tram T-2 (Covered Hub) -> Held Feeder Ring F-7',
      plainTitle: 'Light Tram T-2 (Dry Covered Stop) -> Held Bus F-7',
      modes: ['Light Tram T-2', 'Low-Floor Feeder F-7'],
      stepFreeAccessible: true,
      accessibilityFeatures: [
        'Covered weatherproof platforms',
        'Bilingual LED & SMS platform bay boards (Deaf-accessible)',
        'Priority pregnancy seating in Car 1',
      ],
      accessibilityGaps: [],
      estimatedMinutes: 50,
      transferCount: 1,
      connectionBufferMinutes: 15,
      missedConnectionRisk: 'low',
      fareInr: 25,
      concessionEligible: true,
      concessionFareInr: 20,
      baselineFareDeltaInr: 0,
      fareProtectionNote: 'Zero diversion surcharge; Priority Pass covers T-2 + F-7 transfer.',
      plainFareProtectionNote: 'Costs the normal INR 20–25 fare with free transfer.',
      requiresBackupOption: true,
      isRecommended: true,
      isUnverifiedOperator: false,
      reasoning:
        'Keeps walking under 120m on covered platforms, gives visual LED guidance for Farhan, priority seating for Meena, and a guaranteed 15-minute transfer buffer.',
      plainReasoning:
        'Dry covered stops, clear visual screens, priority seating, and no extra detour fee.',
      evidencePoints: [
        'Walk distance ~110m (within 180m limit).',
        '15-minute buffer + Feeder F-7 dispatch hold prevents stranding.',
      ],
      ruleSourceId: 'nandini-monsoon-sop',
    },
    {
      id: 'route-bus42-detour-unheld',
      title: 'Diverted Bus 42 via Flyover -> Unheld Transfer at Open Curb Stop',
      plainTitle: 'Detour Bus 42 -> Open Street Stop (No Hold)',
      modes: ['Bus 42 (Diverted)', 'Uncovered Walk (380m)', 'Feeder F-7'],
      stepFreeAccessible: true,
      accessibilityFeatures: ['No extra transfer ticket if within 45 min'],
      accessibilityGaps: [
        '380m uncovered walk in rain (exceeds 180m limit)',
        'Audio-only driver announcements (no LED display)',
      ],
      estimatedMinutes: 61,
      transferCount: 1,
      connectionBufferMinutes: 4,
      missedConnectionRisk: 'high',
      fareInr: 35,
      concessionEligible: true,
      concessionFareInr: 30,
      baselineFareDeltaInr: 5,
      fareProtectionNote: '45-min transfer window expires during flyover delay, risking +INR 5–10 re-boarding fee.',
      plainFareProtectionNote: 'Long 380m walk in rain, audio-only updates, and likely to miss the last feeder.',
      requiresBackupOption: true,
      isRecommended: false,
      isUnverifiedOperator: false,
      reasoning:
        '380m uncovered walk exceeds Meena’s 180m limit, lacks visual displays for Farhan, and leaves only 4 minutes before the 20:15 cutoff.',
      plainReasoning:
        'Too much walking in the rain, missing visual alerts, and only 4 minutes to catch the last bus.',
      evidencePoints: [
        'Exceeds 180m max walk constraint.',
        'High risk of missing 20:15 Feeder F-7.',
      ],
      ruleSourceId: 'mv-fare-cap-rule',
    },
    {
      id: 'route-surge-cab-pool',
      title: 'Unverified "Monsoon Priority Cab Pool" (INR 210 Cash)',
      plainTitle: 'Unchecked INR 210 Surge Cab Pool',
      modes: ['Private Cab (Unverified)'],
      stepFreeAccessible: false,
      accessibilityFeatures: ['Curb pickup'],
      accessibilityGaps: [
        'No regulated fare meter or receipt',
        'No concession pass acceptance',
      ],
      estimatedMinutes: 42,
      transferCount: 0,
      connectionBufferMinutes: 0,
      missedConnectionRisk: 'moderate',
      fareInr: 210,
      concessionEligible: false,
      concessionFareInr: 210,
      baselineFareDeltaInr: 185,
      fareProtectionNote: '8x normal fare (+INR 185); no operator accountability.',
      plainFareProtectionNote: 'Costs INR 210 instead of INR 25 and ignores transit passes.',
      requiresBackupOption: false,
      isRecommended: false,
      isUnverifiedOperator: true,
      reasoning:
        'Unverified social ad demanding 8x the normal fare while bypassing municipal safety and pass protections.',
      plainReasoning:
        'Unchecked ad charging INR 210 cash with no transit pass protection.',
      evidencePoints: ['Source is unverified.', 'Exceeds fare budget by over INR 180.'],
      ruleSourceId: 'unverified-aggregator-surge',
    },
  ],
  backupContingencies: [
    {
      id: 'backup-hold-f7',
      label: 'Log Feeder F-7 15-minute connection hold & push SMS/LED bay confirmation',
      plainLabel: 'Hold last bus F-7 for 15 minutes and send text/screen confirmation',
      addsMinutes: 5,
      fareImpactInr: 0,
      preventsMissedConnection: true,
      isRecommended: true,
      reasoning:
        'Ensures the 20:15 last-mile feeder waits for Tram T-2 riders and displays the bay visually for deaf commuters.',
      plainReasoning:
        'Stops the last bus from leaving early and sends a clear text/screen alert.',
      ruleSourceId: 'nandini-monsoon-sop',
    },
    {
      id: 'backup-skip-hold',
      label: 'Rely on old 21:00 timetable sticker without requesting feeder hold',
      plainLabel: 'Trust the old 9:00 PM sign and do not hold the feeder',
      addsMinutes: 45,
      fareImpactInr: 150,
      preventsMissedConnection: false,
      isRecommended: false,
      reasoning:
        'Trusts a stale 2025 timetable, leaving passengers stranded after the real 20:15 departure.',
      plainReasoning:
        'The 9:00 PM sign is outdated, so riders would miss the 8:15 PM last bus.',
      ruleSourceId: 'stale-summer-loop',
    },
  ],
  branchRules: [
    {
      id: 'branch-cab-surge-twist',
      priority: 1,
      condition: { type: 'route_attribute', key: 'isUnverifiedOperator', equals: true },
      twistTitle: 'Branch Twist: Surge Cab Cancels Pickup Unless Paid INR 300 Advance UPI',
      plainTwistTitle: 'Twist: The Cab Demands INR 300 Advance Payment Before Arriving',
      twistSituation:
        'The unverified cab pool sends an automated message demanding INR 300 advance UPI before sharing pickup location.',
      plainTwistSituation:
        'The unchecked cab asks for INR 300 advance payment before even showing up.',
      affectedPassengerId: 'pax-meena',
      options: [
        {
          id: 'opt-switch-tram-t2',
          label: 'Reject advance payment request, switch both riders to covered Light Tram T-2, and activate Feeder F-7 hold',
          plainLabel: 'Do not pay advance cash; take covered Tram T-2 and hold Feeder F-7 instead',
          isOptimal: true,
          outcomeScoreDelta: 15,
          fareProtectionOk: true,
          accessibilityMaintained: true,
          missedConnectionResolved: true,
          reasoning:
            'Avoids scam/surge loss, restores covered seating and visual LED displays, and preserves the INR 25 budget.',
          plainReasoning:
            'Keeps riders safe from advance-fee traps and puts them on the covered tram.',
          evidencePoints: ['Zero surge fee.', 'Covered platform + visual bay boards.'],
          ruleSourceId: 'mv-fare-cap-rule',
        },
        {
          id: 'opt-pay-advance',
          label: 'Pay INR 300 advance to keep the unverified cab booking',
          plainLabel: 'Pay INR 300 advance for the unchecked cab',
          isOptimal: false,
          outcomeScoreDelta: -22,
          fareProtectionOk: false,
          accessibilityMaintained: false,
          missedConnectionResolved: false,
          reasoning:
            'High scam and overcharge risk with no guaranteed pickup or seat protection.',
          plainReasoning:
            'Paying advance money to an unverified ride risks losing money and getting stranded.',
          evidencePoints: ['12x baseline fare.', 'Unverified operator.'],
          ruleSourceId: 'unverified-aggregator-surge',
        },
      ],
    },
    {
      id: 'branch-missed-f7-flyover',
      priority: 2,
      condition: { type: 'route_attribute', key: 'missedConnectionRisk', equals: 'high' },
      twistTitle: 'Branch Twist: Bus 42 Arrives at 20:17 — Feeder F-7 Departed Without Hold',
      plainTwistTitle: 'Twist: Detour Bus 42 Arrived 2 Minutes Late and Feeder F-7 Left',
      twistSituation:
        'Diverted Bus 42 reaches the open curb stop at 20:17 after the 20:15 Feeder F-7 left. Meena needs dry shelter and seating; Farhan needs text confirmation.',
      plainTwistSituation:
        'Bus 42 got stuck in traffic and arrived at 8:17 PM, right after the 8:15 PM feeder left.',
      affectedPassengerId: 'pax-farhan',
      options: [
        {
          id: 'opt-dispatch-late-shuttle',
          label: 'Escort riders to sheltered North Hub kiosk, log disruption grace transfer, and board the 20:30 NNRTA Sweep Shuttle via visual SMS alert',
          plainLabel: 'Move to the dry North Hub shelter, claim free transfer, and take the 8:30 PM backup sweep bus with text updates',
          isOptimal: true,
          outcomeScoreDelta: 12,
          fareProtectionOk: true,
          accessibilityMaintained: true,
          missedConnectionResolved: true,
          reasoning:
            'Provides dry seating, honours the zero-surcharge diversion pass, and keeps deaf commuters informed by text/screen.',
          plainReasoning:
            'Gets riders out of the rain, avoids extra fare, and uses text alerts for the 8:30 PM backup bus.',
          evidencePoints: ['Honours MVA-FareCap-Sec67.', 'Visual SMS update included.'],
          ruleSourceId: 'nandini-monsoon-sop',
        },
        {
          id: 'opt-stand-open-curb',
          label: 'Wait at the uncovered curb stop in case an unscheduled bus passes',
          plainLabel: 'Wait outside in the rain hoping a random bus passes',
          isOptimal: false,
          outcomeScoreDelta: -18,
          fareProtectionOk: false,
          accessibilityMaintained: false,
          missedConnectionResolved: false,
          reasoning:
            'Leaves vulnerable passengers standing in heavy rain with zero seating or confirmed departure.',
          plainReasoning:
            'Standing in the rain with no seat or schedule is unsafe.',
          evidencePoints: ['No shelter or seating.', 'Unconfirmed service.'],
          ruleSourceId: 'nandini-monsoon-sop',
        },
      ],
    },
    {
      id: 'branch-tram-platform-change',
      priority: 3,
      condition: { type: 'default' },
      twistTitle: 'Branch Twist: Feeder F-7 Moves to Dry Bay 3 While Tram T-2 Runs 4 Min Late',
      plainTwistTitle: 'Twist: Feeder F-7 Moved to Dry Bay 3 and Tram T-2 Is 4 Minutes Late',
      twistSituation:
        'Feeder F-7 is held for 15 minutes at North Hub, but its boarding bay shifted from Bay 1 to Bay 3. Platform audio speakers are muffled by rain.',
      plainTwistSituation:
        'Feeder F-7 is waiting for you, but moved from Bay 1 to Bay 3. Loud rain makes speakers hard to hear.',
      affectedPassengerId: 'pax-farhan',
      options: [
        {
          id: 'opt-visual-led-and-priority-seat',
          label: 'Update overhead LED bay board & SMS text for Bay 3, and confirm Priority Car 1 exit aligns with Bay 3 ramp',
          plainLabel: 'Update the big screen and send a text showing Bay 3, right by the dry ramp',
          isOptimal: true,
          outcomeScoreDelta: 15,
          fareProtectionOk: true,
          accessibilityMaintained: true,
          missedConnectionResolved: true,
          reasoning:
            'Visual LED + SMS updates ensure Farhan sees Bay 3 clearly, while direct ramp alignment keeps Meena’s walk short and dry.',
          plainReasoning:
            'Screen and text alerts help deaf riders immediately, and the dry ramp keeps walking short.',
          evidencePoints: ['Visual + text multimodal alert.', 'Walk stays under 120m.'],
          ruleSourceId: 'nandini-monsoon-sop',
        },
        {
          id: 'opt-pa-announcement-only',
          label: 'Rely only on the muffled overhead PA speaker to announce Bay 3',
          plainLabel: 'Only announce Bay 3 on the noisy loudspeaker',
          isOptimal: false,
          outcomeScoreDelta: -12,
          fareProtectionOk: true,
          accessibilityMaintained: false,
          missedConnectionResolved: false,
          reasoning:
            'Audio-only announcements exclude deaf passengers and risk a missed held connection.',
          plainReasoning:
            'Deaf riders cannot hear loudspeakers, so they could miss the held bus.',
          evidencePoints: ['Fails deaf-access visual information requirement.'],
          ruleSourceId: 'nandini-monsoon-sop',
        },
      ],
    },
  ],
  coordinationChecklist: [
    {
      id: 'chk-visual-cues',
      label: 'Confirmed visual LED board and SMS text diversion updates are active (not audio-only).',
      plainLabel: 'Checked that screen and text alerts are active, not just loudspeakers.',
      requiredForSafeHandoff: true,
      reasoning: 'Deaf and hard-of-hearing commuters miss audio-only gate announcements.',
      plainReasoning: 'Makes sure deaf riders see every gate change.',
      ruleSourceId: 'nandini-monsoon-sop',
    },
    {
      id: 'chk-sheltered-seat',
      label: 'Confirmed covered shelter, seating, and <180m walk distance for pregnant commuter.',
      plainLabel: 'Checked covered shelter, seating, and short walk under 180m.',
      requiredForSafeHandoff: true,
      reasoning: 'Prevents rain exposure and fatigue during peak monsoon diversions.',
      plainReasoning: 'Keeps walking short and dry.',
      ruleSourceId: 'nandini-monsoon-sop',
    },
    {
      id: 'chk-no-surcharge',
      label: 'Confirmed zero detour surcharge and no request for bank/UPI or Aadhaar credentials.',
      plainLabel: 'Checked zero detour fee and zero requests for Aadhaar or bank/UPI info.',
      requiredForSafeHandoff: true,
      reasoning: 'Protects riders from unlawful detour markups and sensitive data exposure.',
      plainReasoning: 'Stops extra fees and protects rider privacy.',
      ruleSourceId: 'mv-fare-cap-rule',
    },
  ],
  hints: {
    alerts: [
      {
        id: 'hint-l2-a1',
        title: 'Check evening timetable dates',
        body: 'Monsoon timetables often pull last-feeder times earlier than summer posters. Compare the verified date carefully.',
        plainBody: 'Check the date on the last-bus sticker — May 2025 is old and wrong for monsoon season.',
      },
    ],
    reroute: [
      {
        id: 'hint-l2-r1',
        title: 'Match constraints for BOTH passengers',
        body: 'Meena needs <180m dry walking and seating; Farhan needs visual LED/SMS alerts. Tram T-2 meets both.',
        plainBody: 'Pick the route with dry covered stops, short walks, AND visual screens.',
      },
    ],
    branching: [
      {
        id: 'hint-l2-b1',
        title: 'Never rely on audio-only during rain',
        body: 'When loudspeakers are muffled and a passenger is deaf, visual LED + SMS bay alerts prevent missed connections.',
        plainBody: 'Use big screens and text alerts so deaf riders see the Bay 3 change.',
      },
    ],
    debrief: [
      {
        id: 'hint-l2-d1',
        title: 'Compare mode tradeoffs',
        body: 'Review how holding Feeder F-7 prevented both a missed connection and an extra fare.',
        plainBody: 'See how holding the feeder bus saved both time and money.',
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

export default level2MonsoonBusDiversion;
