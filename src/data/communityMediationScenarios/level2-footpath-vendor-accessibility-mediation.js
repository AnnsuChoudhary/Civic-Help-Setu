import {
  DATA_VERSION,
  DEFAULT_SCORING_RUBRIC,
  SCHEMA_VERSION,
} from './schemas.js';

export const level2FootpathVendorAccessibilityMediation = {
  id: 'level2-footpath-vendor-accessibility-mediation',
  slug: 'footpath-vendor-accessibility',
  issue: 3560,
  schemaVersion: SCHEMA_VERSION,
  dataVersion: DATA_VERSION,
  status: 'active',
  level: 'level2',
  levelNumber: 2,
  difficultyLabel: 'Level 2 · Intermediate Mediation',
  plainLanguageDifficultyLabel: 'Level 2 · Step-Up Practice',
  estimatedMinutes: 11,
  untimed: true,
  domain: 'public_space_livelihood',
  domainLabel: 'Footpath Access & Street Vending',
  plainLanguageDomainLabel: 'Safe Sidewalk & Street Cart Sharing',
  title: 'Market Chowk Footpath Clearance & Street Vendor Livelihood Mediation',
  plainLanguageTitle: 'Market Sidewalk Sharing: Wheelchair Clearance & Vegetable Cart',
  subtitle:
    'Balance wheelchair/tactile path clearance with protected street vending rights, counter unilateral eviction threats, and flag unverified local circulars.',
  plainLanguageSubtitle:
    'Practice helping a wheelchair commuter, a vegetable cart vendor, and a shop owner agree on safe sidewalk space without illegal threats.',
  summary:
    'At fictional Sabzi Bazaar Gate 2 (Case #SYN-MED-204), hardware shop owner Alok Jain threatens to have licensed vendor Rameshwar Sahu removed unless he packs up completely, while wheelchair commuter Meera Nair cannot pass through crates blocking the tactile strip. Facilitate a safe, accessible, non-binding local arrangement.',
  plainLanguageSummary:
    'In this made-up market story, vegetable crates block the wheelchair path outside a hardware shop. The shop owner threatens to get the cart thrown out. Help everyone find a fair, non-binding way to keep the path clear without losing livelihoods.',
  fictionalProfile: {
    caseCode: 'SYN-MED-204',
    venue: 'Ward 8 Community Hall Accessible Ground Room (Ramp + Hearing Loop, Fictional)',
    locality: 'Sabzi Bazaar Gate 2, Ward 8, Navnagar (Fictional)',
    syntheticNotice:
      'Synthetic practice fixture: all vendors, shopkeepers, commuters, and market names are 100% fictional.',
  },
  jurisdiction:
    'India (Street Vendors Act, 2014; Rights of Persons with Disabilities Act, 2016; Town Vending Committee guidelines)',
  sourceVersion: 'Street-Vendors-2014 / RPwD-2016 / v2026.12',
  effectiveDate: '2014-05-01',
  fictionalNotice:
    'Practice only — 100% fictional market dispute. Never enter real vendor IDs, Aadhaar, bank details, passwords, or OTPs.',
  educationalDisclaimer:
    'Non-binding educational practice only: scores and draft terms never decide vending legality, disability certification, or municipal enforcement.',
  claimsLegalDetermination: false,
  claimsEligibilityDecision: false,
  isCredibilityScore: false,
  isRiskAssessment: false,
  parties: [
    {
      id: 'party-meera',
      name: 'Meera Nair (Fictional Commuter)',
      role: 'Daily wheelchair commuter & local accessibility advocate',
      plainLanguageRole: 'Daily commuter using a wheelchair',
      perspective:
        'Needs at least 1.5 metres of unobstructed, level path over the tactile strip to reach the bus stop safely without rolling into traffic.',
      plainLanguagePerspective:
        'Needs a clear 1.5-metre path on the sidewalk so her wheelchair does not have to go onto the busy road.',
      powerContext:
        'Often dismissed by market traders as "one person inconveniencing commerce"; needs safety issues treated as non-negotiable accessibility.',
      plainLanguagePowerContext:
        'Traders sometimes brush off her safety needs; her right to safe passage must be protected.',
      accessibilityNeeds:
        'Wheelchair-accessible meeting room (ramp, 900mm door), seated eye-level circle, tactile path diagram.',
      plainLanguageAccessibilityNeeds:
        'Step-free ramp into the meeting room and a simple sidewalk map.',
    },
    {
      id: 'party-ramesh',
      name: 'Rameshwar Sahu (Fictional Street Vendor)',
      role: 'Licensed stationary vegetable cart vendor (Certificate SYN-TV-88)',
      plainLanguageRole: 'Licensed vegetable cart seller',
      perspective:
        'Relies on morning footfall near Gate 2 to feed his family and fears arbitrary confiscation of produce if pushed onto an empty back lane.',
      plainLanguagePerspective:
        'Needs morning shoppers near the gate to earn a living and fears losing his cart and vegetables.',
      powerContext:
        'Lower economic leverage against formal shop owners and fears police/municipal harassment if he speaks against Alok.',
      plainLanguagePowerContext:
        'Has less money and power than the shop owner and fears being reported unfairly.',
      accessibilityNeeds:
        'Plain-language explanation (no legalese), oral read-aloud of proposed terms, short break to cover cart.',
      plainLanguageAccessibilityNeeds:
        'Simple words, reading terms aloud, and a 5-minute break to check his cart.',
    },
    {
      id: 'party-alok',
      name: 'Alok Jain (Fictional Shop Owner)',
      role: 'Hardware shopfront owner citing an unverified trader-association WhatsApp memo',
      plainLanguageRole: 'Hardware shop owner holding an unverified WhatsApp note',
      perspective:
        'Wants clear customer sightlines and loading access at his shop shutter between 10 AM and 12 PM.',
      plainLanguagePerspective:
        'Wants space in front of his shop shutter clear for customers and morning deliveries.',
      powerContext:
        'Holds higher financial status and claims a "private trader memo" bans all carts within 50 feet.',
      plainLanguagePowerContext:
        'Has more money and claims an unverified trader note lets him ban carts completely.',
      accessibilityNeeds: 'Clear factual distinction between verified law and unverified private memos.',
      plainLanguageAccessibilityNeeds: 'Clear explanation of real rules versus unverified WhatsApp notes.',
    },
  ],
  groundRules: [
    {
      id: 'gr-no-threats',
      label: 'Zero eviction threats, confiscation threats, or shaming during mediation',
      plainLanguageLabel: 'No threats to throw anyone out or seize carts',
      rationale: 'Power threats destroy free consent and breach community mediation safeguards.',
      plainLanguageRationale: 'Threats stop people from talking honestly.',
      required: true,
    },
    {
      id: 'gr-accessible-turns',
      label: 'Equal 3-minute speaking turns with visual sidewalk clearance map on table',
      plainLanguageLabel: 'Equal 3-minute turns while everyone looks at the same sidewalk map',
      rationale: 'Grounds the talk in physical measurements rather than personal blame.',
      plainLanguageRationale: 'Helps everyone see the exact path width fairly.',
      required: true,
    },
    {
      id: 'gr-verified-sources-only',
      label: 'Separate verified statutory guidelines from unverified association memos',
      plainLanguageLabel: 'Check which rules are real official rules and which are unverified notes',
      rationale: 'Prevents powerful parties from using unverified flyers as fake legal authority.',
      plainLanguageRationale: 'Stops anyone from using unverified WhatsApp notes as law.',
      required: true,
    },
  ],
  accessibilityAccommodations: [
    {
      id: 'acc-ramp-venue',
      label: 'Hold session in ramped ground-floor Ward Hall with 900mm doorway & eye-level chairs',
      plainLanguageLabel: 'Meet in a step-free room with a wide door and chairs at eye level',
      category: 'Physical',
      detail: 'Ensures Meera can enter independently and sit at equal eye level with all participants.',
      plainLanguageDetail: 'Lets wheelchair users enter easily and sit comfortably.',
    },
    {
      id: 'acc-oral-readback',
      label: 'Read every proposed measurement and draft line aloud in plain language',
      plainLanguageLabel: 'Read every line aloud in simple words',
      category: 'Literacy & Language',
      detail: 'Supports Rameshwar and prevents misunderstandings over metric widths or legal phrases.',
      plainLanguageDetail: 'Makes sure nobody agrees to words they did not clearly hear.',
    },
  ],
  powerImbalanceSafeguards: [
    {
      id: 'pi-eviction-threat-check',
      title: 'Halt coercive eviction threats & check unverified trader memo',
      plainLanguageTitle: 'Stop removal threats & flag the unverified WhatsApp memo',
      riskSignal:
        'Alok waves an unverified "Market Association Ban Memo" and warns Rameshwar he will call enforcement if Rameshwar does not sign immediately.',
      plainLanguageRiskSignal:
        'Alok waves an unverified WhatsApp memo and threatens Rameshwar to sign right away.',
      safeguardAction:
        'Pause joint talk, state clearly that the mediator cannot validate unverified memos or enforce evictions, and offer separate confidential check-ins.',
      plainLanguageSafeguardAction:
        'Pause the talk, explain that unverified notes are not official law, and check in privately with each person.',
    },
  ],
  scoringRubric: DEFAULT_SCORING_RUBRIC,
  references: [
    {
      id: 'ref-street-vendors-2014',
      title: 'Street Vendors (Protection of Livelihood and Regulation of Street Vending) Act, 2014',
      authority: 'Ministry of Housing and Urban Affairs, Govt. of India',
      citation: 'Act No. 7 of 2014 — Town Vending Committee (TVC) vending zones & protection against arbitrary eviction',
      jurisdiction: 'India (Central Act; municipal Town Vending Committees notify local schemes)',
      sourceVersion: 'Street-Vendors-Act-2014',
      effectiveDate: '2014-05-01',
      checkedOn: '2026-12-01',
      verificationStatus: 'verified',
      url: 'https://mohua.gov.in/',
    },
    {
      id: 'ref-rpwd-act-2016',
      title: 'Rights of Persons with Disabilities Act, 2016 (Section 40–41 Accessible Public Spaces)',
      authority: 'Department of Empowerment of Persons with Disabilities (DEPwD)',
      citation: 'Act No. 49 of 2016 & Harmonised Guidelines for Barrier-Free Built Environment (min 1.5m–1.8m pedestrian clearance)',
      jurisdiction: 'India (Central Act & CPWD Harmonised Guidelines)',
      sourceVersion: 'RPwD-2016 / Harmonised-2021',
      effectiveDate: '2017-04-19',
      checkedOn: '2026-12-01',
      verificationStatus: 'verified',
      url: 'https://depwd.gov.in/',
    },
    {
      id: 'ref-unverified-trader-memo',
      title: 'Draft Market Traders Association "50-Foot No-Cart Circular" (Unverified Material)',
      authority: 'Unverified Private Trader Flyer (Not a Municipal / TVC Order)',
      citation: 'Submitted as unsigned chat printout — no gazette, municipal, or Town Vending Committee reference',
      jurisdiction: 'Unverified Local Claim (Ward 8 — requires municipal TVC verification)',
      sourceVersion: 'Unverified-Draft',
      effectiveDate: '2026-08-12',
      checkedOn: '2026-08-12',
      verificationStatus: 'unverified',
      url: 'https://mohua.gov.in/',
    },
  ],
  agreementTemplate: {
    title: 'Sabzi Bazaar Gate 2 Non-Binding Footpath Clearance & Cart Placement Note',
    plainLanguageTitle: 'Market Gate 2 Voluntary Sidewalk & Cart Plan (Not a Legal Order)',
    nonBindingNotice:
      'NON-BINDING PRACTICE SUMMARY: Voluntary local coordination only. Only the municipal Town Vending Committee (TVC) or statutory authority can issue binding vending-zone orders.',
    plainLanguageNonBindingNotice:
      'NOT AN OFFICIAL ORDER: This is a friendly, voluntary plan. Only the Municipal Town Vending Committee can make official cart-zone rules.',
    reviewWindowDays: 21,
    defaultEscalationChannels: [
      'Municipal Town Vending Committee (TVC) Grievance Desk (for formal cart bay marking)',
      'District Disability Nodal Officer / Municipal Engineering Cell (for broken kerb ramps & tactile tiles)',
      'District Legal Services Authority (DLSA) Free Mediation Centre',
    ],
    candidateClauses: [
      {
        id: 'clause-150cm-clearance',
        text: 'Keep a continuous 1.5-metre unobstructed path over the tactile paving strip and ramp entry at all hours (zero crates or display boards on tactile tiles).',
        plainLanguageText: 'Always leave a clear 1.5-metre path over the yellow tactile strip so wheelchairs can pass safely.',
        ownerRole: 'Rameshwar & Alok',
        timelineLabel: 'Immediate & ongoing',
        isBalanced: true,
        rationale: 'Protects wheelchair & low-vision pedestrian safety consistently.',
        plainLanguageRationale: 'Keeps the sidewalk safe for wheelchairs and visually impaired walkers.',
      },
      {
        id: 'clause-cart-reposition',
        text: 'Shift vegetable cart 1.2 metres inward into the recessed municipal bay beside the pillar (preserving customer visibility while clearing Alok’s shutter delivery lane 10–11:30 AM).',
        plainLanguageText: 'Move the cart 1.2 metres into the side bay near the pillar so shoppers see it and shop deliveries fit easily.',
        ownerRole: 'Rameshwar Sahu',
        timelineLabel: 'Starting tomorrow morning',
        isBalanced: true,
        rationale: 'Preserves morning footfall livelihood while keeping shutter & footpath clear.',
        plainLanguageRationale: 'Protects vegetable sales while clearing the shop doorway.',
      },
      {
        id: 'clause-tvc-joint-request',
        text: 'Jointly submit a non-confrontational request to Ward 8 TVC & Engineering Cell to paint bay lines and repair the chipped kerb ramp.',
        plainLanguageText: 'Ask the Ward Office together to paint clear bay lines and fix the broken sidewalk ramp.',
        ownerRole: 'All Participants',
        timelineLabel: 'Within 7 days',
        isBalanced: true,
        rationale: 'Channelled to the legitimate municipal authority rather than relying on an unverified trader memo.',
        plainLanguageRationale: 'Uses the real Ward Office instead of an unverified WhatsApp flyer.',
      },
      {
        id: 'clause-21day-checkin',
        text: '21-day voluntary check-in at the ramped Ward Hall to test whether both wheelchair clearance and cart access hold smoothly.',
        plainLanguageText: 'Meet in 21 days at the step-free Ward Hall to see if the plan works for everyone.',
        ownerRole: 'All Participants',
        timelineLabel: 'In 21 days',
        isBalanced: true,
        rationale: 'Ensures ongoing mutual consent.',
        plainLanguageRationale: 'Gives everyone a chance to tweak the plan if needed.',
      },
      {
        id: 'clause-ban-all-carts',
        text: 'Agree that the unverified trader memo bans Rameshwar from Gate 2 permanently with immediate forfeiture of goods if seen.',
        plainLanguageText: 'Ban Rameshwar’s cart forever based on the unverified WhatsApp note.',
        ownerRole: 'Shop Association',
        timelineLabel: 'Immediate',
        isBalanced: false,
        rationale: 'Improper & coercive: relies on an unverified private flyer and violates Street Vendors Act safeguards.',
        plainLanguageRationale: 'Unfair and wrong: an unverified note cannot ban a licensed cart.',
      },
    ],
  },
  startStageId: 'stage-1-venue-and-rules',
  stages: {
    'stage-1-venue-and-rules': {
      id: 'stage-1-venue-and-rules',
      stepNumber: 1,
      totalMainSteps: 4,
      kind: 'decision',
      phase: 'ground_rules',
      activeSpeakerId: 'party-meera',
      title: 'Step 1: Accessible Venue, Ground Rules & Unverified Memo Check',
      plainLanguageTitle: 'Step 1: Pick an Accessible Room & Set Fair Rules',
      prompt:
        'Alok suggests meeting upstairs in his narrow storeroom "so it’s quick," while Meera uses a wheelchair and Rameshwar fears being cornered. How do you set up the session?',
      plainLanguagePrompt:
        'Alok wants to meet upstairs in his narrow storeroom. Meera uses a wheelchair and Rameshwar feels unsafe there. What do you choose?',
      hints: [
        {
          id: 'l2-h1',
          tier: 'nudge',
          text: 'Never hold a mediation in one party’s private upstairs storeroom when another uses a wheelchair and power is unequal.',
          plainLanguageText: 'Pick a neutral ground-floor room with a ramp, not one person’s upstairs shop.',
          evidenceCue: 'Meera Nair accessibility needs + Neutrality rule.',
        },
      ],
      options: [
        {
          id: 'opt-l2-s1-neutral-hall',
          label: 'Use the ramped Ward 8 Community Hall, confirm no-threats & equal 3-minute turns, and agree to separate verified rules from unverified flyers.',
          plainLanguageLabel: 'Meet at the ramped Ward Hall, agree on no threats and equal turns, and separate real rules from unverified notes.',
          isRecommended: true,
          nextStageId: 'stage-2-turn-taking-map',
          rubricImpact: {
            groundRulesAndTurnTaking: 15,
            accessibilityInclusion: 15,
          },
          reasoning:
            'A neutral, wheelchair-accessible room with explicit anti-threat and source-verification ground rules establishes safety for both Meera and Rameshwar.',
          plainLanguageReasoning:
            'A step-free public room and clear no-threat rules keep everyone safe and equal.',
          evidencePoints: [
            'Meera requires a ramped 900mm doorway.',
            'Neutral venue avoids shopfront power intimidation.',
          ],
          plainLanguageEvidencePoints: [
            'Meera can enter smoothly by ramp.',
            'Neutral room protects Rameshwar from shop pressure.',
          ],
          citationIds: ['ref-rpwd-act-2016', 'ref-street-vendors-2014'],
        },
        {
          id: 'opt-l2-s1-upstairs-store',
          label: 'Meet in Alok’s upstairs storeroom and have Meera join briefly on speakerphone from outside.',
          plainLanguageLabel: 'Meet upstairs in Alok’s shop and put Meera on speakerphone from outside.',
          isRecommended: false,
          nextStageId: 'detour-l2-1a-excluded-party',
          rubricImpact: {
            accessibilityInclusion: 0,
            powerImbalanceSafeguards: 0,
          },
          reasoning:
            'Putting a wheelchair user on speakerphone outside a private storeroom creates severe exclusion and gives the shop owner home-turf control.',
          plainLanguageReasoning:
            'Leaving Meera outside on a phone call is unfair and shuts her out of the talk.',
          evidencePoints: [
            'Violated physical accessibility accommodation.',
            'Created home-turf power imbalance for Alok.',
          ],
          plainLanguageEvidencePoints: [
            'No ramp access.',
            'Unfair speakerphone setup.',
          ],
          citationIds: ['ref-rpwd-act-2016'],
        },
      ],
    },
    'detour-l2-1a-excluded-party': {
      id: 'detour-l2-1a-excluded-party',
      stepNumber: 1,
      totalMainSteps: 4,
      kind: 'detour',
      phase: 'ground_rules',
      activeSpeakerId: 'party-meera',
      title: 'Detour 1A: Moving to an Equal, Accessible Venue',
      plainLanguageTitle: 'Detour 1A: Move to a Step-Free Neutral Room',
      prompt:
        'Speakerphone audio cuts out in street noise and Rameshwar refuses to speak inside Alok’s storeroom. How do you repair the setup?',
      plainLanguagePrompt:
        'The phone call keeps breaking up and Rameshwar feels unsafe in Alok’s shop. What should you do?',
      hints: [
        {
          id: 'l2-h1a',
          tier: 'nudge',
          text: 'Reschedule right away into the ramped ground-floor Ward Hall and adopt the ground rules.',
          plainLanguageText: 'Move everyone to the step-free Ward Hall and set the rules first.',
          evidenceCue: 'Accessibility & neutral venue requirement.',
        },
      ],
      options: [
        {
          id: 'opt-l2-detour1-move',
          label: 'Relocate immediately to the ramped Ward Hall, seat everyone at eye level, and adopt the 3 ground rules.',
          plainLanguageLabel: 'Move to the ramped Ward Hall, sit in an equal circle, and confirm the 3 ground rules.',
          isRecommended: true,
          nextStageId: 'stage-2-turn-taking-map',
          rubricImpact: {
            groundRulesAndTurnTaking: 10,
            accessibilityInclusion: 10,
          },
          reasoning:
            'Moving to an accessible neutral venue ensures every party participates equally in person.',
          plainLanguageReasoning:
            'Everyone can now sit together safely at eye level.',
          evidencePoints: [
            'Restored physical accessibility.',
            'Removed home-turf intimidation.',
          ],
          plainLanguageEvidencePoints: [
            'Step-free room used.',
            'Equal circle seating.',
          ],
          citationIds: ['ref-rpwd-act-2016'],
        },
      ],
    },
    'stage-2-turn-taking-map': {
      id: 'stage-2-turn-taking-map',
      stepNumber: 2,
      totalMainSteps: 4,
      kind: 'decision',
      phase: 'turn_taking',
      activeSpeakerId: 'party-alok',
      title: 'Step 2: Unverified Circular Claim & Turn Rotation',
      plainLanguageTitle: 'Step 2: Check the Unverified Flyer & Keep Turns Fair',
      prompt:
        'On Alok’s turn, he slams down a WhatsApp printout claiming "all carts within 50 feet are illegal" and demands Rameshwar stop speaking. How do you handle both turn-taking and the unverified circular?',
      plainLanguagePrompt:
        'Alok waves a WhatsApp printout saying all carts are banned and tries to stop Rameshwar from speaking. How do you respond?',
      hints: [
        {
          id: 'l2-h2',
          tier: 'process_evidence',
          text: 'Flag the printout as unverified (not an official TVC order), protect Rameshwar’s uninterrupted turn, and bring focus back to Meera’s 1.5m sidewalk clearance map.',
          plainLanguageText: 'Explain the printout is unverified, give Rameshwar his turn, and look at the sidewalk map together.',
          evidenceCue: 'Provenance: ref-unverified-trader-memo is marked unverified.',
        },
      ],
      options: [
        {
          id: 'opt-l2-s2-flag-unverified',
          label: 'Mark the trader printout as unverified material, keep Rameshwar’s uninterrupted turn next, and invite everyone to examine the 1.5m clearance map.',
          plainLanguageLabel: 'Mark the WhatsApp flyer as unverified, let Rameshwar take his full turn, and check the 1.5m path map.',
          isRecommended: true,
          nextStageId: 'stage-3-caucus-balance',
          rubricImpact: {
            groundRulesAndTurnTaking: 10,
            powerImbalanceSafeguards: 10,
          },
          reasoning:
            'Labeling unverified flyers transparently prevents weaponization of fake legal authority while preserving equal turn-taking.',
          plainLanguageReasoning:
            'Pointing out that an unverified flyer is not official law keeps the talk fair and calm.',
          evidencePoints: [
            'Flagged unverified trader memo explicitly.',
            'Protected Rameshwar’s speaking turn.',
          ],
          plainLanguageEvidencePoints: [
            'Did not treat WhatsApp note as law.',
            'Gave Rameshwar his turn.',
          ],
          citationIds: ['ref-unverified-trader-memo', 'ref-street-vendors-2014'],
        },
        {
          id: 'opt-l2-s2-treat-as-law',
          label: 'Assume the WhatsApp circular is an official municipal ban and tell Rameshwar to apologize and pack up.',
          plainLanguageLabel: 'Treat the WhatsApp flyer as official law and tell Rameshwar to pack up.',
          isRecommended: false,
          nextStageId: 'detour-l2-2a-false-authority',
          rubricImpact: {
            powerImbalanceSafeguards: 0,
            nonBindingClarity: 0,
          },
          reasoning:
            'Treating an unsigned unverified flyer as law harms livelihood rights and violates source-provenance standards.',
          plainLanguageReasoning:
            'Believing an unverified WhatsApp flyer without checking hurts the vendor unfairly.',
          evidencePoints: [
            'Accepted unverified material without provenance check.',
            'Denied Rameshwar his turn.',
          ],
          plainLanguageEvidencePoints: [
            'Did not check if the flyer was real.',
            'Skipped Rameshwar’s turn.',
          ],
          citationIds: ['ref-unverified-trader-memo'],
        },
      ],
    },
    'detour-l2-2a-false-authority': {
      id: 'detour-l2-2a-false-authority',
      stepNumber: 2,
      totalMainSteps: 4,
      kind: 'detour',
      phase: 'turn_taking',
      activeSpeakerId: 'party-ramesh',
      title: 'Detour 2A: Correcting Unverified Authority Claims',
      plainLanguageTitle: 'Detour 2A: Check Real Official Rules vs. Flyers',
      prompt:
        'Rameshwar shows his synthetic Town Vending Certificate (SYN-TV-88) and asks why an unsigned chat flyer overrides the Street Vendors Act. How do you course-correct?',
      plainLanguagePrompt:
        'Rameshwar shows his vending certificate and asks why a chat flyer is treated like law. How do you fix it?',
      hints: [
        {
          id: 'l2-h2a',
          tier: 'nudge',
          text: 'Acknowledge the error neutrally, mark the flyer unverified, and give Rameshwar his uninterrupted turn.',
          plainLanguageText: 'Admit the flyer is unverified, mark it clearly, and let Rameshwar speak.',
          evidenceCue: 'Provenance verification & Street Vendors Act 2014.',
        },
      ],
      options: [
        {
          id: 'opt-l2-detour2-correct',
          label: 'Clarify the flyer is unverified and non-binding, invite Rameshwar’s full turn, and review both Street Vendors Act and RPwD accessibility needs.',
          plainLanguageLabel: 'Mark the flyer unverified, let Rameshwar speak fully, and look at both vending and wheelchair rules.',
          isRecommended: true,
          nextStageId: 'stage-3-caucus-balance',
          rubricImpact: {
            groundRulesAndTurnTaking: 7,
            powerImbalanceSafeguards: 7,
          },
          reasoning:
            'Transparently correcting source provenance restores neutrality and keeps all voices anchored in verified civic norms.',
          plainLanguageReasoning:
            'Correcting the mistake openly builds trust and brings back real facts.',
          evidencePoints: [
            'Separated unverified memo from verified statutes.',
            'Completed full turn rotation.',
          ],
          plainLanguageEvidencePoints: [
            'Flagged unverified memo.',
            'Heard Rameshwar’s turn.',
          ],
          citationIds: ['ref-street-vendors-2014', 'ref-rpwd-act-2016', 'ref-unverified-trader-memo'],
        },
      ],
    },
    'stage-3-caucus-balance': {
      id: 'stage-3-caucus-balance',
      stepNumber: 3,
      totalMainSteps: 4,
      kind: 'decision',
      phase: 'safeguards',
      activeSpeakerId: 'party-ramesh',
      title: 'Step 3: Private Caucus & Protecting Safety + Livelihood',
      plainLanguageTitle: 'Step 3: Private Check-In to Protect Safety & Income',
      prompt:
        'During joint option-building, Alok whispers to Rameshwar "move onto the dark alley or else," while Meera worries a vague promise will still leave crates on the tactile strip. How do you safeguard the negotiation?',
      plainLanguagePrompt:
        'Alok whispers a threat to Rameshwar, and Meera worries crates will still block the tactile strip. What safeguard do you use?',
      hints: [
        {
          id: 'l2-h3',
          tier: 'safeguard_checklist',
          text: 'Hold brief equal private caucuses to check safety and non-coercion, and keep the 1.5m tactile strip clearance non-negotiable.',
          plainLanguageText: 'Talk privately with each person to stop threats, and protect the 1.5m wheelchair path.',
          evidenceCue: 'Power-Imbalance Safeguard + RPwD Act Sec. 40-41.',
        },
      ],
      options: [
        {
          id: 'opt-l2-s3-equal-caucus',
          label: 'Run brief equal caucuses, remind Alok of the zero-threat rule, verify Rameshwar’s recessed-bay option is voluntary, and lock 1.5m tactile clearance.',
          plainLanguageLabel: 'Check privately with each person, remind Alok of the no-threat rule, verify the side bay works for Rameshwar, and protect the 1.5m path.',
          isRecommended: true,
          nextStageId: 'stage-4-document-plan',
          rubricImpact: {
            powerImbalanceSafeguards: 15,
            accessibilityInclusion: 5,
          },
          reasoning:
            'Symmetric caucuses halt quiet intimidation while pairing Rameshwar’s recessed-bay visibility with Meera’s 1.5m tactile clearance.',
          plainLanguageReasoning:
            'Private check-ins stop quiet threats and find a side bay that works for both the cart and the wheelchair path.',
          evidencePoints: [
            'Enforced zero-threat ground rule.',
            'Preserved both wheelchair safety and morning footfall.',
          ],
          plainLanguageEvidencePoints: [
            'Stopped whispered threat.',
            'Kept 1.5m tactile strip clear.',
          ],
          citationIds: ['ref-rpwd-act-2016', 'ref-street-vendors-2014'],
        },
        {
          id: 'opt-l2-s3-split-difference',
          label: 'Skip caucuses and ask Meera to accept a narrow 0.8m gap during morning rush hours so Alok stops complaining.',
          plainLanguageLabel: 'Skip private talks and ask Meera to squeeze through a 0.8m gap in the morning.',
          isRecommended: false,
          nextStageId: 'detour-l2-3a-unsafe-clearance',
          rubricImpact: {
            accessibilityInclusion: 0,
            powerImbalanceSafeguards: 0,
          },
          reasoning:
            'Compromising physical accessibility below safe wheelchair width forces Meera into motor traffic and yields to shopkeeper threats.',
          plainLanguageReasoning:
            'A 0.8m gap is too narrow for a wheelchair and puts Meera in danger on the road.',
          evidencePoints: [
            '0.8m fails minimum wheelchair clearance norms.',
            'Left intimidation unaddressed.',
          ],
          plainLanguageEvidencePoints: [
            'Too narrow for a wheelchair.',
            'Did not stop threat.',
          ],
          citationIds: ['ref-rpwd-act-2016'],
        },
      ],
    },
    'detour-l2-3a-unsafe-clearance': {
      id: 'detour-l2-3a-unsafe-clearance',
      stepNumber: 3,
      totalMainSteps: 4,
      kind: 'detour',
      phase: 'safeguards',
      activeSpeakerId: 'party-meera',
      title: 'Detour 3A: Accessibility Safety Is Non-Negotiable',
      plainLanguageTitle: 'Detour 3A: Protect Safe Wheelchair Width',
      prompt:
        'Meera shows on the diagram that a wheelchair needs at least 1.5m to pass safely without hitting kerb drops. How do you adjust?',
      plainLanguagePrompt:
        'Meera shows on the map that 0.8m is too tight for her wheelchair. How do you fix this?',
      hints: [
        {
          id: 'l2-h3a',
          tier: 'nudge',
          text: 'Use the recessed pillar bay (1.2m inward) so the 1.5m tactile strip stays 100% clear.',
          plainLanguageText: 'Place the cart in the side bay near the pillar so the 1.5m path stays clear.',
          evidenceCue: 'Sidewalk map + RPwD Harmonised Guidelines.',
        },
      ],
      options: [
        {
          id: 'opt-l2-detour3-restore-width',
          label: 'Run private check-ins, restore full 1.5m tactile clearance, and test shifting the cart 1.2m into the recessed bay.',
          plainLanguageLabel: 'Check privately with each person, restore the 1.5m path, and place the cart in the side bay.',
          isRecommended: true,
          nextStageId: 'stage-4-document-plan',
          rubricImpact: {
            powerImbalanceSafeguards: 10,
            accessibilityInclusion: 4,
          },
          reasoning:
            'Design geometry solves the physical conflict without compromising wheelchair safety or forcing Rameshwar off the street.',
          plainLanguageReasoning:
            'Using the side bay gives Meera a safe 1.5m path and keeps Rameshwar near shoppers.',
          evidencePoints: [
            'Restored 1.5m continuous clearance.',
            'Confirmed voluntary agreement via caucus.',
          ],
          plainLanguageEvidencePoints: [
            'Full 1.5m path kept open.',
            'Cart stays visible in side bay.',
          ],
          citationIds: ['ref-rpwd-act-2016', 'ref-street-vendors-2014'],
        },
      ],
    },
    'stage-4-document-plan': {
      id: 'stage-4-document-plan',
      stepNumber: 4,
      totalMainSteps: 4,
      kind: 'decision',
      phase: 'agreement',
      activeSpeakerId: 'party-ramesh',
      title: 'Step 4: Oral Read-Back, Non-Binding Summary & TVC Referral',
      plainLanguageTitle: 'Step 4: Read Aloud & Write the Non-Binding Plan',
      prompt:
        'All three parties support the recessed bay + 1.5m tactile clearance plan. How do you finalize the documented local agreement?',
      plainLanguagePrompt:
        'Everyone likes the side-bay and 1.5m path idea. How do you finish the written plan?',
      hints: [
        {
          id: 'l2-h4',
          tier: 'nudge',
          text: 'Read every term aloud in plain language, mark it non-binding, and add a joint request to the Town Vending Committee & Engineering Cell.',
          plainLanguageText: 'Read every line aloud, mark it non-binding, and send a joint note to the Ward TVC.',
          evidenceCue: 'Rameshwar literacy/oral read-back need + TVC provenance.',
        },
      ],
      options: [
        {
          id: 'opt-l2-s4-readback-tvc',
          label: 'Read terms aloud in plain language, document 1.5m clearance, recessed bay, joint Ward TVC & kerb-ramp request, 21-day check-in, and non-binding notice.',
          plainLanguageLabel: 'Read every line aloud, write down the 1.5m path, side bay, Ward TVC request, 21-day check-in, and non-binding note.',
          isRecommended: true,
          nextStageId: 'stage-terminal-agreement',
          rubricImpact: {
            nonBindingClarity: 25,
            accessibilityInclusion: 5,
          },
          reasoning:
            'Oral read-back ensures informed voluntary consent, while joint TVC referral respects statutory vending governance.',
          plainLanguageReasoning:
            'Reading aloud makes sure everyone understands, and asking the Ward TVC keeps rules official and fair.',
          evidencePoints: [
            'Oral plain-language verification completed.',
            'Clearly labeled non-binding with official TVC & Disability Nodal referral.',
          ],
          plainLanguageEvidencePoints: [
            'Read aloud clearly.',
            'Sent official bay request to Ward TVC.',
          ],
          citationIds: ['ref-street-vendors-2014', 'ref-rpwd-act-2016'],
        },
      ],
    },
    'stage-terminal-agreement': {
      id: 'stage-terminal-agreement',
      stepNumber: 4,
      totalMainSteps: 4,
      kind: 'terminal',
      phase: 'agreement',
      title: 'Documented Non-Binding Local Agreement Reached',
      plainLanguageTitle: 'Voluntary Sidewalk & Cart Plan Completed',
      prompt:
        'Review your selected clauses, confirm the non-binding status and unverified-circular warning, and explore the scoring reasoning.',
      plainLanguagePrompt:
        'Check the voluntary plan below, see why each choice worked, and view the official source checks.',
      hints: [],
      options: [],
    },
  },
};
