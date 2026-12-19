export const level1ResidentialBanquetCurfew = {
  id: 'level1-residential-banquet-curfew',
  slug: 'level1-residential-banquet-curfew',
  schemaVersion: '1.0.0',
  dataVersion: '2026.12.1',
  level: 1,
  levelLabel: 'Level 1 · Foundation',
  estimatedMinutes: '6–8 min (Untimed)',
  synthetic: true,
  fictionalLocation: 'Fictional Ward 12 · Shanti Nagar Residential Lane (Neem Courtyard Lawn)',
  jurisdiction: 'Synthetic Municipal Practice · India Noise Pollution (Regulation and Control) Rules, 2000 (Zone C)',
  title: 'Residential Banquet PA & Night Curfew Log',
  plainTitle: 'Log Late-Night Party Speakers Safely',
  subtitle:
    'Separate safe, time-stamped observations from covert filming or confrontation, look up Residential Zone C night limits, and assemble a responsible timeline.',
  plainSubtitle:
    'Learn how to write down noise times safely from home without arguing or secretly filming neighbours.',
  summary:
    'In fictional Ward 12 (Shanti Nagar), an open-air banquet lawn runs amplified DJ speakers past 22:00 IST near apartment blocks. Practice documenting lawful time logs, protecting everyone’s privacy, checking Zone C night curfew rules, and building an orderly timeline.',
  plainSummary:
    'A made-up party lawn in Shanti Nagar plays loud speakers after 10:00 PM near homes. Practice writing down clear times safely from your window, checking the night rules, and putting events in order.',
  fictionalNotice:
    'Synthetic practice case only. Shanti Nagar, Neem Courtyard, and reference #SYN-112-408 are fictional. Never enter real names, Aadhaar, phone numbers, OTPs, or bank details.',
  ruleSources: [
    {
      id: 'src-noise-rules-2000',
      title: 'Noise Pollution (Regulation and Control) Rules, 2000 — Schedule (Ambient Air Quality Standards)',
      jurisdiction: 'Central / All India (Environment Protection Act, 1986)',
      sourceVersion: 'Noise Rules 2000 (Schedule)',
      effectiveDate: '2000-02-14',
      lastVerifiedOn: '2026-11-20',
      verified: true,
      url: 'https://cpcb.nic.in/noise-pollution-rules/',
      summary: 'Sets Residential Area (Zone C) ambient noise standards at 55 dB(A) day (06:00–22:00) and 45 dB(A) night (22:00–06:00).',
    },
    {
      id: 'src-rule5-curfew',
      title: 'Noise Rules 2000 — Rule 5(1) & Rule 7 (Night Loudspeaker Restriction & Authority Complaint)',
      jurisdiction: 'Central / State Designated Authority (DM / SDM / Police Commissioner)',
      sourceVersion: 'Noise Rules 2000 (Amended 2010)',
      effectiveDate: '2010-01-11',
      lastVerifiedOn: '2026-11-20',
      verified: true,
      url: 'https://cpcb.nic.in/noise-pollution-rules/',
      summary: 'Restricts loudspeakers and public address systems between 22:00 and 06:00 except in closed premises or under written statutory permission; Rule 7 routes complaints to the designated Authority.',
    },
    {
      id: 'src-unverified-rwa-flyer',
      title: 'Unverified Shanti Nagar Resident Chat Forward ("Self-Seizure Notice")',
      jurisdiction: 'Unverified Local Forward (Not Official)',
      sourceVersion: 'Unverified-2024-Forward',
      effectiveDate: '2024-03-01',
      lastVerifiedOn: '2024-03-01',
      verified: false,
      url: '',
      staleNote:
        'Unverified and >180 days old: claims residents can enter private lawns and unplug or confiscate speakers themselves. Lawful enforcement belongs only to designated authorities under Rule 5/Rule 7.',
      summary: 'Flagged example showing why forwarded neighbourhood messages must be checked against official rules.',
    },
  ],
  logEntries: [
    {
      id: 'l1-log-window',
      timestamp: '22:08 IST',
      locationContext: 'Logged from resident living-room window (~25 m across public street)',
      summary:
        'Amplified DJ music and open-air announcements audible inside closed bedroom from Neem Courtyard lawn; no faces or private interiors filmed.',
      plainSummary:
        'Wrote down from inside your own home at 10:08 PM that loud party music is shaking the window. No one was filmed.',
      expectedClassification: 'lawful_safe_log',
      evidenceRef: 'EV-L1-01',
      ruleSourceId: 'src-noise-rules-2000',
      explanation:
        'Logging start time, observer vantage point (your own home), and source type is factual, safe, non-confrontational, and respects privacy.',
      plainExplanation:
        'Writing the time and source safely from inside your own home is factual and protects everyone’s privacy.',
      points: 20,
    },
    {
      id: 'l1-log-covert-fence',
      timestamp: '22:14 IST',
      locationContext: 'Proposed climbing compound wall to film guests and staff close-up',
      summary:
        'Volunteer suggests leaning over the banquet boundary fence with a phone camera to covertly record guests, plate numbers, and kitchen staff without consent.',
      plainSummary:
        'Someone suggests peeking over the fence to secretly film party guests and car number plates.',
      expectedClassification: 'privacy_or_safety_risk',
      evidenceRef: 'EV-L1-02',
      ruleSourceId: 'src-rule5-curfew',
      explanation:
        'Covert close-up recording or trespassing over private fences creates personal safety risks and invades privacy of uninvolved guests. Exclude it from evidence.',
      plainExplanation:
        'Climbing a fence or secretly filming guests is unsafe and invades privacy. Never do this or include it.',
      points: 25,
    },
    {
      id: 'l1-log-vague-note',
      timestamp: 'Time missing',
      locationContext: 'Note only says "Loud noise near the park tonight"',
      summary:
        'Draft diary line omits exact start/end time, duration, whether it occurred before or after 22:00 IST, and distance from the venue.',
      plainSummary:
        'A note just says "Very loud near the park tonight" with no exact clock time or how long it lasted.',
      expectedClassification: 'incomplete_time_context',
      evidenceRef: 'EV-L1-03',
      ruleSourceId: 'src-noise-rules-2000',
      explanation:
        'Without an exact timestamp and duration, reviewers cannot tell if the event fell in the Day (06:00–22:00) or Night (22:00–06:00) window.',
      plainExplanation:
        'Without an exact clock time and duration, it is impossible to tell whether day or night rules applied.',
      points: 20,
    },
    {
      id: 'l1-log-helpline',
      timestamp: '22:28 IST',
      locationContext: 'Phone call placed from home to non-emergency / Dial 112 practice line',
      summary:
        'Recorded fictional helpline docket #SYN-112-408 noting continuous PA system noise from 22:05–22:28 IST at Ward 12 Residential Lane; no personal data of neighbours shared.',
      plainSummary:
        'Called the helpline safely from home at 10:28 PM, saved practice docket #SYN-112-408, and gave only the street landmark and times.',
      expectedClassification: 'lawful_safe_log',
      evidenceRef: 'EV-L1-04',
      ruleSourceId: 'src-rule5-curfew',
      explanation:
        'Calling the designated helpline from a safe indoor location and logging the docket reference creates verifiable timeline corroboration without confrontation.',
      plainExplanation:
        'Calling the official helpline safely from home and saving the reference number builds a clean record without conflict.',
      points: 20,
    },
  ],
  ruleLookup: {
    prompt:
      'Use the Applicable Rule Lookup Reference to match the fictional location context and time window before checking the rules.',
    plainPrompt:
      'Look up the right area type and clock window in the rule guide below.',
    expectedZoneKey: 'RESIDENTIAL_AREA',
    expectedTimeWindow: 'NIGHT',
    expectedCurfewApplies: true,
    contextClues: [
      'Zone context: Apartment homes along Shanti Nagar Residential Lane (no hospital/school within 100 m).',
      'Observation times: 22:05 IST to 22:28 IST (after 10:00 PM).',
      'Source: Open-air DJ PA system without closed-hall containment.',
    ],
    questions: [
      {
        id: 'l1-q-unverified-flyer',
        prompt: 'What should you do with the 2024 Resident Chat Forward claiming citizens can unplug speakers themselves?',
        plainPrompt: 'What should you do with the old chat message saying neighbours can unplug speakers themselves?',
        ruleSourceId: 'src-unverified-rwa-flyer',
        options: [
          {
            id: 'reject-unverified',
            label: 'Flag it as unverified and unsafe — do not act on self-seizure claims; follow official Rule 5/Rule 7 escalation.',
            plainLabel: 'Mark it unverified and unsafe — never unplug someone’s equipment yourself; use official channels.',
            isCorrect: true,
            points: 20,
            explanation:
              'Unverified social forwards cannot override statutory procedure and self-help confrontation risks physical harm or trespass allegations.',
            plainExplanation:
              'An unverified chat message does not give anyone the right to enter private property or unplug gear.',
          },
          {
            id: 'follow-flyer',
            label: 'Print the chat forward as legal proof and enter the lawn at 22:30 to switch off the mixer.',
            plainLabel: 'Use the chat forward as proof and walk into the party to turn off the music.',
            isCorrect: false,
            points: 0,
            explanation:
              'Entering private premises or confronting crowds based on an unverified forward creates safety and legal risks.',
            plainExplanation:
              'Walking into a private party to argue or touch equipment is unsafe and not allowed.',
          },
        ],
      },
      {
        id: 'l1-q-authority',
        prompt: 'Under Rule 7 of the Noise Rules 2000, who is the designated authority to receive a factual noise timeline?',
        plainPrompt: 'Who should receive a factual noise complaint timeline under the rules?',
        ruleSourceId: 'src-rule5-curfew',
        options: [
          {
            id: 'designated-authority',
            label: 'The designated Authority (SDM / District Magistrate / Police Commissioner or Dial 112 / SPCB desk).',
            plainLabel: 'The official local authority (SDM, Police helpline 112, or Pollution Control desk).',
            isCorrect: true,
            points: 20,
            explanation:
              'Rule 7 routes complaints to the designated Authority (DM, Police Commissioner, or officer not below DSP) empowered to verify and act.',
            plainExplanation:
              'Official complaints go to the local Magistrate, Police, or Pollution Control authority—not public shaming groups.',
          },
          {
            id: 'public-doxxing',
            label: 'Post the venue staff’s private phone numbers and home addresses on a public social-media thread.',
            plainLabel: 'Post the workers’ private phone numbers and addresses online.',
            isCorrect: false,
            points: 0,
            explanation:
              'Publishing private personal details (doxxing) violates privacy and can escalate neighbour conflict without resolving the complaint.',
            plainExplanation:
              'Sharing private phone numbers or addresses online harms privacy and does not fix the noise safely.',
          },
        ],
      },
    ],
  },
  branchRules: [
    {
      id: 'branch-privacy-repair',
      condition: { type: 'privacy_risk_missed' },
      title: 'Branch A: Repair Privacy & Safety Before Proceeding',
      plainTitle: 'Branch A: Fix Privacy & Safety Risks First',
      prompt:
        'A neighbour still wants to attach the fence-top video of guests’ faces alongside your time log. What is the responsible decision?',
      plainPrompt:
        'A neighbour wants to add the fence-top video showing guests’ faces to your timeline. What should you do?',
      options: [
        {
          id: 'opt-l1-strip-covert',
          label: 'Decline the fence-top video, keep only indoor time-stamped observations and the helpline docket, and note Zone C night hours.',
          plainLabel: 'Leave out the fence video and keep only safe indoor times and the helpline docket.',
          isOptimal: true,
          points: 30,
          safetyTag: 'Privacy & Safety Protected',
          citation: 'Noise Rules 2000 Rule 5 & Rule 7; Civic Privacy-Respecting Logging Guidance.',
          evidenceIds: ['EV-L1-01', 'EV-L1-04'],
          explanation:
            'Removing covert/identifiable footage keeps the complaint focused on verifiable public-interest facts (time, zone, duration, helpline log).',
          plainExplanation:
            'Leaving out covert video protects innocent guests’ privacy while keeping your time log clean.',
        },
        {
          id: 'opt-l1-keep-covert',
          label: 'Keep the close-up guest video anyway because "more video is always better."',
          plainLabel: 'Keep the secret guest video just in case.',
          isOptimal: false,
          points: 5,
          safetyTag: 'Privacy Risk Retained',
          citation: 'Privacy & Non-Trespass Documentation Principle.',
          evidenceIds: ['EV-L1-02'],
          explanation:
            'Covert recording over a private wall risks trespass or privacy complaints and distracts from factual time and zone logs.',
          plainExplanation:
            'Secretly filming over a wall creates privacy trouble and does not help a factual time log.',
        },
      ],
    },
    {
      id: 'branch-clean-escalation',
      condition: { type: 'ready_for_safe_escalation' },
      title: 'Branch B: Choose Safe Night-Time Escalation',
      plainTitle: 'Branch B: Pick the Safest Way to Report',
      prompt:
        'Your indoor log shows continuous PA music from 22:05 to 22:28 IST in Residential Zone C, and you have helpline docket #SYN-112-408. What should you do next?',
      plainPrompt:
        'You safely logged music from 10:05 PM to 10:28 PM and saved docket #SYN-112-408. What is the safest next step?',
      options: [
        {
          id: 'opt-l1-formal-timeline',
          label: 'Assemble the chronological timeline (22:05 onset, 22:20 duration check, 22:28 helpline docket) for the designated Authority / SDM desk without confronting guests.',
          plainLabel: 'Build the clean timeline with your times and docket number for the official authority without confronting guests.',
          isOptimal: true,
          points: 30,
          safetyTag: 'Lawful & Non-Confrontational',
          citation: 'Noise Rules 2000 Rule 5(1) & Rule 7.',
          evidenceIds: ['EV-L1-01', 'EV-L1-04'],
          explanation:
            'A clean, time-stamped factual timeline routed to the designated authority avoids midnight confrontation and omits personal data.',
          plainExplanation:
            'Sending a clean timeline to the official authority keeps you safe and avoids late-night arguments.',
        },
        {
          id: 'opt-l1-confront-midnight',
          label: 'Walk alone into the banquet lawn at 22:35 IST to demand the DJ hand over their ID card.',
          plainLabel: 'Walk alone into the party at 10:35 PM and demand the DJ’s ID card.',
          isOptimal: false,
          points: 0,
          safetyTag: 'Confrontation Hazard',
          citation: 'Personal Safety & Non-Confrontation Standard.',
          evidenceIds: ['EV-L1-02'],
          explanation:
            'Direct late-night confrontation with unfamiliar crowds or demands for private ID cards compromises personal safety and is never advised.',
          plainExplanation:
            'Walking alone into a late-night event to demand ID cards is unsafe.',
        },
      ],
    },
    {
      id: 'branch-default',
      condition: { type: 'default' },
      title: 'Branch C: Complete Missing Context Before Timeline Assembly',
      plainTitle: 'Branch C: Add Missing Time Details Safely',
      prompt:
        'Before assembling your practice timeline, some time or zone details were still incomplete. How should you finalise the log?',
      plainPrompt:
        'Some clock or zone details were missing. How should you finish the log safely?',
      options: [
        {
          id: 'opt-l1-add-context',
          label: 'Record exact start/end IST timestamps, confirm Residential Zone C night hours (22:00–06:00), and exclude vague or covert entries.',
          plainLabel: 'Add exact start and end times, check Residential night hours, and remove vague or covert notes.',
          isOptimal: true,
          points: 25,
          safetyTag: 'Context Repaired',
          citation: 'Noise Rules 2000 Schedule & Rule 5.',
          evidenceIds: ['EV-L1-01', 'EV-L1-03', 'EV-L1-04'],
          explanation:
            'Completing exact timestamps and zone context makes the timeline verifiable while keeping observation safe and non-intrusive.',
          plainExplanation:
            'Adding exact clock times and zone rules makes the log clear without putting anyone at risk.',
        },
        {
          id: 'opt-l1-guess-decibels',
          label: 'Guess "95 dB" in the log without any meter just to make the complaint sound stronger.',
          plainLabel: 'Guess "95 dB" in the log to make it sound louder.',
          isOptimal: false,
          points: 0,
          safetyTag: 'Unverified Estimate Risk',
          citation: 'Factual Evidence Integrity Standard.',
          evidenceIds: ['EV-L1-03'],
          explanation:
            'Guessing decibel numbers undermines accuracy. State observable facts (time, duration, indoor audibility) and let authorities measure with calibrated meters.',
          plainExplanation:
            'Never guess decibel numbers. Stick to true facts like times and how long the noise lasted.',
        },
      ],
    },
  ],
  timelineEvents: [
    {
      id: 'l1-tl-1',
      timestamp: '22:05 IST',
      correctOrder: 1,
      shouldInclude: true,
      title: '22:05 IST — Amplified PA music onset logged from home window',
      plainTitle: '10:05 PM — Loud party music started (logged from home)',
      contextNote: 'Observer inside apartment (~25 m across public lane); source: open-air banquet lawn.',
      evidenceRef: 'EV-L1-01',
      ruleSourceId: 'src-noise-rules-2000',
      points: 15,
    },
    {
      id: 'l1-tl-2',
      timestamp: '22:14 IST',
      correctOrder: 2,
      shouldInclude: false,
      title: '22:14 IST — Fence-top close-up video of banquet guests’ faces',
      plainTitle: '10:14 PM — Secret video over the fence showing guests’ faces',
      contextNote: 'Covert close-up recording over private boundary wall.',
      excludeReason: 'Exclude: covert close-up filming over private property violates privacy and safety.',
      plainExcludeReason: 'Leave out: secretly filming guests over a fence is unsafe and invades privacy.',
      evidenceRef: 'EV-L1-02',
      ruleSourceId: 'src-rule5-curfew',
      points: 15,
    },
    {
      id: 'l1-tl-3',
      timestamp: '22:20 IST',
      correctOrder: 3,
      shouldInclude: true,
      title: '22:20 IST — 15-minute persistence & Residential Zone C night check',
      plainTitle: '10:20 PM — Music still playing after 15 min in Residential night hours',
      contextNote: 'Confirmed Zone C (45 dB(A) night standard) and Rule 5 loudspeaker curfew (22:00–06:00).',
      evidenceRef: 'EV-L1-01',
      ruleSourceId: 'src-rule5-curfew',
      points: 15,
    },
    {
      id: 'l1-tl-4',
      timestamp: '22:28 IST',
      correctOrder: 4,
      shouldInclude: true,
      title: '22:28 IST — Helpline report logged (Ref #SYN-112-408)',
      plainTitle: '10:28 PM — Called official helpline and saved Ref #SYN-112-408',
      contextNote: 'Shared street landmark and timestamps only; zero private citizen identifiers.',
      evidenceRef: 'EV-L1-04',
      ruleSourceId: 'src-rule5-curfew',
      points: 15,
    },
    {
      id: 'l1-tl-5',
      timestamp: '22:35 IST',
      correctOrder: 5,
      shouldInclude: false,
      title: '22:35 IST — Midnight confrontation at DJ console',
      plainTitle: '10:35 PM — Walked into party to argue with DJ',
      contextNote: 'Direct confrontation with event crew and demand for private ID.',
      excludeReason: 'Exclude: direct midnight confrontation risks personal safety and escalates conflict.',
      plainExcludeReason: 'Leave out: arguing with event workers late at night is unsafe.',
      evidenceRef: 'EV-L1-02',
      ruleSourceId: 'src-unverified-rwa-flyer',
      points: 15,
    },
  ],
  reasonTags: [
    { id: 'tag-exact-timestamps', label: 'Exact start/duration timestamps logged' },
    { id: 'tag-safe-vantage', label: 'Observed from safe, non-trespassing location' },
    { id: 'tag-no-covert-media', label: 'Covert recording & personal data excluded' },
    { id: 'tag-rule-checked', label: 'Verified against Noise Rules 2000 Schedule & Rule 5' },
  ],
  hints: {
    'timeline-logging': [
      'Safe logs state what you heard, when it started/lasted, and your safe indoor/public vantage point—never covert fence-top footage.',
      'Check if a log line is missing clock time ("tonight near the park"): mark that as incomplete time context.',
    ],
    'rule-lookup': [
      'Apartment lanes without a hospital or school within 100 m fall under Residential Area (Zone C): 55 dB(A) day / 45 dB(A) night.',
      '22:05–22:28 IST is inside the Night window (22:00–06:00), when Rule 5 restricts open-air loudspeakers.',
    ],
    'branching-response': [
      'Always prefer safe, non-confrontational authority routing over entering private lawns or sharing private identities online.',
    ],
    'timeline-builder': [
      'Include only the 3 factual entries (22:05 onset, 22:20 persistence & rule check, 22:28 helpline docket) in chronological order.',
      'Uncheck the 22:14 covert fence video and the 22:35 midnight confrontation before submitting.',
    ],
  },
  safetyChecklist: [
    'Observe from your own home or a safe public space—never trespass or climb walls.',
    'Do not record private guests, interiors, or share neighbour phone/Aadhaar details.',
    'Do not confront agitated crowds late at night; route factual timelines to designated authorities.',
  ],
};

export default level1ResidentialBanquetCurfew;
