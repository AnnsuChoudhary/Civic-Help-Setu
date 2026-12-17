const scenario = {
  schemaVersion: '1.0.0',
  dataVersion: '1.0.0',
  slug: 'digital-kiosk-ration-feedback',
  level: 'foundational',
  levelNumber: 1,
  primaryBiasType: 'sampling',
  estimatedMinutes: 8,
  title: 'The 91% App Satisfaction Mystery',
  plainLanguageTitle: 'Case 1: Why App Ratings Left Out Offline Families',
  subtitle: 'Detect sampling bias in voluntary QR & app service feedback',
  plainLanguageSubtitle: 'Find out why an app survey missed older adults and offline households',
  jurisdiction: 'Fictional Municipality: Naya Nagar (Synthetic Training Dataset)',
  sourceVersion: 'CHS-BIAS-SIM v1.0',
  effectiveDate: '2026-10-01',
  fictionalNotice:
    '100% synthetic training dataset. Naya Nagar, its wards, and ration household counts are fictional.',
  summary:
    'A municipal food department cites 91% positive QR-app feedback to propose closing staffed ration helpdesks. Audit who actually responded and who was missing.',
  plainLanguageSummary:
    'An office wants to close in-person helpdesks because 91% of app survey answers were positive. Check who answered the survey and who could not.',
  problemStatement: {
    headline: 'Proposal: Close 6 of 8 Ward Ration Helpdesks Based on 91% App Satisfaction',
    plainLanguageHeadline: 'Office wants to close in-person helpdesks because app users gave 91% good scores',
    claimedConclusion:
      'With 2,400 smartphone survey responses showing 91% satisfaction, residents no longer rely on physical helpdesks.',
    plainLanguageClaimedConclusion:
      'The report says 2,400 app answers prove people do not need in-person helpdesks anymore.',
    agencyNote: 'Synthetic memo #NN-PDS-2026-14 (for data-literacy training only).',
    collectionMethod: 'Optional QR-code & smartphone app pop-up after online renewal.',
  },
  datasets: [
    {
      id: 'ds-feedback-survey',
      title: 'QR & App Voluntary Feedback Log (30 Days)',
      plainLanguageTitle: 'Who answered the smartphone survey (30 days)',
      description:
        'Compares the share of QR-app survey responses (n = 2,400) against the total synthetic ration-card household population (48,000 households).',
      plainLanguageDescription:
        'Shows how many people answered the app survey compared to how many actually live in each group.',
      collectionChannel: 'Smartphone App & Web Portal QR Pop-up',
      sampleSize: 2400,
      populationDenominator: 48000,
      provenanceStatus: 'synthetic_primary',
      rows: [
        {
          id: 'row-urban-tech',
          groupLabel: 'Urban Tech Ward (High Fiber & Smartphone Access)',
          plainLanguageGroupLabel: 'City center wards with strong internet',
          observedSharePct: 62.0,
          populationSharePct: 28.0,
          serviceUsageCount: 1488,
          denominatorCount: 13440,
          accessChannelNote: '88% household smartphone ownership; self-service portal active.',
          highlightFlag: 'overrepresented',
        },
        {
          id: 'row-older-adults',
          groupLabel: 'Older Adult Households (Age 65+)',
          plainLanguageGroupLabel: 'Older adults (65 years and above)',
          observedSharePct: 4.0,
          populationSharePct: 21.0,
          serviceUsageCount: 96,
          denominatorCount: 10080,
          accessChannelNote: 'Frequently use feature phones or assisted biometric renewal.',
          highlightFlag: 'underrepresented',
        },
        {
          id: 'row-peri-urban',
          groupLabel: 'Peri-Urban & Low-Connectivity Wards',
          plainLanguageGroupLabel: 'Outer wards with weak mobile network',
          observedSharePct: 11.0,
          populationSharePct: 39.0,
          serviceUsageCount: 264,
          denominatorCount: 18720,
          accessChannelNote: 'Intermittent 4G; many renewals happen at local CSC/helpdesks.',
          highlightFlag: 'underrepresented',
        },
        {
          id: 'row-shared-phone',
          groupLabel: 'Women-Headed Households Sharing One Phone',
          plainLanguageGroupLabel: 'Women-led homes sharing one family phone',
          observedSharePct: 9.0,
          populationSharePct: 24.0,
          serviceUsageCount: 216,
          denominatorCount: 11520,
          accessChannelNote: 'Primary SIM often carried away from home during work hours.',
          highlightFlag: 'underrepresented',
        },
        {
          id: 'row-other-wards',
          groupLabel: 'Mixed Semi-Urban Wards',
          plainLanguageGroupLabel: 'Mixed town wards',
          observedSharePct: 14.0,
          populationSharePct: 12.0,
          serviceUsageCount: 336,
          denominatorCount: 5760,
          accessChannelNote: 'Moderate kiosk and portal usage.',
          highlightFlag: 'balanced',
        },
      ],
    },
    {
      id: 'ds-helpdesk-register',
      title: 'Physical Helpdesk Walk-In Register (Same 30 Days)',
      plainLanguageTitle: 'Who actually visited the in-person helpdesks',
      description:
        'Synthetic count of 1,850 residents who visited ward helpdesks in person during the exact same 30-day window.',
      plainLanguageDescription:
        'Counts the 1,850 people who came in person for help during the same month.',
      collectionChannel: 'Paper & Offline Counter Register at 8 Ward Desks',
      sampleSize: 1850,
      populationDenominator: 48000,
      provenanceStatus: 'synthetic_comparison',
      rows: [
        {
          id: 'row-walkin-older',
          groupLabel: 'Older Adult Households (Age 65+)',
          plainLanguageGroupLabel: 'Older adults (65 years and above)',
          observedSharePct: 41.0,
          populationSharePct: 21.0,
          serviceUsageCount: 759,
          denominatorCount: 10080,
          accessChannelNote: 'Top reason: fingerprint mismatch override & paper acknowledgement.',
          highlightFlag: 'high_need',
        },
        {
          id: 'row-walkin-peri',
          groupLabel: 'Peri-Urban & Low-Connectivity Wards',
          plainLanguageGroupLabel: 'Outer wards with weak mobile network',
          observedSharePct: 36.0,
          populationSharePct: 39.0,
          serviceUsageCount: 666,
          denominatorCount: 18720,
          accessChannelNote: 'Top reason: address update and OTP-less ration slip verification.',
          highlightFlag: 'high_need',
        },
        {
          id: 'row-walkin-urban',
          groupLabel: 'Urban Tech Ward (High Fiber & Smartphone Access)',
          plainLanguageGroupLabel: 'City center wards with strong internet',
          observedSharePct: 9.0,
          populationSharePct: 28.0,
          serviceUsageCount: 167,
          denominatorCount: 13440,
          accessChannelNote: 'Mostly complex name-correction escalations.',
          highlightFlag: 'low_walkin',
        },
      ],
    },
  ],
  stages: [
    {
      id: 'stage-1-subgroup-audit',
      order: 1,
      stageType: 'subgroup_audit',
      title: 'Step 1: Compare Survey Share vs Population Share',
      plainLanguageTitle: 'Step 1: Check who is missing from the app survey',
      prompt:
        'Look at the QR & App Voluntary Feedback Log alongside the population denominator. Which groups have the sharpest negative representation gap?',
      plainLanguagePrompt:
        'Compare the "Survey %" column with the "Population %" column. Which groups are left out the most?',
      inspectableDatasetIds: ['ds-feedback-survey', 'ds-helpdesk-register'],
      hints: [
        {
          id: 'h1-gap',
          tier: 1,
          text: 'Compare observedSharePct against populationSharePct: a negative gap of -15 to -28 percentage points flags severe underrepresentation.',
          plainLanguageText: 'Subtract Population % from Survey %. Big minus numbers show who was left out.',
          pointCost: 2,
        },
        {
          id: 'h1-groups',
          tier: 2,
          text: 'Peri-Urban wards are 39% of households but only 11% of responses (-28 pts); Older Adults are 21% vs 4% (-17 pts).',
          plainLanguageText: 'Outer wards (11% vs 39%) and Older Adults (4% vs 21%) have the biggest negative gaps.',
          pointCost: 4,
        },
      ],
      options: [
        {
          id: 'opt-underrep-offline',
          label: 'Peri-urban wards (-28 pts), older adults (-17 pts), and phone-sharing women-led homes (-15 pts) are severely underrepresented.',
          plainLanguageLabel: 'Outer wards, older adults, and phone-sharing women-led homes are missing the most.',
          isPreferred: true,
          points: 25,
          nextStageId: 'stage-2-bias-diagnosis',
          feedback:
            'Accurate audit! While Urban Tech Ward makes up 62% of survey replies (more than double its 28% share), offline and low-connectivity groups are largely invisible in the app log.',
          plainLanguageFeedback:
            'Right! City center app users make up 62% of replies, while outer wards and older adults barely appear.',
          supportingDatasetIds: ['ds-feedback-survey'],
          evidenceCitation: 'ds-feedback-survey: Peri-Urban (-28.0 pts), Older Adults 65+ (-17.0 pts), Shared-Phone Women-Led (-15.0 pts).',
          ruleSource: 'Open Government Data Quality Principle: Subgroup Disaggregation & Denominator Checks (v2.1).',
        },
        {
          id: 'opt-urban-underrep',
          label: 'Urban Tech Ward is underrepresented because only 1,488 of its 13,440 households answered.',
          plainLanguageLabel: 'City center wards are missing because not every home answered.',
          isPreferred: false,
          points: 5,
          nextStageId: 'stage-2-bias-diagnosis',
          feedback:
            'Careful: 1,488 replies is 62% of the entire survey sample, even though Urban Tech Ward is only 28% of households. That makes it heavily overrepresented (+34 pts), not underrepresented.',
          plainLanguageFeedback:
            'Look closely: 62% of all survey replies came from city center wards, even though they are only 28% of homes.',
          supportingDatasetIds: ['ds-feedback-survey'],
          evidenceCitation: 'ds-feedback-survey: Urban Tech Ward observed 62.0% vs population 28.0% (+34.0 pts).',
          ruleSource: 'Open Government Data Quality Principle: Subgroup Disaggregation & Denominator Checks (v2.1).',
        },
      ],
    },
    {
      id: 'stage-2-bias-diagnosis',
      order: 2,
      stageType: 'bias_diagnosis',
      title: 'Step 2: Identify the Dominant Bias Mechanism',
      plainLanguageTitle: 'Step 2: Name why the survey results are skewed',
      prompt:
        'Why did the 2,400-person survey produce a misleading 91% satisfaction score regarding helpdesk demand?',
      plainLanguagePrompt:
        'Even though 2,400 people answered, why does the 91% score hide the need for in-person desks?',
      inspectableDatasetIds: ['ds-feedback-survey', 'ds-helpdesk-register'],
      hints: [
        {
          id: 'h2-mechanism',
          tier: 1,
          text: 'Think about how responses were collected: only residents who successfully used the smartphone portal saw the QR pop-up.',
          plainLanguageText: 'Only people who could already use the smartphone app saw the survey.',
          pointCost: 2,
        },
      ],
      options: [
        {
          id: 'opt-sampling-bias',
          label: 'Sampling bias (digital self-selection): collecting feedback solely inside the app excludes residents who depend on offline helpdesks.',
          plainLanguageLabel: 'Sampling bias: only app users were asked, leaving out people who need in-person desks.',
          isPreferred: true,
          points: 25,
          nextStageId: 'stage-3-alternative-explanations',
          feedback:
            'Spot on. Measuring satisfaction with an online tool by only surveying successful online users creates strong channel-based sampling bias.',
          plainLanguageFeedback:
            'Correct! Asking only app users if they need in-person help misses everyone who cannot use the app.',
          supportingDatasetIds: ['ds-feedback-survey', 'ds-helpdesk-register'],
          evidenceCitation: 'ds-feedback-survey collectionChannel vs ds-helpdesk-register (77% of walk-ins are Older Adults or Peri-Urban).',
          ruleSource: 'NFSA Citizen Service Accessibility Guideline: Multi-Channel Feedback Requirement.',
        },
        {
          id: 'opt-big-n-enough',
          label: 'No major bias: 2,400 responses is statistically large enough to ignore ward differences.',
          plainLanguageLabel: 'No bias: 2,400 answers is a big number, so it must be fair.',
          isPreferred: false,
          points: 0,
          nextStageId: 'stage-2b-remedial',
          feedback:
            'A large sample size reduces random noise, not systematic bias. Let us run a quick check on sample size vs selection bias.',
          plainLanguageFeedback:
            'Even a very big survey can be unfair if it only asks one kind of user. Let us check why.',
          supportingDatasetIds: ['ds-feedback-survey'],
          evidenceCitation: 'ds-feedback-survey coverage is 5.0% overall, concentrated 62% in Urban Tech Ward.',
          ruleSource: 'Statistical Literacy Standard: Non-Probability Sampling Error vs Sample Size.',
        },
        {
          id: 'opt-proxy-confusion',
          label: 'Proxy bias: the survey measured household income instead of ration usage.',
          plainLanguageLabel: 'Proxy bias: the survey counted income instead of ration cards.',
          isPreferred: false,
          points: 5,
          nextStageId: 'stage-2b-remedial',
          feedback:
            'Not quite — the survey asked about service satisfaction directly, rather than substituting a proxy variable. The flaw is who was sampled.',
          plainLanguageFeedback:
            'Almost — the survey did ask about the service directly, but it only reached smartphone users.',
          supportingDatasetIds: ['ds-feedback-survey'],
          evidenceCitation: 'ds-feedback-survey sampled only QR/app completers (2,400 / 48,000).',
          ruleSource: 'Civic Data Literacy Taxonomy: Sampling vs Coverage vs Proxy Bias.',
        },
      ],
    },
    {
      id: 'stage-2b-remedial',
      order: 2.5,
      isRemedialBranch: true,
      stageType: 'remedial_check',
      title: 'Diagnostic Check: Sample Size vs Who Was Sampled',
      plainLanguageTitle: 'Quick Check: Big Numbers vs Fair Sampling',
      prompt:
        'If 10,000 smartphone users answered the same app pop-up, would the 91% score now represent offline older adults?',
      plainLanguagePrompt:
        'If 10,000 app users answered instead of 2,400, would that tell us what offline older adults need?',
      inspectableDatasetIds: ['ds-feedback-survey', 'ds-helpdesk-register'],
      hints: [
        {
          id: 'h2b-size',
          tier: 1,
          text: 'Multiplying a biased channel by 4x still excludes anyone who never opens the app.',
          plainLanguageText: 'More answers from the same app still leave out people without smartphones.',
          pointCost: 0,
        },
      ],
      options: [
        {
          id: 'opt-remedial-correct',
          label: 'No — increasing sample size within a biased channel only makes the skewed estimate more precise in the wrong direction.',
          plainLanguageLabel: 'No — asking more app users still ignores people who cannot use the app.',
          isPreferred: true,
          points: 10,
          nextStageId: 'stage-3-alternative-explanations',
          feedback:
            'Exactly! How people enter the sample matters far more than raw headcount when offline groups are structurally excluded.',
          plainLanguageFeedback:
            'Right! Who gets included in the survey matters more than just having a big count.',
          supportingDatasetIds: ['ds-feedback-survey', 'ds-helpdesk-register'],
          evidenceCitation: 'ds-helpdesk-register records 759 older-adult walk-ins despite only 96 older-adult app responses.',
          ruleSource: 'Statistical Literacy Standard: Selection Bias Invariance to Sample Size.',
        },
        {
          id: 'opt-remedial-yes',
          label: 'Yes — once n exceeds 10,000, channel exclusion automatically cancels out.',
          plainLanguageLabel: 'Yes — once you have 10,000 answers, missing groups do not matter.',
          isPreferred: false,
          points: 0,
          nextStageId: 'stage-3-alternative-explanations',
          feedback:
            'Selection bias does not cancel out as sample size grows. You must add offline sampling (e.g., walk-in registers and stratified ward calls).',
          plainLanguageFeedback:
            'Missing groups never balance out on their own just by collecting more app answers.',
          supportingDatasetIds: ['ds-helpdesk-register'],
          evidenceCitation: 'ds-helpdesk-register shows 1,850 offline visits ignored by app log.',
          ruleSource: 'Statistical Literacy Standard: Selection Bias Invariance to Sample Size.',
        },
      ],
    },
    {
      id: 'stage-3-alternative-explanations',
      order: 3,
      stageType: 'alternative_explanation',
      title: 'Step 3: Test Alternative Explanations',
      plainLanguageTitle: 'Step 3: Check other possible reasons',
      prompt:
        'Before concluding sampling bias explains the gap, evaluate each competing explanation against both datasets, then choose the strongest evidence-backed synthesis.',
      plainLanguagePrompt:
        'Test each statement below using the two tables, then pick the best overall answer.',
      inspectableDatasetIds: ['ds-feedback-survey', 'ds-helpdesk-register'],
      hints: [
        {
          id: 'h3-alt',
          tier: 1,
          text: 'Check ds-helpdesk-register to see whether older adults truly stopped needing physical counters.',
          plainLanguageText: 'Check the second table to see if older adults really stopped visiting helpdesks.',
          pointCost: 2,
        },
      ],
      alternativeHypotheses: [
        {
          id: 'hyp-older-switched',
          statement: 'Older adults (65+) switched happily to the app and no longer visit helpdesks.',
          plainLanguageStatement: 'Older adults switched to the app and stopped visiting helpdesks.',
          verdict: 'refuted_by_data',
          explanation:
            'Refuted by ds-helpdesk-register: 759 of 1,850 physical helpdesk visits (41%) came from older adults.',
          plainLanguageExplanation:
            'False: 759 older adults visited the in-person desks in the same month.',
          citingDatasetIds: ['ds-helpdesk-register'],
          ruleCitation: 'Cross-Channel Triangulation Rule: Compare Digital Logs with Counter Registers.',
        },
        {
          id: 'hyp-peri-connectivity',
          statement: 'Lower peri-urban app responses reflect connectivity and assisted-access gaps rather than satisfaction.',
          plainLanguageStatement: 'Outer wards answered less because of weak internet and shared phones, not because everything is fine.',
          verdict: 'supported_by_data',
          explanation:
            'Supported: peri-urban wards are 39% of ration households, 11% of app replies, and 36% of physical helpdesk walk-ins.',
          plainLanguageExplanation:
            'Supported: outer wards are 39% of families, only 11% of app replies, yet 36% of walk-in visitors.',
          citingDatasetIds: ['ds-feedback-survey', 'ds-helpdesk-register'],
          ruleCitation: 'NFSA Citizen Service Accessibility Guideline: Connectivity Parity Check.',
        },
        {
          id: 'hyp-urban-dissatisfied',
          statement: 'Urban Tech Ward residents never experience ration errors and never need escalation support.',
          plainLanguageStatement: 'City center families never have any ration card errors.',
          verdict: 'partially_plausible_needs_data',
          explanation:
            'Needs more data: 167 Urban Tech Ward residents still visited physical desks for complex name corrections, though most routine renewals succeeded online.',
          plainLanguageExplanation:
            'Not fully true: 167 city center residents still needed in-person help for tricky name fixes.',
          citingDatasetIds: ['ds-helpdesk-register'],
          ruleCitation: 'Evidence Nuance Rule: Distinguish Routine vs Escalation Demand.',
        },
      ],
      options: [
        {
          id: 'opt-alt-synthesis',
          label: 'High app satisfaction reflects self-selected digital users; offline walk-in data refutes closing helpdesks.',
          plainLanguageLabel: 'App scores only show happy app users; walk-in records prove helpdesks are still needed.',
          isPreferred: true,
          points: 25,
          nextStageId: 'stage-4-limitations',
          feedback:
            'Well reasoned! Triangulating the QR log against the physical counter register prevents a harmful closure decision.',
          plainLanguageFeedback:
            'Great work! Comparing both tables protects families who still need in-person help.',
          supportingDatasetIds: ['ds-feedback-survey', 'ds-helpdesk-register'],
          evidenceCitation: 'ds-helpdesk-register (n=1,850 walk-ins, 77% from Older Adults + Peri-Urban) vs ds-feedback-survey.',
          ruleSource: 'Civic Data Quality Standard: Multi-Source Triangulation Before Service Consolidation.',
        },
        {
          id: 'opt-alt-close-anyway',
          label: 'Close 6 helpdesks anyway because 91% overall satisfaction outweighs 1,850 walk-ins.',
          plainLanguageLabel: 'Close the desks anyway because 91% is a high score.',
          isPreferred: false,
          points: 0,
          nextStageId: 'stage-4-limitations',
          feedback:
            'That ignores who is missing from the 91% denominator and would cut off essential access for 759 older-adult and 666 peri-urban visitors.',
          plainLanguageFeedback:
            'That would leave out hundreds of older adults and outer-ward families who could not use the app.',
          supportingDatasetIds: ['ds-helpdesk-register'],
          evidenceCitation: 'ds-helpdesk-register: 1,425 combined Older Adult + Peri-Urban walk-ins in 30 days.',
          ruleSource: 'Civic Data Quality Standard: Multi-Source Triangulation Before Service Consolidation.',
        },
      ],
    },
    {
      id: 'stage-4-limitations',
      order: 4,
      stageType: 'limitations_documentation',
      title: 'Step 4: Document Limitations & Safe Recommendations',
      plainLanguageTitle: 'Step 4: Write down data limits and safe next steps',
      prompt:
        'Select the essential limitations to include in the public data note and choose the most responsible policy recommendation.',
      plainLanguagePrompt:
        'Pick the warnings that belong on this data report and choose the safest action.',
      inspectableDatasetIds: ['ds-feedback-survey', 'ds-helpdesk-register'],
      hints: [
        {
          id: 'h4-limits',
          tier: 1,
          text: 'Always document the missing denominator (45,600 non-responding households), channel exclusion, and the non-evaluative nature of survey scores.',
          plainLanguageText: 'Include who was missing from the 48,000 households and why app-only surveys miss offline users.',
          pointCost: 2,
        },
      ],
      limitationChecklist: [
        {
          id: 'lim-channel-exclusion',
          label: 'QR survey reached only smartphone/portal users (5.0% of all 48,000 ration households).',
          plainLanguageLabel: 'The app survey only reached 5% of all 48,000 families and skipped non-smartphone users.',
          isEssential: true,
          category: 'channel',
          rationale: 'Essential: clarifies who could and could not enter the sample.',
          plainLanguageRationale: 'Important: shows who could not answer.',
          ruleCitation: 'OGD Metadata Checklist §3.1 (Sampling Frame Disclosure).',
        },
        {
          id: 'lim-walkin-missing',
          label: 'App satisfaction cannot be generalized to walk-in helpdesk users or shared-phone households.',
          plainLanguageLabel: 'App scores do not tell us what walk-in visitors or phone-sharing homes experience.',
          isEssential: true,
          category: 'denominator',
          rationale: 'Essential: prevents extrapolating online ease to assisted offline cases.',
          plainLanguageRationale: 'Important: stops unfair guessing about offline visitors.',
          ruleCitation: 'OGD Metadata Checklist §3.4 (Generalizability Limits).',
        },
        {
          id: 'lim-non-eligibility',
          label: 'Feedback metrics must not be used to infer household eligibility or penalize low-response wards.',
          plainLanguageLabel: 'Survey numbers must never decide who keeps a ration card or punish quiet wards.',
          isEssential: true,
          category: 'governance',
          rationale: 'Essential safeguard against misusing service logs for benefit decisions.',
          plainLanguageRationale: 'Important: keeps survey data separate from card eligibility.',
          ruleCitation: 'Civic Help Setu Non-Inference Safeguard Policy.',
        },
        {
          id: 'lim-font-color',
          label: 'Survey form used blue header buttons instead of green buttons.',
          plainLanguageLabel: 'The survey page used blue buttons instead of green buttons.',
          isEssential: false,
          category: 'channel',
          rationale: 'Trivial UI detail unrelated to subgroup underrepresentation.',
          plainLanguageRationale: 'Not important: button color does not explain who was left out.',
          ruleCitation: 'OGD Metadata Checklist §1.2 (Materiality Filter).',
        },
      ],
      options: [
        {
          id: 'opt-retain-hybrid',
          label: 'Publish bias caveats, keep ward helpdesks open in high-walk-in wards, and collect offline IVR/paper feedback.',
          plainLanguageLabel: 'Share the data limits, keep helpdesks open where needed, and collect paper or phone-call feedback.',
          isPreferred: true,
          points: 25,
          nextStageId: null,
          feedback:
            'Complete and responsible recommendation. Documenting limitations alongside multi-channel collection protects underrepresented residents.',
          plainLanguageFeedback:
            'Great finish! Naming data limits and keeping offline support protects everyone.',
          supportingDatasetIds: ['ds-feedback-survey', 'ds-helpdesk-register'],
          evidenceCitation: 'Combined audit of ds-feedback-survey (5% digital reach) & ds-helpdesk-register (1,850 walk-ins).',
          ruleSource: 'NFSA Citizen Service Accessibility Guideline & OGD Metadata Checklist.',
        },
        {
          id: 'opt-auto-close',
          label: 'Wait 12 months without documenting limitations and let wards auto-close if app replies drop.',
          plainLanguageLabel: 'Say nothing about the missing families and close desks automatically.',
          isPreferred: false,
          points: 0,
          nextStageId: null,
          feedback:
            'Leaving sampling bias undocumented allows automated cutoffs to harm groups with the least digital access.',
          plainLanguageFeedback:
            'Hiding missing groups leads to unfair closures for families without smartphones.',
          supportingDatasetIds: ['ds-feedback-survey'],
          evidenceCitation: 'ds-feedback-survey omits 95% of ration households.',
          ruleSource: 'Civic Help Setu Non-Inference Safeguard Policy.',
        },
      ],
    },
  ],
  debrief: {
    summary:
      'In this synthetic case, 91% satisfaction in a QR-app survey concealed severe sampling bias: 62% of replies came from a single high-connectivity ward, while older adults (-17 pts), peri-urban wards (-28 pts), and shared-phone women-led households (-15 pts) were heavily underrepresented.',
    plainLanguageSummary:
      'The 91% app score looked good only because it came mostly from one high-internet ward. Older adults and outer wards were left out of the app survey, even though they made up most of the 1,850 walk-in visitors.',
    whoIsUnderrepresented: [
      'Peri-Urban & Low-Connectivity Wards (11% of survey vs 39% of households)',
      'Older Adult Households 65+ (4% of survey vs 21% of households, yet 41% of walk-ins)',
      'Women-Headed Households Sharing One Phone (9% of survey vs 24% of households)',
    ],
    plainLanguageWhoIsUnderrepresented: [
      'Outer wards with weak internet (11% in survey vs 39% of families)',
      'Older adults 65+ (4% in survey vs 21% of families)',
      'Women-led homes sharing one phone (9% in survey vs 24% of families)',
    ],
    biasMechanismExplanation:
      'Voluntary post-renewal app pop-ups only sample residents who successfully completed an online workflow. Even large sample counts (n = 2,400) remain skewed when the collection channel systematically excludes offline populations.',
    plainLanguageBiasMechanismExplanation:
      'Only people who could already finish the online step saw the survey. Asking more app users never fixes who was left out.',
    safePolicyTakeaways: [
      'Always compare sample subgroup shares against the full service-eligible population denominator.',
      'Triangulate digital telemetry with offline counter registers, IVR calls, or community outreach logs.',
      'Publish channel-exclusion caveats prominently before any resource reallocation.',
    ],
  },
  officialReferences: [
    {
      id: 'ref-nfsa-grievance',
      title: 'NFSA Public Distribution & Citizen Grievance Charter Principles',
      sourceVersion: 'NFSA-Guideline v2024.2',
      jurisdiction: 'India (Reference Principle for Fictional Case)',
      effectiveDate: '2024-04-01',
      checkedOn: '2026-11-15',
      verificationStatus: 'verified',
      url: 'https://nfsa.gov.in/',
      note: 'Referenced for multi-channel accessibility obligations in ration administration.',
      plainLanguageNote: 'Official food security portal noting why offline help options matter.',
    },
    {
      id: 'ref-ogd-quality',
      title: 'Open Government Data Platform — Metadata & Sampling Disclosure Guide',
      sourceVersion: 'OGD-Meta v1.4',
      jurisdiction: 'India (Reference Standard)',
      effectiveDate: '2025-01-15',
      checkedOn: '2026-03-01',
      verificationStatus: 'stale',
      url: 'https://data.gov.in/',
      note: 'Last checked over 180 days ago; verify latest metadata checklist version before citing externally.',
      plainLanguageNote: 'Checked more than 6 months ago — verify before using in a live report.',
    },
  ],
};

export default scenario;
