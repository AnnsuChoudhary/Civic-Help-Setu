export const localInfrastructureDrainPowerRoom = {
  id: 'local-infrastructure-drain-power-room',
  slug: 'local-infrastructure-drain-power',
  issue: 3568,
  schemaVersion: '1.0.0',
  dataVersion: '2026.12.1',
  status: 'active',
  domain: 'local_infrastructure',
  domainLabel: 'Local Infrastructure',
  plainLanguageDomainLabel: 'Local Roads, Drains & Power Safety',
  level: 'level3',
  difficultyLabel: 'Level 3 · High Difficulty',
  estimatedMinutes: 14,
  title: 'The Flooded Crossing: Collapsed Storm Drain & Exposed Feeder Pillar',
  plainLanguageTitle: 'Flooded Drain & Sparking Power Box Outside a School',
  subtitle:
    'Separate immediate 1912/112 hazard triage, Municipal Engineering vs. DISCOM asset duties, CGRF/Electricity Ombudsman, and SPCB/NGT sewage escalation.',
  plainLanguageSubtitle:
    'Practice sorting emergency electrical isolation, municipal drain repair, and sewage pollution complaints when agencies blame each other.',
  summary:
    'Fictional resident Farida Begum (Case #SYN-LI-518, Chandbagh Ward 9) reports an uncovered, sewage-flooded storm drain touching a sparking DISCOM feeder box outside a school. Both offices blame each other. Route emergency isolation, statutory asset duties, and environmental escalation cleanly.',
  plainLanguageSummary:
    'In this fictional story, dirty drain water is flooding around a sparking electric box outside a school. Sort out the emergency helpline, municipal repair office, power appeal forum, and pollution board.',
  fictionalProfile: {
    caseCode: 'SYN-LI-518',
    residentName: 'Farida Begum (Fictional Character)',
    locality: 'Chandbagh Ward 9, Metro Nagar (Fictional)',
    syntheticNotice:
      'Synthetic practice fixture: all ward numbers, characters, and infrastructure incidents are 100% invented.',
  },
  jurisdiction: 'India (Electricity Act, 2003 Sec. 42(5)-(7); Water Act 1974 / NGT Act 2010; municipal SLA charters vary by state/ULB)',
  sourceVersion: 'Electricity-Act-2003 / Water-Act-1974 / v2026.12',
  effectiveDate: '2003-06-10',
  fictionalNotice:
    'Practice only — 100% fictional scenario. In a real life-safety electrical emergency, stay clear of water/live wires and contact local emergency services.',
  educationalDisclaimer:
    'Educational practice simulation only. Game scores and paths are never a legal determination, eligibility decision, or official risk assessment.',
  clues: [
    {
      id: 'clue-hazard-field',
      title: 'Field Condition Note (Fictional Ward 9)',
      plainLanguageTitle: 'What Is Happening on the Street',
      tag: 'Primary Artifact',
      summary:
        'Live sparking 415V/11kV DISCOM feeder box leaning into ankle-deep storm water mixed with raw sewage directly outside a primary school gate.',
      plainLanguageSummary:
        'A sparking electric box is standing in flooded sewage water right outside a school gate.',
      redFlag:
        'Immediate electrocution risk — waiting 30 days on RTI or an informal verbal note creates severe hazard and zero docket.',
    },
    {
      id: 'clue-asset-duty-split',
      title: 'Statutory Asset Split: ULB vs. DISCOM',
      plainLanguageTitle: 'Who Owns the Drain vs. Who Owns the Power Box',
      tag: 'Verified Statute',
      summary:
        'Storm-water drain covers & sewage cross-connections lie with the Urban Local Body (Municipal Commissioner / Executive Engineer). Feeder pillars & earthing lie with the DISCOM (1912 fault desk / Electrical Inspector / CGRF under Electricity Act Sec. 42(5)).',
      plainLanguageSummary:
        'The Municipality fixes the drain and cover; the power company (DISCOM) fixes the electric box and earthing.',
      redFlag: null,
    },
    {
      id: 'clue-escalation-bodies',
      title: 'Escalation Matrix: CGRF -> Electricity Ombudsman & SPCB/NGT',
      plainLanguageTitle: 'Higher Appeal Bodies for Power & Sewage',
      tag: 'Appellate Rule',
      summary:
        'Unresolved DISCOM safety/supply grievances escalate from CGRF to the Electricity Ombudsman (Electricity Act Sec. 42(6)). Untreated sewage dumping into storm drains escalates to the State Pollution Control Board (SPCB) / National Green Tribunal (NGT).',
      plainLanguageSummary:
        'Power failures go from CGRF to the Electricity Ombudsman; raw sewage dumping goes to the Pollution Control Board or NGT.',
      redFlag: null,
    },
  ],
  references: [
    {
      id: 'ref-electricity-act-2003',
      title: 'Electricity Act, 2003 (Section 42(5)–(7) CGRF & Ombudsman; CEA Safety Regulations)',
      authority: 'Ministry of Power / Central Electricity Authority, Govt. of India',
      citation: 'Act No. 36 of 2003 — Consumer Grievance Redressal Forum, Electricity Ombudsman & 1912 fault helpline',
      jurisdiction: 'India (Central Act; state SERC regulations set exact SLA windows)',
      sourceVersion: 'Electricity-Act-2003',
      effectiveDate: '2003-06-10',
      checkedOn: '2026-12-01',
      verificationStatus: 'verified',
      url: 'https://powermin.gov.in/',
    },
    {
      id: 'ref-water-act-ngt',
      title: 'Water (Prevention and Control of Pollution) Act, 1974 & NGT Act, 2010',
      authority: 'Central / State Pollution Control Boards & National Green Tribunal',
      citation: 'Statutory control of untreated sewage discharge into storm drains & public water channels',
      jurisdiction: 'India (Central Acts; enforced via SPCB & NGT)',
      sourceVersion: 'Water-Act-1974 / NGT-2010',
      effectiveDate: '2010-10-18',
      checkedOn: '2026-12-01',
      verificationStatus: 'verified',
      url: 'https://cpcb.nic.in/',
    },
  ],
  startStageId: 'room-1-hazard-triage',
  stages: {
    'room-1-hazard-triage': {
      id: 'room-1-hazard-triage',
      stepNumber: 1,
      totalMainSteps: 4,
      kind: 'decision',
      title: 'Door 1: Immediate Life-Safety Triage vs. Slow Paperwork',
      plainLanguageTitle: 'Door 1: First Action for a Sparking Power Box in Water',
      prompt:
        'A live sparking feeder pillar sits in flooded water outside a primary school. What is the mandatory FIRST-STEP routing before long-term escalation?',
      plainLanguagePrompt:
        'A sparking power box is standing in flood water near a school. What should be done first?',
      recommendedClueIds: ['clue-hazard-field'],
      hints: [
        'RTI takes up to 30 days and only supplies records—it cannot cut power to a live hazard.',
        'Log an immediate fault isolation docket on DISCOM Helpline 1912 (plus 112 if immediate public danger) and record a Municipal Engineering control-room ticket.',
      ],
      plainLanguageHints: [
        'Do not wait 30 days for an RTI when wires are sparking in water.',
        'Call/log the 1912 power fault helpline (and 112 emergency if needed) and log a Municipal Engineering ticket.',
      ],
      options: [
        {
          id: 'opt-1912-hazard-docket',
          label:
            'Trigger immediate isolation via the DISCOM Emergency/Fault Helpline (1912, plus 112 for acute danger) to get a fault docket, AND log an urgent Municipal Engineering control-room ticket for the open drain.',
          plainLanguageLabel:
            'Report the live hazard immediately on power helpline 1912 (and 112 if urgent) and log a Municipal Engineering ticket for a docket number.',
          isOptimal: true,
          nextStageId: 'room-2-asset-split',
          citationIds: ['ref-electricity-act-2003'],
          explanation:
            'Correct triage. Immediate 1912 fault isolation addresses the electrocution hazard right away while generating timestamped DISCOM and Municipal dockets.',
          plainLanguageExplanation:
            'Right choice. Calling 1912 isolates the sparking power box quickly and gives you a complaint number.',
        },
        {
          id: 'opt-rti-before-isolation',
          label:
            'File a 30-day RTI application asking when the feeder box was painted as the sole first step.',
          plainLanguageLabel:
            'File an RTI request and wait 30 days for a reply before calling anyone.',
          isOptimal: false,
          nextStageId: 'detour-rti-emergency-1a',
          citationIds: ['ref-electricity-act-2003'],
          explanation:
            'Dangerous delay. RTI is a record-access law with a 30-day clock—not an emergency hazard-isolation tool.',
          plainLanguageExplanation:
            'Too slow for danger. RTI gets old papers in 30 days; it does not turn off sparking wires.',
        },
        {
          id: 'opt-verbal-note-only',
          label:
            'Leave an informal verbal message without any complaint number and wait a month.',
          plainLanguageLabel:
            'Tell someone verbally without getting a complaint number and wait a month.',
          isOptimal: false,
          nextStageId: 'detour-no-docket-1b',
          citationIds: ['ref-electricity-act-2003'],
          explanation:
            'Accountability gap. Without a 1912/Municipal docket number, no SLA clock or CGRF escalation trail starts.',
          plainLanguageExplanation:
            'Risky gap. Without a complaint number, offices have no record or deadline to fix it.',
        },
      ],
    },
    'detour-rti-emergency-1a': {
      id: 'detour-rti-emergency-1a',
      stepNumber: 1,
      totalMainSteps: 4,
      kind: 'detour',
      title: 'Detour 1A: RTI Is Not an Emergency Dispatch Tool',
      plainLanguageTitle: 'Detour: Call 1912 First for Sparking Wires',
      prompt:
        'An RTI request will not de-energize a flooded feeder box. Switch to immediate 1912 DISCOM fault isolation + Municipal control-room logging.',
      plainLanguagePrompt:
        'RTI will not switch off live power. Call 1912 and log a Municipal docket first.',
      recommendedClueIds: ['clue-hazard-field'],
      hints: ['Use 1912 / 112 and log a Municipal control-room ticket.'],
      plainLanguageHints: ['Choose the 1912 power helpline and Municipal ticket.'],
      options: [
        {
          id: 'opt-recover-1912-1a',
          label: 'Log 1912 DISCOM emergency isolation and Municipal Engineering docket immediately.',
          plainLanguageLabel: 'Report immediately on 1912 and log a Municipal ticket.',
          isOptimal: true,
          nextStageId: 'room-2-asset-split',
          citationIds: ['ref-electricity-act-2003'],
          explanation: 'Recovered. Safety isolation and formal dockets are active.',
          plainLanguageExplanation: 'Good fix. Safety comes first and you have complaint numbers.',
        },
      ],
    },
    'detour-no-docket-1b': {
      id: 'detour-no-docket-1b',
      stepNumber: 1,
      totalMainSteps: 4,
      kind: 'detour',
      title: 'Detour 1B: Always Capture an Auditable Docket',
      plainLanguageTitle: 'Detour: Get a Complaint Number to Start the Clock',
      prompt:
        'Verbal requests leave no proof for later CGRF or Commissioner escalation. Log formal 1912 and Municipal Engineering tickets.',
      plainLanguagePrompt:
        'Get written complaint numbers from 1912 and the Municipal control room.',
      recommendedClueIds: ['clue-hazard-field'],
      hints: ['Log 1912 + Municipal Engineering docket.'],
      plainLanguageHints: ['Choose 1912 and Municipal ticket logging.'],
      options: [
        {
          id: 'opt-recover-1912-1b',
          label: 'Obtain formal 1912 DISCOM and Municipal Engineering docket numbers.',
          plainLanguageLabel: 'Log formal 1912 and Municipal complaint numbers.',
          isOptimal: true,
          nextStageId: 'room-2-asset-split',
          citationIds: ['ref-electricity-act-2003'],
          explanation: 'Recovered. Auditable escalation clock started.',
          plainLanguageExplanation: 'Good fix. You now have tracking numbers.',
        },
      ],
    },
    'room-2-asset-split': {
      id: 'room-2-asset-split',
      stepNumber: 2,
      totalMainSteps: 4,
      kind: 'decision',
      title: 'Door 2: Municipal Drain Duty vs. DISCOM Electrical Duty',
      plainLanguageTitle: 'Door 2: Holding Both Agencies to Their Own Duties',
      prompt:
        'Power is temporarily shut off, but the Municipal Ward office and DISCOM still point fingers over who must rebuild the collapsed drain slab and raise/earth the feeder plinth. Which split holds each agency accountable?',
      plainLanguagePrompt:
        'The Municipality and power company still blame each other. Who is legally responsible for repairing each part?',
      recommendedClueIds: ['clue-asset-duty-split'],
      hints: [
        'The State Election Commission handles elections, not drains.',
        'Municipal Commissioner / Drainage Engineer owns storm drains; DISCOM Executive Engineer / Electrical Inspector + CGRF (Sec. 42(5)) governs feeder-box safety.',
      ],
      plainLanguageHints: [
        'The Election Commission does not fix roads or drains.',
        'Send the broken drain to the Municipal Commissioner/Engineer, and send the power box safety repair to DISCOM + CGRF.',
      ],
      options: [
        {
          id: 'opt-split-ulb-cgrf',
          label:
            'Escalate the collapsed drain cover & desilting to the Municipal Commissioner / Executive Engineer (Drainage) under the ULB Citizen Charter, AND escalate the feeder-pillar earthing/plinth hazard to the DISCOM Executive Engineer / Electrical Inspector & CGRF (Electricity Act Sec. 42(5)).',
          plainLanguageLabel:
            'Send the broken drain repair to the Municipal Commissioner/Engineer, and send the unsafe power box repair to the DISCOM Engineer & CGRF.',
          isOptimal: true,
          nextStageId: 'room-3-environmental-ombudsman',
          citationIds: ['ref-electricity-act-2003'],
          explanation:
            'Accurate dual-agency routing. Municipal drainage works sit with the ULB Executive Engineer/Commissioner, while DISCOM safety & supply standards fall under DISCOM engineering, Electrical Inspectorate, and CGRF.',
          plainLanguageExplanation:
            'Right choice. Each agency is pushed to repair the exact asset it controls.',
        },
        {
          id: 'opt-election-commission',
          label:
            'File a grievance with the State Election Commission ordering it to repair both the drain and transformer.',
          plainLanguageLabel:
            'Complain to the State Election Commission to fix the drain and electric box.',
          isOptimal: false,
          nextStageId: 'detour-sec-scope-2a',
          citationIds: ['ref-electricity-act-2003'],
          explanation:
            'Unrelated authority. Election Commissions oversee electoral rolls and polls, not municipal drainage or power distribution maintenance.',
          plainLanguageExplanation:
            'Wrong office. The Election Commission only runs elections, not drains or power lines.',
        },
        {
          id: 'opt-consumer-public-road',
          label:
            'Sue the Municipal Corporation in District Consumer Commission claiming a public street drain is a retail good bought on an invoice.',
          plainLanguageLabel:
            'Go to Consumer Court claiming a public street drain is a shop-bought product.',
          isOptimal: false,
          nextStageId: 'detour-sovereign-drain-2b',
          citationIds: ['ref-electricity-act-2003'],
          explanation:
            'Jurisdiction hurdle. General tax-funded municipal road/drain maintenance is a statutory civic duty rather than a direct commercial consideration contract; ULB Commissioner, PSGA/Lokayukta, or Writ/NGT routes apply.',
          plainLanguageExplanation:
            'Wrong forum. Public street maintenance is a municipal duty handled by the Municipality, Ombudsman/Lokayukta, or pollution boards—not a shop purchase.',
        },
      ],
    },
    'detour-sec-scope-2a': {
      id: 'detour-sec-scope-2a',
      stepNumber: 2,
      totalMainSteps: 4,
      kind: 'detour',
      title: 'Detour 2A: Election Commission Scope',
      plainLanguageTitle: 'Detour: Election Commission Does Not Fix Drains',
      prompt:
        'The Election Commission cannot direct municipal drain repairs or DISCOM plinth work. Route to Municipal Engineering + DISCOM CGRF.',
      plainLanguagePrompt:
        'Route the drain to Municipal Engineering and the power box to DISCOM CGRF.',
      recommendedClueIds: ['clue-asset-duty-split'],
      hints: ['Split between Municipal Commissioner/Engineer and DISCOM/CGRF.'],
      plainLanguageHints: ['Choose Municipal Engineer + DISCOM/CGRF.'],
      options: [
        {
          id: 'opt-recover-split-2a',
          label: 'Route drainage to Municipal Commissioner/Engineer and feeder safety to DISCOM/CGRF.',
          plainLanguageLabel: 'Send the drain to Municipal Engineer and the power box to DISCOM/CGRF.',
          isOptimal: true,
          nextStageId: 'room-3-environmental-ombudsman',
          citationIds: ['ref-electricity-act-2003'],
          explanation: 'Recovered. Both agencies have clear statutory duties.',
          plainLanguageExplanation: 'Good fix. Both offices now have their proper tasks.',
        },
      ],
    },
    'detour-sovereign-drain-2b': {
      id: 'detour-sovereign-drain-2b',
      stepNumber: 2,
      totalMainSteps: 4,
      kind: 'detour',
      title: 'Detour 2B: Statutory Civic Duty vs. Consumer Consideration',
      plainLanguageTitle: 'Detour: Use Municipal & Utility Forums for Public Drains',
      prompt:
        'Consumer Commissions require commercial consideration; general municipal tax does not convert a public street into retail goods. Route to Municipal Commissioner/Engineer + DISCOM CGRF.',
      plainLanguagePrompt:
        'Use the Municipal Commissioner/Engineer for the public drain and DISCOM CGRF for the power box.',
      recommendedClueIds: ['clue-asset-duty-split'],
      hints: ['Pick Municipal Commissioner/Engineer + DISCOM CGRF.'],
      plainLanguageHints: ['Choose Municipal Engineer + DISCOM/CGRF.'],
      options: [
        {
          id: 'opt-recover-split-2b',
          label: 'Escalate drainage to Municipal Commissioner/Engineer and feeder safety to DISCOM/CGRF.',
          plainLanguageLabel: 'Send the drain to Municipal Engineer and the power box to DISCOM/CGRF.',
          isOptimal: true,
          nextStageId: 'room-3-environmental-ombudsman',
          citationIds: ['ref-electricity-act-2003'],
          explanation: 'Recovered. Statutory pathways aligned.',
          plainLanguageExplanation: 'Good fix. Now move to the higher escalation step.',
        },
      ],
    },
    'room-3-environmental-ombudsman': {
      id: 'room-3-environmental-ombudsman',
      stepNumber: 3,
      totalMainSteps: 4,
      kind: 'decision',
      title: 'Door 3: Unresolved CGRF & Raw Sewage Dumping Escalation',
      plainLanguageTitle: 'Door 3: Escalating Unfixed Power & Sewage Pollution',
      prompt:
        'Two continuing failures remain: DISCOM fails to comply with safety/CGRF timelines, and untreated raw sewage continues pouring into the storm-water drain. Which specialized appellate & environmental bodies match these two failures?',
      plainLanguagePrompt:
        'DISCOM still has not fixed the power box after CGRF, and raw sewage is still polluting the storm drain. Which higher bodies handle each issue?',
      recommendedClueIds: ['clue-escalation-bodies'],
      hints: [
        'TRAI regulates telecom, and RBI Ombudsman regulates banks—neither oversees electricity or sewage.',
        'Electricity Act Sec. 42(6) escalates CGRF failures to the Electricity Ombudsman; Water Act 1974 / NGT Act 2010 escalates sewage discharge to SPCB / NGT.',
      ],
      plainLanguageHints: [
        'Do not pick TRAI (telecom) or RBI (banks).',
        'Pick Electricity Ombudsman for power and State Pollution Control Board / NGT for sewage.',
      ],
      options: [
        {
          id: 'opt-ombudsman-and-spcb',
          label:
            'Escalate DISCOM non-compliance from CGRF to the Electricity Ombudsman (Electricity Act Sec. 42(6)), AND report untreated sewage discharge into storm drains to the State Pollution Control Board (SPCB) / National Green Tribunal (NGT).',
          plainLanguageLabel:
            'Take the unfixed DISCOM complaint to the Electricity Ombudsman, and report raw sewage dumping to the State Pollution Control Board / NGT.',
          isOptimal: true,
          nextStageId: 'room-4-final-lock',
          citationIds: ['ref-electricity-act-2003', 'ref-water-act-ngt'],
          explanation:
            'Spot-on escalation. Electricity Ombudsman hears appeals from CGRF under Sec. 42(6), while SPCB/NGT enforce statutory bans on untreated sewage entering storm drains.',
          plainLanguageExplanation:
            'Right choice. The Electricity Ombudsman oversees DISCOM appeals, and SPCB/NGT act on sewage pollution.',
        },
        {
          id: 'opt-trai-for-power-drain',
          label:
            'File the electricity feeder and sewage drain complaints with TRAI (Telecom Regulatory Authority of India).',
          plainLanguageLabel:
            'Send the power and sewage complaints to TRAI (the telecom regulator).',
          isOptimal: false,
          nextStageId: 'detour-trai-3a',
          citationIds: ['ref-electricity-act-2003'],
          explanation:
            'Regulator mismatch. TRAI regulates telecommunications and broadcasting, not electricity utilities or municipal sewage.',
          plainLanguageExplanation:
            'Wrong regulator. TRAI only handles phone and internet networks.',
        },
      ],
    },
    'detour-trai-3a': {
      id: 'detour-trai-3a',
      stepNumber: 3,
      totalMainSteps: 4,
      kind: 'detour',
      title: 'Detour 3A: TRAI Covers Telecom Only',
      plainLanguageTitle: 'Detour: TRAI Does Not Regulate Power or Sewage',
      prompt:
        'TRAI returns the complaint. Route the CGRF appeal to the Electricity Ombudsman and sewage pollution to SPCB / NGT.',
      plainLanguagePrompt:
        'Switch to the Electricity Ombudsman for power and SPCB / NGT for sewage.',
      recommendedClueIds: ['clue-escalation-bodies'],
      hints: ['Pick Electricity Ombudsman + State Pollution Control Board / NGT.'],
      plainLanguageHints: ['Choose Electricity Ombudsman + Pollution Control Board / NGT.'],
      options: [
        {
          id: 'opt-recover-ombudsman-3a',
          label: 'Escalate to the Electricity Ombudsman (Sec. 42(6)) and SPCB / NGT.',
          plainLanguageLabel: 'Appeal to the Electricity Ombudsman and report sewage to SPCB / NGT.',
          isOptimal: true,
          nextStageId: 'room-4-final-lock',
          citationIds: ['ref-electricity-act-2003', 'ref-water-act-ngt'],
          explanation: 'Recovered cleanly. Specialized appellate & environmental forums engaged.',
          plainLanguageExplanation: 'Good fix. Both issues are now with the right higher bodies.',
        },
      ],
    },
    'room-4-final-lock': {
      id: 'room-4-final-lock',
      stepNumber: 4,
      totalMainSteps: 4,
      kind: 'decision',
      title: 'Door 4: Jurisdiction SLA Variance Check',
      plainLanguageTitle: 'Door 4: Checking Local Rules & Deadlines',
      prompt:
        'Before unlocking the exit, choose the accurate statement about municipal drain repair timelines and SERC utility standards.',
      plainLanguagePrompt:
        'Before finishing, pick the true statement about how repair deadlines work across different cities and states.',
      recommendedClueIds: ['clue-asset-duty-split', 'clue-escalation-bodies'],
      hints: [
        'Municipal Citizen Charters and SERC Standards of Performance vary by State / ULB.',
      ],
      plainLanguageHints: [
        'Different cities and states have different repair time limits—always check your local charter.',
      ],
      options: [
        {
          id: 'opt-local-sla-check',
          label:
            'Attach all dockets (1912 fault ticket, Municipal ID, CGRF/Ombudsman & SPCB refs) and verify the exact State Electricity Regulatory Commission (SERC) & local ULB Citizen Charter SLA dates.',
          plainLanguageLabel:
            'Keep all complaint numbers together and check the local city charter and state power rules for exact deadlines.',
          isOptimal: true,
          nextStageId: 'victory-escaped',
          citationIds: ['ref-electricity-act-2003', 'ref-water-act-ngt'],
          explanation:
            'Escaped! You respected jurisdiction differences across states/ULBs while assembling an airtight multi-agency trail.',
          plainLanguageExplanation:
            'You escaped! You saved every complaint number and remembered that deadlines depend on local state rules.',
        },
        {
          id: 'opt-uniform-24h-myth',
          label:
            'Assume every municipality across India shares one identical national 24-hour drain-rebuild SLA without checking local rules.',
          plainLanguageLabel:
            'Assume every city in India has the exact same 24-hour deadline for drains.',
          isOptimal: false,
          nextStageId: 'detour-sla-4a',
          citationIds: ['ref-electricity-act-2003'],
          explanation:
            'Jurisdiction error. Municipal Citizen Charters, Public Service Guarantee timelines, and SERC Standards of Performance vary by State and Urban Local Body.',
          plainLanguageExplanation:
            'Not quite. Drain and power timelines vary by state and city.',
        },
      ],
    },
    'detour-sla-4a': {
      id: 'detour-sla-4a',
      stepNumber: 4,
      totalMainSteps: 4,
      kind: 'detour',
      title: 'Detour 4A: Verify Local ULB & SERC Timelines',
      plainLanguageTitle: 'Detour: Deadlines Depend on State & City Rules',
      prompt:
        'Always verify the applicable State SERC supply code and local ULB Citizen Charter rather than assuming a single uniform timeline.',
      plainLanguagePrompt:
        'Pick the closing check that reminds you to verify local city and state deadlines.',
      recommendedClueIds: [],
      hints: ['Verify local SERC & ULB Citizen Charter timelines alongside your docket trail.'],
      plainLanguageHints: ['Choose the option that checks local city and state rules.'],
      options: [
        {
          id: 'opt-recover-sla-4a',
          label: 'Verify local SERC & ULB Citizen Charter SLAs alongside the complete docket trail.',
          plainLanguageLabel: 'Check local state and city deadlines along with your complaint numbers.',
          isOptimal: true,
          nextStageId: 'victory-escaped',
          citationIds: ['ref-electricity-act-2003', 'ref-water-act-ngt'],
          explanation: 'Jurisdiction accuracy confirmed. Room unlocked.',
          plainLanguageExplanation: 'Good fix! Room complete.',
        },
      ],
    },
    'victory-escaped': {
      id: 'victory-escaped',
      stepNumber: 4,
      totalMainSteps: 4,
      kind: 'terminal',
      title: 'Escaped: Multi-Agency Infrastructure Remedies Mapped',
      plainLanguageTitle: 'Room Complete: Local Power & Drain Remedies Clear',
      prompt:
        'You escaped The Flooded Crossing by prioritizing 1912/112 live hazard isolation, separating Municipal drainage duties from DISCOM/CGRF safety duties, escalating to the Electricity Ombudsman & SPCB/NGT, and checking local state/ULB SLA variance.',
      plainLanguagePrompt:
        'You finished all 4 doors! You prioritized emergency safety, split municipal and power duties, and found the right appeal boards.',
      recommendedClueIds: [],
      hints: [],
      plainLanguageHints: [],
      options: [],
    },
  },
};
