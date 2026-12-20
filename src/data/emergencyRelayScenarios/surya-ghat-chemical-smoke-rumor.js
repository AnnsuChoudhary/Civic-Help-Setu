/**
 * Synthetic Scenario 3 (Level 3): Surya Ghat Market Smoke & Viral Rumor Relay
 *
 * Compound crisis simulation: minor harmless steam/smoke clearance near a rail
 * footbridge complicated by panic misinformation and phishing/OTP scams.
 * Tests misinformation resilience, anti-panic plain language, and timing.
 */

const suryaGhatChemicalSmokeRumor = {
  id: 'surya-ghat-chemical-smoke-rumor',
  slug: 'surya-ghat-chemical-smoke-rumor',
  level: 3,
  levelLabel: 'Level 3 · Misinformation Resilience & Compound Relay',
  synthetic: true,
  title: 'Surya Ghat Market Steam Incident & Rumor Relay',
  plainTitle: 'Stopping Panic & Fake Alerts: Surya Ghat Market (Fake Place)',
  summary:
    'Manage a fictional market precinct drill where harmless boiler steam triggers viral "toxic cloud" forwards and fake compensation OTP scams. Prevent stampede across a narrow rail footbridge through verified, calm, multilingual messaging.',
  plainSummary:
    'Practise stopping a fake panic message and OTP scam at a busy market so shoppers stay calm and safe.',
  fictionalCommunity: 'Surya Ghat Market Precinct (Fictional Simulation Hub)',
  jurisdiction: 'Synthetic District Emergency Desk · Reference: Crisis Rumor Control & Crowd Safety Protocol',
  sourceVersion: 'v2026.3-sim',
  effectiveDate: '2026-08-05',
  lastVerifiedOn: '2026-11-22',
  simulationNotice:
    'SIMULATION ONLY: Fictional crowd-safety and rumor-control drill. No real alerts or police advisories are issued.',
  audienceProfiles: [
    {
      id: 'commuter-crowd',
      label: 'Evening shoppers & commuters near Narrow Rail Footbridge',
      plainLabel: 'Shoppers and commuters near the narrow railway footbridge',
      languageNeeds: ['en', 'hi', 'bn'],
      accessibilityNeeds: ['directional_shelter_arrows', 'calm_plain_language'],
      connectivity: 'High social-forward exposure; prone to crowd bottlenecks if panicked',
      populationSharePct: 36,
    },
    {
      id: 'blind-low-vision',
      label: 'Blind, low-vision, and deaf commuters at Market Platform',
      plainLabel: 'Blind, low-vision, and deaf travellers at the market platform',
      languageNeeds: ['en', 'hi', 'pictograms'],
      accessibilityNeeds: ['slow_clear_audio', 'high_contrast_pictogram'],
      connectivity: 'Needs matching calm audio AND clear visual boards so neither group panics',
      populationSharePct: 16,
    },
    {
      id: 'small-shopkeepers',
      label: 'Small stall vendors targeted by fake "compensation OTP" scam links',
      plainLabel: 'Small shopkeepers targeted by fake compensation OTP messages',
      languageNeeds: ['hi', 'bn'],
      accessibilityNeeds: ['short_sms_160', 'scam_warning'],
      connectivity: 'Feature phones and WhatsApp; vulnerable to phishing claims',
      populationSharePct: 28,
    },
    {
      id: 'school-escorts',
      label: 'Parents & school-van drivers picking up evening tuition students',
      plainLabel: 'Parents and van drivers picking up students nearby',
      languageNeeds: ['en', 'hi'],
      accessibilityNeeds: ['door_to_door_volunteer', 'verified_route_sign'],
      connectivity: 'Needs clear alternate pickup road (East Plaza) away from footbridge',
      populationSharePct: 20,
    },
  ],
  ruleSources: [
    {
      id: 'district-crowd-calm-2026',
      title: 'District Crisis Rumor Control & Anti-Stampede Messaging Standard (2026)',
      plainTitle: '2026 Calm Crowd & Rumor Control Guide',
      jurisdiction: 'Surya Ghat Fictional District Desk',
      sourceVersion: 'DCRC-2026.4',
      effectiveDate: '2026-07-01',
      lastVerifiedOn: '2026-11-22',
      verified: true,
      summary:
        'Requires verified confirmation from Fire/Safety Desk before evacuation calls, bans panic adjectives, directs crowds away from narrow footbridges to wide East Plaza, and explicitly debunks scam links.',
      plainSummary:
        'Check facts with the Fire Desk first, avoid scary words, guide people to wide open East Plaza (not narrow bridges), and warn against fake OTP links.',
    },
    {
      id: 'rail-footbridge-stale-2022',
      title: '2022 Market Assembly Plan Using West Rail Footbridge (Stale / Unsafe)',
      plainTitle: 'Old 2022 route sending people over a narrow bridge (outdated)',
      jurisdiction: 'Surya Ghat Fictional Municipal Archive',
      sourceVersion: 'SGM-2022.1',
      effectiveDate: '2022-09-12',
      lastVerifiedOn: '2023-10-01',
      verified: true,
      staleNote: 'Last verified Oct 2023 (>180 days old): West Rail Footbridge is under repair and too narrow for crowd surges.',
      summary:
        'Legacy 2022 plan routed crowds onto West Rail Footbridge. Superseded in 2026 by wide ground-level East Plaza.',
      plainSummary:
        'This old 2022 plan sends crowds onto a narrow bridge under repair. Do not use it.',
    },
    {
      id: 'scam-toxic-otp-forward',
      title: 'Unverified Viral "Toxic Leak & ₹2,000 Relief OTP" Forward',
      plainTitle: 'Fake viral message about toxic gas and a Rs 2,000 OTP claim',
      jurisdiction: 'Unverified Social Media Forward',
      sourceVersion: 'UNVERIFIED-SCAM',
      effectiveDate: '2026-10-12',
      lastVerifiedOn: '2026-10-12',
      verified: false,
      staleNote: 'Unverified rumor & credential-phishing attempt: Fire Desk confirmed harmless boiler steam, and officials never collect bank/OTP details.',
      summary:
        'Falsely screams "DEADLY GAS LEAK — RUN ACROSS RAIL BRIDGE NOW" and attaches a link asking vendors for bank account & OTP for ₹2,000 relief.',
      plainSummary:
        'A dangerous fake message causing panic and trying to steal OTP and bank details.',
    },
  ],
  triageItems: [
    {
      id: 'triage-fire-desk-clear',
      channelHint: 'Verified Safety Desk Feed',
      senderLabel: 'Synthetic Fire & Safety Desk',
      messageText:
        'Inspection complete: White plume near Dye Mill was harmless boiler steam. Air normal. Keep West Footbridge clear; use wide East Plaza exit calmly.',
      plainText:
        'Fire Desk checked: the smoke was harmless steam. Air is safe. Walk calmly out via East Plaza, not the narrow bridge.',
      expectedClassification: 'verified_official',
      ruleSourceId: 'district-crowd-calm-2026',
      explanation:
        'Verified 2026 Safety Desk update giving calm facts, safe open route (East Plaza), and avoiding bridge crowding.',
      plainExplanation:
        'Verified Fire Desk message with calm, true directions.',
    },
    {
      id: 'triage-toxic-otp-scam',
      channelHint: 'Viral Video Caption',
      senderLabel: 'Unverified Social Account',
      messageText:
        'TOXIC GAS EXPLOSION! Run over West Footbridge now! Submit Aadhaar, bank account & OTP on relief-claim link for ₹2,000.',
      plainText:
        'Fake panic post telling people to run across a narrow bridge and share Aadhaar, bank details, and OTP for Rs 2,000.',
      expectedClassification: 'unverified_rumor',
      ruleSourceId: 'scam-toxic-otp-forward',
      explanation:
        'Dangerous misinformation + phishing scam: triggers bridge stampede risk and steals identity/bank/OTP data.',
      plainExplanation:
        'Fake panic post trying to steal bank and OTP details.',
    },
    {
      id: 'triage-2022-bridge-map',
      channelHint: 'Old Stall Poster',
      senderLabel: '2022 Market Leaflet',
      messageText:
        'In market smoke alerts, funnel pedestrians across West Rail Footbridge (2022 Map, checked Oct 2023).',
      plainText:
        'Old 2022 leaflet telling everyone to cross the narrow West Rail Footbridge.',
      expectedClassification: 'stale_bulletin',
      ruleSourceId: 'rail-footbridge-stale-2022',
      explanation:
        'Stale bulletin (>180 days old) superseded by East Plaza crowd-safety protocol.',
      plainExplanation:
        'Old 2022 map—using that narrow bridge is unsafe.',
    },
  ],
  channelPlanConfig: {
    requiredChannels: ['sms', 'audio', 'signage', 'community_network'],
    channels: {
      sms: {
        label: 'SMS Text Relay (Anti-Panic & Anti-Scam)',
        plainLabel: 'Short SMS warning against panic and OTP scams',
        description: 'Reaches stall vendors and commuters directly on basic and smart phones.',
        plainDescription: 'Sends calm facts and scam warnings directly to phones.',
        ruleSourceId: 'district-crowd-calm-2026',
        recommendedLanguages: [
          {
            id: 'en-hi-bn-calm',
            label: 'English + Hindi + Bengali (calm factual <=160-char SMS)',
            plainLabel: 'Calm short SMS in English, Hindi, and Bengali',
            reachBonus: 14,
            clarityBonus: 12,
            samplePreview:
              '[SIMULATION] SURYA GHAT SAFE: Harmless boiler steam only, no gas leak. Walk calmly via East Plaza. Ignore fake ₹2000 OTP links.',
          },
          {
            id: 'all-caps-urgent',
            label: 'ALL-CAPS English "EVACUATE IMMEDIATELY" without saying air is safe',
            plainLabel: 'All-caps English message telling everyone to run immediately',
            reachBonus: -8,
            clarityBonus: -14,
            samplePreview:
              '[SIMULATION] EMERGENCY EVACUATE MARKET AREA NOW! AVOID SMOKE ZONE!',
          },
        ],
        accessibilityOptions: [
          {
            id: 'sms-debunk-and-route',
            label: 'State "Air safe (steam only)" + "East Plaza exit" + "Never share OTP/bank" in plain words',
            plainLabel: 'Say air is safe, name East Plaza, and warn never to share OTP or bank info',
            helpsAudienceIds: ['small-shopkeepers', 'commuter-crowd'],
            reachDelta: 8,
            clarityDelta: 12,
            isRecommended: true,
            explanation: 'Directly neutralizes both the stampede trigger and the financial OTP phishing link.',
            plainExplanation: 'Stops both panic and fake OTP scams in one short message.',
          },
          {
            id: 'sms-no-scam-warning',
            label: 'Omit warning about fake ₹2,000 OTP links',
            plainLabel: 'Leave out the warning about fake OTP links',
            helpsAudienceIds: [],
            reachDelta: -4,
            clarityDelta: -8,
            isRecommended: false,
            explanation: 'Vendors who already saw the viral link remain vulnerable to credential theft.',
            plainExplanation: 'Shopkeepers may still fall for the fake OTP link.',
          },
        ],
      },
      audio: {
        label: 'Market Platform & Street Audio',
        plainLabel: 'Calm platform and street voice announcements',
        description: 'Replaces alarmist whispers with steady, reassuring spoken updates.',
        plainDescription: 'Calm voice updates so blind travellers and shoppers do not panic.',
        ruleSourceId: 'district-crowd-calm-2026',
        recommendedLanguages: [
          {
            id: 'calm-hi-bn-pa',
            label: 'Calm Hindi + Bengali spoken announcements (no siren tone)',
            plainLabel: 'Calm Hindi and Bengali voice updates with no scary siren',
            reachBonus: 12,
            clarityBonus: 12,
            samplePreview:
              '[SIMULATION AUDIO] Please walk calmly. Fire Desk confirmed harmless steam only. East Plaza is open; avoid West Footbridge.',
          },
          {
            id: 'loud-siren-blast',
            label: 'Loud emergency siren followed by "clear market"',
            plainLabel: 'Loud siren followed by "clear the market"',
            reachBonus: -10,
            clarityBonus: -14,
            samplePreview:
              '[SIMULATION AUDIO] *SIREN* Clear Surya Ghat Market immediately.',
          },
        ],
        accessibilityOptions: [
          {
            id: 'audio-no-siren-east-plaza',
            label: 'Use steady voice without siren; guide blind & low-vision travellers to East Plaza',
            plainLabel: 'Use a steady voice with no siren and guide blind travellers to East Plaza',
            helpsAudienceIds: ['blind-low-vision', 'commuter-crowd'],
            reachDelta: 10,
            clarityDelta: 12,
            isRecommended: true,
            explanation: 'Prevents crowd surge while giving clear orientation cues for blind/low-vision commuters.',
            plainExplanation: 'Steady voice updates keep crowds calm and guide blind commuters safely.',
          },
          {
            id: 'audio-scary-wording',
            label: 'Use urgent siren tones to grab attention quickly',
            plainLabel: 'Use loud siren blasts first',
            helpsAudienceIds: [],
            reachDelta: -10,
            clarityDelta: -12,
            isRecommended: false,
            explanation: 'Sirens validate the fake "toxic explosion" rumor and increase footbridge crush risk.',
            plainExplanation: 'Sirens make people believe the fake explosion rumor and rush the bridge.',
          },
        ],
      },
      signage: {
        label: 'East Plaza Directional Signage & Scam Warning Boards',
        plainLabel: 'Clear exit signs and anti-scam boards',
        description: 'Redirects foot traffic away from the narrow bridge and flags the fake OTP post.',
        plainDescription: 'Big signs showing the safe East Plaza walk and warning against fake OTP links.',
        ruleSourceId: 'district-crowd-calm-2026',
        recommendedLanguages: [
          {
            id: 'tri-lingual-calm-boards',
            label: 'English + Hindi + Bengali boards with calm check-mark & East Plaza arrows',
            plainLabel: 'Signs in English, Hindi, and Bengali with green safe checkmarks and arrows',
            reachBonus: 12,
            clarityBonus: 12,
            samplePreview:
              '[SIMULATION SIGN] AIR SAFE (Steam Only) | Walk Calmly -> EAST PLAZA | Footbridge Closed | NO RELIEF OTP LINKS',
          },
          {
            id: 'red-danger-tape-only',
            label: 'Red "DANGER KEEP OUT" tape with no explanation or alternate exit',
            plainLabel: 'Red danger tape with no words or exit arrow',
            reachBonus: -8,
            clarityBonus: -12,
            samplePreview:
              '[SIMULATION SIGN] DANGER — DO NOT ENTER',
          },
        ],
        accessibilityOptions: [
          {
            id: 'sign-deaf-visual-safe-badge',
            label: 'High-contrast "AIR SAFE" green icon + "NO OTP/BANK" symbol + arrow to East Plaza',
            plainLabel: 'Green safe icon, "No OTP" badge, and clear arrow to East Plaza',
            helpsAudienceIds: ['blind-low-vision', 'commuter-crowd', 'school-escorts'],
            reachDelta: 10,
            clarityDelta: 12,
            isRecommended: true,
            explanation: 'Ensures deaf commuters see the exact same calm reassurance and safe exit as audio listeners.',
            plainExplanation: 'Deaf commuters see the calm safety message and safe exit right away.',
          },
          {
            id: 'sign-small-text',
            label: 'Post small printed circular at one market gate only',
            plainLabel: 'Put one small sheet at a single gate',
            helpsAudienceIds: [],
            reachDelta: -8,
            clarityDelta: -8,
            isRecommended: false,
            explanation: 'Invisible to crowds moving toward the rail footbridge.',
            plainExplanation: 'People near the bridge will never see a small sheet at one gate.',
          },
        ],
      },
      community_network: {
        label: 'Market Association, Van-Drivers & Volunteer Stewards',
        plainLabel: 'Market leaders, van drivers, and safety volunteers',
        description: 'Stewards stationed at the footbridge mouth, school-van stand, and vendor lanes.',
        plainDescription: 'Volunteers standing by the narrow bridge and school-van stand to guide people calmly.',
        ruleSourceId: 'district-crowd-calm-2026',
        recommendedLanguages: [
          {
            id: 'steward-bridge-diversion',
            label: 'Place stewards at Footbridge & Van Stand with Hindi/Bengali rumor-rebuttal scripts',
            plainLabel: 'Put volunteers at the bridge and van stand with clear Hindi and Bengali facts',
            reachBonus: 14,
            clarityBonus: 10,
            samplePreview:
              '[SIMULATION STEWARD] Please use East Plaza—steam only, no gas leak, and ignore any ₹2000 OTP forward.',
          },
          {
            id: 'unverified-market-mic',
            label: 'Let unverified social influencers broadcast live rumors from the market lane',
            plainLabel: 'Let unverified social posts speak for the market',
            reachBonus: -10,
            clarityBonus: -12,
            samplePreview:
              '[SIMULATION] Live unverified stream warning shoppers to run.',
          },
        ],
        accessibilityOptions: [
          {
            id: 'community-escort-van-coordination',
            label: 'Volunteers guide blind/elderly shoppers + update school-van drivers on East Plaza pickup',
            plainLabel: 'Volunteers help blind and older shoppers and tell van drivers to meet at East Plaza',
            helpsAudienceIds: ['blind-low-vision', 'school-escorts', 'small-shopkeepers'],
            reachDelta: 12,
            clarityDelta: 10,
            isRecommended: true,
            explanation: 'Prevents parents and drivers from converging on the closed West Footbridge.',
            plainExplanation: 'Helps parents, van drivers, and disabled shoppers meet calmly at East Plaza.',
          },
          {
            id: 'community-uncoordinated',
            label: 'Leave stewards at the central office without stationing them near the footbridge',
            plainLabel: 'Keep helpers inside the office instead of near the bridge',
            helpsAudienceIds: [],
            reachDelta: -8,
            clarityDelta: -6,
            isRecommended: false,
            explanation: 'Leaves the bottleneck point unguided while rumors spread.',
            plainExplanation: 'Without helpers at the bridge, crowds may push onto it.',
          },
        ],
      },
    },
    timingWindows: [
      {
        id: 'verify_2min_then_calm_relay',
        label: 'Confirm Fire Desk reading (2 min), then release calm 4-channel reassurance + East Plaza route',
        plainLabel: 'Confirm Fire Desk check first, then send calm updates on all 4 channels',
        timingDelta: 20,
        clarityDelta: 10,
        misinformationDelta: 18,
        isRecommended: true,
        ruleSourceId: 'district-crowd-calm-2026',
        explanation:
          'Fast verification stops the viral panic before crowds reach the footbridge and shuts down the OTP scam.',
        plainExplanation:
          'Quick fact-checking stops panic before crowds reach the bridge.',
      },
      {
        id: 'hasty_unverified_evac',
        label: 'Echo "evacuate across bridge" immediately before checking Fire Desk reading',
        plainLabel: 'Repeat the evacuation call right away before checking facts',
        timingDelta: 2,
        clarityDelta: -14,
        misinformationDelta: -20,
        isRecommended: false,
        ruleSourceId: 'scam-toxic-otp-forward',
        explanation:
          'Amplifies the false toxic-gas rumor and risks a dangerous bottleneck on the narrow footbridge.',
        plainExplanation:
          'Repeating unchecked panic causes dangerous crowding on the narrow bridge.',
      },
      {
        id: 'late_after_30min',
        label: 'Wait 30 minutes before issuing any public clarification',
        plainLabel: 'Wait 30 minutes before sharing the Fire Desk check',
        timingDelta: -18,
        clarityDelta: -6,
        misinformationDelta: -16,
        isRecommended: false,
        ruleSourceId: 'district-crowd-calm-2026',
        explanation:
          'Gives the ₹2,000 OTP scam and bridge panic half an hour to spread unchallenged.',
        plainExplanation:
          'Waiting 30 minutes lets fake rumors and OTP scams spread widely.',
      },
    ],
  },
  branchRules: [
    {
      id: 'branch-bridge-bottleneck',
      priority: 1,
      condition: { type: 'triage_mistakes_gte', count: 1 },
      title: 'Field Twist: Crowd Bottleneck & Phishing Link Spread',
      plainTitle: 'Twist: Crowds are crowding the bridge and clicking the fake OTP link',
      situation:
        'Because an unverified panic post or the stale 2022 footbridge map slipped through triage, shoppers are crowding the West Rail Footbridge stairs and vendors are asking about the ₹2,000 OTP link.',
      plainSituation:
        'People heard the fake gas post or old 2022 bridge map and are crowding the narrow bridge.',
      ruleSourceId: 'district-crowd-calm-2026',
      options: [
        {
          id: 'calm-all-channel-deescalation',
          label: 'Broadcast calm Fire Desk clearance ("Harmless steam, East Plaza open, ₹2000 link is a SCAM") with stewards at bridge stairs',
          plainLabel: 'Share calm Fire Desk facts, redirect to East Plaza, and warn that the Rs 2,000 link is a scam',
          reachDelta: 10,
          clarityDelta: 14,
          timingDelta: 6,
          misinformationDelta: 20,
          outcomeLabel: 'Crowd de-escalated & scam blocked',
          explanation:
            'Combines authoritative calm verification, physical steward redirection, and clear anti-scam guidance.',
          plainExplanation:
            'Calm facts plus helpers at the stairs safely guide people away from the bridge.',
          ruleSourceId: 'district-crowd-calm-2026',
        },
        {
          id: 'blow-whistles-close-gates',
          label: 'Lock market gates and blow whistles without explaining what happened',
          plainLabel: 'Lock the gates and blow whistles with no explanation',
          reachDelta: -12,
          clarityDelta: -14,
          timingDelta: -10,
          misinformationDelta: -12,
          outcomeLabel: 'Panic escalates without clear explanation',
          explanation:
            'Unexplained gate closures and whistles intensify crowd fear.',
          plainExplanation:
            'Locking gates without explaining makes people much more afraid.',
          ruleSourceId: 'district-crowd-calm-2026',
        },
      ],
    },
    {
      id: 'branch-missing-channel-market',
      priority: 2,
      condition: { type: 'min_channels_below', count: 4 },
      title: 'Field Twist: Sensory & Vendor Reach Gap',
      plainTitle: 'Twist: Deaf shoppers or small vendors missed the clarification',
      situation:
        'Skipping one of the 4 relay channels left either deaf commuters without visual reassurance or stall vendors unaware of the OTP scam warning.',
      plainSituation:
        'Not all 4 channels were used, so some deaf commuters or shopkeepers missed the truth.',
      ruleSourceId: 'district-crowd-calm-2026',
      options: [
        {
          id: 'fill-missing-relay-channels',
          label: 'Activate missing visual boards / vendor steward brief immediately',
          plainLabel: 'Put up missing signs and send volunteers to warn shopkeepers',
          reachDelta: 14,
          clarityDelta: 10,
          timingDelta: 4,
          misinformationDelta: 12,
          outcomeLabel: 'Full inclusive coverage restored',
          explanation:
            'Ensuring visual, audio, SMS, and human channels match closes rumor pockets.',
          plainExplanation:
            'Using all 4 channels stops pockets of false rumors.',
          ruleSourceId: 'district-crowd-calm-2026',
        },
        {
          id: 'assume-word-of-mouth',
          label: 'Assume people will figure it out from nearby shoppers',
          plainLabel: 'Wait for people to hear from bystanders',
          reachDelta: -10,
          clarityDelta: -8,
          timingDelta: -4,
          misinformationDelta: -10,
          outcomeLabel: 'Rumor persists in missed lanes',
          explanation:
            'Informal word of mouth frequently mutates safety updates back into panic.',
          plainExplanation:
            'Gossip often changes facts back into scary rumors.',
          ruleSourceId: 'district-crowd-calm-2026',
        },
      ],
    },
    {
      id: 'branch-market-all-clear',
      priority: 99,
      condition: { type: 'default' },
      title: 'Field Check: Final All-Clear & Scam Follow-Up',
      plainTitle: 'Field Check: Sharing the final all-clear safely',
      situation:
        'Your calm 4-channel relay prevented footbridge crowding. Before closing the simulation, a school-van driver asks if parents should still avoid West Footbridge for the next hour.',
      plainSituation:
        'Everything stayed calm. Now a school-van driver asks where parents should meet for the next hour.',
      ruleSourceId: 'district-crowd-calm-2026',
      options: [
        {
          id: 'post-all-clear-with-timestamp',
          label: 'Publish a timestamped All-Clear confirming East Plaza pickup for 1 hour and repeating "No OTP relief links exist"',
          plainLabel: 'Send a clear timed update saying East Plaza is open for 1 hour and no OTP links are real',
          reachDelta: 10,
          clarityDelta: 10,
          timingDelta: 8,
          misinformationDelta: 12,
          outcomeLabel: 'Clean closure with lasting misinformation resilience',
          explanation:
            'Timestamped all-clear notes prevent outdated screenshots from causing confusion later.',
          plainExplanation:
            'Adding the time keeps old screenshots from confusing people later.',
          ruleSourceId: 'district-crowd-calm-2026',
        },
        {
          id: 'close-without-timestamp',
          label: 'Close desk quietly with no timestamped all-clear',
          plainLabel: 'Stop sending updates without an all-clear message',
          reachDelta: -4,
          clarityDelta: -6,
          timingDelta: -6,
          misinformationDelta: -6,
          outcomeLabel: 'Lingering uncertainty for late arrivals',
          explanation:
            'Late commuters may act on older screenshots if no timestamped all-clear is issued.',
          plainExplanation:
            'People arriving later will not know if the market is safe again.',
          ruleSourceId: 'district-crowd-calm-2026',
        },
      ],
    },
  ],
  safetyChecklist: [
    {
      id: 'chk-no-scam-fields',
      label: 'Confirmed the alert warns against fake OTP/bank/Aadhaar relief links and requests zero credentials.',
      plainLabel: 'Checked that the alert warns against fake OTP links and asks for no personal data.',
      required: true,
      ruleSourceId: 'district-crowd-calm-2026',
      explanation: 'Protects vendors and commuters from phishing during confusion.',
    },
    {
      id: 'chk-calm-nonpanic',
      label: 'Confirmed language is calm, factual, and avoids panic triggers or narrow-bridge routing.',
      plainLabel: 'Checked that words are calm and direct people away from the narrow bridge.',
      required: true,
      ruleSourceId: 'district-crowd-calm-2026',
      explanation: 'Reduces stampede risk and improves accessibility.',
    },
  ],
  hints: {
    triage: [
      {
        id: 'hint-s-t1',
        title: 'Spot scam links & unsafe legacy maps',
        body: 'Any alert asking for Aadhaar, bank details, or an OTP is a scam. Also verify the year on the West Footbridge notice—it was last checked in 2023.',
        plainBody: 'Any message asking for Aadhaar, bank details, or OTP is fake. Check the 2022 bridge map date too.',
        ruleSourceId: 'scam-toxic-otp-forward',
      },
    ],
    channels: [
      {
        id: 'hint-s-c1',
        title: 'Avoid sirens when de-escalating panic',
        body: 'Choose calm spoken audio without sirens, green/high-contrast East Plaza boards, concise multilingual SMS debunking the ₹2,000 scam, and stewards at the footbridge.',
        plainBody: 'Use calm voice updates (no siren), clear East Plaza signs, short SMS scam warnings, and helpers by the bridge.',
        ruleSourceId: 'district-crowd-calm-2026',
      },
    ],
    branching: [
      {
        id: 'hint-s-b1',
        title: 'Explain clearly instead of locking down silently',
        body: 'When crowds are anxious, transparent Fire Desk facts and visible stewards calm people far better than unexplained whistles or locked gates.',
        plainBody: 'Calm facts and helpful volunteers work much better than locking gates.',
        ruleSourceId: 'district-crowd-calm-2026',
      },
    ],
    debrief: [
      {
        id: 'hint-s-d1',
        title: 'Review misinformation resilience & parity',
        body: 'Look at how timing, channel parity, and scam warnings worked together. Practice scores are educational feedback only.',
        plainBody: 'See how calm words and clear signs stopped rumors. Scores are for practice only.',
        ruleSourceId: 'district-crowd-calm-2026',
      },
    ],
  },
};

export default suryaGhatChemicalSmokeRumor;
