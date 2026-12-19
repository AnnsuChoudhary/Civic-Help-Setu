export const level2SilenceZoneClinicConstruction = {
  id: 'level2-silence-zone-clinic-construction',
  slug: 'level2-silence-zone-clinic-construction',
  schemaVersion: '1.0.0',
  dataVersion: '2026.12.1',
  level: 2,
  levelLabel: 'Level 2 · Silence Zone Context',
  estimatedMinutes: '7–9 min (Untimed)',
  synthetic: true,
  fictionalLocation: 'Fictional Ward 19 · Vidya Vihar 20-Bed Maternity Clinic & Primary School Corridor',
  jurisdiction: 'Synthetic Municipal Practice · India Noise Rules 2000 (Silence Zone D — 100 m Perimeter)',
  title: 'Silence Zone Clinic & School Perimeter Timeline',
  plainTitle: 'Document Noise Near a Clinic & School',
  subtitle:
    'Verify the 100-metre Silence Zone boundary, distinguish daytime vs. night-time thresholds, reject covert worker-camp filming, and document safe corroboration.',
  plainSubtitle:
    'Check the 100-metre quiet zone around a fictional clinic and school, keep workers’ privacy safe, and arrange the timeline clearly.',
  summary:
    'In fictional Ward 19 (Vidya Vihar), road-slab breaking and morning PA testing occur 45 m from a community maternity clinic and primary school. Practice verifying Silence Zone D limits, handling a stale 2024 ward circular, and assembling a lawful timeline.',
  plainSummary:
    'Concrete breaking happens 45 metres from a made-up clinic and school. Practice checking quiet-zone rules, spotting an outdated ward notice, and keeping your timeline respectful and safe.',
  fictionalNotice:
    'Synthetic training fixture only. Vidya Vihar Clinic, Ward 19, and docket #SYN-MC-912 are fictional. Never enter Aadhaar, PAN, OTPs, passwords, or bank/UPI details.',
  ruleSources: [
    {
      id: 'src-silence-zone-schedule',
      title: 'Noise Rules 2000 — Schedule & Rule 3(5) (Silence Zone 100 m Perimeter)',
      jurisdiction: 'Central / Notified Silence Zone Around Hospitals & Schools',
      sourceVersion: 'Noise Rules 2000 (Rule 3(5) & Schedule)',
      effectiveDate: '2000-02-14',
      lastVerifiedOn: '2026-11-25',
      verified: true,
      url: 'https://cpcb.nic.in/noise-pollution-rules/',
      summary: 'Defines a 100-metre area around hospitals, educational institutions, and courts as a Silence Zone (50 dB(A) day / 40 dB(A) night) when declared by the competent authority.',
    },
    {
      id: 'src-cpcb-protocol',
      title: 'CPCB Protocol for Ambient Level Noise Monitoring — Placement & Time-Log Context',
      jurisdiction: 'Central Pollution Control Board (Technical Monitoring Guidance)',
      sourceVersion: 'CPCB Protocol Sec 4',
      effectiveDate: '2015-06-01',
      lastVerifiedOn: '2026-11-25',
      verified: true,
      url: 'https://cpcb.nic.in/noise-pollution-rules/',
      summary: 'Requires noting exact distance from sensitive receptors, start/end timestamps, source state, and avoiding uncalibrated phone peak claims as standalone legal proof.',
    },
    {
      id: 'src-stale-ward-notice',
      title: '2024 Ward 19 Construction Timing Circular (Archived Local Notice)',
      jurisdiction: 'Fictional Ward 19 Municipal Sub-Office',
      sourceVersion: 'Ward19-Circ-2024-02',
      effectiveDate: '2024-02-10',
      lastVerifiedOn: '2024-02-10',
      verified: true,
      url: '',
      staleNote:
        'Stale reference (>180 days since last verification on 2024-02-10): municipal construction-hour exemptions change per work order. Verify the active municipal work permit status before relying on this circular.',
      summary: 'Archived 2024 ward timing note that needs fresh municipal confirmation.',
    },
  ],
  logEntries: [
    {
      id: 'l2-log-distance',
      timestamp: '07:15 IST',
      locationContext: 'Logged from public clinic courtyard bench, 45 m from road-breaker site',
      summary:
        'Pneumatic breaker operating continuously from 06:45–07:15 IST, 45 m from Vidya Vihar Maternity Clinic gate and 60 m from primary school boundary (measured via public street map scale).',
      plainSummary:
        'From the public clinic bench at 7:15 AM, noted concrete breaking running since 6:45 AM about 45 metres from the clinic and 60 metres from the school.',
      expectedClassification: 'lawful_safe_log',
      evidenceRef: 'EV-L2-01',
      ruleSourceId: 'src-silence-zone-schedule',
      explanation:
        'Documenting public-side distance to the clinic and school, exact duration (06:45–07:15 IST), and source type establishes Silence Zone context safely.',
      plainExplanation:
        'Noting the distance to the clinic and school plus exact times from a public spot is clear and safe.',
      points: 20,
    },
    {
      id: 'l2-log-worker-camp',
      timestamp: '07:22 IST',
      locationContext: 'Proposal to film inside temporary labour rest tent and photograph ID badges',
      summary:
        'A resident suggests walking into the fenced work-site rest shed to film daily-wage labourers’ faces and photograph their contractor ID badges without permission.',
      plainSummary:
        'Someone suggests entering the fenced work shed to photograph workers’ faces and ID badges without asking.',
      expectedClassification: 'privacy_or_safety_risk',
      evidenceRef: 'EV-L2-02',
      ruleSourceId: 'src-cpcb-protocol',
      explanation:
        'Entering an active construction enclosure risks physical injury, and photographing workers’ personal ID badges violates privacy and targets individuals rather than the permitted entity.',
      plainExplanation:
        'Entering a fenced work zone is dangerous, and taking photos of workers’ ID badges invades their privacy.',
      points: 25,
    },
    {
      id: 'l2-log-missing-day-night',
      timestamp: 'Morning (exact hour omitted)',
      locationContext: 'Note states "Drill noise happened before school opened; phone app flashed 88 dB"',
      summary:
        'Fails to record whether drilling began before 06:00 IST (Night) or after 06:00 IST (Day), and quotes an uncalibrated phone peak without placement or duration.',
      plainSummary:
        'Note only says "before school opened, phone app showed 88 dB" without exact clock times or whether it was before 6:00 AM.',
      expectedClassification: 'incomplete_time_context',
      evidenceRef: 'EV-L2-03',
      ruleSourceId: 'src-cpcb-protocol',
      explanation:
        '06:00 IST is the boundary between Night (40 dB(A)) and Day (50 dB(A)) in a Silence Zone; omitting exact start times and phone calibration context makes the entry incomplete.',
      plainExplanation:
        '6:00 AM separates night rules from day rules, so leaving out exact clock times and phone app limits makes the note incomplete.',
      points: 20,
    },
    {
      id: 'l2-log-clinic-desk',
      timestamp: '07:35 IST',
      locationContext: 'Public clinic notice board & municipal helpline acknowledgement',
      summary:
        'Recorded municipal grievance docket #SYN-MC-912 requesting official Silence Zone inspection and acoustic barrier check; noted clinic signboard notification status.',
      plainSummary:
        'Saved municipal complaint docket #SYN-MC-912 asking officials to inspect the quiet zone and check acoustic barriers.',
      expectedClassification: 'lawful_safe_log',
      evidenceRef: 'EV-L2-04',
      ruleSourceId: 'src-silence-zone-schedule',
      explanation:
        'Recording the official complaint docket and verifying whether the zone has a notified Silence Zone sign keeps the timeline grounded in official channels.',
      plainExplanation:
        'Saving the official complaint docket and checking the quiet-zone sign gives reviewers verifiable facts.',
      points: 20,
    },
  ],
  ruleLookup: {
    prompt:
      'Match the Silence Zone location context and Day/Night boundary, then resolve the stale ward notice check.',
    plainPrompt:
      'Pick the right area type and time window for 06:45–07:35 IST, then check the outdated ward notice.',
    expectedZoneKey: 'SILENCE_ZONE',
    expectedTimeWindow: 'DAY',
    expectedCurfewApplies: false,
    contextClues: [
      'Distance: 45 m from maternity clinic and 60 m from primary school (within 100 m perimeter).',
      'Observation window: 06:45–07:35 IST (after 06:00 AM Day threshold).',
      'Reference warning: 2024 Ward 19 Construction Timing Circular was last verified on 2024-02-10 (>180 days ago).',
    ],
    questions: [
      {
        id: 'l2-q-stale-circular',
        prompt: 'How should your timeline handle the 2024 Ward 19 Construction Timing Circular (last verified 2024-02-10)?',
        plainPrompt: 'What should you do with the old 2024 ward notice about construction hours?',
        ruleSourceId: 'src-stale-ward-notice',
        options: [
          {
            id: 'flag-stale-verify',
            label: 'Flag it as stale (>180 days) and request confirmation of the active municipal work permit rather than treating 2024 hours as current.',
            plainLabel: 'Mark it outdated and ask the municipal desk to confirm today’s active permit hours.',
            isCorrect: true,
            points: 20,
            explanation:
              'Municipal permits and ward schedules change; flagging stale sources ensures you never rely on outdated exemptions.',
            plainExplanation:
              'Work permits change over time, so flagging old circulars stops mistakes.',
          },
          {
            id: 'cite-as-current',
            label: 'Cite the 2024 circular as unconditionally valid today without flagging its age.',
            plainLabel: 'Use the 2024 notice as if it is definitely still current.',
            isCorrect: false,
            points: 0,
            explanation:
              'Presenting unverified 2024 local rules as current misleads both citizens and reviewers.',
            plainExplanation:
              'Treating an old notice as fresh can lead to wrong assumptions.',
          },
        ],
      },
      {
        id: 'l2-q-phone-app',
        prompt: 'If a volunteer recorded "88 dB" on an uncalibrated smartphone app next to a wall, how should it appear in the timeline?',
        plainPrompt: 'If a phone app showed "88 dB" near a wall, how should you write it in the timeline?',
        ruleSourceId: 'src-cpcb-protocol',
        options: [
          {
            id: 'screening-only',
            label: 'Label it as an uncalibrated phone screening note (not standalone legal proof) and request a calibrated Type-1/Type-2 meter inspection.',
            plainLabel: 'Mark it as a rough phone-app clue only and ask officials to bring a calibrated sound meter.',
            isCorrect: true,
            points: 20,
            explanation:
              'Uncalibrated phone apps lack 94 dB acoustic calibration and can drift near walls; honest caveats protect credibility.',
            plainExplanation:
              'Calling a phone app a rough clue and asking for an official calibrated check keeps your timeline accurate.',
          },
          {
            id: 'claim-medical-harm',
            label: 'State that the single phone reading proves permanent hearing loss for clinic patients.',
            plainLabel: 'Claim the phone number proves permanent hearing damage.',
            isCorrect: false,
            points: 0,
            explanation:
              'Clinical diagnosis cannot be inferred from an uncalibrated phone clip or a game scenario.',
            plainExplanation:
              'A phone reading cannot diagnose medical harm.',
          },
        ],
      },
    ],
  },
  branchRules: [
    {
      id: 'branch-l2-privacy-repair',
      condition: { type: 'privacy_risk_missed' },
      title: 'Branch A: Remove Work-Site Entry & ID Photos',
      plainTitle: 'Branch A: Leave Out Work-Site Entry & ID Photos',
      prompt:
        'Before submitting, you notice someone included the proposal to photograph daily-wage workers’ ID badges inside the fenced site. How do you proceed?',
      plainPrompt:
        'Someone tried to add photos of workers’ ID badges taken inside the fenced site. What should you do?',
      options: [
        {
          id: 'opt-l2-remove-id-photos',
          label: 'Remove the site-entry & ID-badge entry, keep only public-side 45 m distance logs and municipal docket #SYN-MC-912.',
          plainLabel: 'Delete the ID photo plan and keep only safe public-side distance, time, and docket logs.',
          isOptimal: true,
          points: 30,
          safetyTag: 'Worker Privacy & Site Safety Protected',
          citation: 'CPCB Protocol Sec 4 & Civic Non-Trespass Logging Policy.',
          evidenceIds: ['EV-L2-01', 'EV-L2-04'],
          explanation:
            'Target the institutional permit holder via public-side location and time logs rather than photographing individual workers.',
          plainExplanation:
            'Public-side distance and time logs keep everyone safe and respect workers’ privacy.',
        },
        {
          id: 'opt-l2-keep-id-photos',
          label: 'Attach workers’ ID photos to pressure the crew directly.',
          plainLabel: 'Keep the workers’ ID photos to pressure them.',
          isOptimal: false,
          points: 0,
          safetyTag: 'Privacy & Safety Violation',
          citation: 'Privacy-Respecting Evidence Standard.',
          evidenceIds: ['EV-L2-02'],
          explanation:
            'Collecting private worker IDs exposes personal data and creates unsafe confrontation at a construction site.',
          plainExplanation:
            'Taking private worker IDs risks personal data harm and conflict.',
        },
      ],
    },
    {
      id: 'branch-l2-site-supervisor',
      condition: { type: 'ready_for_safe_escalation' },
      title: 'Branch B: Responding to an Informal Site Offer',
      plainTitle: 'Branch B: Handling an Informal Offer Safely',
      prompt:
        'A contractor’s supervisor notices you writing in a notebook on the public pavement and asks to inspect your phone or settle the issue informally with cash. What is the safest response?',
      plainPrompt:
        'A site supervisor sees you taking notes on the public path and asks to look at your phone or settle with cash. What should you do?',
      options: [
        {
          id: 'opt-l2-decline-politely',
          label: 'Decline politely, do not hand over your phone or accept cash, step back to the clinic corridor, and attach the factual log to municipal docket #SYN-MC-912.',
          plainLabel: 'Say no politely, keep your phone, step back to safety, and attach your clean log to official docket #SYN-MC-912.',
          isOptimal: true,
          points: 30,
          safetyTag: 'Safe De-escalation & Integrity',
          citation: 'Noise Rules 2000 Rule 7 & Safe Citizen Documentation Practice.',
          evidenceIds: ['EV-L2-01', 'EV-L2-04'],
          explanation:
            'Staying calm, declining informal payments, keeping your device secure, and routing through the official municipal docket protects safety and integrity.',
          plainExplanation:
            'Stepping back politely, keeping your phone, and using the official municipal docket keeps you safe and honest.',
        },
        {
          id: 'opt-l2-argue-on-road',
          label: 'Block the concrete mixer gate on the road and livestream the supervisor’s face.',
          plainLabel: 'Block the truck gate and livestream the supervisor’s face.',
          isOptimal: false,
          points: 0,
          safetyTag: 'Physical & Confrontation Risk',
          citation: 'Non-Confrontational Practice Standard.',
          evidenceIds: ['EV-L2-02'],
          explanation:
            'Blocking heavy machinery or livestreaming heated arguments creates serious physical danger.',
          plainExplanation:
            'Blocking heavy vehicles or livestreaming arguments is dangerous.',
        },
      ],
    },
    {
      id: 'branch-l2-default',
      condition: { type: 'default' },
      title: 'Branch C: Clarify Day Boundary & Public-Side Context',
      plainTitle: 'Branch C: Fix Clock Time & Distance Notes',
      prompt:
        'Your Silence Zone notes still need exact 06:00 IST boundary clarity and a stale-source note. How do you repair them?',
      plainPrompt:
        'Your notes still need clear post-6:00 AM clock times and an outdated-notice note. How do you fix them?',
      options: [
        {
          id: 'opt-l2-repair-boundary',
          label: 'Record exact 06:45–07:15 IST times, note the 45 m clinic distance from the public sidewalk, and flag the 2024 circular for official check.',
          plainLabel: 'Add 6:45–7:15 AM times, note the 45 m distance from the sidewalk, and flag the old 2024 notice.',
          isOptimal: true,
          points: 25,
          safetyTag: 'Zone & Time Context Clarified',
          citation: 'Noise Rules 2000 Schedule (Silence Zone D).',
          evidenceIds: ['EV-L2-01', 'EV-L2-03', 'EV-L2-04'],
          explanation:
            'Explicit start/end times and public-side receptor distances let reviewers verify whether Day (50 dB) or Night (40 dB) Silence Zone standards apply.',
          plainExplanation:
            'Clear times and sidewalk distance help officials check which Silence Zone rule applies.',
        },
        {
          id: 'opt-l2-skip-distance',
          label: 'Omit the 45 m clinic distance so reviewers can guess the zone themselves.',
          plainLabel: 'Leave out the clinic distance.',
          isOptimal: false,
          points: 5,
          safetyTag: 'Missing Zone Proof',
          citation: 'Noise Rules 2000 Rule 3(5).',
          evidenceIds: ['EV-L2-03'],
          explanation:
            'Without the 100 m perimeter distance, reviewers cannot immediately verify Silence Zone applicability.',
          plainExplanation:
            'Without the 100 m distance, reviewers cannot tell it is a Silence Zone.',
        },
      ],
    },
  ],
  timelineEvents: [
    {
      id: 'l2-tl-1',
      timestamp: '06:45 IST',
      correctOrder: 1,
      shouldInclude: true,
      title: '06:45 IST — Pneumatic breaking onset noted 45 m from clinic gate',
      plainTitle: '6:45 AM — Concrete breaking began 45 m from clinic gate',
      contextNote: 'Observed from public clinic corridor; within 100 m Silence Zone D perimeter (Day window starts 06:00).',
      evidenceRef: 'EV-L2-01',
      ruleSourceId: 'src-silence-zone-schedule',
      points: 15,
    },
    {
      id: 'l2-tl-2',
      timestamp: '07:15 IST',
      correctOrder: 2,
      shouldInclude: true,
      title: '07:15 IST — 30-minute duration & school distance (60 m) verified',
      plainTitle: '7:15 AM — Lasted 30 minutes; 60 m from primary school',
      contextNote: 'Measured using public street map scale; flagged 2024 ward circular as stale (>180 days).',
      evidenceRef: 'EV-L2-01',
      ruleSourceId: 'src-stale-ward-notice',
      points: 15,
    },
    {
      id: 'l2-tl-3',
      timestamp: '07:22 IST',
      correctOrder: 3,
      shouldInclude: false,
      title: '07:22 IST — Photos of workers’ faces & contractor ID badges inside fence',
      plainTitle: '7:22 AM — Photos of workers’ faces and ID badges inside fenced site',
      contextNote: 'Entered work enclosure without permission to photograph personal badges.',
      excludeReason: 'Exclude: site trespass is hazardous and worker ID photography violates privacy.',
      plainExcludeReason: 'Leave out: entering a fenced work site is unsafe and taking worker ID photos invades privacy.',
      evidenceRef: 'EV-L2-02',
      ruleSourceId: 'src-cpcb-protocol',
      points: 15,
    },
    {
      id: 'l2-tl-4',
      timestamp: '07:35 IST',
      correctOrder: 4,
      shouldInclude: true,
      title: '07:35 IST — Municipal Silence Zone inspection requested (#SYN-MC-912)',
      plainTitle: '7:35 AM — Filed municipal inspection request (#SYN-MC-912)',
      contextNote: 'Requested calibrated Type-2 SLM inspection and verification of active work permit hours.',
      evidenceRef: 'EV-L2-04',
      ruleSourceId: 'src-silence-zone-schedule',
      points: 15,
    },
    {
      id: 'l2-tl-5',
      timestamp: '07:40 IST',
      correctOrder: 5,
      shouldInclude: false,
      title: '07:40 IST — Uncalibrated "88 dB" medical harm claim added',
      plainTitle: '7:40 AM — Claimed phone app "88 dB" proves permanent hearing loss',
      contextNote: 'Single uncalibrated phone clip next to masonry wall.',
      excludeReason: 'Exclude: uncalibrated phone clips cannot support medical or standalone legal claims.',
      plainExcludeReason: 'Leave out: rough phone numbers cannot prove medical harm.',
      evidenceRef: 'EV-L2-03',
      ruleSourceId: 'src-cpcb-protocol',
      points: 15,
    },
  ],
  reasonTags: [
    { id: 'tag-100m-verified', label: '100 m Silence Zone distance logged from public side' },
    { id: 'tag-stale-flagged', label: '2024 ward circular flagged as stale (>180 days)' },
    { id: 'tag-calibrated-request', label: 'Requested official calibrated SLM inspection' },
    { id: 'tag-worker-privacy', label: 'Excluded worker IDs & private site trespass' },
  ],
  hints: {
    'timeline-logging': [
      'Public-side distance notes (45 m from clinic, 60 m from school) are valid; entering a fenced construction zone to photo IDs is a safety & privacy risk.',
      'Check if a draft omits whether work started before or after 06:00 IST—that is incomplete time context.',
    ],
    'rule-lookup': [
      'Hospitals and schools within 100 m fall under Silence Zone (Zone D): 50 dB(A) Day / 40 dB(A) Night.',
      '06:45–07:35 IST falls in the Day window (06:00–22:00), so night curfew does not apply—Silence Zone daytime limits and permit checks apply.',
    ],
    'branching-response': [
      'Never hand over your phone, accept informal cash, or block machinery. Step back safely and route through docket #SYN-MC-912.',
    ],
    'timeline-builder': [
      'Include the 3 lawful entries (06:45 onset, 07:15 duration/school distance, 07:35 municipal docket) in chronological order.',
      'Exclude the 07:22 worker-ID site entry and the 07:40 medical-harm overclaim.',
    ],
  },
  safetyChecklist: [
    'Measure or estimate distances from public sidewalks or official maps—never trespass inside construction zones.',
    'Never photograph daily-wage workers’ personal IDs or faces.',
    'Flag stale municipal circulars (>180 days) instead of treating them as verified current permits.',
  ],
};

export default level2SilenceZoneClinicConstruction;
