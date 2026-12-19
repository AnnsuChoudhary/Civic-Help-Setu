const scenario = {
  schemaVersion: '1.0.0',
  dataVersion: '1.0.0',
  slug: 'utility-arrears-priority-proxy',
  level: 'advanced',
  levelNumber: 3,
  primaryBiasType: 'proxy',
  estimatedMinutes: 11,
  title: 'When "Zero Portal Complaints" Means High Water Cuts',
  plainLanguageTitle: 'Case 3: Why a Proxy Score Misread Water Shortages',
  subtitle: 'Detect proxy bias when digital portal activity stands in for real civic need',
  plainLanguageSubtitle: 'Find out why counting online complaints and bill arrears hid the worst water cuts',
  jurisdiction: 'Fictional Municipality: Kaveri Nagar (Synthetic Training Dataset)',
  sourceVersion: 'CHS-BIAS-SIM v1.0',
  effectiveDate: '2026-11-01',
  fictionalNotice:
    '100% synthetic training dataset. Kaveri Nagar, water-supply hours, and priority index scores are fictional.',
  summary:
    'A municipal water utility ranks neighbourhoods using an automated "Urgency Proxy Score" built from online portal tickets and digital meter arrears. Audit how that proxy misclassifies shared-meter and cash-paying households.',
  plainLanguageSummary:
    'A water office ranked neighbourhoods by counting online complaints and digital bill dues. Check how that proxy score hid severe water shortages in shared-meter and cash-paying homes.',
  problemStatement: {
    headline: 'Automated Priority Index Classifies Shared-Meter & Cash-Counter Zones as "Low Water Need"',
    plainLanguageHeadline: 'Computer score marks shared-meter and cash-paying zones as "Low Need"',
    claimedConclusion:
      'Zones with low online portal complaints and zero individual e-billing arrears are experiencing reliable water service and need fewer tanker allocations.',
    plainLanguageClaimedConclusion:
      'Areas with few online tickets and no digital bill alerts must already have good water supply.',
    agencyNote: 'Synthetic memo #KN-WTR-2026-22 (for data-literacy training only).',
    collectionMethod: 'Automated proxy index = 60% Web Portal Ticket Rate + 40% Individual E-Meter Arrears Flag.',
  },
  datasets: [
    {
      id: 'ds-proxy-index',
      title: 'Utility Priority Proxy Inputs vs True Household Shares (32,000 Homes)',
      plainLanguageTitle: 'Who shows up in online tickets vs all 32,000 homes',
      description:
        'Compares each housing group’s share of Web Portal Complaints (n = 3,200) against its share of the 32,000 service households.',
      plainLanguageDescription:
        'Compares online complaint counts against how many families actually live in each housing type.',
      collectionChannel: 'Online Customer Portal & Individual Smart-Meter Billing DB',
      sampleSize: 3200,
      populationDenominator: 32000,
      provenanceStatus: 'synthetic_primary',
      rows: [
        {
          id: 'row-bungalow-portal',
          groupLabel: 'Individual Meter Bungalows (Auto-Pay & Portal Access)',
          plainLanguageGroupLabel: 'Single houses with own meter and online auto-pay',
          observedSharePct: 64.0,
          populationSharePct: 24.0,
          serviceUsageCount: 2048,
          denominatorCount: 7680,
          accessChannelNote: 'High ticket filing rate for minor pressure drops; individual smart meters.',
          highlightFlag: 'overrepresented',
        },
        {
          id: 'row-shared-meter',
          groupLabel: 'Shared-Meter Chawls & Multi-Tenant Blocks',
          plainLanguageGroupLabel: 'Shared-meter rental blocks (one bill in landlord name)',
          observedSharePct: 12.0,
          populationSharePct: 31.0,
          serviceUsageCount: 384,
          denominatorCount: 9920,
          accessChannelNote: 'Tenants lack consumer IDs needed to log portal tickets or view meter arrears.',
          highlightFlag: 'underrepresented',
        },
        {
          id: 'row-cash-counter',
          groupLabel: 'Unbanked & Cash-Counter Households',
          plainLanguageGroupLabel: 'Families paying cash at counters without online accounts',
          observedSharePct: 8.0,
          populationSharePct: 29.0,
          serviceUsageCount: 256,
          denominatorCount: 9280,
          accessChannelNote: 'Pay flat fees at cash kiosks; excluded from e-billing arrears telemetry.',
          highlightFlag: 'underrepresented',
        },
        {
          id: 'row-mixed-flats',
          groupLabel: 'Cooperative Housing Societies',
          plainLanguageGroupLabel: 'Apartment societies',
          observedSharePct: 16.0,
          populationSharePct: 16.0,
          serviceUsageCount: 512,
          denominatorCount: 5120,
          accessChannelNote: 'Association secretary files batch tickets.',
          highlightFlag: 'balanced',
        },
      ],
    },
    {
      id: 'ds-field-audit',
      title: 'Independent Tap-Uptime & Supply Audit (Same Quarter)',
      plainLanguageTitle: 'Actual water-cut hours measured in each neighbourhood',
      description:
        'Synthetic physical pressure-gauge and household diary audit across 1,600 sampled taps measuring actual severe water shortage share.',
      plainLanguageDescription:
        'Physical pipe checks showing which homes actually had the worst water cuts.',
      collectionChannel: 'Physical Pipe Pressure Loggers & Stratified Household Audit',
      sampleSize: 1600,
      populationDenominator: 32000,
      provenanceStatus: 'synthetic_comparison',
      rows: [
        {
          id: 'row-audit-shared',
          groupLabel: 'Shared-Meter Chawls & Multi-Tenant Blocks',
          plainLanguageGroupLabel: 'Shared-meter rental blocks (one bill in landlord name)',
          observedSharePct: 48.0,
          populationSharePct: 31.0,
          serviceUsageCount: 768,
          denominatorCount: 9920,
          accessChannelNote: 'Average 9.4 hrs/day dry tap; tail-end line pressure drops first.',
          highlightFlag: 'severe_shortage',
        },
        {
          id: 'row-audit-cash',
          groupLabel: 'Unbanked & Cash-Counter Households',
          plainLanguageGroupLabel: 'Families paying cash at counters without online accounts',
          observedSharePct: 38.0,
          populationSharePct: 29.0,
          serviceUsageCount: 608,
          denominatorCount: 9280,
          accessChannelNote: 'Average 7.8 hrs/day dry tap; intermittent tanker reliance.',
          highlightFlag: 'severe_shortage',
        },
        {
          id: 'row-audit-bungalow',
          groupLabel: 'Individual Meter Bungalows (Auto-Pay & Portal Access)',
          plainLanguageGroupLabel: 'Single houses with own meter and online auto-pay',
          observedSharePct: 6.0,
          populationSharePct: 24.0,
          serviceUsageCount: 96,
          denominatorCount: 7680,
          accessChannelNote: 'Average 1.2 hrs/day dry tap; overhead storage buffers minor dips.',
          highlightFlag: 'low_shortage',
        },
      ],
    },
  ],
  stages: [
    {
      id: 'stage-1-proxy-audit',
      order: 1,
      stageType: 'subgroup_audit',
      title: 'Step 1: Compare Portal Tickets vs Actual Water Cuts',
      plainLanguageTitle: 'Step 1: Compare online complaints with real pipe checks',
      prompt:
        'Contrast the Portal Ticket Shares (ds-proxy-index) with the Independent Tap-Uptime Audit (ds-field-audit). Which groups show the sharpest reversal?',
      plainLanguagePrompt:
        'Compare the online ticket table with the real pipe-check table. Which groups look "fine" online but have the worst water cuts?',
      inspectableDatasetIds: ['ds-proxy-index', 'ds-field-audit'],
      hints: [
        {
          id: 'h1-proxy',
          tier: 1,
          text: 'Shared-meter blocks are 12% of portal tickets yet 48% of severe shortages; Bungalows are 64% of portal tickets yet 6% of severe shortages.',
          plainLanguageText: 'Shared-meter blocks have 48% of real shortages despite only 12% of online tickets.',
          pointCost: 2,
        },
      ],
      options: [
        {
          id: 'opt-proxy-reversal',
          label: 'Shared-meter blocks (12% tickets vs 48% shortages) and cash-counter homes (8% vs 38%) are masked by low portal visibility.',
          plainLanguageLabel: 'Shared-meter blocks and cash-paying homes look quiet online even though they suffer 86% of severe shortages.',
          isPreferred: true,
          points: 25,
          nextStageId: 'stage-2-bias-diagnosis',
          feedback:
            'Sharp observation! Together, shared-meter and cash-counter homes account for 86% of verified severe water shortages yet only 20% of online tickets.',
          plainLanguageFeedback:
            'Right! Those two groups face 86% of real water cuts but only make 20% of online tickets.',
          supportingDatasetIds: ['ds-proxy-index', 'ds-field-audit'],
          evidenceCitation: 'ds-field-audit: Shared-meter (48%) + Cash-counter (38%) = 86% of severe shortages vs 20% in ds-proxy-index.',
          ruleSource: 'Algorithmic Accountability Principle: Proxy Variable Audit vs Ground-Truth Outcome.',
        },
        {
          id: 'opt-proxy-bungalow-worst',
          label: 'Individual meter bungalows face the worst water crisis because they filed 2,048 online tickets.',
          plainLanguageLabel: 'Single houses with own meters have the worst crisis because they sent 2,048 tickets.',
          isPreferred: false,
          points: 0,
          nextStageId: 'stage-2-bias-diagnosis',
          feedback:
            'Ticket count measures portal engagement, not physical tap uptime: bungalows averaged only 1.2 hrs/day dry tap (6% of severe shortages).',
          plainLanguageFeedback:
            'Online tickets only show who uses the website — pipe checks show bungalows had the least water cuts.',
          supportingDatasetIds: ['ds-proxy-index', 'ds-field-audit'],
          evidenceCitation: 'ds-field-audit: Bungalows account for 6.0% of severe shortages (1.2 hrs/day dry tap).',
          ruleSource: 'Algorithmic Accountability Principle: Proxy Variable Audit vs Ground-Truth Outcome.',
        },
      ],
    },
    {
      id: 'stage-2-bias-diagnosis',
      order: 2,
      stageType: 'bias_diagnosis',
      title: 'Step 2: Diagnose the Proxy Bias',
      plainLanguageTitle: 'Step 2: Name why the proxy score got it backwards',
      prompt:
        'Why did the "Urgency Proxy Score" fail so badly when estimating true water-shortage need across Kaveri Nagar?',
      plainLanguagePrompt:
        'Why did counting online tickets and individual e-bills give the wrong answer about who needs water?',
      inspectableDatasetIds: ['ds-proxy-index', 'ds-field-audit'],
      hints: [
        {
          id: 'h2-proxy',
          tier: 1,
          text: 'Portal tickets and individual e-meter flags are proxies for digital billing access, not direct measures of physical water supply.',
          plainLanguageText: 'Online tickets require a landlord consumer ID or online account — they measure digital access, not dry taps.',
          pointCost: 2,
        },
      ],
      options: [
        {
          id: 'opt-proxy-bias',
          label: 'Proxy bias: using portal ticket rate and individual e-meter arrears as stand-ins for water need penalizes tenants and cash payers blocked from those channels.',
          plainLanguageLabel: 'Proxy bias: using online tickets and individual bills to guess water need hides renters and cash payers who cannot log in.',
          isPreferred: true,
          points: 25,
          nextStageId: 'stage-3-alternative-explanations',
          feedback:
            'Exactly! When a proxy variable is correlated with privilege or portal access (having an individual meter ID and smartphone), using it to allocate scarce water tanks systematically under-serves tenants and unbanked homes.',
          plainLanguageFeedback:
            'Correct! Because renters and cash payers cannot easily file online tickets, the score wrongly thinks their taps are full.',
          supportingDatasetIds: ['ds-proxy-index', 'ds-field-audit'],
          evidenceCitation: 'Tenants lack consumer IDs for ds-proxy-index; cash payers lack e-meter telemetry.',
          ruleSource: 'NITI / Open Civic AI Fairness Checklist: Proxy Variable Validation (§4.2).',
        },
        {
          id: 'opt-proxy-just-math',
          label: 'No bias: if a household truly had dry taps, they would simply create an online portal account.',
          plainLanguageLabel: 'No bias: anyone without water would just sign up on the website.',
          isPreferred: false,
          points: 0,
          nextStageId: 'stage-2b-remedial',
          feedback:
            'Portal sign-up requires an individual consumer ID in the resident’s own name — which shared-meter tenants do not possess. Let us review why proxies fail.',
          plainLanguageFeedback:
            'Renters on shared meters do not even have their own bill ID to log into the website.',
          supportingDatasetIds: ['ds-proxy-index'],
          evidenceCitation: 'ds-proxy-index accessChannelNote: Tenants lack consumer IDs.',
          ruleSource: 'NITI / Open Civic AI Fairness Checklist: Proxy Variable Validation (§4.2).',
        },
      ],
    },
    {
      id: 'stage-2b-remedial',
      order: 2.5,
      isRemedialBranch: true,
      stageType: 'remedial_check',
      title: 'Diagnostic Check: Proxy Validity vs Structural Barriers',
      plainLanguageTitle: 'Quick Check: Why Quiet Online Logs Can Mean Barriers',
      prompt:
        'When a portal requires an individual consumer ID to submit a complaint, what does "zero complaints from a tenant block" actually prove?',
      plainLanguagePrompt:
        'If a website asks for an owner’s bill ID before letting you complain, what does "zero complaints" from renters really mean?',
      inspectableDatasetIds: ['ds-proxy-index', 'ds-field-audit'],
      hints: [
        {
          id: 'h2b-proxy',
          tier: 1,
          text: 'Absence of portal tickets when access is gated by ownership ID proves nothing about tap uptime.',
          plainLanguageText: 'If renters are blocked from logging in, zero tickets does not mean their water is running.',
          pointCost: 0,
        },
      ],
      options: [
        {
          id: 'opt-remedial-proxy-correct',
          label: 'It proves nothing about water supply — absence of gated portal tickets can simply reflect the login barrier.',
          plainLanguageLabel: 'It proves nothing about water — renters may just be blocked from logging a ticket.',
          isPreferred: true,
          points: 10,
          nextStageId: 'stage-3-alternative-explanations',
          feedback:
            'Right! Never interpret "absence of gated digital telemetry" as "absence of physical need."',
          plainLanguageFeedback:
            'Correct! No online tickets from blocked users never means there is no problem.',
          supportingDatasetIds: ['ds-proxy-index', 'ds-field-audit'],
          evidenceCitation: 'ds-field-audit shows 9.4 hrs/day dry tap in shared-meter blocks.',
          ruleSource: 'NITI / Open Civic AI Fairness Checklist: Proxy Variable Validation (§4.2).',
        },
        {
          id: 'opt-remedial-proxy-wrong',
          label: 'It proves landlords are filing tickets accurately on behalf of all tenants.',
          plainLanguageLabel: 'It proves landlords always report water cuts for renters.',
          isPreferred: false,
          points: 0,
          nextStageId: 'stage-3-alternative-explanations',
          feedback:
            'The tap-uptime audit directly refutes that assumption: shared-meter blocks had the highest dry-tap hours (9.4 hrs/day).',
          plainLanguageFeedback:
            'The pipe check showed renters suffered 9.4 dry hours a day despite almost no online tickets.',
          supportingDatasetIds: ['ds-field-audit'],
          evidenceCitation: 'ds-field-audit: 9.4 hrs/day dry tap in shared-meter blocks.',
          ruleSource: 'NITI / Open Civic AI Fairness Checklist: Proxy Variable Validation (§4.2).',
        },
      ],
    },
    {
      id: 'stage-3-alternative-explanations',
      order: 3,
      stageType: 'alternative_explanation',
      title: 'Step 3: Test Alternative Explanations',
      plainLanguageTitle: 'Step 3: Check competing explanations',
      prompt:
        'Test each alternative explanation against the physical tap-uptime audit before selecting your analytical conclusion.',
      plainLanguagePrompt:
        'Compare each statement below with the pipe-check table, then pick the best conclusion.',
      inspectableDatasetIds: ['ds-proxy-index', 'ds-field-audit'],
      hints: [
        {
          id: 'h3-proxy',
          tier: 1,
          text: 'Look at average dry-tap hours across housing types in ds-field-audit to distinguish pipe pressure issues from complaint behavior.',
          plainLanguageText: 'Check the average dry-tap hours per day in the pipe-check table.',
          pointCost: 2,
        },
      ],
      alternativeHypotheses: [
        {
          id: 'hyp-cash-reliable',
          statement: 'Cash-counter zones have reliable pipes because they show zero e-billing arrears.',
          plainLanguageStatement: 'Cash-paying homes have steady water because they have no online bill warnings.',
          verdict: 'refuted_by_data',
          explanation:
            'Refuted: cash-counter households averaged 7.8 hrs/day dry tap (38% of severe shortages); zero e-billing data simply reflects paying at cash counters.',
          plainLanguageExplanation:
            'False: cash-paying homes averaged nearly 8 hours without water each day.',
          citingDatasetIds: ['ds-proxy-index', 'ds-field-audit'],
          ruleCitation: 'Instrument Validity Check: Distinguish Missing Telemetry from Zero Event.',
        },
        {
          id: 'hyp-bungalow-storage',
          statement: 'Bungalows may experience short pressure dips that trigger portal tickets even though severe daily outages remain rare.',
          plainLanguageStatement: 'Single houses file quick online tickets for small dips even when their overall water supply is much better.',
          verdict: 'partially_plausible_needs_data',
          explanation:
            'Partially plausible: 2,048 tickets came from bungalows despite only 1.2 hrs/day average dry tap; timestamped pressure logs confirm minor dips vs prolonged cutoffs.',
          plainLanguageExplanation:
            'Partly true: single houses report small dips online while having much shorter water cuts overall.',
          citingDatasetIds: ['ds-proxy-index', 'ds-field-audit'],
          ruleCitation: 'Severity Calibration Rule: Separate Reporting Propensity from Need Intensity.',
        },
        {
          id: 'hyp-proxy-distorts',
          statement: 'Gatekeeping complaint channels by individual consumer ID turns a water-need score into a digital-ownership score.',
          plainLanguageStatement: 'Requiring a personal bill ID turns the water-need score into a test of who owns an individual meter.',
          verdict: 'supported_by_data',
          explanation:
            'Supported: proxy index heavily over-weights individual-meter portal users (64%) while missing 86% of verified severe shortages.',
          plainLanguageExplanation:
            'Supported: the score favours single-meter owners and misses 86% of the worst water shortages.',
          citingDatasetIds: ['ds-proxy-index', 'ds-field-audit'],
          ruleCitation: 'NITI / Open Civic AI Fairness Checklist: Proxy Variable Validation (§4.2).',
        },
      ],
      options: [
        {
          id: 'opt-proxy-replace-metric',
          label: 'Retire the portal-only proxy index; replace with physical pressure telemetry, field audits, and anonymous ward-helpline logs.',
          plainLanguageLabel: 'Stop using the portal-only proxy score; use pipe checks and open phone helplines instead.',
          isPreferred: true,
          points: 25,
          nextStageId: 'stage-4-limitations',
          feedback:
            'Rigorous conclusion! Replacing a skewed proxy with direct physical measures and tenant-accessible reporting prevents misallocating tankers.',
          plainLanguageFeedback:
            'Great choice! Measuring real pipe pressure and letting tenants call without owner IDs fixes the bias.',
          supportingDatasetIds: ['ds-proxy-index', 'ds-field-audit'],
          evidenceCitation: 'ds-field-audit proves shared-meter (9.4h dry) & cash-counter (7.8h dry) need exceeds bungalows (1.2h dry).',
          ruleSource: 'NITI / Open Civic AI Fairness Checklist: Proxy Variable Replacement.',
        },
        {
          id: 'opt-proxy-keep-weight',
          label: 'Increase the weight of Web Portal Tickets to 80% so the score responds faster.',
          plainLanguageLabel: 'Give online tickets even more weight in the computer score.',
          isPreferred: false,
          points: 0,
          nextStageId: 'stage-4-limitations',
          feedback:
            'Increasing weight on a biased proxy amplifies the under-allocation of tankers to shared-meter and cash-paying neighbourhoods.',
          plainLanguageFeedback:
            'Giving more weight to biased online tickets makes the unfairness even worse.',
          supportingDatasetIds: ['ds-proxy-index'],
          evidenceCitation: 'ds-proxy-index is 64% dominated by individual-meter bungalows.',
          ruleSource: 'NITI / Open Civic AI Fairness Checklist: Proxy Variable Validation (§4.2).',
        },
      ],
    },
    {
      id: 'stage-4-limitations',
      order: 4,
      stageType: 'limitations_documentation',
      title: 'Step 4: Document Proxy Limitations & Non-Inference Rules',
      plainLanguageTitle: 'Step 4: Record proxy warnings and safe rules',
      prompt:
        'Select the mandatory limitations and safeguards to attach to Kaveri Nagar’s water allocation report, noting the unverified draft memo warning.',
      plainLanguagePrompt:
        'Pick the warnings that must stay on the report and choose the safest action.',
      inspectableDatasetIds: ['ds-proxy-index', 'ds-field-audit'],
      hints: [
        {
          id: 'h4-proxy',
          tier: 1,
          text: 'Flag the consumer-ID portal barrier, missing cash-counter telemetry, unverified draft memo status, and non-punitive safeguard.',
          plainLanguageText: 'Include the login barrier for renters, missing cash records, unverified memo warning, and never punish cash payers.',
          pointCost: 2,
        },
      ],
      limitationChecklist: [
        {
          id: 'lim-tenant-id-gate',
          label: 'Portal ticket counts exclude shared-meter tenants who do not hold an individual consumer ID.',
          plainLanguageLabel: 'Online ticket counts leave out renters who do not have their own meter ID.',
          isEssential: true,
          category: 'proxy',
          rationale: 'Essential: exposes why portal counts understate tenant shortages.',
          plainLanguageRationale: 'Important: shows why renters could not appear in online counts.',
          ruleCitation: 'NITI Proxy Variable Checklist §4.2.',
        },
        {
          id: 'lim-cash-telemetry',
          label: 'Zero e-billing arrears reflects cash-counter payment workflow, not water-supply quality.',
          plainLanguageLabel: 'Having no online bill data only means people paid cash — not that their water works.',
          isEssential: true,
          category: 'proxy',
          rationale: 'Essential: prevents conflating payment mode with service adequacy.',
          plainLanguageRationale: 'Important: keeps payment method separate from water supply.',
          ruleCitation: 'Instrument Validity Standard §2.3.',
        },
        {
          id: 'lim-unverified-memo',
          label: 'Unverified draft scoring memos must be visibly flagged and never used to deny water tankers or assess household risk.',
          plainLanguageLabel: 'Unverified draft memos must show a warning and never cut off water or judge households.',
          isEssential: true,
          category: 'governance',
          rationale: 'Essential: enforces unverified-source flagging and non-determination rule.',
          plainLanguageRationale: 'Important: keeps unverified drafts from harming residents.',
          ruleCitation: 'Civic Help Setu Source Verification & Non-Inference Policy.',
        },
        {
          id: 'lim-csv-filename',
          label: 'Exported CSV file used lowercase filenames.',
          plainLanguageLabel: 'The spreadsheet file name used small letters.',
          isEssential: false,
          category: 'channel',
          rationale: 'Formatting detail with no analytical impact.',
          plainLanguageRationale: 'Not important for bias.',
          ruleCitation: 'OGD Metadata Checklist §1.2.',
        },
      ],
      options: [
        {
          id: 'opt-proxy-audit-publish',
          label: 'Retire proxy index, publish full proxy-limitation card, flag unverified draft memo, and allocate tankers via pipe-audit data.',
          plainLanguageLabel: 'Drop the flawed proxy score, share all warnings, mark the draft unverified, and send water using real pipe checks.',
          isPreferred: true,
          points: 25,
          nextStageId: null,
          feedback:
            'Exemplary investigation! You traced proxy skew, tested competing explanations, flagged unverified material, and documented limitations clearly.',
          plainLanguageFeedback:
            'Awesome finish! You caught the proxy trap, tested every explanation, and protected renters and cash payers.',
          supportingDatasetIds: ['ds-proxy-index', 'ds-field-audit'],
          evidenceCitation: 'ds-field-audit (86% shortages in shared-meter + cash-counter zones) + unverified memo flag.',
          ruleSource: 'NITI / Open Civic AI Fairness Checklist & Civic Help Setu Non-Inference Policy.',
        },
        {
          id: 'opt-proxy-risk-score',
          label: 'Keep the proxy score and use it as a household eligibility or credit-risk indicator.',
          plainLanguageLabel: 'Keep the score and use it to judge which families qualify for aid.',
          isPreferred: false,
          points: 0,
          nextStageId: null,
          feedback:
            'Never repurpose biased operational proxies into individual eligibility or risk determinations.',
          plainLanguageFeedback:
            'Operational data scores must never decide whether a family qualifies for help.',
          supportingDatasetIds: ['ds-proxy-index'],
          evidenceCitation: 'ds-proxy-index reflects billing channel access, not household eligibility.',
          ruleSource: 'Civic Help Setu Non-Inference Policy.',
        },
      ],
    },
  ],
  debrief: {
    summary:
      'Kaveri Nagar’s "Urgency Proxy Score" mistook digital portal activity and individual smart-meter billing for physical water need. Because shared-meter tenants lacked consumer IDs and unbanked residents paid at cash counters, 86% of severe water shortages were invisible in the proxy index.',
    plainLanguageSummary:
      'The water score used online complaints and personal bill alerts as a shortcut. Because renters and cash-paying families could not use those online tools, 86% of real water cuts were hidden.',
    whoIsUnderrepresented: [
      'Shared-Meter Multi-Tenant Chawls (12% of portal tickets vs 31% of homes; 48% of severe shortages)',
      'Unbanked & Cash-Counter Households (8% of portal tickets vs 29% of homes; 38% of severe shortages)',
    ],
    plainLanguageWhoIsUnderrepresented: [
      'Shared-meter rental blocks (12% of online tickets vs 48% of real water cuts)',
      'Cash-paying households without online accounts (8% of tickets vs 38% of real water cuts)',
    ],
    biasMechanismExplanation:
      'Proxy bias occurs when an easy-to-measure indicator (portal clicks, digital arrears) substitutes for an unobserved outcome (tap uptime), systematically penalizing people who interact with public services offline or through landlords.',
    plainLanguageBiasMechanismExplanation:
      'Proxy bias happens when you measure something easy (online clicks) instead of the real problem (dry taps), leaving offline users unseen.',
    safePolicyTakeaways: [
      'Test whether a proxy variable requires property ownership, banking, or digital access before deploying it.',
      'Validate proxy indexes against independent physical audits (pipe sensors, stratified household checks).',
      'Flag unverified scoring memos and never convert operational proxies into eligibility or risk judgments.',
    ],
  },
  officialReferences: [
    {
      id: 'ref-niti-responsible-ai',
      title: 'Responsible AI for All — Bias & Proxy Variable Auditing Principles',
      sourceVersion: 'NITI-RAI v2.0',
      jurisdiction: 'India (Reference Principle for Fictional Case)',
      effectiveDate: '2025-02-01',
      checkedOn: '2026-11-20',
      verificationStatus: 'verified',
      url: 'https://www.niti.gov.in/',
      note: 'Recommends testing proxy variables against ground-truth outcomes across subgroups.',
      plainLanguageNote: 'Official guidance explaining why computer shortcuts must be checked against real outcomes.',
    },
    {
      id: 'ref-unverified-draft-memo',
      title: 'Draft Kaveri Nagar Utility Scoring Formula Memo (Unverified)',
      sourceVersion: 'KN-Draft v0.3',
      jurisdiction: 'Fictional Municipality: Kaveri Nagar',
      effectiveDate: '2026-09-12',
      checkedOn: '2026-09-12',
      verificationStatus: 'unverified',
      url: null,
      note: 'Unverified working draft without peer review or council approval. Do not rely on as official policy.',
      plainLanguageNote: 'Unverified draft note — not approved and may contain errors.',
    },
  ],
};

export default scenario;
