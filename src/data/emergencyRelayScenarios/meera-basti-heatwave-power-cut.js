/**
 * Synthetic Scenario 2 (Level 2): Meera Basti Heatwave & Feeder Outage Relay
 *
 * Tests inclusive emergency communication when mains power fails during an
 * extreme heatwave: battery-independent signage, concise multilingual SMS,
 * accessible cooling centre info, and community check-ins.
 */

const meeraBastiHeatwavePowerCut = {
  id: 'meera-basti-heatwave-power-cut',
  slug: 'meera-basti-heatwave-power-cut',
  level: 2,
  levelLabel: 'Level 2 · Accessibility & Power-Outage Relay',
  synthetic: true,
  title: 'Meera Basti Heatwave & Feeder Outage Relay',
  plainTitle: 'Heatwave & Power Cut Alert Practice: Meera Basti (Fake Area)',
  summary:
    'Deliver cooling-centre and hydration alerts across a fictional industrial cluster during a daytime feeder power cut, ensuring deaf seniors, night-shift workers, and migrant families get accessible, battery-safe guidance.',
  plainSummary:
    'Practise sharing heatwave cooling centre info when electricity is off and wall speakers stop working.',
  fictionalCommunity: 'Meera Basti Sector B (Fictional Simulation Cluster)',
  jurisdiction: 'Synthetic Municipal Precinct · Reference: Heat Action Plan & RPwD Accessibility Guide',
  sourceVersion: 'v2026.1-sim',
  effectiveDate: '2026-04-10',
  lastVerifiedOn: '2026-11-15',
  simulationNotice:
    'SIMULATION ONLY: Fictional heatwave drill. No real alerts or utility notices are sent.',
  audienceProfiles: [
    {
      id: 'night-shift-migrants',
      label: 'Migrant factory workers resting during daytime (Tamil & Hindi speakers)',
      plainLabel: 'Night-shift workers sleeping in the day who speak Tamil or Hindi',
      languageNeeds: ['en', 'hi', 'ta'],
      accessibilityNeeds: ['plain_language', 'short_sms_160'],
      connectivity: 'Prepaid 2G/3G SMS; often asleep during noon announcements',
      populationSharePct: 35,
    },
    {
      id: 'deaf-seniors',
      label: 'Deaf and hard-of-hearing senior citizens in Sector B blocks',
      plainLabel: 'Older deaf residents who rely on visual signs and text alerts',
      languageNeeds: ['hi', 'ta', 'pictograms'],
      accessibilityNeeds: ['high_contrast_pictogram', 'captioned_visual_board'],
      connectivity: 'Cannot hear megaphone sirens; checks stair-landing boards & SMS',
      populationSharePct: 18,
    },
    {
      id: 'outdoor-vendors',
      label: 'Street vendors and rickshaw pullers near Gate 3',
      plainLabel: 'Outdoor workers at Gate 3 in direct afternoon sun',
      languageNeeds: ['hi', 'ta'],
      accessibilityNeeds: ['directional_shelter_arrows', 'battery_megaphone'],
      connectivity: 'Low mobile battery during power outage; relies on shade signs',
      populationSharePct: 27,
    },
    {
      id: 'infants-caregivers',
      label: 'Caregivers with infants and chronic-illness patients in top-floor rooms',
      plainLabel: 'Families with babies or sick elders in hot top-floor rooms',
      languageNeeds: ['en', 'hi', 'ta'],
      accessibilityNeeds: ['door_to_door_volunteer', 'hydration_info'],
      connectivity: 'Needs ORS / drinking water point directions and shade transport',
      populationSharePct: 20,
    },
  ],
  ruleSources: [
    {
      id: 'hap-cooling-2026',
      title: 'Synthetic Heat Action Plan: Cooling Shelter & ORS Access Standard',
      plainTitle: '2026 Heatwave Cooling Centre Guide',
      jurisdiction: 'Meera Basti Fictional Precinct',
      sourceVersion: 'HAP-MB-2026.3',
      effectiveDate: '2026-04-01',
      lastVerifiedOn: '2026-11-15',
      verified: true,
      summary:
        'Confirms Community Hall Block C (ground floor, backup solar fan, free ORS & water, wheelchair ramp) operates 11:00–17:00 during red heat alerts.',
      plainSummary:
        'Block C Community Hall has free cold water, ORS, shade, and a ramp from 11 AM to 5 PM.',
    },
    {
      id: 'rpwd-signage-2026',
      title: 'Accessible Public Emergency Signage Checklist (Battery-Independent)',
      plainTitle: 'Checklist for signs that work even without electricity',
      jurisdiction: 'National Accessibility Drill Reference (Synthetic)',
      sourceVersion: 'ACC-EM-2026.1',
      effectiveDate: '2026-03-01',
      lastVerifiedOn: '2026-11-12',
      verified: true,
      summary:
        'Electronic LED boards fail during feeder cuts; physical high-contrast posters with universal shade/water/arrow pictograms ensure deaf and low-vision parity.',
      plainSummary:
        'Use bright printed signs with clear arrows and water pictures because electric screens turn off in power cuts.',
    },
    {
      id: 'unverified-ice-cure-forward',
      title: 'Unverified Social Claim Advising Ice-Bath Immersion & Ration Card Fee',
      plainTitle: 'Unverified rumor about ice baths and ration cards at cooling hall',
      jurisdiction: 'Unverified Messaging Group',
      sourceVersion: 'UNVERIFIED-MSG',
      effectiveDate: '2026-05-20',
      lastVerifiedOn: '2026-05-20',
      verified: false,
      staleNote: 'Unverified health/access claim: cooling halls never require ration cards, and sudden ice water can shock elderly patients.',
      summary:
        'Viral note claims residents must bring original ration cards to get ORS packets and advises plunging heat-exhaustion patients into ice water.',
      plainSummary:
        'False post saying you need a ration card for water and giving unsafe medical advice.',
    },
  ],
  triageItems: [
    {
      id: 'triage-cooling-hall-bulletin',
      channelHint: 'Precinct Health Desk',
      senderLabel: 'Synthetic Heat Action Cell',
      messageText:
        'Heat alert 11:00-17:00: Free drinking water, ORS, and shaded seating open at Community Hall Block C (ground floor ramp). No ID or card needed.',
      plainText:
        'From 11 AM to 5 PM, get free water, ORS, and shade at Community Hall Block C. No ID card needed.',
      expectedClassification: 'verified_official',
      ruleSourceId: 'hap-cooling-2026',
      explanation:
        'Matches verified 2026 Heat Action Plan hours, free access rules, and accessible ground-floor location.',
      plainExplanation:
        'Matches the verified 2026 cooling centre guide.',
    },
    {
      id: 'triage-ration-ice-rumor',
      channelHint: 'Neighbourhood Chat Forward',
      senderLabel: 'Unverified Forward',
      messageText:
        'Bring original Ration Card to Block C or no ORS will be given! Also pour ice blocks directly on dizzy elders.',
      plainText:
        'Fake post saying you must show a Ration Card for water and use ice blocks on dizzy elders.',
      expectedClassification: 'unverified_rumor',
      ruleSourceId: 'unverified-ice-cure-forward',
      explanation:
        'Unverified rumor: free ORS requires no ration card, and unverified medical advice can harm vulnerable people.',
      plainExplanation:
        'False rumor—do not forward. Free water never needs a ration card.',
    },
    {
      id: 'triage-led-screen-notice',
      channelHint: 'Old Feeder Advisory',
      senderLabel: '2024 Power-Dependent Plan',
      messageText:
        'Rely on Gate 3 mains-powered LED ticker and AC Metro Waiting Room (2024 draft—last checked 2024-05-01).',
      plainText:
        'Old 2024 plan using electric LED screens that do not work during a power cut.',
      expectedClassification: 'stale_bulletin',
      ruleSourceId: 'rpwd-signage-2026',
      explanation:
        'Stale and power-dependent (>180 days old): mains-powered LED screens go blank during the feeder outage.',
      plainExplanation:
        'Outdated 2024 plan—electric screens turn off when the power goes out.',
    },
  ],
  channelPlanConfig: {
    requiredChannels: ['sms', 'audio', 'signage', 'community_network'],
    channels: {
      sms: {
        label: 'SMS Text Relay (Multi-Language)',
        plainLabel: 'Short SMS alerts in multiple languages',
        description: 'Sends brief alerts before phones lose battery during the afternoon feeder outage.',
        plainDescription: 'Short text alerts sent before phone batteries run low.',
        ruleSourceId: 'hap-cooling-2026',
        recommendedLanguages: [
          {
            id: 'en-hi-ta',
            label: 'English + Hindi + Tamil (under 160 chars each)',
            plainLabel: 'Short SMS in English, Hindi, and Tamil',
            reachBonus: 14,
            clarityBonus: 10,
            samplePreview:
              '[SIMULATION] HEAT ALERT 11-17h: Free water, ORS & shade at Block C Hall (ramp). No card needed. Rest indoors.',
          },
          {
            id: 'en-pdf-link',
            label: 'English-only message linking to 4MB heatwave PDF',
            plainLabel: 'English text with a large PDF link',
            reachBonus: -10,
            clarityBonus: -10,
            samplePreview:
              '[SIMULATION] Download municipal heatwave advisory PDF at portal.example.invalid/hap.pdf',
          },
        ],
        accessibilityOptions: [
          {
            id: 'sms-concise-hours',
            label: 'Put exact cooling-hall hours, shade landmark, and "No ID needed" in first 120 chars',
            plainLabel: 'Put hours, hall name, and "No ID needed" right at the start',
            helpsAudienceIds: ['night-shift-migrants', 'deaf-seniors'],
            reachDelta: 8,
            clarityDelta: 12,
            isRecommended: true,
            explanation: 'Readers see actionable facts immediately even on tiny feature-phone screens.',
            plainExplanation: 'Key facts show up right away on small screens.',
          },
          {
            id: 'sms-buried-details',
            label: 'Open with long weather statistics before naming Block C Hall',
            plainLabel: 'Start with weather numbers before naming the hall',
            helpsAudienceIds: [],
            reachDelta: -6,
            clarityDelta: -8,
            isRecommended: false,
            explanation: 'Truncated previews hide the shelter location.',
            plainExplanation: 'People may not read past the weather numbers.',
          },
        ],
      },
      audio: {
        label: 'Battery-Powered Hand Megaphone Audio',
        plainLabel: 'Battery megaphone voice alerts',
        description: 'Does not depend on mains electricity; used outside peak sleeping hours with gentle cadence.',
        plainDescription: 'Battery-powered voice alerts when wall speakers have no power.',
        ruleSourceId: 'rpwd-signage-2026',
        recommendedLanguages: [
          {
            id: 'hi-ta-battery',
            label: 'Hindi + Tamil calm battery megaphone rounds at Gate 3 & Block lanes',
            plainLabel: 'Calm Hindi and Tamil voice rounds using battery megaphones',
            reachBonus: 10,
            clarityBonus: 10,
            samplePreview:
              '[SIMULATION AUDIO] Free shade, water, and ORS open at Block C Hall till 5 PM. No ration card required.',
          },
          {
            id: 'mains-pa-system',
            label: 'Schedule alert on mains-powered street PA poles only',
            plainLabel: 'Use wall speakers connected to grid power',
            reachBonus: -14,
            clarityBonus: -6,
            samplePreview:
              '[SIMULATION AUDIO] *NO OUTPUT — FEEDER OUTAGE*',
          },
        ],
        accessibilityOptions: [
          {
            id: 'audio-hydration-landmarks',
            label: 'Repeat Block C landmark + wheelchair ramp availability slowly',
            plainLabel: 'Speak slowly and mention the ramp and shade',
            helpsAudienceIds: ['outdoor-vendors', 'infants-caregivers'],
            reachDelta: 8,
            clarityDelta: 10,
            isRecommended: true,
            explanation: 'Guides outdoor workers and caregivers without forcing them to walk extra blocks.',
            plainExplanation: 'Helps tired workers and parents find the nearest shaded hall.',
          },
          {
            id: 'audio-alarm-horn',
            label: 'Sound rapid horn blasts without spoken location',
            plainLabel: 'Play a horn sound with no location words',
            helpsAudienceIds: [],
            reachDelta: -8,
            clarityDelta: -10,
            isRecommended: false,
            explanation: 'Alarm horns without directions trigger confusion and miss deaf residents.',
            plainExplanation: 'Horn noise alone does not tell anyone where to go.',
          },
        ],
      },
      signage: {
        label: 'Battery-Free High-Contrast Signage',
        plainLabel: 'Printed signs that need no electricity',
        description: 'Shaded physical boards at Gate 3, bus stop, and Block stairwells.',
        plainDescription: 'Clear printed boards placed in shady spots at gates and stairs.',
        ruleSourceId: 'rpwd-signage-2026',
        recommendedLanguages: [
          {
            id: 'hi-ta-en-icons',
            label: 'Hindi + Tamil + English posters with water-drop, fan & ramp icons',
            plainLabel: 'Hindi, Tamil, and English signs with water and arrow icons',
            reachBonus: 14,
            clarityBonus: 12,
            samplePreview:
              '[SIMULATION SIGN] COOLING HALL -> Block C | 11 AM - 5 PM | FREE WATER & ORS | RAMP | NO ID',
          },
          {
            id: 'led-banner-only',
            label: 'Electronic LED scrolling sign (fails without mains power)',
            plainLabel: 'Electric LED sign board',
            reachBonus: -12,
            clarityBonus: -8,
            samplePreview:
              '[SIMULATION SIGN] *SCREEN BLANK DURING POWER OUTAGE*',
          },
        ],
        accessibilityOptions: [
          {
            id: 'sign-deaf-visual-parity',
            label: 'Large bold pictograms + hours posted at eye level on shaded walls',
            plainLabel: 'Large bold pictures and hours posted at eye level',
            helpsAudienceIds: ['deaf-seniors', 'outdoor-vendors'],
            reachDelta: 10,
            clarityDelta: 12,
            isRecommended: true,
            explanation: 'Works 100% offline/off-grid and delivers full instructions to deaf seniors.',
            plainExplanation: 'Works without power and helps deaf seniors read the full message.',
          },
          {
            id: 'sign-tiny-qr',
            label: 'Small poster with only a QR code',
            plainLabel: 'Small poster with only a QR code',
            helpsAudienceIds: [],
            reachDelta: -8,
            clarityDelta: -10,
            isRecommended: false,
            explanation: 'Fails residents with feature phones, dead batteries, or low vision.',
            plainExplanation: 'People without smartphones or battery cannot scan a QR code.',
          },
        ],
      },
      community_network: {
        label: 'Community Health & Shift-Leader Network',
        plainLabel: 'Local health workers and hostel/shift leaders',
        description: 'ASHA volunteers and shift coordinators checking top-floor rooms and worker dorms.',
        plainDescription: 'Health helpers checking hot top-floor rooms and worker quarters.',
        ruleSourceId: 'hap-cooling-2026',
        recommendedLanguages: [
          {
            id: 'shift-asha-cards',
            label: 'Equip ASHA & shift coordinators with Tamil/Hindi cue sheets + ORS info',
            plainLabel: 'Give helpers Tamil and Hindi info cards to check neighbours',
            reachBonus: 12,
            clarityBonus: 10,
            samplePreview:
              '[SIMULATION BRIEF] Knock on top-floor rooms & worker dorms. Confirm free ORS at Block C—no ration card needed.',
          },
          {
            id: 'unverified-chat-group',
            label: 'Ask residents to check unmoderated chat forwards for updates',
            plainLabel: 'Tell people to rely on random chat forwards',
            reachBonus: -6,
            clarityBonus: -10,
            samplePreview:
              '[SIMULATION] Check local chat groups for whatever cooling tips people share.',
          },
        ],
        accessibilityOptions: [
          {
            id: 'community-buddy-check',
            label: 'Targeted buddy check for deaf seniors and infants on top floors',
            plainLabel: 'In-person check on deaf elders and families with babies',
            helpsAudienceIds: ['deaf-seniors', 'infants-caregivers', 'night-shift-migrants'],
            reachDelta: 12,
            clarityDelta: 10,
            isRecommended: true,
            explanation: 'Reaches sleeping night-shift workers and top-floor residents who cannot walk far unaided.',
            plainExplanation: 'Helpers make sure elders and sleeping workers get the alert safely.',
          },
          {
            id: 'community-office-pickup',
            label: 'Tell residents to walk to Ward Office first to collect a paper pass',
            plainLabel: 'Tell people to walk to another office for a pass first',
            helpsAudienceIds: [],
            reachDelta: -10,
            clarityDelta: -8,
            isRecommended: false,
            explanation: 'Extra midday walking in extreme heat creates heatstroke risk and false barriers.',
            plainExplanation: 'Forcing people to walk in the sun for a pass is unsafe and unnecessary.',
          },
        ],
      },
    },
    timingWindows: [
      {
        id: 'pre_peak_1030_relay',
        label: 'Send coordinated SMS + signs at 10:30 before noon heat peak, with 13:30 check-in round',
        plainLabel: 'Send alerts at 10:30 AM before peak heat, plus a 1:30 PM follow-up',
        timingDelta: 20,
        clarityDelta: 10,
        misinformationDelta: 12,
        isRecommended: true,
        ruleSourceId: 'hap-cooling-2026',
        explanation:
          'Reaches residents while phone batteries and daylight visibility are high, before extreme noon heat.',
        plainExplanation:
          'Early alerts let people move before the hottest hours of the day.',
      },
      {
        id: 'noon_uncoordinated',
        label: 'Wait until 13:30 peak heat and skip signage placement',
        plainLabel: 'Wait until 1:30 PM peak heat without signs',
        timingDelta: -16,
        clarityDelta: -8,
        misinformationDelta: -8,
        isRecommended: false,
        ruleSourceId: 'rpwd-signage-2026',
        explanation:
          'Phone batteries drop during feeder cuts and outdoor workers are already exposed to peak heat.',
        plainExplanation:
          'Waiting until afternoon leaves workers exposed to peak sun.',
      },
      {
        id: 'immediate_without_ration_rebuttal',
        label: 'Send fast alert without clarifying that no ration card is required',
        plainLabel: 'Send fast alert without saying the cooling hall is free with no card',
        timingDelta: 6,
        clarityDelta: -6,
        misinformationDelta: -14,
        isRecommended: false,
        ruleSourceId: 'unverified-ice-cure-forward',
        explanation:
          'Families without local ration cards hesitate to enter Block C Hall due to the circulating rumor.',
        plainExplanation:
          'Migrant families may stay away if you do not state clearly that no ration card is needed.',
      },
    ],
  },
  branchRules: [
    {
      id: 'branch-power-cut-speaker-fail',
      priority: 1,
      condition: { type: 'triage_mistakes_gte', count: 1 },
      title: 'Field Twist: Ration Card Rumor Stops Migrant Families at Gate 3',
      plainTitle: 'Twist: Migrant families think they need a ration card for water',
      situation:
        'A rumor from triage spread near Gate 3, making Tamil-speaking night-shift families think they will be refused ORS without a local ration card.',
      plainSituation:
        'Families at Gate 3 heard the false rumor that they need a ration card to enter Block C Hall.',
      ruleSourceId: 'hap-cooling-2026',
      options: [
        {
          id: 'bilingual-no-id-reassurance',
          label: 'Post Tamil + Hindi Gate 3 signs & volunteer rounds: "Free water & ORS for ALL — NO ration card needed"',
          plainLabel: 'Put up Tamil and Hindi signs and tell volunteers to confirm no ration card is needed',
          reachDelta: 12,
          clarityDelta: 12,
          timingDelta: 4,
          misinformationDelta: 18,
          outcomeLabel: 'Migrant workers reassured with clear bilingual proof',
          explanation:
            'Explicit multilingual correction removes documentation fear and stops unsafe home remedies.',
          plainExplanation:
            'Clear Tamil and Hindi reassurance brings families safely into the shade.',
          ruleSourceId: 'hap-cooling-2026',
        },
        {
          id: 'ignore-gate-3-rumor',
          label: 'Leave the wording vague ("for eligible residents")',
          plainLabel: 'Use vague words like "eligible residents only"',
          reachDelta: -12,
          clarityDelta: -12,
          timingDelta: -4,
          misinformationDelta: -14,
          outcomeLabel: 'Vague wording worsens exclusion',
          explanation:
            'Ambiguous eligibility language reinforces the false ration-card barrier.',
          plainExplanation:
            'Vague words make migrant families afraid they will be turned away.',
          ruleSourceId: 'hap-cooling-2026',
        },
      ],
    },
    {
      id: 'branch-accessibility-gap',
      priority: 2,
      condition: { type: 'min_channels_below', count: 4 },
      title: 'Field Twist: Deaf Seniors Missed Battery-Free Signage',
      plainTitle: 'Twist: Older deaf residents did not see an offline sign',
      situation:
        'With a missing relay channel during the feeder power cut, deaf seniors in Block B could not hear audio rounds or read blank mains screens.',
      plainSituation:
        'Without all 4 channels, deaf elders missed the cooling hall alert.',
      ruleSourceId: 'rpwd-signage-2026',
      options: [
        {
          id: 'deploy-stairwell-pictograms-and-volunteers',
          label: 'Place printed pictogram posters at Block B stairwells and send volunteer buddy check-ins',
          plainLabel: 'Put picture signs on Block B stairs and send volunteers to check in',
          reachDelta: 14,
          clarityDelta: 10,
          timingDelta: 4,
          misinformationDelta: 6,
          outcomeLabel: 'Off-grid accessibility restored',
          explanation:
            'Physical visual signage plus human check-ins works regardless of power grid state.',
          plainExplanation:
            'Printed picture signs and volunteers work even with zero electricity.',
          ruleSourceId: 'rpwd-signage-2026',
        },
        {
          id: 'wait-for-power-restoration',
          label: 'Wait for feeder electricity to return before updating boards',
          plainLabel: 'Wait for the electricity to come back on',
          reachDelta: -14,
          clarityDelta: -8,
          timingDelta: -10,
          misinformationDelta: 0,
          outcomeLabel: 'Deaf seniors left unreached during peak heat',
          explanation:
            'Waiting on mains power leaves vulnerable elders exposed during the hottest hours.',
          plainExplanation:
            'Waiting for power leaves older residents in hot rooms without help.',
          ruleSourceId: 'rpwd-signage-2026',
        },
      ],
    },
    {
      id: 'branch-heatwave-steady',
      priority: 99,
      condition: { type: 'default' },
      title: 'Field Check: Afternoon Battery Drain Follow-Up',
      plainTitle: 'Field Check: Helping people whose phones ran out of battery',
      situation:
        'Your 4-channel off-grid alert worked cleanly. At 14:00, feeder repairs are delayed 2 more hours and several workers’ phones have run out of battery.',
      plainSituation:
        'Your first alerts worked well. Now power stays off for 2 more hours and some phones have died.',
      ruleSourceId: 'rpwd-signage-2026',
      options: [
        {
          id: 'update-physical-boards-and-battery-rounds',
          label: 'Update physical Gate 3 boards with extended 18:00 cooling hours and run a brief volunteer check-in',
          plainLabel: 'Update printed signs with new 6 PM closing time and check with volunteers',
          reachDelta: 10,
          clarityDelta: 10,
          timingDelta: 8,
          misinformationDelta: 8,
          outcomeLabel: 'Resilient off-grid continuity',
          explanation:
            'Physical signage and volunteer rounds keep everyone informed even when mobile phones lose charge.',
          plainExplanation:
            'Printed signs and local volunteers keep working even when phones run out of battery.',
          ruleSourceId: 'rpwd-signage-2026',
        },
        {
          id: 'send-sms-only-update',
          label: 'Send only an SMS update and skip physical signs',
          plainLabel: 'Send only an SMS and do not update the signs',
          reachDelta: -8,
          clarityDelta: -4,
          timingDelta: -6,
          misinformationDelta: -2,
          outcomeLabel: 'Dead-battery households miss extended hours',
          explanation:
            'SMS-only updates miss residents whose phones ran out of battery during a long outage.',
          plainExplanation:
            'People with dead phone batteries miss an SMS-only update.',
          ruleSourceId: 'rpwd-signage-2026',
        },
      ],
    },
  ],
  safetyChecklist: [
    {
      id: 'chk-no-ration-or-id',
      label: 'Confirmed the alert explicitly states NO ration card, Aadhaar, OTP, or fee is needed for cooling hall entry.',
      plainLabel: 'Checked that the alert clearly says no ration card, ID, or fee is needed.',
      required: true,
      ruleSourceId: 'hap-cooling-2026',
      explanation: 'Prevents exclusion of migrant workers and stops credential-harvesting rumors.',
    },
    {
      id: 'chk-offgrid-parity',
      label: 'Confirmed battery-free visual signage is included alongside SMS and audio.',
      plainLabel: 'Checked that printed picture signs are used in case electricity stays off.',
      required: true,
      ruleSourceId: 'rpwd-signage-2026',
      explanation: 'Protects deaf residents and keeps guidance visible during power outages.',
    },
  ],
  hints: {
    triage: [
      {
        id: 'hint-m-t1',
        title: 'Watch for fake card requirements & unsafe medical tips',
        body: 'Free cooling shelters never require ration cards, and unverified ice-bath claims contradict official first-aid guidance.',
        plainBody: 'Cooling halls never need a ration card, and random medical forwards are unsafe.',
        ruleSourceId: 'unverified-ice-cure-forward',
      },
    ],
    channels: [
      {
        id: 'hint-m-c1',
        title: 'Grid power is down in this drill',
        body: 'Avoid mains-powered LED boards or grid PA systems; choose battery megaphones, printed high-contrast signs, concise multilingual SMS, and volunteer check-ins.',
        plainBody: 'Pick battery megaphones and printed signs because electricity is out.',
        ruleSourceId: 'rpwd-signage-2026',
      },
    ],
    branching: [
      {
        id: 'hint-m-b1',
        title: 'Replace ambiguity with "Open to all, free, no card"',
        body: 'Vague terms like "eligible residents" discourage migrant families. State clearly that everyone can enter free.',
        plainBody: 'Say clearly that everyone is welcome for free with no card needed.',
        ruleSourceId: 'hap-cooling-2026',
      },
    ],
    debrief: [
      {
        id: 'hint-m-d1',
        title: 'Untimed educational reflection',
        body: 'Inspect how power-independent channels improved reach for deaf seniors and workers.',
        plainBody: 'See how printed signs and helpers reached everyone without electricity.',
        ruleSourceId: 'rpwd-signage-2026',
      },
    ],
  },
};

export default meeraBastiHeatwavePowerCut;
