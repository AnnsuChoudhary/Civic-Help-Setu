/**
 * Synthetic Scenario 1 (Level 1): Kamla Nagar Monsoon Flash-Flood Relay
 *
 * Fictional riverfront ward practicing multilingual, accessible emergency
 * communication across SMS, audio, signage, and community networks.
 * No real alerts are transmitted and no real personal data is requested.
 */

const kamlaNagarMonsoonFlashFlood = {
  id: 'kamla-nagar-monsoon-flash-flood',
  slug: 'kamla-nagar-monsoon-flash-flood',
  level: 1,
  levelLabel: 'Level 1 · Foundation Relay',
  synthetic: true,
  title: 'Kamla Nagar Riverfront Monsoon Relay',
  plainTitle: 'Flood Alert Practice: Kamla Nagar (Fake Town)',
  summary:
    'Coordinate flood-safety alerts for a fictional riverfront ward across feature-phone SMS, loudspeaker audio, shelter signage, and ward volunteers while filtering a fake shelter-fee rumor and an outdated 2023 route notice.',
  plainSummary:
    'Practise sending clear flood warnings in multiple languages using SMS, audio, signs, and local volunteers while stopping false rumors.',
  fictionalCommunity: 'Kamla Nagar Ward 14 (Fictional Simulation Ward)',
  jurisdiction: 'Synthetic Municipal Ward · Reference: NDMA Common Alerting & State Flood Drill Guide',
  sourceVersion: 'v2026.2-sim',
  effectiveDate: '2026-06-01',
  lastVerifiedOn: '2026-11-20',
  simulationNotice:
    'SIMULATION ONLY: Fictional ward drill. No real SMS, siren, public signage, or emergency dispatch is sent.',
  audienceProfiles: [
    {
      id: 'feature-phone-workers',
      label: 'Daily-wage households using basic feature phones (Hindi & Bengali)',
      plainLabel: 'Workers with simple phones who read Hindi or Bengali SMS',
      languageNeeds: ['en', 'hi', 'bn'],
      accessibilityNeeds: ['short_sms_160', 'plain_language'],
      connectivity: '2G SMS only (no mobile data)',
      populationSharePct: 38,
    },
    {
      id: 'deaf-hard-of-hearing',
      label: 'Deaf and hard-of-hearing residents near river lanes',
      plainLabel: 'Residents who cannot hear loudspeakers and need visual signs',
      languageNeeds: ['hi', 'pictograms'],
      accessibilityNeeds: ['high_contrast_pictogram', 'captioned_visual_board'],
      connectivity: 'Relies on visual street signage and SMS text',
      populationSharePct: 14,
    },
    {
      id: 'elderly-homebound',
      label: 'Elderly and mobility-limited residents living alone',
      plainLabel: 'Older residents who need neighbours or volunteers to check in',
      languageNeeds: ['hi', 'bn'],
      accessibilityNeeds: ['door_to_door_volunteer', 'slow_clear_audio'],
      connectivity: 'Limited phone access; trusts ASHA & ward volunteers',
      populationSharePct: 22,
    },
    {
      id: 'commuters-market',
      label: 'Market vendors and evening commuters at Bus Stand Chowk',
      plainLabel: 'Shoppers and bus riders at the market crossing',
      languageNeeds: ['en', 'hi'],
      accessibilityNeeds: ['directional_shelter_arrows', 'slow_clear_audio'],
      connectivity: 'Mixed; notices public signage and audio announcements',
      populationSharePct: 26,
    },
  ],
  ruleSources: [
    {
      id: 'ndma-cap-2026',
      title: 'NDMA Plain-Language Alert & Multi-Channel Inclusion Protocol (Drill Reference)',
      plainTitle: 'National plain-language alert checklist',
      jurisdiction: 'National / State Disaster Management Reference (Synthetic Drill)',
      sourceVersion: 'CAP-IND-2026.2',
      effectiveDate: '2026-05-15',
      lastVerifiedOn: '2026-11-20',
      verified: true,
      summary:
        'Requires every public warning to state action, location, and time in plain words, stay under 160 characters for basic SMS, include visual/signage parity for deaf residents, and avoid requesting IDs or fees.',
      plainSummary:
        'Keep SMS short, use clear signs for people who cannot hear audio, and never ask for money or ID numbers.',
    },
    {
      id: 'ward-shelter-roster-2026',
      title: 'Kamla Nagar Synthetic Relief Shelter Directory (2026 Monsoon Update)',
      plainTitle: '2026 list of safe flood shelters',
      jurisdiction: 'Kamla Nagar Fictional Municipal Ward',
      sourceVersion: 'KNW-SH-2026.1',
      effectiveDate: '2026-06-01',
      lastVerifiedOn: '2026-11-18',
      verified: true,
      summary:
        'Lists Government Senior School Hall (Lane 5, ramp-accessible, free entry, no documents required at entry) as the active monsoon shelter.',
      plainSummary:
        'Government Senior School Hall on Lane 5 is open, free, and has a wheelchair ramp. No ID paper is needed.',
    },
    {
      id: 'old-culvert-circular-2023',
      title: 'Kamla Nagar 2023 Monsoon Diversion Circular (Superseded)',
      plainTitle: 'Old 2023 flood route paper (outdated)',
      jurisdiction: 'Kamla Nagar Fictional Municipal Ward',
      sourceVersion: 'KNW-DIV-2023.1',
      effectiveDate: '2023-07-10',
      lastVerifiedOn: '2024-02-01',
      verified: true,
      staleNote: 'Last verified in Feb 2024 (>180 days ago); old culvert shelter closed for reconstruction.',
      summary:
        'Directed residents to Old Mill Shed, which was demolished in 2025. Must NOT be relayed without current verification.',
      plainSummary:
        'This old 2023 paper sends people to Old Mill Shed, which is no longer open.',
    },
    {
      id: 'rumor-paid-shelter-pass',
      title: 'Unverified Social Forward Claiming Paid Flood Shelter Passes',
      plainTitle: 'Unverified rumor asking for Rs 500 shelter pass',
      jurisdiction: 'Unverified Community Forward (No Official Source)',
      sourceVersion: 'UNVERIFIED-FWD',
      effectiveDate: '2026-07-04',
      lastVerifiedOn: '2026-07-04',
      verified: false,
      staleNote: 'Unverified forward: official relief shelters never charge entry fees or collect OTPs.',
      summary:
        'Social forward falsely claims Ward 14 shelter requires a ₹500 digital pass and Aadhaar OTP before gate entry.',
      plainSummary:
        'A fake message telling people to pay money and share an OTP to enter the shelter.',
    },
  ],
  triageItems: [
    {
      id: 'triage-dam-water-advisory',
      channelHint: 'Ward Control Desk Bulletin',
      senderLabel: 'Synthetic Ward Flood Desk',
      messageText:
        'Water level near River Lane 1-4 is expected to rise 0.8 m by 19:30. Move to Government Senior School Hall (Lane 5, free entry, ramp available).',
      plainText:
        'Water will rise in Lanes 1 to 4 by 7:30 PM. Walk safely to Senior School Hall on Lane 5. Entry is free.',
      expectedClassification: 'verified_official',
      ruleSourceId: 'ward-shelter-roster-2026',
      explanation:
        'Matches the verified 2026 shelter directory, gives clear time/place/action, and confirms free entry without documents.',
      plainExplanation:
        'This matches the verified 2026 shelter list and tells people clearly where to go.',
    },
    {
      id: 'triage-paid-pass-rumor',
      channelHint: 'Chat Group Forward',
      senderLabel: 'Unknown Forwarded Post',
      messageText:
        'URGENT: Senior School Shelter charging ₹500 pass fee! Send Aadhaar OTP to ward-help-agent to reserve a cot before 18:00.',
      plainText:
        'Fake post asking people to pay Rs 500 and share an Aadhaar OTP to book a shelter bed.',
      expectedClassification: 'unverified_rumor',
      ruleSourceId: 'rumor-paid-shelter-pass',
      explanation:
        'Unverified rumor and phishing risk: real relief shelters are free and never ask for OTPs, Aadhaar numbers, or payments.',
      plainExplanation:
        'Do not share this. Real shelters never ask for money or OTP codes.',
    },
    {
      id: 'triage-old-mill-notice',
      channelHint: 'Archived Noticeboard Photo',
      senderLabel: '2023 Printed Leaflet',
      messageText:
        'During river rise, evacuate via North Culvert Road to Old Mill Shed Relief Point (2023 Circular).',
      plainText:
        'Old 2023 notice telling people to go to Old Mill Shed.',
      expectedClassification: 'stale_bulletin',
      ruleSourceId: 'old-culvert-circular-2023',
      explanation:
        'Stale source (>180 days since verification): Old Mill Shed was superseded in the 2026 shelter roster.',
      plainExplanation:
        'This notice is from 2023 and points to a closed building.',
    },
  ],
  channelPlanConfig: {
    requiredChannels: ['sms', 'audio', 'signage', 'community_network'],
    channels: {
      sms: {
        label: 'SMS Text Relay (2G / Feature Phones)',
        plainLabel: 'Short SMS text messages',
        description: 'Reaches basic mobile phones without internet data across River Lanes 1–4.',
        plainDescription: 'Works on simple keypad phones even without internet.',
        ruleSourceId: 'ndma-cap-2026',
        recommendedLanguages: [
          {
            id: 'en-hi-bn',
            label: 'English + Hindi + Bengali (3 concise <=160-char alerts)',
            plainLabel: 'Send short messages in English, Hindi, and Bengali',
            reachBonus: 12,
            clarityBonus: 10,
            samplePreview:
              '[SIMULATION] FLOOD ALERT: Move from Lanes 1-4 before 19:30 to Senior School Hall (Lane 5). Free entry, ramp access. No OTP/fee needed.',
          },
          {
            id: 'en-only',
            label: 'English only (single long 340-char paragraph)',
            plainLabel: 'Send one long message in English only',
            reachBonus: -10,
            clarityBonus: -12,
            samplePreview:
              '[SIMULATION] Pursuant to hydrological projections for Ward 14 low-lying precincts, residents are hereby advised to relocate expeditiously...',
          },
        ],
        accessibilityOptions: [
          {
            id: 'sms-short-plain',
            label: 'Keep under 160 chars, plain action verbs, zero abbreviations',
            plainLabel: 'Short simple sentences under 160 characters',
            helpsAudienceIds: ['feature-phone-workers', 'deaf-hard-of-hearing'],
            reachDelta: 8,
            clarityDelta: 12,
            isRecommended: true,
            explanation: 'Prevents multi-part SMS scrambling on basic phones and clarifies action for everyone.',
            plainExplanation: 'Short messages arrive intact on basic phones and are easy to read.',
          },
          {
            id: 'sms-jargon',
            label: 'Include technical gauge telemetry codes and PDF portal URL',
            plainLabel: 'Include technical river codes and web links',
            helpsAudienceIds: [],
            reachDelta: -8,
            clarityDelta: -10,
            isRecommended: false,
            explanation: 'Feature-phone users without data cannot open web links, and technical codes slow comprehension.',
            plainExplanation: 'Basic phones cannot open links, and technical codes confuse people.',
          },
        ],
      },
      audio: {
        label: 'Audio & Ward Rickshaw Announcement',
        plainLabel: 'Loudspeaker and voice announcements',
        description: 'Mobile battery-powered announcements through narrow residential lanes.',
        plainDescription: 'Voice announcements for people who cannot read small text.',
        ruleSourceId: 'ndma-cap-2026',
        recommendedLanguages: [
          {
            id: 'hi-bn-spoken',
            label: 'Spoken Hindi + Bengali slow cadence (repeated twice)',
            plainLabel: 'Speak slowly in Hindi and Bengali, repeat twice',
            reachBonus: 10,
            clarityBonus: 10,
            samplePreview:
              '[SIMULATION AUDIO SCRIPT] Attention Kamla Nagar Lanes 1 to 4. Water rises at 7:30 PM. Senior School Hall on Lane 5 is open and free.',
          },
          {
            id: 'siren-only',
            label: 'Continuous loud siren tone with fast English announcement',
            plainLabel: 'Play a loud siren and fast English speech',
            reachBonus: -6,
            clarityBonus: -10,
            samplePreview:
              '[SIMULATION AUDIO] *SIREN* Evacuate precinct immediately per flood protocol.',
          },
        ],
        accessibilityOptions: [
          {
            id: 'audio-slow-landmark',
            label: 'Slow pace with clear street landmarks + note that shelter is free',
            plainLabel: 'Speak slowly and name nearby street landmarks',
            helpsAudienceIds: ['elderly-homebound', 'commuters-market'],
            reachDelta: 8,
            clarityDelta: 10,
            isRecommended: true,
            explanation: 'Landmarks help older residents orient quickly without panic.',
            plainExplanation: 'Clear landmarks help people find the shelter fast.',
          },
          {
            id: 'audio-fast-no-landmark',
            label: 'Play once quickly without repeating shelter street name',
            plainLabel: 'Play the message once quickly',
            helpsAudienceIds: [],
            reachDelta: -6,
            clarityDelta: -8,
            isRecommended: false,
            explanation: 'Single fast announcements are easily missed indoors or over street noise.',
            plainExplanation: 'People indoors may miss a fast single announcement.',
          },
        ],
      },
      signage: {
        label: 'Public Signage & Visual Shelter Boards',
        plainLabel: 'Visual signs and shelter direction boards',
        description: 'High-contrast boards at Bus Stand Chowk, Lane 5 junction, and clinic entrance.',
        plainDescription: 'Large clear picture signs at busy corners and shelter gates.',
        ruleSourceId: 'ndma-cap-2026',
        recommendedLanguages: [
          {
            id: 'bilingual-icons',
            label: 'Hindi + Bengali + English with arrow pictograms',
            plainLabel: 'Signs in Hindi, Bengali, English, plus arrow pictures',
            reachBonus: 12,
            clarityBonus: 12,
            samplePreview:
              '[SIMULATION SIGNBOARD] -> SAFE SHELTER: Senior School Hall (Lane 5) | FREE | RAMP | NO ID NEEDED',
          },
          {
            id: 'small-text-poster',
            label: 'Small black-and-white printed text notice on wall',
            plainLabel: 'Small typed sheet on one wall',
            reachBonus: -8,
            clarityBonus: -8,
            samplePreview:
              '[SIMULATION SIGNBOARD] Notice: Flood precautionary advisory posted at municipal counter.',
          },
        ],
        accessibilityOptions: [
          {
            id: 'sign-high-contrast-braille-arrow',
            label: 'High-contrast arrows, water-level icons, and ramp symbol for deaf & low-literacy readers',
            plainLabel: 'Large arrows, simple pictures, and high-contrast colours',
            helpsAudienceIds: ['deaf-hard-of-hearing', 'commuters-market'],
            reachDelta: 10,
            clarityDelta: 12,
            isRecommended: true,
            explanation: 'Guarantees deaf/hard-of-hearing residents and non-readers still receive complete route instructions.',
            plainExplanation: 'Picture signs help people who cannot hear audio or read small print.',
          },
          {
            id: 'sign-text-only',
            label: 'Dense legal paragraph without arrows or icons',
            plainLabel: 'Long text with no pictures or arrows',
            helpsAudienceIds: [],
            reachDelta: -6,
            clarityDelta: -10,
            isRecommended: false,
            explanation: 'Fails commuters moving quickly and residents with low literacy.',
            plainExplanation: 'People walking past cannot stop to read long paragraphs.',
          },
        ],
      },
      community_network: {
        label: 'Community & Volunteer Relay Network',
        plainLabel: 'Local volunteers and neighbourhood helpers',
        description: 'ASHA workers, resident welfare volunteers, and shopkeepers checking vulnerable lanes.',
        plainDescription: 'Trusted local helpers checking on older neighbours and stopping false rumors.',
        ruleSourceId: 'ward-shelter-roster-2026',
        recommendedLanguages: [
          {
            id: 'volunteer-brief-multilingual',
            label: 'Brief volunteers with bilingual cue cards + rumor rebuttal line',
            plainLabel: 'Give volunteers simple two-language cards and rumor-check facts',
            reachBonus: 12,
            clarityBonus: 10,
            samplePreview:
              '[SIMULATION VOLUNTEER BRIEF] Check elderly homes in Lanes 1-4. Confirm Senior School Hall is FREE and needs NO OTP or fee.',
          },
          {
            id: 'unbriefed-forward',
            label: 'Forward unedited voice notes to informal group chats',
            plainLabel: 'Forward unedited group voice notes',
            reachBonus: -6,
            clarityBonus: -10,
            samplePreview:
              '[SIMULATION] Somebody said water is coming—please share everywhere!',
          },
        ],
        accessibilityOptions: [
          {
            id: 'community-door-knock-mobility',
            label: 'Priority door-to-door check-in for elderly & mobility-impaired residents',
            plainLabel: 'Door-to-door check for elderly and disabled neighbours',
            helpsAudienceIds: ['elderly-homebound', 'deaf-hard-of-hearing'],
            reachDelta: 12,
            clarityDelta: 8,
            isRecommended: true,
            explanation: 'Closes the last-mile gap for homebound residents who miss public boards or audio.',
            plainExplanation: 'Volunteers make sure homebound neighbours are not left behind.',
          },
          {
            id: 'community-passive-wait',
            label: 'Ask residents to call a single busy landline for help',
            plainLabel: 'Tell everyone to call one phone number',
            helpsAudienceIds: [],
            reachDelta: -8,
            clarityDelta: -6,
            isRecommended: false,
            explanation: 'A single landline saturates during peak alerts and excludes deaf callers.',
            plainExplanation: 'One phone line gets busy fast and does not work for deaf residents.',
          },
        ],
      },
    },
    timingWindows: [
      {
        id: 'verify_then_stagger',
        label: 'Verify shelter facts first (5 min), then release coordinated 4-channel wave with 15:00 & 18:00 updates',
        plainLabel: 'Check facts first, then send coordinated updates across all 4 channels',
        timingDelta: 20,
        clarityDelta: 8,
        misinformationDelta: 14,
        isRecommended: true,
        ruleSourceId: 'ndma-cap-2026',
        explanation:
          'Balances speed with verification, giving residents 90+ minutes of calm daylight movement and scheduled follow-ups.',
        plainExplanation:
          'Checking facts first stops rumors and gives people plenty of time to move safely.',
      },
      {
        id: 'immediate_unverified_blast',
        label: 'Send immediate unverified blast before confirming shelter opening or debunking ₹500 rumor',
        plainLabel: 'Send everything immediately without checking facts',
        timingDelta: 4,
        clarityDelta: -10,
        misinformationDelta: -18,
        isRecommended: false,
        ruleSourceId: 'rumor-paid-shelter-pass',
        explanation:
          'Speed without verification amplifies conflicting shelter destinations and leaves the ₹500 OTP rumor unaddressed.',
        plainExplanation:
          'Sending unchecked info spreads confusion and leaves fake fee rumors alive.',
      },
      {
        id: 'wait_until_1900',
        label: 'Wait until 19:00 water rise begins before issuing any alert',
        plainLabel: 'Wait until 7:00 PM when water starts rising',
        timingDelta: -22,
        clarityDelta: -4,
        misinformationDelta: -8,
        isRecommended: false,
        ruleSourceId: 'ndma-cap-2026',
        explanation:
          'Leaves only 30 minutes before peak water level in dark lanes, creating crowding and excluding mobility-limited residents.',
        plainExplanation:
          'Waiting too long leaves very little time for older people and families to move safely.',
      },
    ],
  },
  branchRules: [
    {
      id: 'branch-rumor-surge',
      priority: 1,
      condition: { type: 'triage_mistakes_gte', count: 1 },
      title: 'Field Twist: Rumor Confusion at Bus Stand Chowk',
      plainTitle: 'Twist: People at the bus stand heard the fake fee rumor',
      situation:
        'Because an unverified or outdated message slipped past triage, commuters at Bus Stand Chowk are hesitating to walk to Senior School Hall, fearing a ₹500 pass check or a closed culvert.',
      plainSituation:
        'Some people heard the fake Rs 500 rumor or the old 2023 route and are unsure where to go.',
      ruleSourceId: 'ward-shelter-roster-2026',
      options: [
        {
          id: 'issue-plain-correction-and-volunteer-escort',
          label: 'Issue a 1-line plain correction ("Senior School Hall Lane 5 is FREE, NO OTP/fee") across SMS, boards, and volunteers',
          plainLabel: 'Send a clear correction saying the shelter is free and needs no OTP, plus guide volunteers',
          reachDelta: 8,
          clarityDelta: 12,
          timingDelta: 4,
          misinformationDelta: 18,
          outcomeLabel: 'Rumor contained with clear evidence',
          explanation:
            'Direct, calm correction citing the 2026 shelter roster restores trust without shaming residents.',
          plainExplanation:
            'Stating the simple truth clearly across all channels stops the fake rumor.',
          ruleSourceId: 'ward-shelter-roster-2026',
        },
        {
          id: 'suppress-without-correcting',
          label: 'Delete the post silently without posting the real shelter details',
          plainLabel: 'Stay silent and hope people stop talking about it',
          reachDelta: -10,
          clarityDelta: -10,
          timingDelta: -6,
          misinformationDelta: -12,
          outcomeLabel: 'Silence allows rumors to keep circulating',
          explanation:
            'Without an explicit replacement message, word-of-mouth rumors continue in crowded lanes.',
          plainExplanation:
            'If no real info is shared, people keep repeating the rumor.',
          ruleSourceId: 'ndma-cap-2026',
        },
      ],
    },
    {
      id: 'branch-channel-gap',
      priority: 2,
      condition: { type: 'min_channels_below', count: 4 },
      title: 'Field Twist: Excluded Residents Missed in River Lanes',
      plainTitle: 'Twist: Some neighbours missed the warning',
      situation:
        'Because fewer than all 4 relay channels were activated, deaf residents or elderly households without smartphones did not receive timely instructions.',
      plainSituation:
        'Not all 4 channels were used, so some deaf or older residents did not see or hear the warning.',
      ruleSourceId: 'ndma-cap-2026',
      options: [
        {
          id: 'activate-missing-visual-and-volunteer-relay',
          label: 'Deploy backup visual arrow boards and volunteer door-to-door check-ins immediately',
          plainLabel: 'Add missing picture signs and send volunteers door to door',
          reachDelta: 14,
          clarityDelta: 8,
          timingDelta: 2,
          misinformationDelta: 6,
          outcomeLabel: 'Last-mile reach gap recovered',
          explanation:
            'Adding visual signage and human volunteers restores inclusive coverage before water rises.',
          plainExplanation:
            'Picture signs and volunteers reach the neighbours who were missed.',
          ruleSourceId: 'ndma-cap-2026',
        },
        {
          id: 'rely-on-existing-channel',
          label: 'Repeat the same single channel again',
          plainLabel: 'Repeat the same message on the same channel',
          reachDelta: -12,
          clarityDelta: -4,
          timingDelta: -4,
          misinformationDelta: 0,
          outcomeLabel: 'Same audience reached twice; excluded groups still missed',
          explanation:
            'Repeating an inaccessible channel does not reach people who cannot hear or read it.',
          plainExplanation:
            'Repeating the same method misses the exact same people again.',
          ruleSourceId: 'ndma-cap-2026',
        },
      ],
    },
    {
      id: 'branch-clean-relay',
      priority: 99,
      condition: { type: 'default' },
      title: 'Field Check: Coordinated Multi-Channel Follow-Up',
      plainTitle: 'Field Check: Keeping updates clear as evening arrives',
      situation:
        'Your initial 4-channel relay reached lanes cleanly and blocked the fake pass rumor. At 18:15, light rain starts and newcomers near the bus stand ask whether pets or assistive devices are allowed at the shelter.',
      plainSituation:
        'Your first alerts worked well. Now people at the bus stand ask if wheelchairs and walking aids are allowed at the shelter.',
      ruleSourceId: 'ward-shelter-roster-2026',
      options: [
        {
          id: 'send-scheduled-accessibility-update',
          label: 'Send a concise follow-up update confirming ramp access, wheelchairs allowed, and free entry (no ID needed)',
          plainLabel: 'Send a short update confirming ramps and wheelchairs are welcome and entry is free',
          reachDelta: 10,
          clarityDelta: 10,
          timingDelta: 8,
          misinformationDelta: 10,
          outcomeLabel: 'Inclusive follow-up boosts confidence',
          explanation:
            'Proactive follow-up answers real access questions before rumors form at the shelter gate.',
          plainExplanation:
            'Answering access questions early helps disabled and older residents travel safely.',
          ruleSourceId: 'ward-shelter-roster-2026',
        },
        {
          id: 'skip-followup-update',
          label: 'Skip follow-up updates until the next morning',
          plainLabel: 'Send no more updates until tomorrow',
          reachDelta: -6,
          clarityDelta: -6,
          timingDelta: -8,
          misinformationDelta: -4,
          outcomeLabel: 'Information gap creates hesitation',
          explanation:
            'Leaving practical questions unanswered slows movement during the final safe hour.',
          plainExplanation:
            'Without answers, some families wait too long to leave.',
          ruleSourceId: 'ndma-cap-2026',
        },
      ],
    },
  ],
  safetyChecklist: [
    {
      id: 'chk-no-pii-otp',
      label: 'Confirmed the simulated alert asks for ZERO Aadhaar numbers, IDs, OTPs, or money.',
      plainLabel: 'Checked that the alert never asks for ID numbers, OTPs, or money.',
      required: true,
      ruleSourceId: 'ndma-cap-2026',
      explanation: 'Prevents fraud and ensures vulnerable residents are never turned away for lacking documents.',
    },
    {
      id: 'chk-simulation-marker',
      label: 'Confirmed the message carries a clear SIMULATION ONLY marker and is never treated as a live alert.',
      plainLabel: 'Checked that this stays marked as a fake practice drill only.',
      required: true,
      ruleSourceId: 'ndma-cap-2026',
      explanation: 'Prevents drill messages from causing real-world alarm.',
    },
  ],
  hints: {
    triage: [
      {
        id: 'hint-t1',
        title: 'Spot OTP or payment traps',
        body: 'Public flood shelters in Civic Help Setu drills never charge fees or ask for Aadhaar OTPs. Any forward demanding money or codes is an unverified rumor.',
        plainBody: 'Real shelters are free and never ask for OTP codes or money.',
        ruleSourceId: 'rumor-paid-shelter-pass',
      },
      {
        id: 'hint-t2',
        title: 'Check the year on old posters',
        body: 'Look at the 2023 diversion notice: its lastVerifiedOn date is more than 180 days old and points to a closed building.',
        plainBody: 'The 2023 poster is outdated and sends people to a closed building.',
        ruleSourceId: 'old-culvert-circular-2023',
      },
    ],
    channels: [
      {
        id: 'hint-c1',
        title: 'Match channels to every resident group',
        body: 'SMS alone misses low-literacy audio listeners; audio alone misses deaf residents. Combining SMS + audio + visual signage + community volunteers reaches all 4 audience groups.',
        plainBody: 'Use all 4 channels so deaf residents, older neighbours, and basic-phone users all get the alert.',
        ruleSourceId: 'ndma-cap-2026',
      },
    ],
    branching: [
      {
        id: 'hint-b1',
        title: 'Replace confusion with short, specific facts',
        body: 'When a rumor or gap appears, explicitly state the verified free shelter name and Lane 5 location rather than staying silent.',
        plainBody: 'Give clear, true facts right away instead of staying silent.',
        ruleSourceId: 'ward-shelter-roster-2026',
      },
    ],
    debrief: [
      {
        id: 'hint-d1',
        title: 'Practice reflection is untimed and non-competitive',
        body: 'Review which audience profiles were reached and read each rule citation. Scores only reflect simulated relay coverage—never an official safety or legal assessment.',
        plainBody: 'Check who was reached and why. These numbers are only for practice.',
        ruleSourceId: 'ndma-cap-2026',
      },
    ],
  },
};

export default kamlaNagarMonsoonFlashFlood;
