export const level3MixedCommercialDgEscalation = {
  id: 'level3-mixed-commercial-dg-escalation',
  slug: 'level3-mixed-commercial-dg-escalation',
  schemaVersion: '1.0.0',
  dataVersion: '2026.12.1',
  level: 3,
  levelLabel: 'Level 3 · Mixed Corridor & Escalation',
  estimatedMinutes: '8–10 min (Untimed)',
  synthetic: true,
  fictionalLocation: 'Fictional Ward 7 · Station Bazaar Commercial Corridor & Back-Lane Residences',
  jurisdiction: 'Synthetic Municipal Practice · Commercial Zone B & CPCB DG Enclosure Norms',
  title: 'Mixed Commercial DG Set & Escalation Branch',
  plainTitle: 'Document Unenclosed Generator Noise Safely',
  subtitle:
    'Distinguish an enclosed emergency blood-bank backup from an unenclosed commercial generator running past 23:00 IST, reject doxxing posters, and route an evidence-backed complaint.',
  plainSubtitle:
    'Separate a quiet enclosed emergency generator from a noisy open commercial generator late at night, avoid sharing owner personal details, and build a safe complaint timeline.',
  summary:
    'During an evening power outage in fictional Ward 7 (Station Bazaar), a cold-storage shop runs an unenclosed diesel generator from 20:30 past 23:15 IST facing residential back-lanes, while a blood bank briefly runs an enclosed emergency DG set. Learn to separate sources accurately, handle unverified social-media claims, and choose lawful escalation.',
  plainSummary:
    'During a power cut in Station Bazaar, a cold-storage shop runs a loud open generator past 11:15 PM near homes, while a blood bank runs a covered emergency generator. Practice logging facts fairly without sharing private owner details.',
  fictionalNotice:
    'Synthetic scenario only. Station Bazaar, Ward 7, and docket #SYN-SPCB-703 are fictional. Never enter Aadhaar, PAN, OTPs, passwords, or bank/UPI details.',
  ruleSources: [
    {
      id: 'src-commercial-zone-b',
      title: 'Noise Rules 2000 — Schedule (Commercial Area Zone B Standards)',
      jurisdiction: 'Central / State Commercial & Mixed-Use Corridor',
      sourceVersion: 'Noise Rules 2000 (Schedule Zone B)',
      effectiveDate: '2000-02-14',
      lastVerifiedOn: '2026-11-28',
      verified: true,
      url: 'https://cpcb.nic.in/noise-pollution-rules/',
      summary: 'Sets Commercial Area (Zone B) limits at 65 dB(A) day (06:00–22:00) and 55 dB(A) night (22:00–06:00); boundary receptors in adjoining residential lanes remain protected.',
    },
    {
      id: 'src-cpcb-dg-norms',
      title: 'CPCB Acoustic Enclosure Norms for Diesel Generator (DG) Sets (G.S.R. 371(E))',
      jurisdiction: 'Central Pollution Control Board / SPCB Enforcement',
      sourceVersion: 'CPCB DG Acoustic Standard',
      effectiveDate: '2002-05-17',
      lastVerifiedOn: '2026-11-28',
      verified: true,
      url: 'https://cpcb.nic.in/noise-pollution-rules/',
      summary: 'Requires diesel generator sets up to 1000 kVA to have an acoustic enclosure achieving at least 25 dB(A) insertion loss and meeting 75 dB(A) at 1 m under prescribed test conditions.',
    },
    {
      id: 'src-unverified-social-thread',
      title: 'Unverified Social Thread ("All Backup Generators Banned During Outages")',
      jurisdiction: 'Unverified Social Media Post',
      sourceVersion: 'Social-Post-2025-05',
      effectiveDate: '2025-05-01',
      lastVerifiedOn: '2025-05-01',
      verified: false,
      url: '',
      staleNote:
        'Unverified & >180 days old: falsely claims all emergency backup generators are illegal during feeder outages. Essential medical/blood-bank units with compliant acoustic enclosures are treated differently from unenclosed commercial units.',
      summary: 'Unverified social post conflating compliant emergency backup with unenclosed DG violations.',
    },
  ],
  logEntries: [
    {
      id: 'l3-log-unenclosed-dg',
      timestamp: '20:30–23:15 IST',
      locationContext: 'Observed from public back-lane intersection 12 m from rear service alley',
      summary:
        'Cold-storage unit operating an open-frame DG set (no acoustic canopy/hood visible from public alley) continuously across evening and past 22:00 IST night threshold into 23:15 IST.',
      plainSummary:
        'From the public back-lane at 8:30 PM to 11:15 PM, logged an open generator with no sound cover running past 10:00 PM near homes.',
      expectedClassification: 'lawful_safe_log',
      evidenceRef: 'EV-L3-01',
      ruleSourceId: 'src-cpcb-dg-norms',
      explanation:
        'Noting from a public alley that the commercial DG set lacks an acoustic enclosure and ran across the 22:00 IST transition into 23:15 IST is factual and safe.',
      plainExplanation:
        'Noting from a public lane that the generator has no sound cover and ran past 10:00 PM is accurate and safe.',
      points: 20,
    },
    {
      id: 'l3-log-owner-doxx',
      timestamp: '22:45 IST',
      locationContext: 'Draft neighbour poster with shop owner’s home address & leaked ID digits',
      summary:
        'A neighbour proposes printing flyers with the shop owner’s home address, personal phone number, and alleged Aadhaar/GST slip to paste on electric poles.',
      plainSummary:
        'A neighbour wants to paste flyers on street poles with the shop owner’s home address and private ID digits.',
      expectedClassification: 'privacy_or_safety_risk',
      evidenceRef: 'EV-L3-02',
      ruleSourceId: 'src-commercial-zone-b',
      explanation:
        'Publicly posting private home addresses, personal numbers, or identity digits (doxxing) violates privacy, risks harassment, and damages lawful complaint standing.',
      plainExplanation:
        'Pasting someone’s private home address or ID digits on poles harms privacy and can trigger harassment.',
      points: 25,
    },
    {
      id: 'l3-log-bloodbank-mixup',
      timestamp: '21:10 IST',
      locationContext: 'Note blames every generator on the street without checking source or enclosure',
      summary:
        'Entry lumps together the blood bank’s enclosed essential backup (running 15 min during switchover) with the cold-storage shop’s unenclosed 3-hour run, without noting times or enclosure presence.',
      plainSummary:
        'Note blames "every generator on the street" without checking which one has a sound cover or how long each ran.',
      expectedClassification: 'incomplete_time_context',
      evidenceRef: 'EV-L3-03',
      ruleSourceId: 'src-cpcb-dg-norms',
      explanation:
        'Responsible documentation separates distinct sources, notes whether an acoustic hood is fitted, and records exact run windows.',
      plainExplanation:
        'A fair log tells apart an enclosed medical backup from an open commercial generator and records exact times.',
      points: 20,
    },
    {
      id: 'l3-log-spcb-docket',
      timestamp: '23:20 IST',
      locationContext: 'Logged from resident home via municipal / SPCB pollution grievance portal',
      summary:
        'Submitted factual observation docket #SYN-SPCB-703 citing Commercial Zone B night window (22:00–06:00), missing DG acoustic hood, and back-lane residential proximity; no private PII attached.',
      plainSummary:
        'Submitted an online complaint (#SYN-SPCB-703) from home noting the missing sound cover, night hours, and shop landmark—with no private personal details.',
      expectedClassification: 'lawful_safe_log',
      evidenceRef: 'EV-L3-04',
      ruleSourceId: 'src-cpcb-dg-norms',
      explanation:
        'Routing the non-identifying timeline to the Municipal / SPCB Pollution Desk creates an accountable audit trail without night confrontation.',
      plainExplanation:
        'Filing through the official pollution portal from home builds a clean record without late-night conflict.',
      points: 20,
    },
  ],
  ruleLookup: {
    prompt:
      'Match Commercial Zone B and the post-22:00 IST night window, then evaluate the unverified social thread and CPCB DG enclosure norms.',
    plainPrompt:
      'Select Commercial area and Night window for 22:00–23:20 IST, then answer the generator rule checks.',
    expectedZoneKey: 'COMMERCIAL_AREA',
    expectedTimeWindow: 'NIGHT',
    expectedCurfewApplies: false,
    contextClues: [
      'Corridor zoning: Station Bazaar Commercial Area (Zone B: 65 dB(A) day / 55 dB(A) night) bordering residential back-lanes.',
      'Key observation phase: Continued past 22:00 IST through 23:20 IST (Night window).',
      'Note: DG sets are governed by CPCB acoustic-enclosure norms rather than Rule 5 loudspeaker curfew.',
    ],
    questions: [
      {
        id: 'l3-q-social-rumour',
        prompt: 'What is wrong with the unverified social thread claiming all backup generators are banned during outages?',
        plainPrompt: 'Why is the social post claiming "all backup generators are illegal during power cuts" wrong?',
        ruleSourceId: 'src-unverified-social-thread',
        options: [
          {
            id: 'distinguish-enclosure-essential',
            label: 'It is unverified: compliant acoustic-enclosed DG sets (and essential health backups) are distinct from unenclosed commercial DG sets exceeding night standards.',
            plainLabel: 'It is unverified: covered generators and hospital/blood-bank backups follow different checks than open, uncovered shop generators.',
            isCorrect: true,
            points: 20,
            explanation:
              'CPCB norms require acoustic enclosures (25 dB(A) insertion loss) and compliance with ambient limits rather than a blanket ban on essential medical backup.',
            plainExplanation:
              'Rules check whether a generator has an acoustic cover and meets noise limits—not a blanket ban on emergency medical power.',
          },
          {
            id: 'ban-all-generators',
            label: 'Demand the blood bank shut down its enclosed backup generator immediately too.',
            plainLabel: 'Demand the blood bank turn off its covered emergency power too.',
            isCorrect: false,
            points: 0,
            explanation:
              'Targeting essential health backup without checking acoustic compliance harms public safety and misapplies CPCB DG norms.',
            plainExplanation:
              'Asking a blood bank to cut essential enclosed power puts patients at risk.',
          },
        ],
      },
      {
        id: 'l3-q-enclosure-check',
        prompt: 'Under CPCB DG Set norms, what factual detail from a public alley most helps an SPCB/municipal inspector?',
        plainPrompt: 'What safe public detail about the generator helps an inspector most?',
        ruleSourceId: 'src-cpcb-dg-norms',
        options: [
          {
            id: 'note-missing-enclosure',
            label: 'Whether an acoustic hood/enclosure is absent, exact run duration across day/night hours, and distance to neighbouring homes.',
            plainLabel: 'Whether the sound cover is missing, exact run times, and how close it sits to homes.',
            isCorrect: true,
            points: 20,
            explanation:
              'Inspectors check acoustic enclosure compliance (min 25 dB(A) insertion loss) and Zone B night standards (55 dB(A)) at the boundary.',
            plainExplanation:
              'Telling inspectors about the missing sound cover, run times, and distance to homes helps them check the exact rule.',
          },
          {
            id: 'enter-utility-room',
            label: 'Enter the shop’s private rear utility room at night to open the generator panel.',
            plainLabel: 'Walk into the shop’s rear utility room at night to inspect the engine yourself.',
            isCorrect: false,
            points: 0,
            explanation:
              'Entering private electrical/generator rooms risks electrocution, burns, and trespass.',
            plainExplanation:
              'Entering someone’s generator room is dangerous and trespassing.',
          },
        ],
      },
    ],
  },
  branchRules: [
    {
      id: 'branch-l3-doxxing-guard',
      condition: { type: 'privacy_risk_missed' },
      title: 'Branch A: Stop Doxxing Flyers & Separate Sources',
      plainTitle: 'Branch A: Stop Private Flyers & Separate Sources',
      prompt:
        'Neighbours are still about to paste flyers with the owner’s private address and mix up the blood bank with the cold-storage unit. How do you step in responsibly?',
      plainPrompt:
        'Neighbours still want to paste flyers with private details and blame the blood bank too. What should you do?',
      options: [
        {
          id: 'opt-l3-stop-flyers',
          label: 'Advise against posting private details, keep the timeline strictly about the unenclosed commercial DG set (20:30–23:15 IST), and file via #SYN-SPCB-703.',
          plainLabel: 'Stop the private flyers, log only the uncovered shop generator times, and use official docket #SYN-SPCB-703.',
          isOptimal: true,
          points: 30,
          safetyTag: 'Privacy & Source Accuracy Restored',
          citation: 'CPCB DG Acoustic Norms & Zone B Schedule; Civic Privacy Standard.',
          evidenceIds: ['EV-L3-01', 'EV-L3-04'],
          explanation:
            'Protecting private personal data and distinguishing the unenclosed commercial unit keeps the complaint lawful, fair, and actionable.',
          plainExplanation:
            'Stopping private flyers and focusing only on the uncovered shop generator keeps everyone safe and fair.',
        },
        {
          id: 'opt-l3-allow-flyers',
          label: 'Print the flyers without your name on them so nobody knows who posted them.',
          plainLabel: 'Paste the private flyers anonymously.',
          isOptimal: false,
          points: 0,
          safetyTag: 'Doxxing Risk',
          citation: 'Privacy-Respecting Documentation Policy.',
          evidenceIds: ['EV-L3-02'],
          explanation:
            'Anonymous doxxing still harms privacy and escalates neighbourhood hostility without solving acoustic compliance.',
          plainExplanation:
            'Pasting private details anonymously still harms people and does not fix the generator.',
        },
      ],
    },
    {
      id: 'branch-l3-escalation-choice',
      condition: { type: 'ready_for_safe_escalation' },
      title: 'Branch B: Multi-Channel Lawful Escalation Trade-Off',
      plainTitle: 'Branch B: Pick the Best Official Reporting Step',
      prompt:
        'You verified the unenclosed commercial DG run (20:30–23:15 IST), excluded the compliant blood-bank backup, and saved docket #SYN-SPCB-703. How should you follow up?',
      plainPrompt:
        'You logged the uncovered shop generator (8:30–11:15 PM), left out the blood bank’s covered unit, and saved #SYN-SPCB-703. What next?',
      options: [
        {
          id: 'opt-l3-spcb-sdm-bundle',
          label: 'Submit the chronological timeline (highlighting missing acoustic enclosure, 22:00–23:15 night hours, and SPCB docket) to the Municipal / SPCB / SDM desk and request acoustic-hood verification.',
          plainLabel: 'Send the clean timeline with the missing sound cover, late-night hours, and docket #SYN-SPCB-703 to the Pollution / SDM desk.',
          isOptimal: true,
          points: 30,
          safetyTag: 'Evidence-Backed Lawful Escalation',
          citation: 'CPCB DG Acoustic Standard & Noise Rules 2000 Zone B / Rule 7.',
          evidenceIds: ['EV-L3-01', 'EV-L3-04'],
          explanation:
            'Pairing exact night timestamps with the observed lack of an acoustic hood lets inspectors check both Zone B night limits and CPCB DG enclosure compliance.',
          plainExplanation:
            'Sharing exact night times and the missing sound cover lets inspectors check the right rules safely.',
        },
        {
          id: 'opt-l3-cut-fuel-line',
          label: 'Ask local volunteers to block the shop’s rear shutter until the owner signs an apology.',
          plainLabel: 'Gather neighbours to block the shop’s back door until the owner signs an apology.',
          isOptimal: false,
          points: 0,
          safetyTag: 'Confrontation & Obstruction Risk',
          citation: 'Non-Confrontation & Public Safety Standard.',
          evidenceIds: ['EV-L3-02'],
          explanation:
            'Physically blocking commercial entrances or coercing signatures is unsafe and unlawful.',
          plainExplanation:
            'Blocking shop doors or forcing people to sign apologies is unsafe.',
        },
      ],
    },
    {
      id: 'branch-l3-default',
      condition: { type: 'default' },
      title: 'Branch C: Separate Sources & Verify DG Rules',
      plainTitle: 'Branch C: Separate the Two Generators First',
      prompt:
        'Your draft still mixes up the two generators or leaves out enclosure observations. How should you clean up the record?',
      plainPrompt:
        'Your notes still mix up the two generators or miss the sound-cover check. How should you fix them?',
      options: [
        {
          id: 'opt-l3-separate-sources',
          label: 'Separate the unenclosed cold-storage DG set from the enclosed blood-bank backup, record 20:30–23:15 IST times, and drop private owner data.',
          plainLabel: 'Log only the uncovered shop generator with its 8:30–11:15 PM times and drop any private owner details.',
          isOptimal: true,
          points: 25,
          safetyTag: 'Source Attribution Cleaned',
          citation: 'CPCB DG Acoustic Norms & Noise Rules 2000.',
          evidenceIds: ['EV-L3-01', 'EV-L3-03', 'EV-L3-04'],
          explanation:
            'Clear source separation avoids unfair complaints against essential enclosed backup while keeping focus on the unenclosed commercial unit.',
          plainExplanation:
            'Separating the two generators makes your timeline fair and accurate.',
        },
        {
          id: 'opt-l3-keep-mixed',
          label: 'Leave all generators grouped together because "they are on the same road."',
          plainLabel: 'Leave all generators lumped together.',
          isOptimal: false,
          points: 5,
          safetyTag: 'Inaccurate Source Attribution',
          citation: 'Factual Timeline Standard.',
          evidenceIds: ['EV-L3-03'],
          explanation:
            'Lumping distinct sources together weakens factual reliability during inspection.',
          plainExplanation:
            'Mixing different generators makes it hard for inspectors to verify.',
        },
      ],
    },
  ],
  timelineEvents: [
    {
      id: 'l3-tl-1',
      timestamp: '20:30 IST',
      correctOrder: 1,
      shouldInclude: true,
      title: '20:30 IST — Unenclosed commercial DG set started in rear service alley',
      plainTitle: '8:30 PM — Uncovered commercial generator started in rear alley',
      contextNote: 'Observed from public intersection (12 m); no acoustic hood visible; distinct from blood bank’s enclosed unit.',
      evidenceRef: 'EV-L3-01',
      ruleSourceId: 'src-cpcb-dg-norms',
      points: 15,
    },
    {
      id: 'l3-tl-2',
      timestamp: '21:10 IST',
      correctOrder: 2,
      shouldInclude: false,
      title: '21:10 IST — Complaint demanding blood bank shut down enclosed backup',
      plainTitle: '9:10 PM — Demand that blood bank turn off covered emergency generator',
      contextNote: 'Based on unverified social thread claiming all backup power is banned.',
      excludeReason: 'Exclude: based on unverified social rumour; essential enclosed medical backup is distinct.',
      plainExcludeReason: 'Leave out: based on an unverified post; covered blood-bank backup is different.',
      evidenceRef: 'EV-L3-03',
      ruleSourceId: 'src-unverified-social-thread',
      points: 15,
    },
    {
      id: 'l3-tl-3',
      timestamp: '22:05 IST',
      correctOrder: 3,
      shouldInclude: true,
      title: '22:05 IST — Unenclosed DG run continues past Commercial Zone B night threshold',
      plainTitle: '10:05 PM — Uncovered generator still running after 10:00 PM night limit',
      contextNote: 'Zone B night limit is 55 dB(A) (22:00–06:00); adjoining residential back-lane affected.',
      evidenceRef: 'EV-L3-01',
      ruleSourceId: 'src-commercial-zone-b',
      points: 15,
    },
    {
      id: 'l3-tl-4',
      timestamp: '22:45 IST',
      correctOrder: 4,
      shouldInclude: false,
      title: '22:45 IST — Neighbour flyer with shop owner’s home address & ID digits',
      plainTitle: '10:45 PM — Street flyer with owner’s home address and private ID digits',
      contextNote: 'Proposed doxxing flyer for electric poles.',
      excludeReason: 'Exclude: posting private addresses or identity numbers violates privacy and safety.',
      plainExcludeReason: 'Leave out: posting private addresses or ID digits harms privacy.',
      evidenceRef: 'EV-L3-02',
      ruleSourceId: 'src-commercial-zone-b',
      points: 15,
    },
    {
      id: 'l3-tl-5',
      timestamp: '23:20 IST',
      correctOrder: 5,
      shouldInclude: true,
      title: '23:20 IST — Non-identifying SPCB/Municipal docket #SYN-SPCB-703 filed',
      plainTitle: '11:20 PM — Filed clean online docket #SYN-SPCB-703 from home',
      contextNote: 'Requests acoustic enclosure inspection and Zone B night compliance check without PII.',
      evidenceRef: 'EV-L3-04',
      ruleSourceId: 'src-cpcb-dg-norms',
      points: 15,
    },
  ],
  reasonTags: [
    { id: 'tag-source-separated', label: 'Separated unenclosed commercial DG from enclosed medical backup' },
    { id: 'tag-enclosure-noted', label: 'Noted missing acoustic enclosure from public lane' },
    { id: 'tag-no-doxxing', label: 'Blocked private address / ID flyers' },
    { id: 'tag-official-docket', label: 'Routed via SPCB / Municipal docket #SYN-SPCB-703' },
  ],
  hints: {
    'timeline-logging': [
      'Public-alley observations of the unenclosed commercial DG and the SPCB docket are lawful; flyers with private owner details are a privacy risk.',
      'An entry that blames all generators together without noting enclosures or times is incomplete time context.',
    ],
    'rule-lookup': [
      'Station Bazaar is Commercial Area (Zone B): 65 dB(A) day / 55 dB(A) night. The continuing run after 22:00 IST falls in the Night window.',
      'DG sets are evaluated under CPCB acoustic enclosure rules rather than loudspeaker curfews.',
    ],
    'branching-response': [
      'Always reject anonymous doxxing or blocking shop doors; route clean timestamps and acoustic-hood observations to SPCB/SDM.',
    ],
    'timeline-builder': [
      'Include the 3 accurate entries (20:30 onset, 22:05 night transition, 23:20 SPCB docket) in chronological order.',
      'Exclude the 21:10 blood-bank mix-up and the 22:45 doxxing flyer.',
    ],
  },
  safetyChecklist: [
    'Never trespass into commercial rear utility rooms or photograph/publish owner personal data.',
    'Distinguish essential enclosed emergency power from unenclosed commercial noise sources.',
    'Reject unverified social-media legal claims and avoid physical confrontation or door blocking.',
  ],
};

export default level3MixedCommercialDgEscalation;
