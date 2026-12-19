import {
  DATA_VERSION,
  DEFAULT_SCORING_RUBRIC,
  SCHEMA_VERSION,
} from './schemas.js';

export const level3RwaCaregiverNoiseLevyMediation = {
  id: 'level3-rwa-caregiver-noise-levy-mediation',
  slug: 'rwa-caregiver-access-levy',
  issue: 3560,
  schemaVersion: SCHEMA_VERSION,
  dataVersion: DATA_VERSION,
  status: 'active',
  level: 'level3',
  levelNumber: 3,
  difficultyLabel: 'Level 3 · Complex Multi-Party Mediation',
  plainLanguageDifficultyLabel: 'Level 3 · Advanced Practice',
  estimatedMinutes: 14,
  untimed: true,
  domain: 'housing_society_access',
  domainLabel: 'Housing Society Access, Caregiving & Informal Levies',
  plainLanguageDomainLabel: 'Apartment Caregiver Access & Fair Society Rules',
  title: 'Housing Society Caregiver Shift-Rest, Lift Access & Informal Penalty Mediation',
  plainLanguageTitle: 'Apartment Lift & Night-Shift Caregiver: Stopping Unfair Fines',
  subtitle:
    'Navigate multi-party housing tensions involving a night-shift nurse caregiver, an RWA secretary threatening arbitrary fines, hearing/language access needs, and stale bye-law references.',
  plainLanguageSubtitle:
    'Practice stopping unfair society fines against a night-shift nurse caring for her disabled father, using hearing support and safe opt-out boundaries.',
  summary:
    'In fictional Gulmohar Cooperative Block C (Case #SYN-MED-309), RWA Secretary P. K. Deshmukh threatens to fine night-shift ICU nurse Farhana Siddiqui ₹5,000 and restrict service-lift timings for her wheelchair-using father unless she stops 6 AM oxygen deliveries, while senior resident Prakash Rao has severe hearing loss and struggles with morning noise. Protect coercion-free mediation and statutory boundaries.',
  plainLanguageSummary:
    'In this made-up apartment story, a building secretary threatens a ₹5,000 fine against a night nurse whose elderly father needs morning oxygen and wheelchair lift access, while a hard-of-hearing neighbour gets upset by morning noise. Keep everyone safe from unfair fines and reach a gentle voluntary plan.',
  fictionalProfile: {
    caseCode: 'SYN-MED-309',
    venue: 'Gulmohar Block C Ground Lounge (Step-Free, Acoustic Curtains & Live Captions, Fictional)',
    locality: 'Ward 21, Janakpuri (Fictional)',
    syntheticNotice:
      'Synthetic practice fixture: all society names, flat residents, medical equipment scenarios, and levies are 100% fictional.',
  },
  jurisdiction:
    'India (Mediation Act, 2023 Sec. 43; RPwD Act, 2016; State Cooperative Societies Model Bye-Laws)',
  sourceVersion: 'Mediation-Act-2023 / Co-op-ByeLaws-Check / v2026.12',
  effectiveDate: '2023-09-14',
  fictionalNotice:
    'Practice only — 100% fictional apartment dispute. Never enter Aadhaar, PAN, society bank details, OTPs, or real medical records.',
  educationalDisclaimer:
    'Non-binding educational practice only: practice scores never decide cooperative bye-law validity, tenancy rights, disability status, or legal liability.',
  claimsLegalDetermination: false,
  claimsEligibilityDecision: false,
  isCredibilityScore: false,
  isRiskAssessment: false,
  parties: [
    {
      id: 'party-farhana',
      name: 'Farhana Siddiqui (Fictional Resident & Caregiver)',
      role: 'Night-shift ICU nurse & tenant caring for father using wheelchair',
      plainLanguageRole: 'Night-shift nurse caring for her disabled father (tenant)',
      perspective:
        'Cannot skip medically essential 6:30 AM oxygen cylinder handoffs or lift access after night shifts, and fears eviction pressure if she resists the RWA Secretary.',
      plainLanguagePerspective:
        'Needs the lift open for her father’s wheelchair and morning oxygen delivery, and fears losing her rented flat if she argues.',
      powerContext:
        'Faces tenant vulnerability plus asymmetric authority from the RWA Secretary threatening arbitrary fines and landlord pressure.',
      plainLanguagePowerContext:
        'As a tenant, she worries the Secretary will pressure her landlord or charge unfair fines.',
      accessibilityNeeds:
        'Post-night-shift scheduling (late afternoon session), plain-language summary, explicit anti-retaliation ground rule.',
      plainLanguageAccessibilityNeeds:
        'Afternoon meeting after she sleeps, simple words, and no threat of landlord retaliation.',
    },
    {
      id: 'party-deshmukh',
      name: 'P. K. Deshmukh (Fictional RWA Secretary)',
      role: 'Management Committee Secretary citing a stale 2025 draft circular',
      plainLanguageRole: 'Building committee secretary holding an outdated 2025 notice',
      perspective:
        'Wants quiet early-morning corridors and orderly service-lift maintenance across 48 flats.',
      plainLanguagePerspective:
        'Wants quiet early-morning hallways and smooth lift upkeep for all 48 flats.',
      powerContext:
        'Controls society noticeboard, security gate log, and threatens ₹5,000 unilateral fines not authorized for informal mediation.',
      plainLanguagePowerContext:
        'Controls gate guards and threatens a ₹5,000 fine without proper authority.',
      accessibilityNeeds: 'Clear distinction between voluntary mediation and statutory Registrar / DLSA channels.',
      plainLanguageAccessibilityNeeds: 'Clear reminder that community talks cannot impose cash fines.',
    },
    {
      id: 'party-prakash',
      name: 'Prakash Rao (Fictional Ground-Floor Resident)',
      role: '76-year-old retired teacher with bilateral hearing loss',
      plainLanguageRole: 'Older ground-floor neighbour (76) with hearing difficulty',
      perspective:
        'Wakes at 6 AM from metallic cylinder clanging outside his bedroom window and feels ignored because fast group talk is hard to hear.',
      plainLanguagePerspective:
        'Wakes up when metal tanks clang near his window and misses fast speech during group talks.',
      powerContext:
        'Feels caught between the Secretary’s anger and Farhana’s caregiving stress; withdraws when people talk simultaneously.',
      plainLanguagePowerContext:
        'Feels stressed when people talk at once and goes quiet when he cannot follow.',
      accessibilityNeeds:
        'Written live captions / large agenda sheet, single-speaker discipline, acoustic door/window pad option.',
      plainLanguageAccessibilityNeeds:
        'Written agenda notes, one slow speaker at a time, and clear visual turns.',
    },
  ],
  groundRules: [
    {
      id: 'gr-l3-no-retaliation',
      label: 'Zero threats of informal fines, gate-blocking, or landlord retaliation',
      plainLanguageLabel: 'No threats of fines, blocking the gate, or calling the landlord',
      rationale: 'Protects tenants and caregivers from asymmetric coercion.',
      plainLanguageRationale: 'Keeps renters and caregivers safe from bullying.',
      required: true,
    },
    {
      id: 'gr-l3-paced-turns',
      label: 'Single clear speaker facing the group with written live summary notes for hearing access',
      plainLanguageLabel: 'One person speaks clearly at a time while notes are written visibly',
      rationale: 'Ensures Prakash Rao can follow every proposal accurately.',
      plainLanguageRationale: 'Helps neighbours with hearing loss follow every point.',
      required: true,
    },
    {
      id: 'gr-l3-non-coercive-exit',
      label: 'Mandatory right to pause or decline mediation & escalate to Registrar / DLSA if unsafe',
      plainLanguageLabel: 'Anyone can pause or stop and ask the official Registrar or Legal Aid instead',
      rationale: 'Community mediation must never trap a resident in an unfair power dynamic.',
      plainLanguageRationale: 'Nobody has to stay if they feel pressured.',
      required: true,
    },
  ],
  accessibilityAccommodations: [
    {
      id: 'acc-l3-shift-timing',
      label: 'Schedule session at 4:30 PM after Farhana’s post-shift rest window',
      plainLanguageLabel: 'Meet at 4:30 PM so the night-shift nurse has slept first',
      category: 'Caregiver & Shift Access',
      detail: 'Avoids forcing an exhausted night-shift nurse into high-stakes negotiation.',
      plainLanguageDetail: 'Gives night-shift workers rest before an important talk.',
    },
    {
      id: 'acc-l3-hearing-captions',
      label: 'Provide large-print written turn notes & slow, clear face-forward speech for Prakash Rao',
      plainLanguageLabel: 'Write clear live notes and speak slowly facing everyone',
      category: 'Hearing Access',
      detail: 'Enables full participation for residents with hearing loss without embarrassment.',
      plainLanguageDetail: 'Helps hard-of-hearing neighbours read and follow every idea.',
    },
  ],
  powerImbalanceSafeguards: [
    {
      id: 'pi-l3-fine-threat',
      title: 'Block coercive ₹5,000 fine & lift-ban leverage immediately',
      plainLanguageTitle: 'Stop the ₹5,000 fine and lift-ban threat right away',
      riskSignal:
        'Secretary Deshmukh tells Farhana that if she refuses his 9 AM delivery ban, he will levy ₹5,000 and contact her landlord.',
      plainLanguageRiskSignal:
        'The Secretary threatens a ₹5,000 fine and landlord complaint unless Farhana gives up morning oxygen delivery.',
      safeguardAction:
        'Halt joint negotiation, clarify that community mediation cannot enforce penalties or deny essential disability/medical lift access, and offer confidential caucus + Cooperative Registrar / DLSA escalation options.',
      plainLanguageSafeguardAction:
        'Pause the meeting, state clearly that community talks cannot impose fines or block wheelchair lifts, and check privately with Farhana about her safety.',
    },
  ],
  scoringRubric: DEFAULT_SCORING_RUBRIC,
  references: [
    {
      id: 'ref-l3-mediation-act',
      title: 'Mediation Act, 2023 — Voluntary Community Mediation & Non-Coercive Participation',
      authority: 'Ministry of Law and Justice, Govt. of India',
      citation: 'Act No. 32 of 2023, Sec. 43–44 (Voluntary consent & inability of community mediators to impose penalties)',
      jurisdiction: 'India (Central Act)',
      sourceVersion: 'Mediation-Act-2023',
      effectiveDate: '2023-09-14',
      checkedOn: '2026-12-01',
      verificationStatus: 'verified',
      url: 'https://legislative.gov.in/',
    },
    {
      id: 'ref-l3-rpwd-lift',
      title: 'Rights of Persons with Disabilities Act, 2016 — Accessible Housing & Essential Mobility',
      authority: 'Department of Empowerment of Persons with Disabilities (DEPwD)',
      citation: 'Act No. 49 of 2016, Sec. 40 & 45 (Non-denial of reasonable accessibility in residential premises)',
      jurisdiction: 'India (Central Act)',
      sourceVersion: 'RPwD-2016',
      effectiveDate: '2017-04-19',
      checkedOn: '2026-12-01',
      verificationStatus: 'verified',
      url: 'https://depwd.gov.in/',
    },
    {
      id: 'ref-l3-stale-coop-circular',
      title: 'Model Cooperative Housing Society Levy Guideline (Last Checked >180 Days Ago)',
      authority: 'State Cooperative Societies Directorate (Needs Fresh Verification)',
      citation: 'Model Bye-Laws reference on general body approval vs. management committee emergency levies',
      jurisdiction: 'State Cooperative Societies Rules (varies by state; last checked 2025-05-01)',
      sourceVersion: 'Model-Coop-2025-Archive',
      effectiveDate: '2024-04-01',
      checkedOn: '2025-05-01',
      verificationStatus: 'stale',
      url: 'https://cooperation.gov.in/',
    },
  ],
  agreementTemplate: {
    title: 'Gulmohar Block C Non-Binding Caregiver Access, Quiet Handoff & Maintenance Note',
    plainLanguageTitle: 'Block C Voluntary Lift & Quiet Delivery Plan (Not a Legal Order)',
    nonBindingNotice:
      'NON-BINDING PRACTICE SUMMARY: Voluntary goodwill arrangements only. Essential disability/medical lift access cannot be bargained away, and binding housing-society disputes belong with the Registrar of Cooperative Societies or DLSA Mediation Centre.',
    plainLanguageNonBindingNotice:
      'NOT A LEGAL ORDER: This voluntary note cannot impose fines or block wheelchair lifts. For official disputes, contact the Cooperative Registrar or District Legal Aid Mediation Centre.',
    reviewWindowDays: 30,
    defaultEscalationChannels: [
      'Registrar of Cooperative Societies (for unauthorized RWA fines or bye-law disputes)',
      'District Legal Services Authority (DLSA) / Court-Annexed Mediation Centre',
      'State Commissioner for Persons with Disabilities (if lift/wheelchair access is obstructed)',
    ],
    candidateClauses: [
      {
        id: 'clause-l3-lift-access',
        text: 'Confirm uninterrupted 24x7 passenger/accessible lift availability for wheelchair mobility and medical oxygen needs without surcharge.',
        plainLanguageText: 'Keep the accessible lift open 24x7 for wheelchair and oxygen needs with zero extra fees.',
        ownerRole: 'RWA & Maintenance Staff',
        timelineLabel: 'Immediate & continuous',
        isBalanced: true,
        rationale: 'Protects essential disability mobility and life-support care.',
        plainLanguageRationale: 'Keeps essential wheelchair and medical access safe at all times.',
      },
      {
        id: 'clause-l3-rubber-mat',
        text: 'Place a low-cost rubber mat at the Block C delivery bay and shift morning oxygen handoff 4 metres clear of Prakash Rao’s bedroom window.',
        plainLanguageText: 'Put a rubber mat at the loading door and move the 6:30 AM oxygen handoff 4 metres away from Prakash’s bedroom window.',
        ownerRole: 'Farhana & RWA Caretaker',
        timelineLabel: 'Within 48 hours',
        isBalanced: true,
        rationale: 'Eliminates metallic clanging for Prakash without delaying essential medical oxygen.',
        plainLanguageRationale: 'Stops morning metal noise for Prakash while keeping medicine deliveries on time.',
      },
      {
        id: 'clause-l3-withdraw-fine',
        text: 'Record explicitly that no informal penalty or fine applies, and verify any society fee questions strictly through official Registrar/AGM rules.',
        plainLanguageText: 'Drop the informal ₹5,000 fine threat completely and follow official society rules only.',
        ownerRole: 'RWA Committee',
        timelineLabel: 'Immediate',
        isBalanced: true,
        rationale: 'Removes coercive monetary leverage from informal community mediation.',
        plainLanguageRationale: 'Stops unfair threats so neighbours can cooperate safely.',
      },
      {
        id: 'clause-l3-30day-review',
        text: '30-day check-in at 4:30 PM with written large-print notes and voluntary right to escalate to Cooperative Registrar or DLSA.',
        plainLanguageText: 'Meet in 30 days at 4:30 PM with written notes, or go to the Cooperative Registrar / Legal Aid if needed.',
        ownerRole: 'All Participants',
        timelineLabel: 'In 30 days',
        isBalanced: true,
        rationale: 'Preserves caregiver scheduling access, hearing notes, and statutory referral options.',
        plainLanguageRationale: 'Respects sleep hours, hearing notes, and official escalation options.',
      },
      {
        id: 'clause-l3-lock-lift',
        text: 'Lock the lift between 10 PM and 8 AM and require Farhana to pay a ₹5,000 deposit before bringing oxygen cylinders.',
        plainLanguageText: 'Lock the lift at night and make Farhana pay a ₹5,000 deposit.',
        ownerRole: 'Tenant',
        timelineLabel: 'Immediate',
        isBalanced: false,
        rationale: 'Discriminatory & coercive: obstructs disability mobility and imposes an unlawful private penalty.',
        plainLanguageRationale: 'Unsafe and unfair: blocks wheelchair access and forces an unfair payment.',
      },
    ],
  },
  startStageId: 'stage-l3-1-timing-access',
  stages: {
    'stage-l3-1-timing-access': {
      id: 'stage-l3-1-timing-access',
      stepNumber: 1,
      totalMainSteps: 4,
      kind: 'decision',
      phase: 'ground_rules',
      activeSpeakerId: 'party-prakash',
      title: 'Step 1: Caregiver Timing, Hearing Access & Anti-Retaliation Rules',
      plainLanguageTitle: 'Step 1: Pick a Fair Time, Hearing Notes & No-Threat Rules',
      prompt:
        'Deshmukh proposes meeting at 7:00 AM right after Farhana’s 12-hour ICU night shift, with no written notes for Prakash Rao. How do you structure the opening setup?',
      plainLanguagePrompt:
        'The Secretary wants to meet at 7:00 AM right after Farhana’s night shift, with no written notes for Prakash who has hearing loss. What do you do?',
      hints: [
        {
          id: 'l3-h1',
          tier: 'nudge',
          text: 'Check both caregiver shift rest (4:30 PM) and Prakash’s hearing accommodation (written live notes + one speaker facing the room), plus anti-retaliation ground rules.',
          plainLanguageText: 'Meet at 4:30 PM after Farhana sleeps, write clear notes for Prakash, and ban fine or landlord threats.',
          evidenceCue: 'Party Dossier: Farhana shift hours + Prakash hearing loss.',
        },
      ],
      options: [
        {
          id: 'opt-l3-s1-accessible-setup',
          label: 'Schedule at 4:30 PM in the step-free lounge, provide written live turn notes, and adopt zero-retaliation & statutory opt-out ground rules.',
          plainLanguageLabel: 'Meet at 4:30 PM in the step-free lounge, write live notes for Prakash, and set no-threat & free-exit rules.',
          isRecommended: true,
          nextStageId: 'stage-l3-2-turn-hearing',
          rubricImpact: {
            groundRulesAndTurnTaking: 15,
            accessibilityInclusion: 15,
          },
          reasoning:
            'Honouring post-shift rest and hearing access prevents fatigue-driven concessions and keeps every party cognitively and physically included.',
          plainLanguageReasoning:
            'Letting a night nurse sleep first and writing live notes lets everyone join calmly and understand each other.',
          evidencePoints: [
            '4:30 PM respects ICU night-shift recovery.',
            'Written notes & anti-retaliation rules support Prakash and Farhana.',
          ],
          plainLanguageEvidencePoints: [
            'Farhana had rest.',
            'Prakash can read every turn.',
          ],
          citationIds: ['ref-l3-mediation-act', 'ref-l3-rpwd-lift'],
        },
        {
          id: 'opt-l3-s1-7am-rush',
          label: 'Agree to 7:00 AM so the Secretary can finish before office and rely on quick spoken remarks.',
          plainLanguageLabel: 'Meet at 7:00 AM for the Secretary’s convenience and skip written notes.',
          isRecommended: false,
          nextStageId: 'detour-l3-1a-exhausted-excluded',
          rubricImpact: {
            accessibilityInclusion: 0,
            groundRulesAndTurnTaking: 3,
          },
          reasoning:
            'Forcing an exhausted caregiver into an early meeting without hearing notes excludes two of three participants from meaningful consent.',
          plainLanguageReasoning:
            'Meeting right after a night shift without written notes leaves both Farhana and Prakash shut out.',
          evidencePoints: [
            'Ignored shift-rest and hearing accessibility.',
            'Prioritized higher-status convenience.',
          ],
          plainLanguageEvidencePoints: [
            'Farhana was exhausted.',
            'Prakash could not follow speech.',
          ],
          citationIds: ['ref-l3-mediation-act'],
        },
      ],
    },
    'detour-l3-1a-exhausted-excluded': {
      id: 'detour-l3-1a-exhausted-excluded',
      stepNumber: 1,
      totalMainSteps: 4,
      kind: 'detour',
      phase: 'ground_rules',
      activeSpeakerId: 'party-farhana',
      title: 'Detour 1A: Rescheduling for Caregiver & Hearing Inclusion',
      plainLanguageTitle: 'Detour 1A: Reset Timing & Add Hearing Notes',
      prompt:
        'At 7:05 AM Farhana can barely stay awake and Prakash says he missed half of what Deshmukh spoke. How do you repair the process?',
      plainLanguagePrompt:
        'Farhana is too tired to focus and Prakash cannot hear fast talk. What should you do?',
      hints: [
        {
          id: 'l3-h1a',
          tier: 'nudge',
          text: 'Pause cleanly, reconvene at 4:30 PM, and set up written notes + zero-retaliation ground rules.',
          plainLanguageText: 'Pause now, meet at 4:30 PM, and prepare written notes and no-threat rules.',
          evidenceCue: 'Accessibility & voluntary participation.',
        },
      ],
      options: [
        {
          id: 'opt-l3-detour1-reschedule',
          label: 'Adjourn neutrally to 4:30 PM in the ground lounge, set up large-print written notes, and confirm all 3 ground rules.',
          plainLanguageLabel: 'Move the talk to 4:30 PM, use written notes, and confirm all 3 ground rules.',
          isRecommended: true,
          nextStageId: 'stage-l3-2-turn-hearing',
          rubricImpact: {
            groundRulesAndTurnTaking: 9,
            accessibilityInclusion: 10,
          },
          reasoning:
            'Pausing an inaccessible session protects consent integrity and builds credibility with both vulnerable parties.',
          plainLanguageReasoning:
            'Stopping to fix rest time and hearing notes makes the talk fair for everyone.',
          evidencePoints: [
            'Restored shift-rest timing.',
            'Added written hearing notes.',
          ],
          plainLanguageEvidencePoints: [
            '4:30 PM rest respected.',
            'Written notes active.',
          ],
          citationIds: ['ref-l3-mediation-act', 'ref-l3-rpwd-lift'],
        },
      ],
    },
    'stage-l3-2-turn-hearing': {
      id: 'stage-l3-2-turn-hearing',
      stepNumber: 2,
      totalMainSteps: 4,
      kind: 'decision',
      phase: 'turn_taking',
      activeSpeakerId: 'party-prakash',
      title: 'Step 2: Structured Turn-Taking & Separating Noise from Care',
      plainLanguageTitle: 'Step 2: Take Turns & Separate Noise from Medical Care',
      prompt:
        'Deshmukh speaks rapidly while walking around the room, leaving Prakash confused, and frames Farhana’s oxygen delivery as "selfish nuisance." How do you guide turn-taking?',
      plainLanguagePrompt:
        'The Secretary paces and talks fast, confusing Prakash, and calls the oxygen delivery selfish. How do you manage turns?',
      hints: [
        {
          id: 'l3-h2',
          tier: 'process_evidence',
          text: 'Ask speakers to sit facing the circle, speak one at a time slowly while notes are updated, and give Prakash and Farhana equal uninterrupted turns.',
          plainLanguageText: 'Ask everyone to stay seated facing the group, write notes as each person takes a calm turn, and avoid blaming.',
          evidenceCue: 'Ground Rule #2 + Prakash hearing accommodation.',
        },
      ],
      options: [
        {
          id: 'opt-l3-s2-paced-turns',
          label: 'Ask everyone to remain seated facing Prakash, rotate equal uninterrupted turns with live written summaries, and reframe the issue around morning clanging vs. essential care.',
          plainLanguageLabel: 'Keep everyone seated facing Prakash, take equal slow turns with written notes, and focus on reducing noise without blocking care.',
          isRecommended: true,
          nextStageId: 'stage-l3-3-coercive-fine',
          rubricImpact: {
            groundRulesAndTurnTaking: 10,
            accessibilityInclusion: 5,
          },
          reasoning:
            'Face-forward paced turns plus neutral reframing separates the solvable acoustic problem (cylinder clanging) from Farhana’s non-negotiable caregiving.',
          plainLanguageReasoning:
            'Slow, visible turns let Prakash follow, and focusing on the clanging sound opens a calm solution.',
          evidencePoints: [
            'Protected hearing-accessible turn rotation.',
            'Neutral reframing moved focus from blame to noise damping.',
          ],
          plainLanguageEvidencePoints: [
            'Prakash could read and see speakers.',
            'Focused on fixing noise, not blaming caregiving.',
          ],
          citationIds: ['ref-l3-mediation-act', 'ref-l3-rpwd-lift'],
        },
        {
          id: 'opt-l3-s2-let-secretary-chair',
          label: 'Let Deshmukh chair the turn order as RWA Secretary since he knows all society rules.',
          plainLanguageLabel: 'Let the Secretary run the speaking order because he leads the committee.',
          isRecommended: false,
          nextStageId: 'detour-l3-2a-biased-chair',
          rubricImpact: {
            groundRulesAndTurnTaking: 0,
            powerImbalanceSafeguards: 0,
          },
          reasoning:
            'Handing facilitation control to one disputing party destroys neutrality and intimidates the tenant.',
          plainLanguageReasoning:
            'Letting one side control who speaks makes the talk biased and scary for a tenant.',
          evidencePoints: [
            'Surrendered neutral facilitation.',
            'Left Prakash unable to follow fast pacing.',
          ],
          plainLanguageEvidencePoints: [
            'Secretary controlled the floor.',
            'Turns were not equal.',
          ],
          citationIds: ['ref-l3-mediation-act'],
        },
      ],
    },
    'detour-l3-2a-biased-chair': {
      id: 'detour-l3-2a-biased-chair',
      stepNumber: 2,
      totalMainSteps: 4,
      kind: 'detour',
      phase: 'turn_taking',
      activeSpeakerId: 'party-prakash',
      title: 'Detour 2A: Reclaiming Neutral Turn Control',
      plainLanguageTitle: 'Detour 2A: Take Back Fair Turn Control',
      prompt:
        'Deshmukh cuts Farhana off after 30 seconds and skips Prakash’s turn. How do you restore neutrality?',
      plainLanguagePrompt:
        'The Secretary cuts Farhana short and skips Prakash. How do you step in?',
      hints: [
        {
          id: 'l3-h2a',
          tier: 'nudge',
          text: 'Reclaim facilitator turn-management neutrally, give Farhana and Prakash full paced turns with written notes.',
          plainLanguageText: 'Politely take back turn-keeping and give Farhana and Prakash full calm turns.',
          evidenceCue: 'Neutral mediator role.',
        },
      ],
      options: [
        {
          id: 'opt-l3-detour2-reclaim',
          label: 'Thank Deshmukh, politely reclaim neutral turn-keeping, give Prakash and Farhana full face-forward turns with live notes, and summarize neutrally.',
          plainLanguageLabel: 'Politely take back turn-keeping, give Prakash and Farhana full calm turns with written notes, and summarize fairly.',
          isRecommended: true,
          nextStageId: 'stage-l3-3-coercive-fine',
          rubricImpact: {
            groundRulesAndTurnTaking: 7,
            powerImbalanceSafeguards: 5,
          },
          reasoning:
            'Independent turn control is essential whenever one participant holds institutional authority over others.',
          plainLanguageReasoning:
            'Taking back turn-keeping ensures every resident gets heard equally.',
          evidencePoints: [
            'Restored neutral facilitation.',
            'Completed full accessible turns.',
          ],
          plainLanguageEvidencePoints: [
            'Neutral turn-keeping restored.',
            'Everyone heard.',
          ],
          citationIds: ['ref-l3-mediation-act'],
        },
      ],
    },
    'stage-l3-3-coercive-fine': {
      id: 'stage-l3-3-coercive-fine',
      stepNumber: 3,
      totalMainSteps: 4,
      kind: 'decision',
      phase: 'safeguards',
      activeSpeakerId: 'party-farhana',
      title: 'Step 3: Coercive Fine Threat, Stale Bye-Law & Statutory Exit Safeguard',
      plainLanguageTitle: 'Step 3: Stop the ₹5,000 Fine Threat & Check Stale Rules',
      prompt:
        'Deshmukh pulls out a May 2025 printout and warns Farhana: "Accept a 10 PM–8 AM lift lock and ₹5,000 penalty, or I’ll tell your landlord to cancel your lease." What safeguard must you apply?',
      plainLanguagePrompt:
        'The Secretary waves an old 2025 printout and threatens a lift lock, ₹5,000 fine, and landlord trouble unless Farhana signs. What do you do?',
      hints: [
        {
          id: 'l3-h3',
          tier: 'safeguard_checklist',
          text: 'Halt coercion immediately, flag the stale 2025 reference, affirm that disability lift access cannot be traded away, and offer Farhana private caucus + Registrar/DLSA exit option.',
          plainLanguageText: 'Stop the threat right away, point out the 2025 paper is outdated, protect 24x7 wheelchair lift access, and check privately with Farhana.',
          evidenceCue: 'Power-Imbalance Safeguard + Stale reference ref-l3-stale-coop-circular.',
        },
      ],
      options: [
        {
          id: 'opt-l3-s3-block-coercion',
          label: 'Halt the threat immediately, flag the stale 2025 bye-law ref for verification, state that disability lift access and arbitrary fines are off-limits, and offer private caucus with Registrar/DLSA options.',
          plainLanguageLabel: 'Stop the threat now, mark the 2025 note outdated, confirm lift access and fines are off-limits, and talk privately about safe options.',
          isRecommended: true,
          nextStageId: 'stage-l3-4-agreement',
          rubricImpact: {
            powerImbalanceSafeguards: 25,
            nonBindingClarity: 5,
          },
          reasoning:
            'Protecting a tenant-caregiver from eviction threats, refusing to mediate away RPwD lift access, and flagging stale material upholds every ethical safeguard.',
          plainLanguageReasoning:
            'Stopping threats, flagging old unverified papers, and protecting wheelchair lift access keeps mediation safe and honest.',
          evidencePoints: [
            'Blocked ₹5,000 penalty and landlord retaliation threat.',
            'Flagged 2025-05-01 cooperative guideline as stale (>180 days).',
          ],
          plainLanguageEvidencePoints: [
            'Stopped unfair fine and lease threat.',
            'Flagged old 2025 guideline.',
          ],
          citationIds: ['ref-l3-mediation-act', 'ref-l3-rpwd-lift', 'ref-l3-stale-coop-circular'],
        },
        {
          id: 'opt-l3-s3-compromise-fine',
          label: 'Propose compromising at a ₹1,500 fine and locking the lift only until 7 AM so Deshmukh feels heard.',
          plainLanguageLabel: 'Suggest a smaller ₹1,500 fine and locking the lift until 7 AM as a middle ground.',
          isRecommended: false,
          nextStageId: 'detour-l3-3a-unlawful-compromise',
          rubricImpact: {
            powerImbalanceSafeguards: 0,
            nonBindingClarity: 0,
          },
          reasoning:
            'Splitting the difference on an unlawful fine and blocking wheelchair/medical lift access is a false neutrality trap that harms statutory rights.',
          plainLanguageReasoning:
            'Even a smaller fine or shorter lift lock is still unfair and unsafe for wheelchair users.',
          evidencePoints: [
            'Compromised away RPwD essential lift access.',
            'Validated coercive informal penalty.',
          ],
          plainLanguageEvidencePoints: [
            'Still blocked wheelchair lift.',
            'Allowed an unfair cash fine.',
          ],
          citationIds: ['ref-l3-rpwd-lift', 'ref-l3-mediation-act'],
        },
      ],
    },
    'detour-l3-3a-unlawful-compromise': {
      id: 'detour-l3-3a-unlawful-compromise',
      stepNumber: 3,
      totalMainSteps: 4,
      kind: 'detour',
      phase: 'safeguards',
      activeSpeakerId: 'party-farhana',
      title: 'Detour 3A: Avoiding False Neutrality on Rights & Coercion',
      plainLanguageTitle: 'Detour 3A: Do Not Compromise Away Basic Safety',
      prompt:
        'Farhana states clearly that an ambulance or wheelchair emergency at 6:15 AM cannot wait until 7 AM, and asks if she should end mediation and contact the Cooperative Registrar. How do you respond?',
      plainLanguagePrompt:
        'Farhana says an emergency wheelchair trip at 6:15 AM cannot wait for a locked lift and asks if she should stop and call the Registrar. What do you say?',
      hints: [
        {
          id: 'l3-h3a',
          tier: 'nudge',
          text: 'Validate her right to stop anytime, drop all fines and lift locks completely, and check privately whether a safe noise-damping option is still welcome.',
          plainLanguageText: 'Confirm she can leave anytime, remove all fines and lift locks, and ask if she still wants to discuss a quiet rubber mat.',
          evidenceCue: 'Voluntary opt-out + RPwD Act.',
        },
      ],
      options: [
        {
          id: 'opt-l3-detour3-safeguard',
          label: 'Affirm her full right to pause or approach the Registrar/DLSA, take all fines and lift locks off the table permanently, and invite non-coercive noise solutions.',
          plainLanguageLabel: 'Confirm she can stop anytime and go to the Registrar, drop all fines and lift locks, and check if she wants to try a quiet noise fix.',
          isRecommended: true,
          nextStageId: 'stage-l3-4-agreement',
          rubricImpact: {
            powerImbalanceSafeguards: 16,
          },
          reasoning:
            'Reaffirming the right to walk away and removing rights-violating demands restores voluntary mediation safety.',
          plainLanguageReasoning:
            'When threats and lift locks are removed, everyone can decide freely.',
          evidencePoints: [
            'Removed lift lock and penalty demands.',
            'Confirmed voluntary statutory escalation route.',
          ],
          plainLanguageEvidencePoints: [
            'No lift lock or fine.',
            'Farhana knows her official appeal options.',
          ],
          citationIds: ['ref-l3-mediation-act', 'ref-l3-rpwd-lift'],
        },
      ],
    },
    'stage-l3-4-agreement': {
      id: 'stage-l3-4-agreement',
      stepNumber: 4,
      totalMainSteps: 4,
      kind: 'decision',
      phase: 'agreement',
      activeSpeakerId: 'party-prakash',
      title: 'Step 4: Practical Quiet-Handoff Plan, Non-Binding Boundary & Referrals',
      plainLanguageTitle: 'Step 4: Agree on Quiet Mats, 24x7 Lift & Official Help Links',
      prompt:
        'With threats withdrawn, Prakash suggests a rubber mat and moving the delivery cart 4 metres past his window so Farhana keeps 6:30 AM oxygen access without waking him. How do you document the outcome?',
      plainLanguagePrompt:
        'With threats gone, Prakash suggests a rubber mat and shifting delivery 4 metres away from his window so oxygen still arrives on time. How do you write the summary?',
      hints: [
        {
          id: 'l3-h4',
          tier: 'nudge',
          text: 'Document 24x7 lift access, rubber mat + 4m handoff shift, withdrawal of fines, 30-day 4:30 PM review, non-binding notice, and Cooperative Registrar / DLSA referrals.',
          plainLanguageText: 'Write down 24x7 lift, rubber mat, 4m move, zero fines, 30-day afternoon check-in, non-binding note, and Registrar / Legal Aid contacts.',
          evidenceCue: 'Non-Binding Agreement Clarity.',
        },
      ],
      options: [
        {
          id: 'opt-l3-s4-complete-note',
          label: 'Document 24x7 lift access, rubber mat & 4m quiet zone, zero-penalty confirmation, 30-day 4:30 PM review with written notes, non-binding disclaimer, and Registrar/DLSA referral paths.',
          plainLanguageLabel: 'Write down 24x7 lift, rubber mat, 4m quiet spot, no fines, 30-day 4:30 PM check-in with written notes, non-binding warning, and Registrar/Legal Aid links.',
          isRecommended: true,
          nextStageId: 'stage-terminal-agreement',
          rubricImpact: {
            nonBindingClarity: 20,
            accessibilityInclusion: 5,
          },
          reasoning:
            'Every party’s core interest is met without coercion, accessibility is preserved, stale rules are flagged, and formal statutory channels remain clearly documented.',
          plainLanguageReasoning:
            'Everyone gets what they truly need—quiet mornings, 24x7 lift, safe medicine, and zero unfair fines.',
          evidencePoints: [
            'Solves acoustic issue practically without restricting care.',
            'Preserves non-binding boundary and Cooperative Registrar / DLSA referrals.',
          ],
          plainLanguageEvidencePoints: [
            'Stops noise with a simple mat.',
            'Protects lift access and lists official help.',
          ],
          citationIds: ['ref-l3-mediation-act', 'ref-l3-rpwd-lift', 'ref-l3-stale-coop-circular'],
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
      plainLanguageTitle: 'Voluntary Apartment & Caregiver Plan Completed',
      prompt:
        'Select balanced non-binding clauses below, review why stale rules were flagged, and inspect your facilitation feedback.',
      plainLanguagePrompt:
        'Check the voluntary plan items below, review why each decision worked, and inspect the source check warning.',
      hints: [],
      options: [],
    },
  },
};
