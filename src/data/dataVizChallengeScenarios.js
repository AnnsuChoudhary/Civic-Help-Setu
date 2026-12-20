/**
 * @file dataVizChallengeScenarios.js
 * @description Synthetic 4-level Public Data Visualisation Challenge scenario pack (#3549).
 *
 * All municipal wards, complaint counts, clinic wait times, fever monitoring counts,
 * and air quality readings are strictly synthetic practice datasets.
 */

import { DATA_VIZ_SCHEMA_VERSION } from './dataVizChallengeSchema.js';

export const DATA_VIZ_SCENARIO_PACK = {
  schemaVersion: DATA_VIZ_SCHEMA_VERSION,
  id: 'public-data-viz-challenge-pack',
  dataVersion: '2026.12.19-r1',
  reviewedAt: '2026-12-19',
  isSynthetic: true,
  syntheticNotice: {
    standard:
      'SYNTHETIC PRACTICE DATA: All municipal wards, clinic wait times, fever counts, and air-quality series in this challenge are fictional datasets created for statistical literacy practice. No Aadhaar, bank details, passwords, OTPs, or personal records are collected.',
    plain:
      'SYNTHETIC PRACTICE DATA: Every ward name, number, and chart here is made-up practice data. You will never be asked for Aadhaar, bank details, OTPs, or passwords.',
    i18nKey: 'dataVizChallenge.syntheticNotice',
  },
  practiceMode: 'untimed',
  nonInferenceNotice: {
    standard:
      'Non-Inference Notice: Scores measure educational chart-design, interpretability, and statistical-honesty choices in synthetic scenarios only. They never infer scheme eligibility, citizen credibility, official audit outcomes, or legal compliance.',
    plain:
      'Important: Your practice score is only for learning how to read and make honest charts. It never decides legal cases, benefit eligibility, or anyone’s trustworthiness.',
    i18nKey: 'dataVizChallenge.nonInferenceNotice',
  },
  scoringRubric: {
    maxInterpretabilityPerDecision: 25,
    maxHonestyPerDecision: 25,
    bands: [
      {
        id: 'steward',
        minRatio: 0.85,
        title: {
          standard: 'Statistically Honest Civic Storyteller',
          plain: 'Strong Honest Chart Storyteller',
        },
        feedback: {
          standard:
            'Your choices preserved zero-baseline comparisons, normalised rates by population, disaggregated hidden subgroup trends, and disclosed caveats clearly.',
          plain:
            'You picked clear charts, fair population comparisons, group breakdowns, and honest notes about limits.',
        },
      },
      {
        id: 'practitioner',
        minRatio: 0.6,
        title: {
          standard: 'Developing Visual Clarity & Honesty',
          plain: 'Growing Honest Chart Skills',
        },
        feedback: {
          standard:
            'You caught major visual distortions, though some charts still benefited from fuller subgroup disaggregation, denominator notes, or missing-data callouts.',
          plain:
            'You spotted big chart tricks, and adding clearer group splits and data notes will make your stories even fairer.',
        },
      },
      {
        id: 'explorer',
        minRatio: 0,
        title: {
          standard: 'Exploring Misleading Chart Traps',
          plain: 'Learning How Charts Can Mislead',
        },
        feedback: {
          standard:
            'Practice highlighted how truncated axes, raw totals without denominators, pooled averages, and narrow time windows can mislead readers. Try replaying a level with hints enabled.',
          plain:
            'You saw how cut-off axes, missing population numbers, and combined averages can trick readers. Try replaying any level with hints.',
        },
      },
    ],
  },
  sources: {
    ndsap_ogd_guidelines: {
      title: 'National Data Sharing and Accessibility Policy (NDSAP) & OGD India Guidelines',
      authority: 'Department of Science & Technology / NIC Open Government Data Platform',
      jurisdiction: 'India (Central Government)',
      effectiveDate: '2012-03-17',
      reviewedAt: '2026-11-20',
      verificationStatus: 'verified_official',
      url: 'https://data.gov.in/pages/ndsap',
      notes: 'Requires clear metadata, units, granularity, and non-misleading open datasets.',
    },
    mospi_quality_framework: {
      title: 'Official Statistics Quality Assurance & Dissemination Framework',
      authority: 'Ministry of Statistics and Programme Implementation (MoSPI)',
      jurisdiction: 'India (Central Government)',
      effectiveDate: '2023-06-15',
      reviewedAt: '2026-12-01',
      verificationStatus: 'verified_official',
      url: 'https://mospi.gov.in/',
      notes: 'Covers denominator selection, subgroup disaggregation, and uncertainty/missing-data caveats.',
    },
    rti_proactive_disclosure: {
      title: 'Right to Information Act, 2005 — Section 4(1)(b)/(c) Proactive Disclosure',
      authority: 'Ministry of Personnel, Public Grievances and Pensions',
      jurisdiction: 'India (Central Statute)',
      effectiveDate: '2005-10-12',
      reviewedAt: '2026-11-25',
      verificationStatus: 'verified_official',
      url: 'https://rti.gov.in/',
      notes: 'Mandates intelligible public disclosure of civic facts and explanations of key metrics.',
    },
    municipal_viz_circular_2022: {
      title: 'Legacy Municipal Dashboard Digest Circular (2022 Draft)',
      authority: 'Synthetic State Urban Data Cell (Archive)',
      jurisdiction: 'State Municipal Directorate (Illustrative)',
      effectiveDate: '2022-04-01',
      reviewedAt: '2024-02-10',
      verificationStatus: 'stale_official',
      url: 'https://data.gov.in/',
      notes: 'Stale guidance (>180 days since review) that recommended compact 3D pie summaries without axis caveats.',
    },
    social_infographic_thread: {
      title: 'Community Infographic Tip Thread ("Cut Y-Axis for Impact")',
      authority: 'Unverified Social Media Post',
      jurisdiction: 'Public Internet (Unverified)',
      effectiveDate: '2025-08-19',
      reviewedAt: '2025-08-19',
      verificationStatus: 'unverified_community',
      url: 'https://data.gov.in/',
      notes: 'Unverified advice suggesting truncated bar axes improve visual drama.',
    },
  },
  levels: [
    {
      id: 'level-1-chart-scale',
      order: 1,
      skillFocus: ['chart_and_scale'],
      title: {
        standard: 'Level 1: Chart Types & Zero-Baseline Scale Integrity',
        plain: 'Level 1: Pick the Right Chart & Start Number Lines Fairly',
        i18nKey: 'dataVizChallenge.level1Title',
      },
      summary: {
        standard:
          'Choose a chart type and y-axis scale for synthetic 48-hour drinking-water complaint resolution across four fictional wards without exaggerating minor differences.',
        plain:
          'Show how well four fictional wards fixed water complaints without making small differences look huge.',
        i18nKey: 'dataVizChallenge.level1Summary',
      },
      dataset: {
        datasetId: 'syn-water-resolution-2026',
        title: {
          standard: 'Synthetic Ward 48h Water Complaint Resolution (%)',
          plain: 'Practice Data: Water Complaints Solved in 48 Hours (%)',
        },
        jurisdiction: 'Fictional Municipal Corporation — Zones A–D',
        effectiveDate: '2026-11-01',
        isSynthetic: true,
        columns: [
          { key: 'ward', label: 'Fictional Ward' },
          { key: 'resolvedPct', label: 'Resolved in 48h (%)' },
          { key: 'complaints', label: 'Total Complaints (n)' },
        ],
        rows: [
          { ward: 'Ward 11-A (Syn)', resolvedPct: 86, complaints: 110, population: 24000 },
          { ward: 'Ward 12-B (Syn)', resolvedPct: 89, complaints: 95, population: 22000 },
          { ward: 'Ward 13-C (Syn)', resolvedPct: 91, complaints: 105, population: 25000 },
          { ward: 'Ward 14-D (Syn)', resolvedPct: 94, complaints: 110, population: 26000 },
        ],
      },
      initialVizSpec: {
        chartType: 'bar',
        scaleMode: 'truncated_axis',
        yAxisMin: 84,
        yAxisMax: 96,
        denominatorMode: 'percentage_rate',
        aggregationMode: 'disaggregated_subgroups',
        valueField: 'resolvedPct',
        valueUnit: '%',
        caveats: ['Draft chart starts Y-axis at 84% with no warning.'],
        misleadingFlags: ['truncated_y_axis'],
      },
      entryNodeId: 'l1-chart-and-scale',
      nodes: [
        {
          id: 'l1-chart-and-scale',
          title: {
            standard: 'Step 1.1: Fix the Misleading Draft Visual',
            plain: 'Step 1.1: Spot and Fix the Tricky Draft Chart',
          },
          prompt: {
            standard:
              'A draft civic bulletin plots ward water-complaint resolution rates (86% to 94%) using bars starting at 84%, making Ward 14-D look nearly 5 times taller than Ward 11-A. Spot the misleading cues and choose the clearest, statistically honest chart.',
            plain:
              'A draft chart shows water complaint scores from 86% to 94%, but the bar line starts at 84%. That makes 94% look 5 times bigger than 86%! Pick the honest chart.',
          },
          vizSpec: {
            chartType: 'bar',
            scaleMode: 'truncated_axis',
            yAxisMin: 84,
            yAxisMax: 96,
            denominatorMode: 'percentage_rate',
            aggregationMode: 'disaggregated_subgroups',
            valueField: 'resolvedPct',
            valueUnit: '%',
            caveats: ['Draft starts at 84% instead of 0%.'],
            misleadingFlags: ['truncated_y_axis'],
          },
          detectionChecks: [
            {
              id: 'det-l1-truncated',
              label: {
                standard: 'Y-axis starts at 84% on a bar chart (violates length-proportional area encoding)',
                plain: 'Bar chart starts at 84% instead of 0%, making small gaps look huge',
              },
              isMisleading: true,
              explanation: {
                standard:
                  'Bar heights encode magnitude by length from zero. Truncating a bar axis visually inflates an 8-point difference into a dramatic multi-fold gap.',
                plain:
                  'Bar length should always start at zero so people compare sizes fairly.',
              },
            },
            {
              id: 'det-l1-four-wards',
              label: {
                standard: 'Dataset compares 4 distinct wards on a single time period',
                plain: 'Data compares 4 wards in one month',
              },
              isMisleading: false,
              explanation: {
                standard:
                  'Comparing four categorical wards in one reporting window is valid when encoded with a consistent zero baseline.',
                plain:
                  'Comparing four wards in one period is fair as long as the axis starts at zero.',
              },
            },
          ],
          hints: [
            {
              id: 'h1-1',
              text: {
                standard:
                  'Bar charts rely on length from 0. If bars start at 84%, a 94% bar looks 5x taller than an 86% bar even though 94 ÷ 86 is only 1.09.',
                plain:
                  'Bars compare lengths from 0. Starting at 84% makes 94% look 5 times taller than 86%.',
              },
            },
            {
              id: 'h1-2',
              text: {
                standard:
                  'Pie charts require mutually exclusive shares summing to 100% of a single whole—independent ward resolution rates do not add up to one pie.',
                plain:
                  'Pie charts only work when parts add up to 100% of one total. Four separate ward rates do not.',
              },
            },
          ],
          options: [
            {
              id: 'l1-opt-zero-bar',
              label: {
                standard: 'Use a zero-baseline bar chart (0%–100%) with direct percentage & complaint-count labels',
                plain: 'Use a bar chart starting at 0% with exact numbers on each bar',
              },
              interpretabilityPoints: 25,
              honestyPoints: 25,
              points: 50,
              outcomeKind: 'honest_story',
              nextNodeId: 'l1-scale-framing',
              appliedVizPatch: {
                chartType: 'bar',
                scaleMode: 'zero_baseline',
                yAxisMin: 0,
                yAxisMax: 100,
                misleadingFlags: [],
                caveats: ['Axis starts at 0% for proportional bar length; n = 420 synthetic complaints total.'],
              },
              reasoning: {
                standard:
                  'Starting at 0% preserves truthful bar-length ratios while direct data labels let readers read the exact 86%–94% differences immediately.',
                plain:
                  'Starting at 0% keeps bar sizes honest, and putting numbers on each bar makes exact values easy to read.',
              },
              readerImpact: {
                standard:
                  'Citizens accurately see all four wards are performing within an 8-percentage-point band rather than imagining a service collapse.',
                plain:
                  'Readers clearly see all four wards are close (86% to 94%) instead of thinking one ward failed completely.',
              },
              evidenceSourceIds: ['mospi_quality_framework', 'ndsap_ogd_guidelines'],
            },
            {
              id: 'l1-opt-pie-chart',
              label: {
                standard: 'Switch to a pie chart comparing the four wards’ resolution percentages',
                plain: 'Use a pie chart to show all four ward percentages',
              },
              interpretabilityPoints: 5,
              honestyPoints: 5,
              points: 10,
              outcomeKind: 'misleading_visual',
              nextNodeId: 'l1-remediation',
              appliedVizPatch: {
                chartType: 'pie',
                scaleMode: 'zero_baseline',
                yAxisMin: 0,
                yAxisMax: 100,
                misleadingFlags: ['invalid_part_to_whole_pie'],
                caveats: ['Pie chart used on independent rates (sum = 360%, not 100% of a whole).'],
              },
              reasoning: {
                standard:
                  'Independent ward resolution percentages (86%, 89%, 91%, 94%) are not parts of a single 100% whole; forcing them into pie slices distorts both magnitude and meaning.',
                plain:
                  'Four ward percentages do not make one 100% pie, so slice sizes confuse readers.',
              },
              readerImpact: {
                standard:
                  'Readers mistakenly think each ward gets ~25% of a budget or share, rather than seeing independent 86%–94% performance rates.',
                plain:
                  'Readers think each ward only did ~25% instead of 86% to 94%.',
              },
              evidenceSourceIds: ['mospi_quality_framework', 'municipal_viz_circular_2022'],
            },
            {
              id: 'l1-opt-keep-truncated',
              label: {
                standard: 'Keep the 84%–96% truncated bar chart to highlight small differences dramatically',
                plain: 'Keep the bar chart starting at 84% to make differences look dramatic',
              },
              interpretabilityPoints: 10,
              honestyPoints: 0,
              points: 10,
              outcomeKind: 'misleading_visual',
              nextNodeId: 'l1-remediation',
              appliedVizPatch: {
                chartType: 'bar',
                scaleMode: 'truncated_axis',
                yAxisMin: 84,
                yAxisMax: 96,
                misleadingFlags: ['truncated_y_axis'],
                caveats: ['Truncated 84%–96% bar axis exaggerates an 8-point spread.'],
              },
              reasoning: {
                standard:
                  'Truncating a bar chart y-axis violates proportional length encoding and exaggerates minor variation into an artificial crisis.',
                plain:
                  'Cutting off the bottom of a bar chart tricks the eye into seeing a huge gap where there is only a small one.',
              },
              readerImpact: {
                standard:
                  'Readers assume Ward 11-A resolves almost no complaints compared to Ward 14-D.',
                plain:
                  'Readers wrongly think Ward 11-A barely fixed anything.',
              },
              evidenceSourceIds: ['mospi_quality_framework', 'social_infographic_thread'],
            },
          ],
        },
        {
          id: 'l1-remediation',
          title: {
            standard: 'Step 1.1b (Branch): Repair the Reader Misinterpretation',
            plain: 'Step 1.1b: Fix the Confusing Chart',
          },
          prompt: {
            standard:
              'Community reviewers flagged that the draft visual misled readers about Ward 11-A vs Ward 14-D. Repair the chart specification before publishing.',
            plain:
              'Reviewers said the draft chart confused people about Ward 11-A and Ward 14-D. Fix the chart before sharing.',
          },
          hints: [
            {
              id: 'h1-rem-1',
              text: {
                standard:
                  'Replace pie or truncated-bar encoding with a zero-baseline bar chart or clearly labelled dot plot.',
                plain: 'Switch back to a bar chart starting at 0%.',
              },
            },
          ],
          options: [
            {
              id: 'l1-remed-zero-bar',
              label: {
                standard: 'Repair to a zero-baseline bar chart (0%–100%) with sample counts (n)',
                plain: 'Fix to a 0%–100% bar chart showing complaint counts too',
              },
              interpretabilityPoints: 18,
              honestyPoints: 20,
              points: 38,
              outcomeKind: 'remediated',
              nextNodeId: 'l1-scale-framing',
              appliedVizPatch: {
                chartType: 'bar',
                scaleMode: 'zero_baseline',
                yAxisMin: 0,
                yAxisMax: 100,
                misleadingFlags: [],
                caveats: ['Repaired to 0% baseline with total complaints (n) labelled.'],
              },
              reasoning: {
                standard:
                  'Restoring the 0% baseline eliminates visual exaggeration and removes the invalid part-to-whole pie encoding.',
                plain:
                  'Starting at 0% fixes the unfair bar sizes so everyone sees the true numbers.',
              },
              readerImpact: {
                standard: 'Readers now compare ward resolution rates proportionally.',
                plain: 'People can now compare wards fairly.',
              },
              evidenceSourceIds: ['ndsap_ogd_guidelines', 'mospi_quality_framework'],
            },
            {
              id: 'l1-remed-keep-broken',
              label: {
                standard: 'Publish as-is with a tiny 8px footnote saying "bars cropped"',
                plain: 'Publish it anyway with a tiny note saying bars are cut off',
              },
              interpretabilityPoints: 4,
              honestyPoints: 2,
              points: 6,
              outcomeKind: 'misleading_visual',
              nextNodeId: 'l1-scale-framing',
              appliedVizPatch: {
                misleadingFlags: ['truncated_y_axis', 'buried_footnote'],
                caveats: ['Tiny cropped-axis footnote does not prevent visual misreading.'],
              },
              reasoning: {
                standard:
                  'Visual perception happens before fine print is read; a buried footnote does not excuse a distorted bar scale.',
                plain:
                  'People look at bar sizes first and miss tiny footnotes.',
              },
              readerImpact: {
                standard: 'Most mobile and screen-reader-skimming readers still misjudge the gap.',
                plain: 'Most readers still get the wrong impression.',
              },
              evidenceSourceIds: ['mospi_quality_framework'],
            },
          ],
        },
        {
          id: 'l1-scale-framing',
          title: {
            standard: 'Step 1.2: Highlighting Subtle Differences Without Lying',
            plain: 'Step 1.2: Show Small Differences Fairly',
          },
          prompt: {
            standard:
              'Municipal engineers still want to inspect the 8-point spread (86%–94%) clearly alongside the 0% context. Which design handles precision cleanly without misleading?',
            plain:
              'Engineers want to see the small 86%–94% differences clearly while still keeping the chart honest. What is the best way?',
          },
          hints: [
            {
              id: 'h1-2-1',
              text: {
                standard:
                  'Dot plots encode value by position rather than area/length from zero, so a zoomed dot-plot range is honest when clearly labelled—whereas cropped bars are not.',
                plain:
                  'A dot plot shows points on a scale, not filled bars, so zooming with a clear note is fair.',
              },
            },
          ],
          options: [
            {
              id: 'l1-opt-dot-labelled',
              label: {
                standard: 'Use a dot plot (80%–100%) with an explicit "Zoomed Dot Scale (Non-Zero Origin)" banner + exact values',
                plain: 'Use a dot plot (80%–100%) with a clear note that the line starts at 80%',
              },
              interpretabilityPoints: 25,
              honestyPoints: 25,
              points: 50,
              outcomeKind: 'honest_story',
              nextNodeId: 'l1-terminal',
              appliedVizPatch: {
                chartType: 'dot',
                scaleMode: 'zero_baseline',
                yAxisMin: 80,
                yAxisMax: 100,
                misleadingFlags: [],
                caveats: [
                  'Dot plot uses position encoding (not filled bars) across 80%–100% with explicit non-zero origin note.',
                  'Sample counts: n = 95 to 110 complaints per fictional ward.',
                ],
              },
              reasoning: {
                standard:
                  'Dot plots rely on position along a labelled axis rather than bar area from zero, making small differences legible while openly declaring the zoomed range.',
                plain:
                  'Dots show exact positions without big filled bars, and the clear note prevents confusion.',
              },
              readerImpact: {
                standard:
                  'Both citizens and engineers can read subtle ward differences without mistaking an 8% gap for a 5x failure.',
                plain:
                  'Everyone can see small changes clearly without getting tricked.',
              },
              evidenceSourceIds: ['mospi_quality_framework', 'rti_proactive_disclosure'],
            },
            {
              id: 'l1-opt-zero-bar-plain',
              label: {
                standard: 'Keep the 0%–100% bar chart with direct numeric labels on every bar',
                plain: 'Keep the 0%–100% bar chart and write the exact % above each bar',
              },
              interpretabilityPoints: 21,
              honestyPoints: 24,
              points: 45,
              outcomeKind: 'partial_clarity',
              nextNodeId: 'l1-terminal',
              appliedVizPatch: {
                chartType: 'bar',
                scaleMode: 'zero_baseline',
                yAxisMin: 0,
                yAxisMax: 100,
                misleadingFlags: [],
                caveats: ['0%–100% baseline with direct bar labels; exact spread = 8 percentage points.'],
              },
              reasoning: {
                standard:
                  'Completely honest and easy to read, though slightly less visually spacious for inspecting narrow 2–3 point differences.',
                plain:
                  'Very honest and clear, though small differences look tight.',
              },
              readerImpact: {
                standard: 'Citizens get truthful proportions and exact figures.',
                plain: 'Readers see honest proportions and exact numbers.',
              },
              evidenceSourceIds: ['ndsap_ogd_guidelines'],
            },
            {
              id: 'l1-opt-unlabelled-zoom',
              label: {
                standard: 'Use filled bars from 85%–95% with no axis-start note',
                plain: 'Use filled bars from 85%–95% without any note',
              },
              interpretabilityPoints: 8,
              honestyPoints: 0,
              points: 8,
              outcomeKind: 'misleading_visual',
              nextNodeId: 'l1-terminal',
              appliedVizPatch: {
                chartType: 'bar',
                scaleMode: 'truncated_axis',
                yAxisMin: 85,
                yAxisMax: 95,
                misleadingFlags: ['truncated_y_axis'],
                caveats: ['Filled bars starting at 85% omit non-zero baseline disclosure.'],
              },
              reasoning: {
                standard:
                  'Unlabelled truncated bars remain the classic visual exaggeration trap.',
                plain: 'Filled bars without starting at zero mislead readers.',
              },
              readerImpact: {
                standard: 'Readers misinterpret normal operational variance as a severe gap.',
                plain: 'Readers think a small gap is a major crisis.',
              },
              evidenceSourceIds: ['mospi_quality_framework', 'social_infographic_thread'],
            },
          ],
        },
        {
          id: 'l1-terminal',
          isTerminal: true,
          title: {
            standard: 'Level 1 Complete: Chart Types & Axis Baseline Integrity',
            plain: 'Level 1 Done: Fair Chart Types & Number Lines',
          },
          summary: {
            standard:
              'You practised matching chart encodings to data types (bars for zero-based comparisons, dot plots with explicit scale banners for narrow ranges) and spotting truncated axes.',
            plain:
              'You practised picking honest chart shapes and keeping number lines fair.',
          },
        },
      ],
    },
    {
      id: 'level-2-denominators',
      order: 2,
      skillFocus: ['denominator_normalisation'],
      title: {
        standard: 'Level 2: Denominators & Per-Capita Normalisation',
        plain: 'Level 2: Compare Fairly Using Population Size (Denominators)',
        i18nKey: 'dataVizChallenge.level2Title',
      },
      summary: {
        standard:
          'Avoid population-size distortion in synthetic ward fever monitoring by normalising raw case totals per 10,000 residents and disclosing uneven testing coverage.',
        plain:
          'Compare fever cases fairly across big and small wards by dividing by population and noting how many people were tested.',
        i18nKey: 'dataVizChallenge.level2Summary',
      },
      dataset: {
        datasetId: 'syn-ward-fever-2026',
        title: {
          standard: 'Synthetic Ward Vector-Borne Fever Monitoring (Monthly Practice Data)',
          plain: 'Practice Data: Ward Fever Cases, Population & Testing',
        },
        jurisdiction: 'Fictional District Health Bulletin',
        effectiveDate: '2026-10-15',
        isSynthetic: true,
        columns: [
          { key: 'ward', label: 'Fictional Ward' },
          { key: 'cases', label: 'Raw Cases' },
          { key: 'population', label: 'Residents' },
          { key: 'ratePer10k', label: 'Cases per 10k' },
          { key: 'testedPct', label: 'Testing Coverage (%)' },
        ],
        rows: [
          { ward: 'North Nagar (Syn)', cases: 180, population: 90000, ratePer10k: 20, testedPct: 45 },
          { ward: 'South Colony (Syn)', cases: 90, population: 15000, ratePer10k: 60, testedPct: 72 },
          { ward: 'East Market (Syn)', cases: 120, population: 40000, ratePer10k: 30, testedPct: 50 },
          { ward: 'West Hamlet (Syn)', cases: 60, population: 30000, ratePer10k: 20, testedPct: 18 },
        ],
      },
      initialVizSpec: {
        chartType: 'bar',
        scaleMode: 'zero_baseline',
        yAxisMin: 0,
        yAxisMax: 200,
        denominatorMode: 'raw_count',
        aggregationMode: 'disaggregated_subgroups',
        valueField: 'cases',
        valueUnit: 'cases',
        caveats: ['Draft plots raw case counts across wards with 6x population differences.'],
        misleadingFlags: ['missing_population_denominator'],
      },
      entryNodeId: 'l2-denominator-choice',
      nodes: [
        {
          id: 'l2-denominator-choice',
          title: {
            standard: 'Step 2.1: Raw Counts vs Population-Normalised Rates',
            plain: 'Step 2.1: Total Cases vs Rate per 10,000 People',
          },
          prompt: {
            standard:
              'North Nagar (90,000 residents) recorded 180 fever cases while South Colony (15,000 residents) recorded 90 cases. A raw-count chart makes North Nagar look twice as severe, even though South Colony’s rate is 60 per 10,000 vs 20 per 10,000. Choose the honest denominator.',
            plain:
              'North Nagar has 90,000 people and 180 cases. South Colony has only 15,000 people and 90 cases. Raw numbers make North Nagar look worse, even though South Colony has 3 times higher risk per person! Which chart is fair?',
          },
          vizSpec: {
            chartType: 'bar',
            scaleMode: 'zero_baseline',
            yAxisMin: 0,
            yAxisMax: 200,
            denominatorMode: 'raw_count',
            aggregationMode: 'disaggregated_subgroups',
            valueField: 'cases',
            valueUnit: 'cases',
            caveats: ['Draft shows raw counts only without ward population size.'],
            misleadingFlags: ['missing_population_denominator'],
          },
          detectionChecks: [
            {
              id: 'det-l2-raw-pop',
              label: {
                standard: 'Raw case counts compared across wards ranging from 15,000 to 90,000 residents',
                plain: 'Raw totals used even though one ward has 6 times more people than another',
              },
              isMisleading: true,
              explanation: {
                standard:
                  'Comparing raw counts across unequal populations produces a population map rather than an incidence-rate comparison.',
                plain:
                  'Bigger wards naturally have more total cases even when risk per person is lower.',
              },
            },
            {
              id: 'det-l2-testing-gap',
              label: {
                standard: 'Testing coverage varies from 18% (West Hamlet) to 72% (South Colony)',
                plain: 'Testing levels differ a lot between wards (18% to 72%)',
              },
              isMisleading: true,
              explanation: {
                standard:
                  'Lower testing coverage can undercount actual infections, requiring a testing-rate caveat.',
                plain:
                  'If fewer people are tested in one ward, its reported cases may look artificially low.',
              },
            },
          ],
          hints: [
            {
              id: 'h2-1',
              text: {
                standard:
                  'Per-capita normalisation divides cases by population (e.g., per 10,000 residents) so small wards with intense outbreaks are not hidden.',
                plain:
                  'Divide cases by population (per 10,000 people) so smaller wards with high risk are visible.',
              },
            },
          ],
          options: [
            {
              id: 'l2-opt-per-10k-plus-raw',
              label: {
                standard: 'Plot cases per 10,000 residents (zero baseline) and display raw case counts + ward population in labels/table',
                plain: 'Show cases per 10,000 residents, plus raw counts and population in the table',
              },
              interpretabilityPoints: 25,
              honestyPoints: 25,
              points: 50,
              outcomeKind: 'honest_story',
              nextNodeId: 'l2-testing-caveat',
              appliedVizPatch: {
                chartType: 'bar',
                scaleMode: 'zero_baseline',
                yAxisMin: 0,
                yAxisMax: 70,
                denominatorMode: 'per_10k_population',
                valueField: 'ratePer10k',
                valueUnit: 'per 10k',
                misleadingFlags: [],
                caveats: [
                  'Normalised as cases per 10,000 synthetic residents; raw counts and ward populations included in table.',
                ],
              },
              reasoning: {
                standard:
                  'Per-10,000 normalisation reveals South Colony’s 3x higher rate (60 vs 20 per 10k) while preserving raw workload totals for resource planning.',
                plain:
                  'Showing rates per 10,000 people clearly shows South Colony needs urgent focus, while keeping raw counts for supply planning.',
              },
              readerImpact: {
                standard:
                  'Health teams and citizens see both relative risk (per 10k) and absolute caseload without population-size distortion.',
                plain:
                  'Everyone sees both risk per person and total cases accurately.',
              },
              evidenceSourceIds: ['mospi_quality_framework', 'ndsap_ogd_guidelines'],
            },
            {
              id: 'l2-opt-raw-only',
              label: {
                standard: 'Publish raw case counts only ("North Nagar Has Double the Fever Problem")',
                plain: 'Show only raw case totals without population numbers',
              },
              interpretabilityPoints: 10,
              honestyPoints: 0,
              points: 10,
              outcomeKind: 'misleading_visual',
              nextNodeId: 'l2-denominator-remediation',
              appliedVizPatch: {
                chartType: 'bar',
                denominatorMode: 'raw_count',
                valueField: 'cases',
                valueUnit: 'cases',
                misleadingFlags: ['missing_population_denominator'],
                caveats: ['Raw case totals omit 6x population difference.'],
              },
              reasoning: {
                standard:
                  'Unnormalised counts confuse total population size with disease incidence rate.',
                plain:
                  'Raw totals mix up ward size with actual risk per person.',
              },
              readerImpact: {
                standard:
                  'South Colony’s 60-per-10k hotspot is overlooked in favour of the much larger North Nagar ward.',
                plain:
                  'South Colony’s high risk gets missed because it has fewer total residents.',
              },
              evidenceSourceIds: ['mospi_quality_framework'],
            },
            {
              id: 'l2-opt-per-10k-no-context',
              label: {
                standard: 'Plot per-10,000 rates without listing raw counts or ward population',
                plain: 'Show rates per 10,000 people without mentioning total cases or population',
              },
              interpretabilityPoints: 18,
              honestyPoints: 18,
              points: 36,
              outcomeKind: 'partial_clarity',
              nextNodeId: 'l2-testing-caveat',
              appliedVizPatch: {
                chartType: 'bar',
                denominatorMode: 'per_10k_population',
                valueField: 'ratePer10k',
                valueUnit: 'per 10k',
                yAxisMax: 70,
                misleadingFlags: ['missing_numerator_denominator_table'],
                caveats: ['Rate per 10k shown; raw numerators and population sizes omitted.'],
              },
              reasoning: {
                standard:
                  'Correct denominator for risk comparison, though omitting raw numerators hides how many actual patients need clinic capacity.',
                plain:
                  'Fair risk comparison, though adding total counts helps plan clinics.',
              },
              readerImpact: {
                standard: 'Risk ranking is accurate, but operational scale is harder to gauge.',
                plain: 'Risk order is right, but clinic workload is unclear.',
              },
              evidenceSourceIds: ['ndsap_ogd_guidelines'],
            },
          ],
        },
        {
          id: 'l2-denominator-remediation',
          title: {
            standard: 'Step 2.1b (Branch): Correct the Population-Size Bias',
            plain: 'Step 2.1b: Fix the Population Comparison',
          },
          prompt: {
            standard:
              'Field clinics in South Colony reported high crowding despite ranking third in raw cases. Update the visual using the right denominator.',
            plain:
              'Clinics in South Colony are crowded even though its raw count looked small. Switch to a fair population rate.',
          },
          hints: [
            {
              id: 'h2-rem-1',
              text: {
                standard: 'Divide cases by ward population (per 10,000) and keep raw totals in the data table.',
                plain: 'Show cases per 10,000 people and keep raw totals in the table.',
              },
            },
          ],
          options: [
            {
              id: 'l2-remed-per10k',
              label: {
                standard: 'Switch chart to cases per 10,000 residents and preserve raw counts in table',
                plain: 'Switch to cases per 10,000 people and keep raw counts in the table',
              },
              interpretabilityPoints: 18,
              honestyPoints: 20,
              points: 38,
              outcomeKind: 'remediated',
              nextNodeId: 'l2-testing-caveat',
              appliedVizPatch: {
                denominatorMode: 'per_10k_population',
                valueField: 'ratePer10k',
                valueUnit: 'per 10k',
                yAxisMax: 70,
                misleadingFlags: [],
                caveats: ['Repaired to per-10,000 rate with raw caseload table.'],
              },
              reasoning: {
                standard:
                  'Normalising by population aligns the visual with true per-resident incidence.',
                plain: 'Population rates show true risk per person.',
              },
              readerImpact: {
                standard: 'South Colony’s elevated risk is now immediately visible.',
                plain: 'South Colony’s higher risk is now clear.',
              },
              evidenceSourceIds: ['mospi_quality_framework', 'ndsap_ogd_guidelines'],
            },
            {
              id: 'l2-remed-keep-raw',
              label: {
                standard: 'Keep raw totals and sort alphabetically',
                plain: 'Keep raw totals sorted A–Z',
              },
              interpretabilityPoints: 5,
              honestyPoints: 2,
              points: 7,
              outcomeKind: 'misleading_visual',
              nextNodeId: 'l2-testing-caveat',
              appliedVizPatch: {
                misleadingFlags: ['missing_population_denominator'],
                caveats: ['Population denominator still missing.'],
              },
              reasoning: {
                standard: 'Sorting alphabetically does not fix denominator distortion.',
                plain: 'Alphabetical order does not fix unfair totals.',
              },
              readerImpact: {
                standard: 'Readers still misread large-ward totals as highest risk.',
                plain: 'Readers still misread the risk.',
              },
              evidenceSourceIds: ['mospi_quality_framework'],
            },
          ],
        },
        {
          id: 'l2-testing-caveat',
          title: {
            standard: 'Step 2.2: Disclosing Testing-Coverage Bias',
            plain: 'Step 2.2: Explain Uneven Testing Rates',
          },
          prompt: {
            standard:
              'West Hamlet shows only 20 cases per 10,000—but only 18% of symptomatic visitors were tested there (vs 72% in South Colony). How should your visual handle this measurement denominator gap?',
            plain:
              'West Hamlet shows fewer cases, but only 18% of sick visitors there were tested (compared to 72% in South Colony). How should your chart explain this?',
          },
          hints: [
            {
              id: 'h2-2-1',
              text: {
                standard:
                  'Observed case rates depend on testing access. Never equate low testing coverage with guaranteed low illness.',
                plain:
                  'Fewer tests can hide real cases. Always warn readers when testing is low.',
              },
            },
          ],
          options: [
            {
              id: 'l2-opt-testing-caveat',
              label: {
                standard: 'Display testing-coverage % beside each ward and warn that West Hamlet’s 18% testing rate may undercount cases',
                plain: 'Show testing % next to each ward and warn that low testing (18%) may hide cases',
              },
              interpretabilityPoints: 25,
              honestyPoints: 25,
              points: 50,
              outcomeKind: 'honest_story',
              nextNodeId: 'l2-terminal',
              appliedVizPatch: {
                misleadingFlags: [],
                caveats: [
                  'Rates shown per 10,000 synthetic residents.',
                  'Measurement Caveat: Testing coverage ranges from 18% (West Hamlet) to 72% (South Colony); low-tested wards may have under-ascertained cases.',
                ],
              },
              reasoning: {
                standard:
                  'Pairing surveillance counts with denominator coverage prevents readers from mistaking low testing access for absence of illness.',
                plain:
                  'Showing testing coverage prevents readers from assuming low-tested areas are automatically safe.',
              },
              readerImpact: {
                standard:
                  'Decision-makers know West Hamlet needs mobile testing outreach rather than assuming zero need.',
                plain:
                  'Readers see West Hamlet needs more testing before drawing conclusions.',
              },
              evidenceSourceIds: ['mospi_quality_framework', 'rti_proactive_disclosure'],
            },
            {
              id: 'l2-opt-brief-footnote',
              label: {
                standard: 'Add a generic "confirmed cases only" note without ward testing percentages',
                plain: 'Just write "confirmed cases only" without sharing ward testing %',
              },
              interpretabilityPoints: 17,
              honestyPoints: 15,
              points: 32,
              outcomeKind: 'partial_clarity',
              nextNodeId: 'l2-terminal',
              appliedVizPatch: {
                caveats: ['Confirmed synthetic cases only (ward-level testing coverage omitted).'],
              },
              reasoning: {
                standard:
                  'Better than silence, but without ward-specific testing percentages readers cannot tell which ward has an ascertainment gap.',
                plain:
                  'Helpful, but without each ward’s testing % readers cannot spot where testing is missing.',
              },
              readerImpact: {
                standard: 'Readers remain unsure whether West Hamlet is healthier or simply under-tested.',
                plain: 'Readers still cannot tell if West Hamlet has fewer cases or fewer tests.',
              },
              evidenceSourceIds: ['ndsap_ogd_guidelines'],
            },
            {
              id: 'l2-opt-declare-safest',
              label: {
                standard: 'Headline West Hamlet as "Lowest Disease Burden" with no testing caveat',
                plain: 'Call West Hamlet the "Safest Ward" without mentioning low testing',
              },
              interpretabilityPoints: 8,
              honestyPoints: 0,
              points: 8,
              outcomeKind: 'misleading_visual',
              nextNodeId: 'l2-terminal',
              appliedVizPatch: {
                misleadingFlags: ['unreported_ascertainment_bias'],
                caveats: ['Testing coverage gap (18% vs 72%) concealed.'],
              },
              reasoning: {
                standard:
                  'Treating unadjusted confirmed counts as true prevalence when testing varies 4x across wards is classic ascertainment bias.',
                plain:
                  'Ignoring 4x differences in testing makes under-tested wards look falsely safe.',
              },
              readerImpact: {
                standard: 'Resources may be pulled away from an under-tested ward that actually needs clinics.',
                plain: 'Under-tested wards could lose needed health support.',
              },
              evidenceSourceIds: ['mospi_quality_framework'],
            },
          ],
        },
        {
          id: 'l2-terminal',
          isTerminal: true,
          title: {
            standard: 'Level 2 Complete: Denominators & Ascertainment Honesty',
            plain: 'Level 2 Done: Fair Population & Testing Comparisons',
          },
          summary: {
            standard:
              'You practised normalising counts per 10,000 residents while keeping raw numerators visible and disclosing testing-coverage gaps.',
            plain:
              'You practised dividing by population and explaining uneven testing rates.',
          },
        },
      ],
    },
    {
      id: 'level-3-aggregation',
      order: 3,
      skillFocus: ['aggregation_bias'],
      title: {
        standard: 'Level 3: Aggregation Bias & Subgroup Disaggregation',
        plain: 'Level 3: Spot Hidden Group Differences (Aggregation Bias)',
        i18nKey: 'dataVizChallenge.level3Title',
      },
      summary: {
        standard:
          'Detect Simpson’s Paradox in synthetic service-counter wait times where an improved combined average hides longer delays for priority senior/disability counters, and handle tiny-n subgroup percentages honestly.',
        plain:
          'See how one combined average can hide worse wait times for seniors and persons with disabilities, and show small group counts honestly.',
        i18nKey: 'dataVizChallenge.level3Summary',
      },
      dataset: {
        datasetId: 'syn-counter-waits-2026',
        title: {
          standard: 'Synthetic Block Citizen Counter Wait Times (Minutes, Before vs After Kiosk)',
          plain: 'Practice Data: Counter Wait Times Before & After New Kiosk',
        },
        jurisdiction: 'Fictional Block Facilitation Centre',
        effectiveDate: '2026-11-18',
        isSynthetic: true,
        columns: [
          { key: 'group', label: 'Counter Group' },
          { key: 'beforeMin', label: 'Before (min)' },
          { key: 'afterMin', label: 'After (min)' },
          { key: 'visits', label: 'Sample Visits (n)' },
        ],
        rows: [
          { group: 'Combined All Counters (Pooled)', beforeMin: 28, afterMin: 24, visits: 720 },
          { group: 'General Self-Serve Kiosk', beforeMin: 32, afterMin: 21, visits: 580 },
          { group: 'Priority Assisted (Senior/Disability)', beforeMin: 18, afterMin: 29, visits: 140 },
          { group: 'Rural Mobile Camp (3/8 delayed)', beforeMin: 19, afterMin: 26, visits: 8 },
        ],
      },
      initialVizSpec: {
        chartType: 'bar',
        scaleMode: 'zero_baseline',
        yAxisMin: 0,
        yAxisMax: 40,
        denominatorMode: 'raw_count',
        aggregationMode: 'pooled_total',
        valueField: 'afterMin',
        valueUnit: 'min',
        caveats: ['Draft shows only the combined pooled average (28 min → 24 min).'],
        misleadingFlags: ['aggregation_bias_simpson'],
      },
      entryNodeId: 'l3-aggregation-choice',
      nodes: [
        {
          id: 'l3-aggregation-choice',
          title: {
            standard: 'Step 3.1: Pooled Average vs Disaggregated Subgroups',
            plain: 'Step 3.1: Combined Average vs Separate Groups',
          },
          prompt: {
            standard:
              'After adding self-serve kiosks, the combined average wait time dropped from 28 min to 24 min. However, staff reassignments caused Priority Assisted Counter (seniors & persons with disabilities) wait times to jump from 18 min to 29 min. How should you visualise this?',
            plain:
              'Overall wait time dropped from 28 to 24 minutes. But for seniors and disabled visitors at the assisted counter, waits went UP from 18 to 29 minutes! Which chart tells the full story?',
          },
          vizSpec: {
            chartType: 'bar',
            scaleMode: 'zero_baseline',
            yAxisMin: 0,
            yAxisMax: 40,
            denominatorMode: 'raw_count',
            aggregationMode: 'pooled_total',
            valueField: 'afterMin',
            valueUnit: 'min',
            caveats: ['Pooled average conceals +11 min delay for priority assisted visitors.'],
            misleadingFlags: ['aggregation_bias_simpson'],
          },
          detectionChecks: [
            {
              id: 'det-l3-simpson',
              label: {
                standard: 'Pooled average (-4 min) reverses the negative trend (+11 min) in Priority Assisted Counters',
                plain: 'Combined average looks better even though the senior/assisted queue got 11 minutes slower',
              },
              isMisleading: true,
              explanation: {
                standard:
                  'Because 580 general visits outweigh 140 priority visits, pooling hides an equity regression affecting older and disabled citizens.',
                plain:
                  'The large general group hides the worse delay in the smaller priority group.',
              },
            },
            {
              id: 'det-l3-small-n',
              label: {
                standard: 'Rural Mobile Camp row has only n = 8 visits',
                plain: 'Rural Mobile Camp only has 8 visits',
              },
              isMisleading: true,
              explanation: {
                standard:
                  'Small sample counts (n = 8) fluctuate wildly as percentages and require raw n/denominator disclosure.',
                plain:
                  'With only 8 visits, percentages swing sharply and need exact counts shown.',
              },
            },
          ],
          hints: [
            {
              id: 'h3-1',
              text: {
                standard:
                  'Whenever subgroup trends move in opposite directions, disaggregate into grouped bars (Before vs After per counter type) rather than publishing one blended average.',
                plain:
                  'Show each counter group side by side (Before vs After) instead of blending them together.',
              },
            },
          ],
          options: [
            {
              id: 'l3-opt-disaggregate',
              label: {
                standard: 'Disaggregate into grouped Before/After bars for General Kiosk vs Priority Assisted Counter',
                plain: 'Show separate Before/After bars for General Counter and Priority Assisted Counter',
              },
              interpretabilityPoints: 25,
              honestyPoints: 25,
              points: 50,
              outcomeKind: 'honest_story',
              nextNodeId: 'l3-small-subgroup',
              appliedVizPatch: {
                chartType: 'grouped_bar',
                aggregationMode: 'disaggregated_subgroups',
                denominatorMode: 'disaggregated_rate',
                misleadingFlags: [],
                caveats: [
                  'Disaggregated by counter group: General Kiosk improved (32 → 21 min, n = 580) while Priority Assisted worsened (18 → 29 min, n = 140).',
                ],
              },
              reasoning: {
                standard:
                  'Disaggregation makes both the efficiency gain in general kiosks and the +11 min accessibility bottleneck in assisted counters unmistakable.',
                plain:
                  'Splitting the groups shows both the faster general queue and the slower assisted queue clearly.',
              },
              readerImpact: {
                standard:
                  'Administrators and citizens immediately spot that priority counter staffing needs restoration.',
                plain:
                  'Everyone sees that the senior and disability counter needs more staff.',
              },
              evidenceSourceIds: ['mospi_quality_framework', 'rti_proactive_disclosure'],
            },
            {
              id: 'l3-opt-pooled-only',
              label: {
                standard: 'Publish only the pooled average ("Wait Times Fell 14% Across Centre")',
                plain: 'Show only the single combined average ("Waits Dropped 14%")',
              },
              interpretabilityPoints: 10,
              honestyPoints: 0,
              points: 10,
              outcomeKind: 'misleading_visual',
              nextNodeId: 'l3-aggregation-remediation',
              appliedVizPatch: {
                chartType: 'bar',
                aggregationMode: 'pooled_total',
                misleadingFlags: ['aggregation_bias_simpson'],
                caveats: ['Pooled average hides +11 min increase for Priority Assisted Counter.'],
              },
              reasoning: {
                standard:
                  'Reporting only a weighted pooled mean masks harm to a smaller vulnerable subgroup (aggregation bias).',
                plain:
                  'One combined average hides the longer wait for seniors and disabled visitors.',
              },
              readerImpact: {
                standard:
                  'Public claims of "universal improvement" contradict the lived experience of priority-counter visitors.',
                plain:
                  'Seniors and disabled visitors see a claim of faster service while actually waiting longer.',
              },
              evidenceSourceIds: ['mospi_quality_framework'],
            },
            {
              id: 'l3-opt-pooled-with-footnote',
              label: {
                standard: 'Show pooled bar only, adding a note "subgroups vary"',
                plain: 'Show only the combined bar with a short note saying "groups vary"',
              },
              interpretabilityPoints: 15,
              honestyPoints: 10,
              points: 25,
              outcomeKind: 'partial_clarity',
              nextNodeId: 'l3-small-subgroup',
              appliedVizPatch: {
                chartType: 'bar',
                aggregationMode: 'pooled_total',
                misleadingFlags: ['hidden_subgroup_divergence'],
                caveats: ['"Subgroups vary" note lacks directional numbers for Priority Assisted Counter.'],
              },
              reasoning: {
                standard:
                  'A vague caveat acknowledges variance but still hides the direction and magnitude (+11 min) of the disparity.',
                plain:
                  'Saying "groups vary" is vague and still hides that priority waits got worse.',
              },
              readerImpact: {
                standard: 'Readers cannot tell which group waited longer or by how much.',
                plain: 'Readers still cannot see who waited longer.',
              },
              evidenceSourceIds: ['ndsap_ogd_guidelines'],
            },
          ],
        },
        {
          id: 'l3-aggregation-remediation',
          title: {
            standard: 'Step 3.1b (Branch): Resolve the Aggregation Bias',
            plain: 'Step 3.1b: Show the Hidden Group Split',
          },
          prompt: {
            standard:
              'Senior citizen volunteers challenged the "14% faster" graphic because their queue doubled in wait time. Disaggregate the chart properly.',
            plain:
              'Senior citizens pointed out their wait time actually got worse. Split the chart so each group is visible.',
          },
          hints: [
            {
              id: 'h3-rem-1',
              text: {
                standard: 'Use grouped Before/After bars by counter type so neither group hides the other.',
                plain: 'Show separate bars for General and Priority counters.',
              },
            },
          ],
          options: [
            {
              id: 'l3-remed-disagg',
              label: {
                standard: 'Switch to disaggregated grouped bars for General vs Priority Assisted Counters',
                plain: 'Switch to separate Before/After bars for each counter type',
              },
              interpretabilityPoints: 18,
              honestyPoints: 20,
              points: 38,
              outcomeKind: 'remediated',
              nextNodeId: 'l3-small-subgroup',
              appliedVizPatch: {
                chartType: 'grouped_bar',
                aggregationMode: 'disaggregated_subgroups',
                denominatorMode: 'disaggregated_rate',
                misleadingFlags: [],
                caveats: ['Repaired with disaggregated Before/After subgroup bars.'],
              },
              reasoning: {
                standard:
                  'Disaggregated charts expose diverging subgroup outcomes honestly.',
                plain: 'Splitting the groups shows every counter’s real change.',
              },
              readerImpact: {
                standard: 'Priority counter wait increase is clearly documented.',
                plain: 'The longer wait for priority visitors is now visible.',
              },
              evidenceSourceIds: ['mospi_quality_framework'],
            },
            {
              id: 'l3-remed-keep-pooled',
              label: {
                standard: 'Leave pooled chart unchanged because overall visits improved',
                plain: 'Keep the combined chart because most visits were faster',
              },
              interpretabilityPoints: 4,
              honestyPoints: 0,
              points: 4,
              outcomeKind: 'misleading_visual',
              nextNodeId: 'l3-small-subgroup',
              appliedVizPatch: {
                misleadingFlags: ['aggregation_bias_simpson'],
                caveats: ['Majority-group gain still masks minority-group delay.'],
              },
              reasoning: {
                standard:
                  'Majority weighting cannot justify concealing an adverse accessibility regression.',
                plain: 'Hiding a real delay for priority visitors is misleading.',
              },
              readerImpact: {
                standard: 'Trust in public reporting erodes among affected citizens.',
                plain: 'Affected citizens lose trust in the chart.',
              },
              evidenceSourceIds: ['rti_proactive_disclosure'],
            },
          ],
        },
        {
          id: 'l3-small-subgroup',
          title: {
            standard: 'Step 3.2: Presenting Small-Sample Subgroups (n = 8)',
            plain: 'Step 3.2: Show Tiny Group Counts Honestly (8 Visits)',
          },
          prompt: {
            standard:
              'In the same synthetic audit, a Rural Mobile Camp served only 8 visits, of which 3 waited over 30 minutes (37.5%). How should you present that subgroup alongside the 580-visit urban kiosk?',
            plain:
              'The Rural Mobile Camp only had 8 visits, and 3 took over 30 minutes (37.5%). How should you show this small group next to the 580-visit urban kiosk?',
          },
          hints: [
            {
              id: 'h3-2-1',
              text: {
                standard:
                  'With n = 8, a single visit changes the percentage by 12.5 points. Show the fraction (3/8) and flag low sample size.',
                plain:
                  'When there are only 8 visits, 1 visit changes the percentage a lot! Always show "3 of 8" too.',
              },
            },
          ],
          options: [
            {
              id: 'l3-opt-show-fraction-flag',
              label: {
                standard: 'Display numerator/denominator ("3 of 8 visits, 37.5%") with a "Low Sample Size (n < 30)" volatility warning',
                plain: 'Show "3 of 8 visits (37.5%)" with a clear warning that 8 is a very small sample',
              },
              interpretabilityPoints: 25,
              honestyPoints: 25,
              points: 50,
              outcomeKind: 'honest_story',
              nextNodeId: 'l3-terminal',
              appliedVizPatch: {
                misleadingFlags: [],
                caveats: [
                  'Subgroups disaggregated by counter type.',
                  'Small-n Caveat: Rural Mobile Camp reflects 3/8 synthetic visits (n = 8); single visits shift percentage by 12.5 pts.',
                ],
              },
              reasoning: {
                standard:
                  'Showing raw counts (3/8) alongside percentages and flagging small-sample volatility stops readers from over-interpreting unstable percentages without silencing rural data.',
                plain:
                  'Showing "3 of 8" lets rural visits stay visible while warning readers not to treat 37.5% as a huge pattern.',
              },
              readerImpact: {
                standard:
                  'Readers include rural camp performance transparently while understanding its wide statistical uncertainty.',
                plain:
                  'Readers see rural camp numbers without over-reacting to a tiny sample.',
              },
              evidenceSourceIds: ['mospi_quality_framework', 'ndsap_ogd_guidelines'],
            },
            {
              id: 'l3-opt-pct-only',
              label: {
                standard: 'Plot "37.5% Delayed" as a solid bar without mentioning n = 8',
                plain: 'Show "37.5% Delayed" as a normal bar without saying there were only 8 visits',
              },
              interpretabilityPoints: 10,
              honestyPoints: 5,
              points: 15,
              outcomeKind: 'misleading_visual',
              nextNodeId: 'l3-terminal',
              appliedVizPatch: {
                misleadingFlags: ['unflagged_small_sample'],
                caveats: ['Percentage plotted without small-sample n = 8 disclosure.'],
              },
              reasoning: {
                standard:
                  'Unqualified percentages make n = 8 appear equally reliable as n = 580.',
                plain: 'Hiding n = 8 makes a tiny sample look as solid as 580 visits.',
              },
              readerImpact: {
                standard: 'Readers treat a 1-person swing as a major statistical certainty.',
                plain: 'Readers think the percentage is more certain than it really is.',
              },
              evidenceSourceIds: ['mospi_quality_framework'],
            },
            {
              id: 'l3-opt-omit-silently',
              label: {
                standard: 'Silently delete the Rural Mobile Camp row from the report',
                plain: 'Quietly remove the Rural Mobile Camp row without telling anyone',
              },
              interpretabilityPoints: 5,
              honestyPoints: 0,
              points: 5,
              outcomeKind: 'misleading_visual',
              nextNodeId: 'l3-terminal',
              appliedVizPatch: {
                misleadingFlags: ['silent_subgroup_omission'],
                caveats: ['Rural Mobile Camp data silently excluded.'],
              },
              reasoning: {
                standard:
                  'Silently dropping inconvenient or small rural records biases coverage toward urban centres.',
                plain: 'Quietly deleting rural records hides service gaps.',
              },
              readerImpact: {
                standard: 'Rural camp visitors disappear from public accountability entirely.',
                plain: 'Rural visitors are left out of the report with no explanation.',
              },
              evidenceSourceIds: ['rti_proactive_disclosure'],
            },
          ],
        },
        {
          id: 'l3-terminal',
          isTerminal: true,
          title: {
            standard: 'Level 3 Complete: Disaggregation & Small-Sample Honesty',
            plain: 'Level 3 Done: Spotting Hidden Group Differences',
          },
          summary: {
            standard:
              'You caught Simpson’s Paradox in pooled counter averages and preserved small-n transparency for rural camps.',
            plain:
              'You spotted how combined averages hide group gaps and showed small counts fairly.',
          },
        },
      ],
    },
    {
      id: 'level-4-caveats-windows',
      order: 4,
      skillFocus: ['caveats_and_uncertainty'],
      title: {
        standard: 'Level 4: Time Windows, Dual Axes & Missing-Data Caveats',
        plain: 'Level 4: Full Timelines, Fair Axes & Missing-Data Notes',
        i18nKey: 'dataVizChallenge.level4Title',
      },
      summary: {
        standard:
          'Reject cherry-picked seasonal windows and spurious dual-axis correlations in synthetic PM2.5 air-quality data, and disclose sensor-outage gaps transparently.',
        plain:
          'Avoid picking only flattering months or tricky two-scale charts for air quality, and clearly mark days when sensors were offline.',
        i18nKey: 'dataVizChallenge.level4Summary',
      },
      dataset: {
        datasetId: 'syn-air-quality-2026',
        title: {
          standard: 'Synthetic Municipal PM2.5 (µg/m³) & Helpline Calls (12 Months)',
          plain: 'Practice Data: Monthly Air Quality (PM2.5) & Helpline Calls',
        },
        jurisdiction: 'Fictional City Environment & Helpline Cell',
        effectiveDate: '2026-12-01',
        isSynthetic: true,
        columns: [
          { key: 'month', label: 'Month' },
          { key: 'pm25', label: 'PM2.5 (µg/m³)' },
          { key: 'helplineCalls', label: 'Helpline Calls' },
          { key: 'sensorStatus', label: 'Sensor Status' },
        ],
        rows: [
          { month: 'Jan', pm25: 142, helplineCalls: 410, sensorStatus: 'Online' },
          { month: 'Mar', pm25: 98, helplineCalls: 430, sensorStatus: 'Online' },
          { month: 'May', pm25: 84, helplineCalls: 455, sensorStatus: 'Online' },
          { month: 'Jul', pm25: null, helplineCalls: 470, sensorStatus: 'Offline (3 wks, 18% gap)' },
          { month: 'Aug', pm25: 56, helplineCalls: 490, sensorStatus: 'Online (Monsoon)' },
          { month: 'Oct', pm25: 44, helplineCalls: 510, sensorStatus: 'Online (Monsoon End)' },
          { month: 'Dec', pm25: 158, helplineCalls: 525, sensorStatus: 'Online (Winter)' },
        ],
      },
      initialVizSpec: {
        chartType: 'dual_axis',
        scaleMode: 'dual_axis_unaligned',
        yAxisMin: 0,
        yAxisMax: 180,
        denominatorMode: 'raw_count',
        aggregationMode: 'cherry_picked_window',
        valueField: 'pm25',
        valueUnit: 'µg/m³',
        caveats: ['Draft crops timeline to Aug–Oct and pairs two unrelated axes.'],
        misleadingFlags: ['cherry_picked_window', 'spurious_dual_axis'],
      },
      entryNodeId: 'l4-window-and-axis',
      nodes: [
        {
          id: 'l4-window-and-axis',
          title: {
            standard: 'Step 4.1: Cherry-Picked Windows & Dual-Axis Tricks',
            plain: 'Step 4.1: Full Year vs Hand-Picked Months & Double Axes',
          },
          prompt: {
            standard:
              'A draft slide shows only Aug–Oct (monsoon washout, 56 → 44 µg/m³) while excluding Dec (158 µg/m³), and overlays Helpline Calls on a second stretched Y-axis to imply a clean-air campaign caused call trends. Choose the honest visual.',
            plain:
              'A draft chart only shows rainy months (Aug–Oct) when dust washed away and hides winter smog (Dec), while stacking two unrelated scales together. Pick the honest chart.',
          },
          vizSpec: {
            chartType: 'dual_axis',
            scaleMode: 'dual_axis_unaligned',
            yAxisMin: 0,
            yAxisMax: 180,
            denominatorMode: 'raw_count',
            aggregationMode: 'cherry_picked_window',
            valueField: 'pm25',
            valueUnit: 'µg/m³',
            caveats: ['Aug–Oct window excludes winter spike; dual Y-axis implies causation.'],
            misleadingFlags: ['cherry_picked_window', 'spurious_dual_axis'],
          },
          detectionChecks: [
            {
              id: 'det-l4-cherry',
              label: {
                standard: 'Time window cropped to monsoon months (Aug–Oct), hiding Jan (142) and Dec (158) peaks',
                plain: 'Only rainy months shown, hiding high winter pollution in Jan and Dec',
              },
              isMisleading: true,
              explanation: {
                standard:
                  'Cherry-picking a favourable seasonal slice attributes seasonal rain washout to policy performance.',
                plain:
                  'Picking only good months makes normal weather changes look like permanent improvement.',
              },
            },
            {
              id: 'det-l4-dual-axis',
              label: {
                standard: 'Unaligned dual Y-axes force PM2.5 and Helpline Calls into an artificial crossing pattern',
                plain: 'Two separate number lines stretched to make unrelated lines cross',
              },
              isMisleading: true,
              explanation: {
                standard:
                  'Dual-axis charts let authors stretch or shift either scale until any two unrelated series appear correlated or causal.',
                plain:
                  'Two-scale charts can make unrelated numbers look linked when they are not.',
              },
            },
          ],
          hints: [
            {
              id: 'h4-1',
              text: {
                standard:
                  'Show the full 12-month seasonal baseline on a single clean axis and separate unrelated metrics into distinct panels.',
                plain:
                  'Show all 12 months on one simple scale, and keep unrelated metrics in separate charts.',
              },
            },
          ],
          options: [
            {
              id: 'l4-opt-full-single-axis',
              label: {
                standard: 'Plot the full 12-month PM2.5 series on a single zero-baseline axis with seasonal annotations (and keep Helpline Calls separate)',
                plain: 'Show all 12 months of air quality on one 0-based chart with season notes',
              },
              interpretabilityPoints: 25,
              honestyPoints: 25,
              points: 50,
              outcomeKind: 'honest_story',
              nextNodeId: 'l4-missing-data-caveat',
              appliedVizPatch: {
                chartType: 'line',
                scaleMode: 'zero_baseline',
                yAxisMin: 0,
                yAxisMax: 180,
                aggregationMode: 'full_window',
                misleadingFlags: [],
                caveats: [
                  'Full 12-month seasonal window shown (Jan–Dec) with monsoon & winter context.',
                  'Unrelated helpline call series moved out to prevent spurious dual-axis correlation.',
                ],
              },
              reasoning: {
                standard:
                  'Showing the complete seasonal cycle prevents monsoon cherry-picking, and removing the dual axis stops false causal storytelling.',
                plain:
                  'Showing the full year lets readers see winter spikes too, and one scale avoids false links.',
              },
              readerImpact: {
                standard:
                  'Citizens see seasonal air-quality patterns accurately and prepare for winter spikes.',
                plain:
                  'Readers understand seasonal pollution honestly.',
              },
              evidenceSourceIds: ['mospi_quality_framework', 'ndsap_ogd_guidelines'],
            },
            {
              id: 'l4-opt-cherry-window',
              label: {
                standard: 'Show only Aug–Oct ("Air Quality Cut 21% in 3 Months")',
                plain: 'Show only Aug–Oct to highlight falling pollution',
              },
              interpretabilityPoints: 10,
              honestyPoints: 0,
              points: 10,
              outcomeKind: 'misleading_visual',
              nextNodeId: 'l4-window-remediation',
              appliedVizPatch: {
                chartType: 'line',
                scaleMode: 'zero_baseline',
                aggregationMode: 'cherry_picked_window',
                misleadingFlags: ['cherry_picked_window'],
                caveats: ['Timeline cropped to monsoon months Aug–Oct.'],
              },
              reasoning: {
                standard:
                  'Selecting only favourable monsoon months conceals seasonal winter peaks.',
                plain: 'Showing only rainy months hides winter smog.',
              },
              readerImpact: {
                standard: 'Readers wrongly believe pollution permanently vanished.',
                plain: 'Readers think air pollution ended when it did not.',
              },
              evidenceSourceIds: ['mospi_quality_framework'],
            },
            {
              id: 'l4-opt-dual-axis',
              label: {
                standard: 'Keep the dual-axis overlay of PM2.5 and Helpline Calls across 12 months',
                plain: 'Keep both Helpline Calls and Air Quality stacked on two scales',
              },
              interpretabilityPoints: 6,
              honestyPoints: 0,
              points: 6,
              outcomeKind: 'misleading_visual',
              nextNodeId: 'l4-window-remediation',
              appliedVizPatch: {
                chartType: 'dual_axis',
                scaleMode: 'dual_axis_unaligned',
                aggregationMode: 'full_window',
                misleadingFlags: ['spurious_dual_axis'],
                caveats: ['Dual Y-axis implies causation between unrelated metrics.'],
              },
              reasoning: {
                standard:
                  'Dual axes allow arbitrary visual crossings and invite readers to confuse correlation with causation.',
                plain: 'Two different scales on one chart trick readers into seeing fake cause-and-effect.',
              },
              readerImpact: {
                standard: 'Readers infer helpline calls track or drive air quality.',
                plain: 'Readers falsely link unrelated helpline calls to air quality.',
              },
              evidenceSourceIds: ['mospi_quality_framework', 'social_infographic_thread'],
            },
          ],
        },
        {
          id: 'l4-window-remediation',
          title: {
            standard: 'Step 4.1b (Branch): Restore Full Window & Single Axis',
            plain: 'Step 4.1b: Fix the Timeline & Remove Double Axis',
          },
          prompt: {
            standard:
              'Independent reviewers flagged seasonal cherry-picking / dual-axis distortion. Switch to a full-year single-axis chart.',
            plain:
              'Reviewers flagged the cut-off timeline or double scale. Switch to a full-year single-scale chart.',
          },
          hints: [
            {
              id: 'h4-rem-1',
              text: {
                standard: 'Use a full 12-month single-axis line chart with monsoon and winter notes.',
                plain: 'Show all 12 months on one clean line chart.',
              },
            },
          ],
          options: [
            {
              id: 'l4-remed-full-single',
              label: {
                standard: 'Repair to full 12-month single-axis PM2.5 line chart with seasonal notes',
                plain: 'Fix to a full 12-month air-quality chart on one number line',
              },
              interpretabilityPoints: 18,
              honestyPoints: 20,
              points: 38,
              outcomeKind: 'remediated',
              nextNodeId: 'l4-missing-data-caveat',
              appliedVizPatch: {
                chartType: 'line',
                scaleMode: 'zero_baseline',
                aggregationMode: 'full_window',
                misleadingFlags: [],
                caveats: ['Repaired to full 12-month single-axis chart with seasonal labels.'],
              },
              reasoning: {
                standard: 'Full-cycle baseline restores seasonal context and single-axis honesty.',
                plain: 'Showing the whole year on one scale makes the chart honest.',
              },
              readerImpact: {
                standard: 'Readers now see true winter-to-monsoon swings.',
                plain: 'Readers see both winter spikes and rainy-season drops.',
              },
              evidenceSourceIds: ['ndsap_ogd_guidelines', 'mospi_quality_framework'],
            },
            {
              id: 'l4-remed-keep-broken',
              label: {
                standard: 'Keep the cropped or dual-axis visual without changes',
                plain: 'Keep the chart as-is without fixing it',
              },
              interpretabilityPoints: 4,
              honestyPoints: 0,
              points: 4,
              outcomeKind: 'misleading_visual',
              nextNodeId: 'l4-missing-data-caveat',
              appliedVizPatch: {
                misleadingFlags: ['cherry_picked_window', 'spurious_dual_axis'],
                caveats: ['Season crop or dual axis remains unfixed.'],
              },
              reasoning: {
                standard: 'Leaving cherry-picked windows or spurious dual axes intact deceives readers.',
                plain: 'Keeping the misleading chart leaves readers confused.',
              },
              readerImpact: {
                standard: 'Readers carry away false seasonal or causal conclusions.',
                plain: 'Readers get the wrong message.',
              },
              evidenceSourceIds: ['mospi_quality_framework'],
            },
          ],
        },
        {
          id: 'l4-missing-data-caveat',
          title: {
            standard: 'Step 4.2: Handling Missing Sensor Data (July Outage)',
            plain: 'Step 4.2: Show Missing Sensor Weeks Honestly',
          },
          prompt: {
            standard:
              'Air monitors were offline for 3 weeks in July (18% missing telemetry). How should the July gap appear on the chart and in the caveats?',
            plain:
              'Air sensors were offline for 3 weeks in July (no readings). How should the chart show that missing month?',
          },
          hints: [
            {
              id: 'h4-2-1',
              text: {
                standard:
                  'Never plot missing sensor readings as "0"! Break the line and label the outage window clearly.',
                plain:
                  'Never draw missing data as zero! Leave a clear gap and label it "Sensor Offline".',
              },
            },
          ],
          options: [
            {
              id: 'l4-opt-break-and-label',
              label: {
                standard: 'Break the line at July, mark the shaded "Sensor Offline (18% gap)" zone, and publish source provenance',
                plain: 'Leave a clear break at July labelled "Sensor Offline" and list the data source',
              },
              interpretabilityPoints: 25,
              honestyPoints: 25,
              points: 50,
              outcomeKind: 'honest_story',
              nextNodeId: 'l4-terminal',
              appliedVizPatch: {
                misleadingFlags: [],
                caveats: [
                  'Full 12-month synthetic PM2.5 series on zero-based single axis.',
                  'Missing-Data Caveat: July telemetry offline for 3 weeks (18% gap); line broken rather than interpolated or zero-filled.',
                  'Provenance: Fictional City Environment Cell (2026-12-01), synthetic training data.',
                ],
              },
              reasoning: {
                standard:
                  'Breaking the line prevents readers from mistaking an interpolation or zero-fill for a real air-quality drop.',
                plain:
                  'A clear break shows readers no reading was taken instead of faking a number.',
              },
              readerImpact: {
                standard:
                  'Citizens distinguish genuine clean-air improvements from equipment downtime.',
                plain:
                  'Readers know July was missing data, not clean air.',
              },
              evidenceSourceIds: ['mospi_quality_framework', 'ndsap_ogd_guidelines', 'rti_proactive_disclosure'],
            },
            {
              id: 'l4-opt-interpolate',
              label: {
                standard: 'Connect May straight to August with a solid line and no gap note',
                plain: 'Draw a solid straight line across July without mentioning missing data',
              },
              interpretabilityPoints: 12,
              honestyPoints: 5,
              points: 17,
              outcomeKind: 'misleading_visual',
              nextNodeId: 'l4-terminal',
              appliedVizPatch: {
                misleadingFlags: ['silent_interpolation_gap'],
                caveats: ['Solid line interpolates over 3-week July sensor outage without notice.'],
              },
              reasoning: {
                standard:
                  'Drawing a solid line across missing weeks implies measurements were recorded when none existed.',
                plain: 'A solid line makes it look like sensors worked all July.',
              },
              readerImpact: {
                standard: 'Readers assume continuous monitoring existed during the outage.',
                plain: 'Readers do not know 3 weeks of data were missing.',
              },
              evidenceSourceIds: ['mospi_quality_framework'],
            },
            {
              id: 'l4-opt-zero-fill',
              label: {
                standard: 'Plot July as 0 µg/m³ ("Cleanest Month!")',
                plain: 'Put 0 in July so the line drops to the bottom',
              },
              interpretabilityPoints: 0,
              honestyPoints: 0,
              points: 0,
              outcomeKind: 'misleading_visual',
              nextNodeId: 'l4-terminal',
              appliedVizPatch: {
                misleadingFlags: ['missing_coded_as_zero'],
                caveats: ['Missing July sensor telemetry wrongly plotted as 0 µg/m³.'],
              },
              reasoning: {
                standard:
                  'Coding missing values as zero fabricates an impossible "zero pollution" reading.',
                plain: 'Treating missing readings as 0 makes fake "perfect air" numbers.',
              },
              readerImpact: {
                standard: 'Severe misinterpretation of missing telemetry as spotless air quality.',
                plain: 'Readers completely misread broken sensors as zero pollution.',
              },
              evidenceSourceIds: ['mospi_quality_framework'],
            },
          ],
        },
        {
          id: 'l4-terminal',
          isTerminal: true,
          title: {
            standard: 'Level 4 Complete: Seasonal Windows, Single Axes & Caveats',
            plain: 'Level 4 Done: Full Timelines & Missing-Data Honesty',
          },
          summary: {
            standard:
              'You rejected seasonal cherry-picking and dual-axis traps, and disclosed missing telemetry transparently with provenance.',
            plain:
              'You kept full timelines, used one honest axis, and marked missing sensor weeks clearly.',
          },
        },
      ],
    },
  ],
};
