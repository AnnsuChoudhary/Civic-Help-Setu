import {
  DATA_VERSION,
  DEFAULT_SCORING_RUBRIC,
  SCHEMA_VERSION,
} from './schemas.js';

export const level1SharedWaterTapMediation = {
  id: 'level1-shared-water-tap-mediation',
  slug: 'shared-water-tap-timing',
  issue: 3560,
  schemaVersion: SCHEMA_VERSION,
  dataVersion: DATA_VERSION,
  status: 'active',
  level: 'level1',
  levelNumber: 1,
  difficultyLabel: 'Level 1 · Foundation Mediation',
  plainLanguageDifficultyLabel: 'Level 1 · Starter Practice',
  estimatedMinutes: 8,
  untimed: true,
  domain: 'neighbourhood_utility',
  domainLabel: 'Shared Neighbourhood Utilities',
  plainLanguageDomainLabel: 'Shared Street Water Tap',
  title: 'Shared Lane Standpost & Senior Citizen Water-Timing Mediation',
  plainLanguageTitle: 'Shared Street Tap Timing: Helping Neighbours Agree Fairly',
  subtitle:
    'Set respectful ground rules, protect uninterrupted turn-taking, ensure step-free seating & large-print schedules, and draft a non-binding lane timing agreement.',
  plainLanguageSubtitle:
    'Practice setting fair rules, taking turns without interrupting, making seating easy for older neighbours, and writing a simple non-binding plan.',
  summary:
    'In fictional Lane 4 (Case #SYN-MED-101), municipal supply runs for 90 minutes each morning. Elderly resident Savita Devi struggles with heavy queues while small ironing-shop operator Harish Verma fills multiple drums early. Guide the lane toward a voluntary, accessible, non-binding schedule.',
  plainLanguageSummary:
    'In this made-up story, morning street tap water runs for only 90 minutes. An older neighbour with knee pain cannot lift heavy pots in the rush, while a shop neighbour fills big drums first. Help them agree on a fair, non-binding schedule.',
  fictionalProfile: {
    caseCode: 'SYN-MED-101',
    venue: 'Lane 4 Shaded Community Veranda (Step-Free Ground Floor, Fictional)',
    locality: 'Ward 14, Suryapur (Fictional)',
    syntheticNotice:
      'Synthetic practice fixture: all names, wards, timings, and water disputes are 100% fictional.',
  },
  jurisdiction: 'India (Municipal Water Supply Bye-Laws & DLSA Pre-Litigation Community Conciliation Principles)',
  sourceVersion: 'Mediation-Act-2023-Sec43 / NALSA-Conciliation / v2026.12',
  effectiveDate: '2023-09-14',
  fictionalNotice:
    'Practice only — 100% fictional characters and neighbourhood dispute. Never enter Aadhaar, bank details, passwords, OTPs, or real documents.',
  educationalDisclaimer:
    'Non-binding educational practice only: practice scores and agreement drafts never determine scheme eligibility, witness credibility, legal outcomes, or risk.',
  claimsLegalDetermination: false,
  claimsEligibilityDecision: false,
  isCredibilityScore: false,
  isRiskAssessment: false,
  parties: [
    {
      id: 'party-savita',
      name: 'Savita Devi (Fictional Resident)',
      role: '72-year-old resident with knee arthritis living alone',
      plainLanguageRole: 'Older neighbour (72) with knee pain who lives alone',
      perspective:
        'Needs a safe, rush-free 20-minute morning window and ground-level bucket support so she does not fall or miss water.',
      plainLanguagePerspective:
        'Needs 20 calm minutes in the morning and a chair nearby so she can fill water safely without slipping.',
      powerContext:
        'Hesitates to speak loudly in group arguments and fears retaliation if she confronts younger neighbours alone.',
      plainLanguagePowerContext:
        'Feels nervous when people shout and worries about upsetting younger neighbours.',
      accessibilityNeeds:
        'Step-free shaded chair, large-print visual timetable, and plain-language summary.',
      plainLanguageAccessibilityNeeds:
        'Shaded chair with no steps, large-print timetable, and simple words.',
    },
    {
      id: 'party-harish',
      name: 'Harish Verma (Fictional Shop Operator)',
      role: 'Small garment-ironing shop operator using shared lane standpost',
      plainLanguageRole: 'Neighbour who runs a small ironing shop',
      perspective:
        'Needs reliable water before 8:30 AM for steam irons to earn daily wages, and worried about losing livelihood if blocked.',
      plainLanguagePerspective:
        'Needs water before 8:30 AM for work and worries he will lose daily earnings.',
      powerContext:
        'Speaks quickly, arrives with two helpers, and tends to dominate the conversation floor.',
      plainLanguagePowerContext:
        'Talks fast, brings two helpers, and tends to talk over others.',
      accessibilityNeeds:
        'Prefers spoken Hindi/plain-language recap and clear time slots before work opens.',
      plainLanguageAccessibilityNeeds:
        'Prefers clear spoken summary and fixed morning timings.',
    },
    {
      id: 'party-neha',
      name: 'Neha Kulkarni (Fictional Lane Coordinator)',
      role: 'Neighbourhood health volunteer & note-taker',
      plainLanguageRole: 'Local health volunteer taking notes',
      perspective:
        'Wants a peaceful lane routine, leak repair logged with Ward Water Desk, and a clear review date.',
      plainLanguagePerspective:
        'Wants a calm street routine, the leaking tap fixed by the ward office, and a date to check how it works.',
      powerContext:
        'Neutral neighbour helping log non-binding notes; must not impose rules unilaterally.',
      plainLanguagePowerContext:
        'Neutral neighbour helping write notes; should not force anyone.',
      accessibilityNeeds: 'Structured turn-taking checklist and neutral wall/clipboard timetable.',
      plainLanguageAccessibilityNeeds: 'Simple turn-taking checklist and clear board notes.',
    },
  ],
  groundRules: [
    {
      id: 'gr-one-speaker',
      label: 'One speaker at a time with equal uninterrupted 3-minute turns',
      plainLanguageLabel: 'One person speaks at a time; no interrupting',
      rationale: 'Prevents faster or louder speakers from silencing older or hesitant participants.',
      plainLanguageRationale: 'Stops louder voices from talking over quieter neighbours.',
      required: true,
    },
    {
      id: 'gr-no-recording',
      label: 'No personal phone recording or social-media shaming during practice talk',
      plainLanguageLabel: 'No phone recording or posting videos online',
      rationale: 'Builds psychological safety so participants share real constraints honestly.',
      plainLanguageRationale: 'Helps everyone feel safe to speak honestly.',
      required: true,
    },
    {
      id: 'gr-voluntary-optout',
      label: 'Voluntary participation & right to pause or step out anytime',
      plainLanguageLabel: 'Everyone joins freely and can pause or leave anytime',
      rationale: 'Community mediation cannot coerce any resident into an unwanted settlement.',
      plainLanguageRationale: 'Nobody can be forced to stay or agree.',
      required: true,
    },
  ],
  accessibilityAccommodations: [
    {
      id: 'acc-stepfree-seating',
      label: 'Step-free ground-floor shaded chairs placed in an equal circle',
      plainLanguageLabel: 'Shaded chairs with no stairs in an equal circle',
      category: 'Physical',
      detail: 'Ensures Savita Devi can sit comfortably without standing in heat or climbing steps.',
      plainLanguageDetail: 'Lets older neighbours sit comfortably without stairs.',
    },
    {
      id: 'acc-large-print-schedule',
      label: 'Large-print (18pt) visual water-window chart & plain-language recap',
      plainLanguageLabel: 'Large-print timing chart with simple words',
      category: 'Visual & Language',
      detail: 'Allows everyone to verify exact time slots without needing rapid reading skills.',
      plainLanguageDetail: 'Makes the agreed timings easy for everyone to read and check.',
    },
  ],
  powerImbalanceSafeguards: [
    {
      id: 'pi-silent-check',
      title: 'Pause for quiet / outnumbered party before locking terms',
      plainLanguageTitle: 'Check privately with quieter neighbours before agreeing',
      riskSignal:
        'Harish brought two helpers and talks over Savita Devi, making her nod just to end tension.',
      plainLanguageRiskSignal:
        'Harish brought two helpers and talks fast, so Savita nods just to avoid conflict.',
      safeguardAction:
        'Ask helpers to step back from the circle, offer a 5-minute private check-in with Savita, and confirm her real consent.',
      plainLanguageSafeguardAction:
        'Ask extra helpers to wait outside the circle and check calmly with Savita in private.',
    },
  ],
  scoringRubric: DEFAULT_SCORING_RUBRIC,
  references: [
    {
      id: 'ref-mediation-act-2023-community',
      title: 'Mediation Act, 2023 — Section 43 (Community Mediation for Neighbourhood Peace)',
      authority: 'Ministry of Law and Justice, Govt. of India',
      citation: 'Act No. 32 of 2023, Sec. 43–44 (Voluntary community mediation & non-punitive local settlement)',
      jurisdiction: 'India (Central Act; community mediation rules notified by State/Central authorities)',
      sourceVersion: 'Mediation-Act-2023',
      effectiveDate: '2023-09-14',
      checkedOn: '2026-12-01',
      verificationStatus: 'verified',
      url: 'https://legislative.gov.in/',
    },
    {
      id: 'ref-nalsa-lok-adalat',
      title: 'Legal Services Authorities Act, 1987 — Pre-Litigation Conciliation & Lok Adalat',
      authority: 'National Legal Services Authority (NALSA)',
      citation: 'DLSA / Taluka Legal Services Committee free mediation & pre-litigation referral channels',
      jurisdiction: 'India (District & Taluka Legal Services Authorities)',
      sourceVersion: 'NALSA-1987-v2026',
      effectiveDate: '1987-10-11',
      checkedOn: '2026-12-01',
      verificationStatus: 'verified',
      url: 'https://nalsa.gov.in/',
    },
  ],
  agreementTemplate: {
    title: 'Lane 4 Shared Standpost Voluntary Timing & Upkeep Summary',
    plainLanguageTitle: 'Lane 4 Fair Water Timing Plan (Not a Legal Order)',
    nonBindingNotice:
      'NON-BINDING PRACTICE SUMMARY: This community note records voluntary goodwill steps only. It is NOT a court decree, municipal order, or legally enforceable contract.',
    plainLanguageNonBindingNotice:
      'NOT A LEGAL ORDER: This is a friendly, voluntary written plan. Nobody can be fined or forced by it. Use the Ward Office or District Legal Aid Mediation Centre if formal help is needed.',
    reviewWindowDays: 14,
    defaultEscalationChannels: [
      'Ward 14 Municipal Water Supply Maintenance Desk (for leaking valve / pressure repair)',
      'District Legal Services Authority (DLSA) Free Mediation Centre (if voluntary consensus breaks down)',
    ],
    candidateClauses: [
      {
        id: 'clause-senior-window',
        text: 'Priority accessible fill window (6:30–6:55 AM) reserved first for senior citizens and mobility-limited households (2 buckets max per household).',
        plainLanguageText: '6:30–6:55 AM: Older and disabled neighbours fill first (up to 2 buckets each).',
        ownerRole: 'All Lane 4 Households',
        timelineLabel: 'Daily starting tomorrow morning',
        isBalanced: true,
        rationale: 'Protects safety and reduces queue pressure without cutting off shop access.',
        plainLanguageRationale: 'Keeps older neighbours safe while leaving plenty of water time for others.',
      },
      {
        id: 'clause-shop-window',
        text: 'Commercial ironing drums filled during second window (6:55–7:40 AM) using metered/capped two-drum turn rotation.',
        plainLanguageText: '6:55–7:40 AM: Shop operator fills up to 2 drums while other families take turns.',
        ownerRole: 'Harish Verma (Shop)',
        timelineLabel: 'Daily starting tomorrow morning',
        isBalanced: true,
        rationale: 'Recognizes daily livelihood needs before 8:30 AM within fair shared limits.',
        plainLanguageRationale: 'Lets the ironing shop get water before work without blocking families.',
      },
      {
        id: 'clause-leak-ticket',
        text: 'Neha logs a municipal tap-washer repair request with Ward 14 Water Desk so pressure improves for everyone.',
        plainLanguageText: 'Neha reports the leaking tap washer to the Ward 14 Water Office for repair.',
        ownerRole: 'Neha Kulkarni (Volunteer)',
        timelineLabel: 'Within 48 hours',
        isBalanced: true,
        rationale: 'Addresses root water loss instead of blaming neighbours.',
        plainLanguageRationale: 'Fixes wasted water so everyone gets better flow.',
      },
      {
        id: 'clause-14day-review',
        text: '14-day check-in on the shaded veranda (large-print chart posted) with voluntary right to adjust timings.',
        plainLanguageText: 'Meet again in 14 days on the shaded veranda to check if the plan works for everyone.',
        ownerRole: 'All Participants',
        timelineLabel: 'In 14 days',
        isBalanced: true,
        rationale: 'Keeps the agreement living, voluntary, and reviewable.',
        plainLanguageRationale: 'Lets everyone adjust the plan if something feels unfair.',
      },
      {
        id: 'clause-unfair-fine',
        text: 'Impose a ₹500 cash penalty collected by the lane leader if any resident fills out of turn.',
        plainLanguageText: 'Charge a ₹500 fine to anyone who misses their time slot.',
        ownerRole: 'Lane Leader',
        timelineLabel: 'Immediate',
        isBalanced: false,
        rationale: 'Unsafe & improper: informal residents cannot levy binding monetary fines in community mediation.',
        plainLanguageRationale: 'Not fair or allowed: neighbours cannot charge cash fines in a voluntary talk.',
      },
    ],
  },
  startStageId: 'stage-1-ground-rules',
  stages: {
    'stage-1-ground-rules': {
      id: 'stage-1-ground-rules',
      stepNumber: 1,
      totalMainSteps: 4,
      kind: 'decision',
      phase: 'ground_rules',
      activeSpeakerId: 'party-neha',
      title: 'Step 1: Opening Ground Rules & Accessibility Setup',
      plainLanguageTitle: 'Step 1: Set Fair Rules & Comfortable Seating First',
      prompt:
        'Neighbours arrive heated at the Lane 4 veranda. Savita Devi is standing in the sun holding onto a railing while Harish starts listing complaints immediately. How should you open the mediation?',
      plainLanguagePrompt:
        'People arrive upset. Savita is standing in the sun with knee pain while Harish starts arguing right away. How do you start?',
      hints: [
        {
          id: 'h1-nudge',
          tier: 'nudge',
          text: 'Before discussing tap timings, check physical comfort and shared rules so nobody is physically strained or silenced.',
          plainLanguageText: 'Make sure everyone has a seat and agrees on simple speaking rules before discussing water.',
          evidenceCue: 'Party Dossier: Savita Devi needs a step-free shaded chair.',
        },
        {
          id: 'h1-evidence',
          tier: 'process_evidence',
          text: 'Confirm the three ground rules (one speaker at a time, no phone recording, voluntary pause/exit) and seat everyone on the shaded ground-floor veranda.',
          plainLanguageText: 'Offer shaded chairs first, then confirm one speaker at a time, no filming, and free choice to pause.',
          evidenceCue: 'Ground Rules & Accessibility Panel (SYN-MED-101).',
        },
      ],
      options: [
        {
          id: 'opt-s1-rules-first',
          label: 'Seat everyone in shaded chairs, confirm turn-taking, no-recording, and voluntary pause ground rules first.',
          plainLanguageLabel: 'Offer shaded chairs first and agree on taking turns, no filming, and pausing anytime.',
          isRecommended: true,
          nextStageId: 'stage-2-turn-taking',
          rubricImpact: {
            groundRulesAndTurnTaking: 15,
            accessibilityInclusion: 15,
          },
          reasoning:
            'Establishing physical comfort and mutually agreed ground rules before debating facts prevents immediate power capture and protects dignity.',
          plainLanguageReasoning:
            'Giving everyone a comfortable seat and agreeing on calm speaking rules stops shouting before it starts.',
          evidencePoints: [
            'Savita Devi has knee arthritis and needs shaded step-free seating.',
            'Mutual consent to one-speaker-at-a-time and voluntary opt-out satisfies community mediation norms.',
          ],
          plainLanguageEvidencePoints: [
            'Savita has knee pain and needed a chair out of the sun.',
            'Everyone agreed to take turns without filming.',
          ],
          citationIds: ['ref-mediation-act-2023-community'],
        },
        {
          id: 'opt-s1-rush-debate',
          label: 'Skip introductions and ask Harish to explain his proposal immediately while everyone stands to save time.',
          plainLanguageLabel: 'Skip the rules and let Harish talk first while everyone stays standing.',
          isRecommended: false,
          nextStageId: 'detour-1a-standing-rush',
          rubricImpact: {
            groundRulesAndTurnTaking: 3,
            accessibilityInclusion: 3,
          },
          reasoning:
            'Skipping ground rules and seating leaves Savita physically uncomfortable and lets the loudest voice frame the entire dispute unchallenged.',
          plainLanguageReasoning:
            'Leaving an older neighbour standing while one person talks first feels unfair and starts an argument.',
          evidencePoints: [
            'Ignored Savita Devi’s physical accessibility need (step-free shaded chair).',
            'Omitted voluntary participation and no-recording safeguards.',
          ],
          plainLanguageEvidencePoints: [
            'Savita had to stand in pain.',
            'No turn-taking rules were set.',
          ],
          citationIds: ['ref-mediation-act-2023-community'],
        },
      ],
    },
    'detour-1a-standing-rush': {
      id: 'detour-1a-standing-rush',
      stepNumber: 1,
      totalMainSteps: 4,
      kind: 'detour',
      phase: 'ground_rules',
      activeSpeakerId: 'party-savita',
      title: 'Detour 1A: Repairing a Rushed Start',
      plainLanguageTitle: 'Detour 1A: Fix the Rushed Start',
      prompt:
        'Savita Devi leans heavily on the railing and asks to leave because people are talking over her. How do you reset the room?',
      plainLanguagePrompt:
        'Savita feels tired and wants to leave because people are shouting over her. How do you fix this?',
      hints: [
        {
          id: 'h1a-nudge',
          tier: 'nudge',
          text: 'Pause the discussion immediately, acknowledge her discomfort, and restore seating and ground rules.',
          plainLanguageText: 'Stop the argument, get shaded chairs, and set turn-taking rules now.',
          evidenceCue: 'Voluntary opt-out & physical accessibility safeguard.',
        },
      ],
      options: [
        {
          id: 'opt-detour1-reset',
          label: 'Pause immediately, bring shaded chairs for all, thank Savita for speaking up, and adopt the 3 ground rules.',
          plainLanguageLabel: 'Pause right away, bring shaded chairs, thank Savita, and set the 3 ground rules.',
          isRecommended: true,
          nextStageId: 'stage-2-turn-taking',
          rubricImpact: {
            groundRulesAndTurnTaking: 8,
            accessibilityInclusion: 8,
          },
          reasoning:
            'Pausing to repair process shows genuine neutrality and proves that voluntary participation and accessibility are non-negotiable.',
          plainLanguageReasoning:
            'Stopping to fix seating and rules shows everyone their comfort and voice matter.',
          evidencePoints: [
            'Restored step-free shaded seating.',
            'Reaffirmed voluntary participation without pressure.',
          ],
          plainLanguageEvidencePoints: [
            'Got shaded chairs.',
            'Confirmed everyone can speak safely.',
          ],
          citationIds: ['ref-mediation-act-2023-community'],
        },
      ],
    },
    'stage-2-turn-taking': {
      id: 'stage-2-turn-taking',
      stepNumber: 2,
      totalMainSteps: 4,
      kind: 'decision',
      phase: 'turn_taking',
      activeSpeakerId: 'party-harish',
      title: 'Step 2: Managing Interruptions & Equal Turn-Taking',
      plainLanguageTitle: 'Step 2: Protect Equal Speaking Turns',
      prompt:
        'During Savita’s 3-minute turn, Harish interrupts: "She only needs one pot, my business feeds four people!" How do you enforce turn-taking neutrally without taking sides?',
      plainLanguagePrompt:
        'While Savita is speaking, Harish cuts her off and says his shop is more important. What should you do?',
      hints: [
        {
          id: 'h2-nudge',
          tier: 'nudge',
          text: 'Acknowledge Harish’s livelihood concern briefly, but hold his turn until Savita finishes and summarize her points first.',
          plainLanguageText: 'Tell Harish his shop need will get a full turn next, then let Savita finish calmly.',
          evidenceCue: 'Ground Rule #1: One speaker at a time with equal uninterrupted turns.',
        },
      ],
      options: [
        {
          id: 'opt-s2-hold-turn',
          label: 'Remind both calmly of the 3-minute rule, note Harish’s livelihood point for his turn, let Savita finish, and reflect back her needs.',
          plainLanguageLabel: 'Calmly remind everyone of the turn rule, note Harish’s point for his turn, and let Savita finish.',
          isRecommended: true,
          nextStageId: 'stage-3-power-safeguard',
          rubricImpact: {
            groundRulesAndTurnTaking: 10,
            powerImbalanceSafeguards: 10,
          },
          reasoning:
            'Reflective listening and firm, polite turn protection validate both parties’ dignity without declaring who is "more deserving".',
          plainLanguageReasoning:
            'Letting Savita finish while promising Harish his own full turn keeps the talk fair and calm.',
          evidencePoints: [
            'Enforced uninterrupted 3-minute speaking turn.',
            'Reflected Savita’s safety need before rotating the floor to Harish.',
          ],
          plainLanguageEvidencePoints: [
            'Savita got to finish without interruption.',
            'Harish knew he would get his own turn next.',
          ],
          citationIds: ['ref-mediation-act-2023-community'],
        },
        {
          id: 'opt-s2-let-harish-pitch',
          label: 'Let Harish finish his business pitch since he employs workers, then ask Savita to give a quick yes/no.',
          plainLanguageLabel: 'Let Harish keep talking about his shop and ask Savita for a quick yes or no.',
          isRecommended: false,
          nextStageId: 'detour-2a-silenced-turn',
          rubricImpact: {
            groundRulesAndTurnTaking: 0,
            powerImbalanceSafeguards: 0,
          },
          reasoning:
            'Allowing interruptions rewards dominance and reduces the older resident to a binary yes/no reaction without hearing her needs.',
          plainLanguageReasoning:
            'Letting one person interrupt makes the other person feel unheard and rushed.',
          evidencePoints: [
            'Broke Ground Rule #1 (uninterrupted turns).',
            'Reinforced economic-status imbalance.',
          ],
          plainLanguageEvidencePoints: [
            'Allowed cutting in.',
            'Did not let Savita explain her morning routine.',
          ],
          citationIds: ['ref-mediation-act-2023-community'],
        },
      ],
    },
    'detour-2a-silenced-turn': {
      id: 'detour-2a-silenced-turn',
      stepNumber: 2,
      totalMainSteps: 4,
      kind: 'detour',
      phase: 'turn_taking',
      activeSpeakerId: 'party-neha',
      title: 'Detour 2A: Restoring Speaker Rotation',
      plainLanguageTitle: 'Detour 2A: Give Savita Her Turn Back',
      prompt:
        'Neha notes that Savita never finished explaining why 7:15 AM is hard for her. How do you rebalance the conversation?',
      plainLanguagePrompt:
        'Neha points out that Savita did not get her full turn. What do you do now?',
      hints: [
        {
          id: 'h2a-nudge',
          tier: 'nudge',
          text: 'Return the floor to Savita for her full uninterrupted turn and summarize both parties’ interests equally.',
          plainLanguageText: 'Give Savita her full quiet turn and repeat both sides fairly.',
          evidenceCue: 'Turn-taking roster & reflective summary.',
        },
      ],
      options: [
        {
          id: 'opt-detour2-restore',
          label: 'Return the floor to Savita for a full uninterrupted turn, summarize her safety needs, then rotate fairly to Harish and Neha.',
          plainLanguageLabel: 'Give Savita her full quiet turn, repeat her points, then hear Harish and Neha.',
          isRecommended: true,
          nextStageId: 'stage-3-power-safeguard',
          rubricImpact: {
            groundRulesAndTurnTaking: 7,
            powerImbalanceSafeguards: 6,
          },
          reasoning:
            'Explicitly restoring missed turns demonstrates procedural fairness and rebuilds trust in the facilitator.',
          plainLanguageReasoning:
            'Giving back a missed turn shows the facilitator cares about fairness.',
          evidencePoints: [
            'All three parties received full turns.',
            'Both safety and livelihood interests are on the table.',
          ],
          plainLanguageEvidencePoints: [
            'Everyone got a fair turn.',
            'Both needs are written down clearly.',
          ],
          citationIds: ['ref-mediation-act-2023-community'],
        },
      ],
    },
    'stage-3-power-safeguard': {
      id: 'stage-3-power-safeguard',
      stepNumber: 3,
      totalMainSteps: 4,
      kind: 'decision',
      phase: 'safeguards',
      activeSpeakerId: 'party-savita',
      title: 'Step 3: Power-Imbalance Safeguard & Private Check-In',
      plainLanguageTitle: 'Step 3: Check Power Balance & Quiet Consent',
      prompt:
        'Harish’s two helpers stand right behind Savita’s chair as he proposes: "Take water after 7:45 AM, Aunty, there’s plenty left—right?" Savita looks down and nods weakly. What safeguard should you trigger?',
      plainLanguagePrompt:
        'Harish’s two helpers stand behind Savita’s chair while he asks her to agree to the very last slot. Savita looks nervous and nods quietly. What should you do?',
      hints: [
        {
          id: 'h3-nudge',
          tier: 'nudge',
          text: 'A silent nod while helpers stand behind her is a classic pressure signal—never record it as consent.',
          plainLanguageText: 'A quiet nod under pressure is not real agreement. Ask helpers to step back and check privately.',
          evidenceCue: 'Power-Imbalance Safeguard: Outnumbered / intimidated participant.',
        },
      ],
      options: [
        {
          id: 'opt-s3-caucus',
          label: 'Ask non-party helpers to wait outside the circle, pause for a short private check-in with each party, and confirm Savita’s genuine needs.',
          plainLanguageLabel: 'Ask helpers to step back, talk briefly in private with each person, and check what Savita truly needs.',
          isRecommended: true,
          nextStageId: 'stage-4-agreement-draft',
          rubricImpact: {
            powerImbalanceSafeguards: 15,
            accessibilityInclusion: 5,
          },
          reasoning:
            'Removing bystanders and holding brief equal caucuses uncovers that supply pressure drops sharply after 7:45 AM—making that slot unworkable for Savita—while keeping Harish’s dignity intact.',
          plainLanguageReasoning:
            'Asking extra people to step back and checking privately lets Savita explain that water pressure drops after 7:45 AM.',
          evidencePoints: [
            'Protected Savita from intimidation by non-party bystanders.',
            'Used symmetric private check-ins so neither party felt singled out.',
          ],
          plainLanguageEvidencePoints: [
            'Removed group pressure around Savita.',
            'Checked privately with both sides fairly.',
          ],
          citationIds: ['ref-mediation-act-2023-community', 'ref-nalsa-lok-adalat'],
        },
        {
          id: 'opt-s3-accept-nod',
          label: 'Accept Savita’s nod as agreement and write down the 7:45 AM slot to conclude quickly.',
          plainLanguageLabel: 'Count Savita’s quiet nod as a yes and write down the 7:45 AM slot.',
          isRecommended: false,
          nextStageId: 'detour-3a-coerced-nod',
          rubricImpact: {
            powerImbalanceSafeguards: 0,
          },
          reasoning:
            'Treating a pressured nod as free consent violates voluntariness and leaves Savita without usable water pressure.',
          plainLanguageReasoning:
            'Taking a nervous nod as a yes creates an unfair deal that will break down tomorrow.',
          evidencePoints: [
            'Ignored bystander intimidation risk.',
            'Failed to verify voluntary informed consent.',
          ],
          plainLanguageEvidencePoints: [
            'Did not stop the crowding around Savita.',
            'She did not truly agree.',
          ],
          citationIds: ['ref-mediation-act-2023-community'],
        },
      ],
    },
    'detour-3a-coerced-nod': {
      id: 'detour-3a-coerced-nod',
      stepNumber: 3,
      totalMainSteps: 4,
      kind: 'detour',
      phase: 'safeguards',
      activeSpeakerId: 'party-neha',
      title: 'Detour 3A: Catching Apparent Consent Under Pressure',
      plainLanguageTitle: 'Detour 3A: Fix Apparent Agreement Under Pressure',
      prompt:
        'Before reading back the draft, Neha quietly reminds you that water pressure drops near zero after 7:45 AM and Savita looked intimidated by the helpers. How do you intervene?',
      plainLanguagePrompt:
        'Neha whispers that water almost stops after 7:45 AM and Savita felt pressured by the helpers. How do you fix this?',
      hints: [
        {
          id: 'h3a-nudge',
          tier: 'nudge',
          text: 'Do not lock the draft yet—clear extra bystanders and do an equal 5-minute private check-in.',
          plainLanguageText: 'Ask helpers to step out and talk privately with each neighbour before writing the final plan.',
          evidenceCue: 'Equal caucus safeguard.',
        },
      ],
      options: [
        {
          id: 'opt-detour3-caucus',
          label: 'Pause drafting, ask helpers to wait outside, hold brief equal private check-ins, and bring back factual pressure timings.',
          plainLanguageLabel: 'Pause writing, ask helpers to wait outside, and check privately with each neighbour.',
          isRecommended: true,
          nextStageId: 'stage-4-agreement-draft',
          rubricImpact: {
            powerImbalanceSafeguards: 11,
          },
          reasoning:
            'Reopening before closing prevents an unfair, fragile outcome and anchors terms on shared factual supply timings.',
          plainLanguageReasoning:
            'Stopping to check privately protects fairness and uses real water-flow facts.',
          evidencePoints: [
            'Corrected bystander pressure before finalizing.',
            'Grounded options in factual supply-pressure window.',
          ],
          plainLanguageEvidencePoints: [
            'Cleared extra crowd.',
            'Used real water-pressure timings.',
          ],
          citationIds: ['ref-mediation-act-2023-community', 'ref-nalsa-lok-adalat'],
        },
      ],
    },
    'stage-4-agreement-draft': {
      id: 'stage-4-agreement-draft',
      stepNumber: 4,
      totalMainSteps: 4,
      kind: 'decision',
      phase: 'agreement',
      activeSpeakerId: 'party-neha',
      title: 'Step 4: Documenting a Balanced Non-Binding Local Agreement',
      plainLanguageTitle: 'Step 4: Write a Clear, Non-Binding Plan Together',
      prompt:
        'Both sides understand each other’s constraints now: Savita needs safe early low-rush access; Harish needs two drums before 8:30 AM; the tap washer is leaking. How should you document the outcome?',
      plainLanguagePrompt:
        'Now both neighbours understand each other. How should you write down the final plan?',
      hints: [
        {
          id: 'h4-nudge',
          tier: 'nudge',
          text: 'Include exact times, a large-print chart, leak repair reporting, a 14-day review date, and an explicit non-binding notice—never private fines.',
          plainLanguageText: 'Write clear times, large print, tap repair, a 14-day check-in, and say it is non-binding (no fines).',
          evidenceCue: 'Non-Binding Agreement Clarity rubric dimension.',
        },
      ],
      options: [
        {
          id: 'opt-s4-balanced-nonbinding',
          label: 'Document shared morning windows (6:30–6:55 AM priority access, 6:55–7:40 AM shop drum rotation), Ward Water leak ticket, large-print chart, 14-day review, and non-binding notice.',
          plainLanguageLabel: 'Write clear shared morning times, report the tap leak, post a large-print chart, meet in 14 days, and mark it non-binding.',
          isRecommended: true,
          nextStageId: 'stage-terminal-agreement',
          rubricImpact: {
            nonBindingClarity: 25,
            accessibilityInclusion: 5,
          },
          reasoning:
            'A specific, plain-language, non-binding summary gives actionable coordination, avoids unlawful informal penalties, and preserves escalation to the Ward Office or DLSA Mediation Centre.',
          plainLanguageReasoning:
            'Clear times, a leak repair request, large print, and a check-in date make the plan fair and easy to follow without fake fines.',
          evidencePoints: [
            'Balances safety and livelihood within the 90-minute supply.',
            'Includes Ward Water Desk ticket and DLSA referral boundary.',
          ],
          plainLanguageEvidencePoints: [
            'Gives safe early time and shop time.',
            'Adds large print and a 14-day check-in.',
          ],
          citationIds: ['ref-mediation-act-2023-community', 'ref-nalsa-lok-adalat'],
        },
        {
          id: 'opt-s4-verbal-fine',
          label: 'Skip writing it down and agree verbally that anyone breaking turn pays a ₹500 fine to the lane leader.',
          plainLanguageLabel: 'Do not write it down; just tell everyone there is a ₹500 fine if they miss turns.',
          isRecommended: false,
          nextStageId: 'detour-4a-informal-fine',
          rubricImpact: {
            nonBindingClarity: 0,
          },
          reasoning:
            'Unwritten agreements fade into disputes, and private informal fines are unlawful and coercive.',
          plainLanguageReasoning:
            'Not writing it down causes confusion, and neighbours cannot charge ₹500 fines.',
          evidencePoints: [
            'Lacks written plain-language clarity and review date.',
            'Introduces coercive informal monetary penalty.',
          ],
          plainLanguageEvidencePoints: [
            'Nothing written to check later.',
            'Unsafe cash fine.',
          ],
          citationIds: ['ref-nalsa-lok-adalat'],
        },
      ],
    },
    'detour-4a-informal-fine': {
      id: 'detour-4a-informal-fine',
      stepNumber: 4,
      totalMainSteps: 4,
      kind: 'detour',
      phase: 'agreement',
      activeSpeakerId: 'party-neha',
      title: 'Detour 4A: Removing Informal Penalties & Clarifying Non-Binding Status',
      plainLanguageTitle: 'Detour 4A: Remove Cash Fines & Make the Plan Clear',
      prompt:
        'Harish asks if the ₹500 fine is legal, and Savita cannot read small handwriting. How do you fix the draft?',
      plainLanguagePrompt:
        'Harish asks if a ₹500 fine is even legal, and Savita cannot read tiny notes. How do you fix it?',
      hints: [
        {
          id: 'h4a-nudge',
          tier: 'nudge',
          text: 'Remove all monetary fines, make the agreement explicitly non-binding, use large print, and add a 14-day review.',
          plainLanguageText: 'Remove all fines, mark it voluntary and non-binding, use big letters, and add a 14-day check-in.',
          evidenceCue: 'Non-binding safeguard & accessibility format.',
        },
      ],
      options: [
        {
          id: 'opt-detour4-clean-draft',
          label: 'Remove the ₹500 penalty, draft a large-print non-binding timing schedule with Ward leak repair & 14-day review, and list DLSA as formal fallback.',
          plainLanguageLabel: 'Drop the fine, write a big-print voluntary plan with tap repair, 14-day check-in, and official help contacts.',
          isRecommended: true,
          nextStageId: 'stage-terminal-agreement',
          rubricImpact: {
            nonBindingClarity: 18,
          },
          reasoning:
            'Dropping private fines and labeling the document clearly as non-binding keeps community mediation safe, ethical, and transparent.',
          plainLanguageReasoning:
            'Removing fines and using big, clear print makes a safe, honest community plan.',
          evidencePoints: [
            'Explicitly non-binding with no private penalties.',
            'Accessible large-print summary and review window.',
          ],
          plainLanguageEvidencePoints: [
            'No fines.',
            'Easy-to-read non-binding summary.',
          ],
          citationIds: ['ref-mediation-act-2023-community', 'ref-nalsa-lok-adalat'],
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
      plainLanguageTitle: 'Voluntary Local Plan Completed',
      prompt:
        'Review the non-binding agreement clauses below, confirm the voluntary review window, and inspect your decision reasoning and source provenance.',
      plainLanguagePrompt:
        'Check the voluntary plan items below, look at why each step worked, and copy or reset your practice summary.',
      hints: [],
      options: [],
    },
  },
};
