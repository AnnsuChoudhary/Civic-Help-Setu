const scenario = {
  schemaVersion: '1.0.0',
  dataVersion: '1.0.0',
  slug: 'mobile-clinic-ward-coverage',
  level: 'intermediate',
  levelNumber: 2,
  primaryBiasType: 'coverage',
  estimatedMinutes: 10,
  title: 'The Invisible Settlements on the Clinic Map',
  plainLanguageTitle: 'Case 2: Why Health Vans Missed Unlisted Neighbourhoods',
  subtitle: 'Detect coverage bias when a property registry excludes informal clusters',
  plainLanguageSubtitle: 'Spot who gets left out when maps use only registered house addresses',
  jurisdiction: 'Fictional Municipality: Surya Puram (Synthetic Training Dataset)',
  sourceVersion: 'CHS-BIAS-SIM v1.0',
  effectiveDate: '2026-10-15',
  fictionalNotice:
    '100% synthetic training dataset. Surya Puram, Ward 7/9 counts, and ASHA field tallies are fictional.',
  summary:
    'An urban health unit plans mobile clinic stops using only the municipal Property-ID & Voter Roll frame. Compare the sampling frame against community health worker tallies.',
  plainLanguageSummary:
    'A health team used only registered house addresses to plan where mobile clinic vans stop. Check which neighbourhoods are missing from that address list.',
  problemStatement: {
    headline: 'Dispatch Report: "Wards 7 & 9 Have Low Unmet Demand for Mobile Geriatric & Vaccine Clinics"',
    plainLanguageHeadline: 'Report claims Wards 7 & 9 barely need mobile health vans',
    claimedConclusion:
      'Based on 14,200 registered households in the Property-ID Dispatch Frame, outreach stops in Wards 7 & 9 can be cut by half.',
    plainLanguageClaimedConclusion:
      'The address list shows few requests in Wards 7 & 9, so planners want to cut clinic visits there.',
    agencyNote: 'Synthetic memo #SP-HLTH-2026-08 (for data-literacy training only).',
    collectionMethod: 'Outreach targeting built solely from Municipal Property-ID & Regularized Plot Roll.',
  },
  datasets: [
    {
      id: 'ds-dispatch-frame',
      title: 'Municipal Property-ID Dispatch Frame vs Estimated Households',
      plainLanguageTitle: 'Registered address list vs actual families living in the area',
      description:
        'Compares the 14,200 households listed in the Municipal Property-ID frame against an estimated 19,000 total households across housing types.',
      plainLanguageDescription:
        'Shows how many families are listed on the official address roll compared to all families living there.',
      collectionChannel: 'Municipal Property-Tax & Regularized Plot Registry',
      sampleSize: 14200,
      populationDenominator: 19000,
      provenanceStatus: 'synthetic_primary',
      rows: [
        {
          id: 'row-formal-colonies',
          groupLabel: 'Regularized Plotted Colonies & Apartments',
          plainLanguageGroupLabel: 'Registered houses and apartments',
          observedSharePct: 78.0,
          populationSharePct: 46.0,
          serviceUsageCount: 11076,
          denominatorCount: 8740,
          accessChannelNote: 'All plots carry unique municipal door numbers.',
          highlightFlag: 'overrepresented',
        },
        {
          id: 'row-informal-basti',
          groupLabel: 'Unlisted Informal Settlements & Canal-Side Clusters',
          plainLanguageGroupLabel: 'Informal settlements without official house numbers',
          observedSharePct: 6.0,
          populationSharePct: 26.0,
          serviceUsageCount: 852,
          denominatorCount: 4940,
          accessChannelNote: 'Lanes lack permanent municipal property IDs.',
          highlightFlag: 'underrepresented',
        },
        {
          id: 'row-migrant-camps',
          groupLabel: 'Seasonal Construction & Brick-Kiln Worker Camps',
          plainLanguageGroupLabel: 'Temporary worker camps',
          observedSharePct: 2.0,
          populationSharePct: 14.0,
          serviceUsageCount: 284,
          denominatorCount: 2660,
          accessChannelNote: 'Short-term shelters rarely enter annual property rolls.',
          highlightFlag: 'underrepresented',
        },
        {
          id: 'row-tenancy-chawls',
          groupLabel: 'Sub-Divided Rental Tenements',
          plainLanguageGroupLabel: 'Shared rental rooms with one main meter',
          observedSharePct: 14.0,
          populationSharePct: 14.0,
          serviceUsageCount: 1988,
          denominatorCount: 2660,
          accessChannelNote: 'Single property ID covers multiple tenant families.',
          highlightFlag: 'balanced',
        },
      ],
    },
    {
      id: 'ds-asha-field-tally',
      title: 'ASHA Community Health Worker Door-to-Door Tally (Wards 7 & 9)',
      plainLanguageTitle: 'Health worker walk-around count in Wards 7 & 9',
      description:
        'Synthetic 2-week field sweep across unlisted lanes in Wards 7 & 9 checking missed maternal/child immunization and senior chronic-care needs.',
      plainLanguageDescription:
        'Shows how many families in unlisted lanes actually needed vaccines or senior check-ups.',
      collectionChannel: 'In-Person Field Register (ASHA & Anganwadi Outreach)',
      sampleSize: 2100,
      populationDenominator: 19000,
      provenanceStatus: 'synthetic_comparison',
      rows: [
        {
          id: 'row-asha-informal',
          groupLabel: 'Unlisted Informal Settlements & Canal-Side Clusters',
          plainLanguageGroupLabel: 'Informal settlements without official house numbers',
          observedSharePct: 54.0,
          populationSharePct: 26.0,
          serviceUsageCount: 1134,
          denominatorCount: 4940,
          accessChannelNote: '410 overdue child/senior follow-ups missed by van route.',
          highlightFlag: 'high_unmet_need',
        },
        {
          id: 'row-asha-migrant',
          groupLabel: 'Seasonal Construction & Brick-Kiln Worker Camps',
          plainLanguageGroupLabel: 'Temporary worker camps',
          observedSharePct: 31.0,
          populationSharePct: 14.0,
          serviceUsageCount: 651,
          denominatorCount: 2660,
          accessChannelNote: 'Zero mobile clinic stops scheduled within 1.5 km.',
          highlightFlag: 'high_unmet_need',
        },
        {
          id: 'row-asha-formal',
          groupLabel: 'Regularized Plotted Colonies & Apartments',
          plainLanguageGroupLabel: 'Registered houses and apartments',
          observedSharePct: 15.0,
          populationSharePct: 46.0,
          serviceUsageCount: 315,
          denominatorCount: 8740,
          accessChannelNote: 'Higher access to fixed primary health centres and clinics.',
          highlightFlag: 'lower_unmet_need',
        },
      ],
    },
  ],
  stages: [
    {
      id: 'stage-1-frame-audit',
      order: 1,
      stageType: 'subgroup_audit',
      title: 'Step 1: Audit the Dispatch Sampling Frame',
      plainLanguageTitle: 'Step 1: Check who is missing from the address list',
      prompt:
        'Look at the Municipal Property-ID Dispatch Frame (14,200 of 19,000 households). Which residents are omitted from the target list?',
      plainLanguagePrompt:
        'Compare the address list with the total families living in the area. Who is left off the list?',
      inspectableDatasetIds: ['ds-dispatch-frame', 'ds-asha-field-tally'],
      hints: [
        {
          id: 'h1-frame',
          tier: 1,
          text: 'Check which housing types show large negative gaps between Dispatch Frame % and Estimated Population %.',
          plainLanguageText: 'Find the housing groups where Address List % is much lower than Population %.',
          pointCost: 2,
        },
      ],
      options: [
        {
          id: 'opt-frame-excludes-informal',
          label: 'Unlisted informal settlements (-20 pts) and seasonal worker camps (-12 pts) are largely missing from the dispatch frame.',
          plainLanguageLabel: 'Informal settlements and temporary worker camps are mostly missing from the address list.',
          isPreferred: true,
          points: 25,
          nextStageId: 'stage-2-bias-diagnosis',
          feedback:
            'Correct! Around 4,800 households — concentrated in unlisted settlements and seasonal camps — never entered the dispatch frame at all.',
          plainLanguageFeedback:
            'Right! Thousands of families in unlisted lanes and worker camps are simply not on the address list.',
          supportingDatasetIds: ['ds-dispatch-frame'],
          evidenceCitation: 'ds-dispatch-frame: Informal (-20.0 pts), Migrant Camps (-12.0 pts); 14,200 / 19,000 (74.7% frame coverage).',
          ruleSource: 'NHM Urban Health Outreach Mapping Standard: Slum & Vulnerable Cluster Enumeration.',
        },
        {
          id: 'opt-frame-complete',
          label: 'The frame covers 74.7% of homes, so any missing groups must be evenly spread across every ward.',
          plainLanguageLabel: 'The list covers 75% of homes, so missing homes must be spread evenly everywhere.',
          isPreferred: false,
          points: 0,
          nextStageId: 'stage-2-bias-diagnosis',
          feedback:
            'Missing households are NOT spread evenly: Formal colonies are 78% of the frame vs 46% of residents, while worker camps drop from 14% to 2%.',
          plainLanguageFeedback:
            'Missing homes are not spread evenly — formal houses are over-counted while worker camps are almost invisible.',
          supportingDatasetIds: ['ds-dispatch-frame'],
          evidenceCitation: 'ds-dispatch-frame: Formal colonies +32.0 pts vs Migrant Camps -12.0 pts.',
          ruleSource: 'NHM Urban Health Outreach Mapping Standard: Slum & Vulnerable Cluster Enumeration.',
        },
      ],
    },
    {
      id: 'stage-2-bias-diagnosis',
      order: 2,
      stageType: 'bias_diagnosis',
      title: 'Step 2: Classify the Bias Type',
      plainLanguageTitle: 'Step 2: Name the kind of data blind spot',
      prompt:
        'Using an incomplete Property-ID registry as the universe from which mobile clinic routes are chosen is a textbook example of which bias?',
      plainLanguagePrompt:
        'When the starting address list leaves out whole neighbourhoods before planning even starts, what kind of bias is that?',
      inspectableDatasetIds: ['ds-dispatch-frame', 'ds-asha-field-tally'],
      hints: [
        {
          id: 'h2-cov',
          tier: 1,
          text: 'When the sampling frame (target list) fails to cover whole parts of the true target population, it is coverage bias.',
          plainLanguageText: 'When the master list itself misses whole groups of people, that is coverage bias.',
          pointCost: 2,
        },
      ],
      options: [
        {
          id: 'opt-coverage-bias',
          label: 'Coverage bias: the Property-ID registry (sampling frame) structurally excludes residents without regularized house numbers.',
          plainLanguageLabel: 'Coverage bias: the master address list leaves out people without official house numbers.',
          isPreferred: true,
          points: 25,
          nextStageId: 'stage-3-alternative-explanations',
          feedback:
            'Exactly. Coverage bias occurs before a single patient is seen because the underlying frame omits entire subpopulations.',
          plainLanguageFeedback:
            'Correct! The mistake happens in the master list itself before any clinic van even leaves.',
          supportingDatasetIds: ['ds-dispatch-frame', 'ds-asha-field-tally'],
          evidenceCitation: 'ds-dispatch-frame omits ~4,800 households; ds-asha-field-tally finds 85% of unmet demand there.',
          ruleSource: 'Civic Data Literacy Taxonomy: Coverage Error in Administrative Frames.',
        },
        {
          id: 'opt-sampling-only',
          label: 'Pure random sampling luck: next month the Property-ID roll will randomly include those camps.',
          plainLanguageLabel: 'Just bad luck: next month the same address list will pick those camps.',
          isPreferred: false,
          points: 0,
          nextStageId: 'stage-2b-remedial',
          feedback:
            'Random luck cannot fix a frame that omits unlisted settlements entirely. Let us review frame coverage.',
          plainLanguageFeedback:
            'If a neighbourhood is not on the list at all, random picking can never reach it.',
          supportingDatasetIds: ['ds-dispatch-frame'],
          evidenceCitation: 'ds-dispatch-frame excludes non-regularized settlements by administrative rule.',
          ruleSource: 'Civic Data Literacy Taxonomy: Coverage Error in Administrative Frames.',
        },
      ],
    },
    {
      id: 'stage-2b-remedial',
      order: 2.5,
      isRemedialBranch: true,
      stageType: 'remedial_check',
      title: 'Diagnostic Check: Sampling Frame vs Sample Draw',
      plainLanguageTitle: 'Quick Check: Missing From the Master List',
      prompt:
        'If you draw a 100% census of the Municipal Property-ID Dispatch Frame, will seasonal worker camps now be covered?',
      plainLanguagePrompt:
        'Even if you visit every single address on the Property-ID list, will you reach the unlisted worker camps?',
      inspectableDatasetIds: ['ds-dispatch-frame', 'ds-asha-field-tally'],
      hints: [
        {
          id: 'h2b-cov',
          tier: 1,
          text: 'Even a 100% draw from an incomplete frame still misses everyone excluded from that frame.',
          plainLanguageText: 'Checking 100% of an incomplete list still misses everyone left off the list.',
          pointCost: 0,
        },
      ],
      options: [
        {
          id: 'opt-remedial-frame-no',
          label: 'No — a 100% check of an incomplete registry still suffers from frame undercoverage.',
          plainLanguageLabel: 'No — checking every name on an incomplete list still leaves out unlisted families.',
          isPreferred: true,
          points: 10,
          nextStageId: 'stage-3-alternative-explanations',
          feedback:
            'Spot on. Fixing coverage bias requires updating the frame via community/ASHA mapping, not just sampling more from the old registry.',
          plainLanguageFeedback:
            'Right! You have to add the missing neighbourhoods through local field mapping.',
          supportingDatasetIds: ['ds-dispatch-frame', 'ds-asha-field-tally'],
          evidenceCitation: 'ds-asha-field-tally captures 1,785 unmet-need cases in unlisted/camp clusters.',
          ruleSource: 'NHM Urban Health Outreach Mapping Standard.',
        },
        {
          id: 'opt-remedial-frame-yes',
          label: 'Yes — a 100% draw of any municipal registry covers all residents.',
          plainLanguageLabel: 'Yes — checking the full property list reaches everyone.',
          isPreferred: false,
          points: 0,
          nextStageId: 'stage-3-alternative-explanations',
          feedback:
            'Administrative property rolls only record taxed or regularized plots, leaving temporary and informal residents off the list.',
          plainLanguageFeedback:
            'Property rolls only count registered buildings, not temporary camps or unlisted lanes.',
          supportingDatasetIds: ['ds-dispatch-frame'],
          evidenceCitation: 'ds-dispatch-frame covers 14,200 of 19,000 households.',
          ruleSource: 'NHM Urban Health Outreach Mapping Standard.',
        },
      ],
    },
    {
      id: 'stage-3-alternative-explanations',
      order: 3,
      stageType: 'alternative_explanation',
      title: 'Step 3: Test Competing Explanations',
      plainLanguageTitle: 'Step 3: Check other explanations for low numbers',
      prompt:
        'Test each alternative explanation against the ASHA field tally and dispatch frame before selecting your conclusion.',
      plainLanguagePrompt:
        'Check whether each explanation below fits the health worker count, then pick the best conclusion.',
      inspectableDatasetIds: ['ds-dispatch-frame', 'ds-asha-field-tally'],
      hints: [
        {
          id: 'h3-cov',
          tier: 1,
          text: 'Compare the ASHA field tally (1,134 + 651 = 1,785 high-need entries in unlisted/camp clusters) against the claim of zero unmet demand.',
          plainLanguageText: 'The health worker count found 1,785 unmet needs in unlisted lanes and camps.',
          pointCost: 2,
        },
      ],
      alternativeHypotheses: [
        {
          id: 'hyp-low-need-true',
          statement: 'Residents in Wards 7 & 9 actually have zero unmet geriatric or vaccine needs.',
          plainLanguageStatement: 'Families in Wards 7 & 9 really do not need any mobile health vans.',
          verdict: 'refuted_by_data',
          explanation:
            'Refuted by ds-asha-field-tally: ASHA workers documented 1,785 unmet-need cases across unlisted settlements and worker camps.',
          plainLanguageExplanation:
            'False: health workers found 1,785 families needing vaccines or senior care in those lanes.',
          citingDatasetIds: ['ds-asha-field-tally'],
          ruleCitation: 'Field Ground-Truthing Standard: Reconcile Registry vs Community Tally.',
        },
        {
          id: 'hyp-private-clinics',
          statement: 'Formal colony residents use fixed or private clinics, reducing their mobile-van demand.',
          plainLanguageStatement: 'People in formal houses already visit nearby permanent clinics instead of vans.',
          verdict: 'partially_plausible_needs_data',
          explanation:
            'Plausible for formal colonies (only 15% of ASHA unmet demand), though fixed-clinic capacity data would confirm; it does NOT explain missing informal clusters.',
          plainLanguageExplanation:
            'Partly true for formal houses, but it does not explain why unlisted settlements were missed.',
          citingDatasetIds: ['ds-asha-field-tally'],
          ruleCitation: 'Subgroup Disaggregation Rule: Do Not Pool Distinct Housing Contexts.',
        },
        {
          id: 'hyp-frame-gap',
          statement: 'Administrative property rolls omit non-regularized settlements from mobile clinic routing.',
          plainLanguageStatement: 'Using only house-tax lists hides informal lanes and worker camps from van routes.',
          verdict: 'supported_by_data',
          explanation:
            'Supported: 26% + 14% = 40% of estimated households live in informal/camp clusters yet form only 8% of the dispatch frame.',
          plainLanguageExplanation:
            'Supported: 40% of families live in informal or camp homes, yet they are only 8% of the dispatch list.',
          citingDatasetIds: ['ds-dispatch-frame', 'ds-asha-field-tally'],
          ruleCitation: 'NHM Urban Health Outreach Mapping Standard.',
        },
      ],
      options: [
        {
          id: 'opt-cov-conclusion',
          label: 'Low listed demand is an artifact of frame undercoverage; integrate ASHA/Anganwadi cluster lists before routing vans.',
          plainLanguageLabel: 'Low counts happened because the address list missed those areas; add health-worker cluster maps.',
          isPreferred: true,
          points: 25,
          nextStageId: 'stage-4-limitations',
          feedback:
            'Strong synthesis! Combining administrative rolls with field health-worker enumeration fixes the missing denominator.',
          plainLanguageFeedback:
            'Well done! Adding local health-worker lists puts missing neighbourhoods back on the map.',
          supportingDatasetIds: ['ds-dispatch-frame', 'ds-asha-field-tally'],
          evidenceCitation: 'ds-dispatch-frame (8% combined frame share) vs ds-asha-field-tally (85% unmet demand share).',
          ruleSource: 'NHM Urban Health Outreach Mapping Standard.',
        },
        {
          id: 'opt-cov-cut-vans',
          label: 'Proceed with halving mobile clinic stops in Wards 7 & 9 based on Property-ID counts.',
          plainLanguageLabel: 'Cut the health vans in half because the house-tax list shows few houses.',
          isPreferred: false,
          points: 0,
          nextStageId: 'stage-4-limitations',
          feedback:
            'That would cut off outreach precisely where 85% of the ASHA-documented unmet health need sits.',
          plainLanguageFeedback:
            'Cutting vans would hurt the exact neighbourhoods where most unmet health needs were found.',
          supportingDatasetIds: ['ds-asha-field-tally'],
          evidenceCitation: 'ds-asha-field-tally: 1,785 unmet-need entries in unlisted/camp clusters.',
          ruleSource: 'NHM Urban Health Outreach Mapping Standard.',
        },
      ],
    },
    {
      id: 'stage-4-limitations',
      order: 4,
      stageType: 'limitations_documentation',
      title: 'Step 4: Document Frame Limitations & Safeguards',
      plainLanguageTitle: 'Step 4: Record list limits and safe actions',
      prompt:
        'Select the essential limitations to publish with the Surya Puram clinic routing dataset and choose the safest operational update.',
      plainLanguagePrompt:
        'Pick the warnings that should appear with this map and choose the safest plan.',
      inspectableDatasetIds: ['ds-dispatch-frame', 'ds-asha-field-tally'],
      hints: [
        {
          id: 'h4-cov',
          tier: 1,
          text: 'Document missing frame coverage (25.3% of estimated households absent), temporal lag for seasonal camps, and non-eligibility safeguards.',
          plainLanguageText: 'Note the 25% missing homes, seasonal worker moves, and that maps never decide personal benefits.',
          pointCost: 2,
        },
      ],
      limitationChecklist: [
        {
          id: 'lim-frame-omission',
          label: 'Property-ID frame excludes ~4,800 estimated households in unlisted lanes and seasonal camps.',
          plainLanguageLabel: 'The address roll misses about 4,800 families in unlisted lanes and worker camps.',
          isEssential: true,
          category: 'denominator',
          rationale: 'Essential: states the exact coverage gap in the denominator.',
          plainLanguageRationale: 'Important: names how many families were left off.',
          ruleCitation: 'OGD Metadata Checklist §3.1.',
        },
        {
          id: 'lim-seasonal-churn',
          label: 'Seasonal worker camps change size quarterly, requiring recurring field updates rather than annual tax rolls.',
          plainLanguageLabel: 'Temporary worker camps move every few months, so yearly address lists go stale fast.',
          isEssential: true,
          category: 'channel',
          rationale: 'Essential: prevents treating static property data as live camp population.',
          plainLanguageRationale: 'Important: explains why yearly lists miss seasonal workers.',
          ruleCitation: 'NHM Urban Health Outreach Mapping Standard.',
        },
        {
          id: 'lim-no-legal-status',
          label: 'Outreach cluster maps must never be used to deny health care or determine legal residency status.',
          plainLanguageLabel: 'Clinic maps must never refuse care or judge anyone’s legal housing status.',
          isEssential: true,
          category: 'governance',
          rationale: 'Essential non-inference & right-to-health safeguard.',
          plainLanguageRationale: 'Important: keeps health vans open to everyone regardless of house paperwork.',
          ruleCitation: 'Civic Help Setu Non-Inference Safeguard Policy.',
        },
        {
          id: 'lim-van-paint',
          label: 'Mobile clinic vans use matte white paint rather than glossy paint.',
          plainLanguageLabel: 'The clinic vans are painted white.',
          isEssential: false,
          category: 'channel',
          rationale: 'Unrelated operational detail.',
          plainLanguageRationale: 'Not important for data bias.',
          ruleCitation: 'OGD Metadata Checklist §1.2.',
        },
      ],
      options: [
        {
          id: 'opt-cov-safe-route',
          label: 'Publish frame-coverage warning, merge ASHA cluster points into clinic routing, and maintain stops in Wards 7 & 9.',
          plainLanguageLabel: 'Show the missing-address warning, add health-worker cluster stops, and keep vans running in Wards 7 & 9.',
          isPreferred: true,
          points: 25,
          nextStageId: null,
          feedback:
            'Excellent! Publishing frame limits and combining field enumeration ensures equitable mobile health access.',
          plainLanguageFeedback:
            'Great job! Combining local health maps with clear warnings fixes the blind spot.',
          supportingDatasetIds: ['ds-dispatch-frame', 'ds-asha-field-tally'],
          evidenceCitation: 'ds-dispatch-frame (74.7% frame coverage) + ds-asha-field-tally (85% unmet demand in unlisted/camp areas).',
          ruleSource: 'NHM Urban Health Outreach Mapping Standard.',
        },
        {
          id: 'opt-cov-ignore',
          label: 'Keep using only the Property-ID list because tax rolls are easier to export.',
          plainLanguageLabel: 'Keep using only the tax roll because it is faster to export.',
          isPreferred: false,
          points: 0,
          nextStageId: null,
          feedback:
            'Convenience in exporting an incomplete frame perpetuates structural exclusion of informal and migrant households.',
          plainLanguageFeedback:
            'Using an incomplete list just because it is easy leaves vulnerable families without clinic visits.',
          supportingDatasetIds: ['ds-dispatch-frame'],
          evidenceCitation: 'ds-dispatch-frame leaves out 40% of estimated households in informal/camp settings.',
          ruleSource: 'NHM Urban Health Outreach Mapping Standard.',
        },
      ],
    },
  ],
  debrief: {
    summary:
      'Surya Puram’s Property-ID Dispatch Frame suffered from severe coverage bias: it omitted ~25.3% of estimated households, concentrated in unlisted informal settlements (-20 pts) and seasonal worker camps (-12 pts). ASHA field tallies revealed 85% of unmet mobile-clinic demand lived inside those omitted clusters.',
    plainLanguageSummary:
      'The official address list missed 1 in 4 families — mostly in informal lanes and temporary worker camps. Health workers found 85% of unmet clinic needs in those exact missing neighbourhoods.',
    whoIsUnderrepresented: [
      'Unlisted Informal Settlements (6% of dispatch frame vs 26% of population; 54% of unmet demand)',
      'Seasonal Construction & Brick-Kiln Worker Camps (2% of frame vs 14% of population; 31% of unmet demand)',
    ],
    plainLanguageWhoIsUnderrepresented: [
      'Informal settlements without house numbers (6% on list vs 26% of families)',
      'Temporary worker camps (2% on list vs 14% of families)',
    ],
    biasMechanismExplanation:
      'Coverage bias happens when the administrative list (sampling frame) used to plan services structurally excludes groups without formal property titles or permanent addresses.',
    plainLanguageBiasMechanismExplanation:
      'Coverage bias happens when the starting list itself leaves out groups who do not have official house numbers.',
    safePolicyTakeaways: [
      'Never equate "zero records in a property registry" with "zero resident need."',
      'Supplement property/tax frames with frontline health worker (ASHA/Anganwadi) cluster enumeration.',
      'Re-check seasonal camp populations quarterly and state frame omissions clearly.',
    ],
  },
  officialReferences: [
    {
      id: 'ref-nhm-urban',
      title: 'National Urban Health Mission (NUHM) — Vulnerable Cluster & Outreach Mapping',
      sourceVersion: 'NUHM-Framework v2023.4',
      jurisdiction: 'India (Reference Guideline for Fictional Case)',
      effectiveDate: '2023-11-01',
      checkedOn: '2026-10-20',
      verificationStatus: 'verified',
      url: 'https://nhm.gov.in/',
      note: 'Establishes inclusion of unlisted slums and migrant worker settlements in urban outreach.',
      plainLanguageNote: 'Official health mission guide calling for outreach in unlisted settlements.',
    },
    {
      id: 'ref-ward-benchmark',
      title: 'Municipal Health Benchmark Annex (Historical Reference)',
      sourceVersion: 'SP-Annex v0.8',
      jurisdiction: 'Fictional Municipality: Surya Puram',
      effectiveDate: '2024-02-10',
      checkedOn: '2025-08-01',
      verificationStatus: 'stale',
      url: null,
      note: 'Stale reference (>180 days old) — must be re-verified with local health officers before operational use.',
      plainLanguageNote: 'Old note (over 180 days since last check) — double-check before using.',
    },
  ],
};

export default scenario;
