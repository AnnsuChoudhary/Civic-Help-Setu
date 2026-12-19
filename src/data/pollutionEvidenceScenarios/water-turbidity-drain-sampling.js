export const waterTurbidityDrainSampling = {
  slug: 'water-turbidity-drain-sampling',
  schemaVersion: '1.0.0',
  dataVersion: '2026.04.1',
  domain: 'water',
  level: 'intermediate',
  levelNumber: 2,
  title: 'Storm-Drain Canal & Standpost Turbidity Audit',
  plainLanguageTitle: 'Check Canal and Tap Water Tests Before Reporting',
  subtitle:
    'Spot expired pH buffer calibration, post-rainstorm grab-sample bias, missing upstream control and blank metadata, and unproven disease claims in a synthetic water log.',
  plainLanguageSubtitle:
    'Learn how heavy rain, old test strips, and missing comparison samples can distort water readings.',
  jurisdiction:
    'Fictional Ward 9 (Kaveri-Nagar Peri-Urban Block) · Educational Benchmark: BIS IS 10500:2012 & CPCB Water Sampling Protocol (Synthetic Practice)',
  sourceVersion: 'v1.4-synthetic-water',
  effectiveDate: '2026-02-01',
  fictionalNotice:
    'All canal names, standposts, kit IDs, and turbidity/pH numbers are fictional practice records. Never submit real personal IDs, passwords, OTPs, or financial information.',
  summary:
    'After a 45 mm cloudburst, volunteers tested a roadside canal outflow and one nearby public standpost using a shared pocket pH/TDS pen and visual turbidity tube. A draft grievance claims piped municipal water causes kidney failure.',
  plainLanguageSummary:
    'Right after heavy rain, volunteers tested muddy runoff in a canal and a nearby public tap with a pocket pen. Someone drafted a complaint claiming the tap water causes kidney disease. Inspect the test log carefully.',
  problemStatement:
    'Before logging an observation bundle with the fictional Municipal Water Quality Desk, audit probe calibration validity, storm-event sampling bias, chain-of-custody metadata, and remove unsupported health assertions.',
  plainLanguageProblemStatement:
    'Check if the pocket pen was calibrated properly, whether storm runoff skewed the result, what sample details are missing, and remove unproven medical claims.',
  observations: {
    datasetId: 'syn-water-ward9-2026',
    title: 'Synthetic Water Observation Log (Canal Outflow vs. Public Standpost)',
    plainLanguageTitle: 'Canal Runoff vs. Public Tap Water Test Log',
    sensorType: 'Pocket pH/EC Pen (Model SYN-WTR-7) + Visual Secchi/Turbidity Tube',
    referenceMethod: 'IS 10500:2012 Accredited Lab Nephelometer & Calibrated Bench pH Meter (Baseline Ref)',
    samplingWindow: '14:15–14:40 IST (20 minutes after 45 mm monsoon downpour); single grab samples',
    calibrationLogStatus: 'Expired — pH 7.0 buffer expired 8 months ago; no 2-point (pH 4.0/7.0) or temperature check logged',
    requiredMetadataFields: [
      { id: 'sample_point_gps', label: 'Exact asset type (canal drain vs. treated standpost) & coordinates', present: true },
      { id: 'calibration_buffer_lot', label: 'Buffer expiry & 2-point calibration timestamp', present: false },
      { id: 'upstream_control', label: 'Upstream / dry-weather baseline comparison sample', present: false },
      { id: 'field_blank_duplicate', label: 'Field blank & duplicate sample check', present: false },
      { id: 'flush_duration', label: 'Tap flush duration before standpost collection (2–3 min)', present: false },
      { id: 'weather_context', label: 'Rainfall & runoff context at collection time', present: true },
    ],
    columns: [
      { key: 'slot', label: 'Sample Point & Type' },
      { key: 'sensorValue', label: 'Field Turbidity (NTU)' },
      { key: 'referenceValue', label: 'Dry-Weather Baseline (NTU)' },
      { key: 'phReported', label: 'Field Pen pH (Uncalibrated)' },
      { key: 'samplingContext', label: 'Collection Condition' },
    ],
    unit: 'NTU',
    rows: [
      {
        id: 'wat-r1',
        slot: 'Canal Outfall S-1 (Surface grab)',
        sensorValue: 48,
        referenceValue: 6.2,
        phReported: 5.4,
        sampleDurationMinutes: 10,
        standardWindowMinutes: 180,
        samplingContext: 'Collected 20 min after 45 mm rain; storm silt churning',
      },
      {
        id: 'wat-r2',
        slot: 'Standpost SP-11 (First-draw cup)',
        sensorValue: 9.5,
        referenceValue: 1.8,
        phReported: 6.1,
        sampleDurationMinutes: 5,
        standardWindowMinutes: 180,
        samplingContext: 'First 200 mL drawn without flushing nozzle; muddy splashback',
      },
      {
        id: 'wat-r3',
        slot: 'Standpost SP-11 (After 3-min flush)',
        sensorValue: 2.1,
        referenceValue: 1.8,
        phReported: 6.8,
        sampleDurationMinutes: 15,
        standardWindowMinutes: 180,
        samplingContext: 'Collected in rinsed bottle after 3-min flush (optional check)',
      },
    ],
  },
  stages: [
    {
      id: 'calibration_audit',
      order: 1,
      stepType: 'calibration_gap',
      title: 'Stage 1: Audit Probe Calibration & Buffer Validity',
      plainLanguageTitle: 'Step 1: Check the Water Pen and Buffer Dates',
      prompt:
        'The pocket pH pen read pH 5.4 at the canal and 6.1 at first-draw, but its pH 7.0 buffer expired 8 months ago and no pH 4.0 slope point or temperature compensation was recorded. What is the correct assessment?',
      plainLanguagePrompt:
        'The pocket water pen used an 8-month-old expired buffer and skipped the second calibration check. How should you treat its pH numbers?',
      hints: [
        'Expired buffer solutions absorb CO2 and drift, while skipping a 2-point calibration prevents accurate slope measurement below pH 7.',
      ],
      options: [
        {
          id: 'wat-cal-flag-expired',
          label:
            'Mark the pocket pH readings as unverified due to expired buffer, missing 2-point slope calibration, and missing temperature compensation.',
          plainLanguageLabel:
            'Flag the pH numbers as unverified because the calibration liquid was expired and the second check was skipped.',
          isOptimal: true,
          points: 30,
          nextStageId: 'sampling_bias_audit',
          outcomeTitle: 'Probe calibration invalidity flagged',
          explanation:
            'Single-point calibration with an expired buffer cannot verify electrode slope or temperature drift. Flagging pH as unverified prevents erroneous acidity claims while preserving the turbidity observations for follow-up.',
          citation: 'IS 3025 (Part 11) pH Determination & CPCB Water Quality Sampling Guide (Synthetic Ref WTR-CAL-02).',
        },
        {
          id: 'wat-cal-retest-fresh',
          label:
            'Note the expired buffer and request a fresh 2-point calibration check, but temporarily rely on the turbidity tube alone.',
          plainLanguageLabel:
            'Flag the expired buffer for a fresh check and focus on the turbidity tube readings first.',
          isOptimal: false,
          points: 20,
          nextStageId: 'sampling_bias_audit',
          outcomeTitle: 'Good caution on pH, though turbidity method limits also apply',
          explanation:
            'Isolating the expired pH probe is sound; remember to also verify whether the visual turbidity tube had a clean zero-water blank check.',
          citation: 'IS 3025 (Part 10) Turbidity & (Part 11) pH QA/QC.',
        },
        {
          id: 'wat-cal-trust-ph',
          label: 'Treat pH 5.4 as proof of illegal acid dumping because the screen stabilized.',
          plainLanguageLabel: 'Report pH 5.4 as proof of acid dumping because the number stopped moving.',
          isOptimal: false,
          points: 3,
          nextStageId: 'sampling_bias_audit',
          outcomeTitle: 'Misread stabilized drift as verified acidity',
          explanation:
            'An uncalibrated probe with an expired buffer can stabilize at an offset value, leading to false chemical-dumping accusations.',
          citation: 'IS 3025 (Part 11) Electrode Calibration Requirement.',
        },
      ],
    },
    {
      id: 'sampling_bias_audit',
      order: 2,
      stepType: 'sampling_bias',
      title: 'Stage 2: Identify Storm-Event & First-Draw Sampling Bias',
      plainLanguageTitle: 'Step 2: Spot Rain Runoff and Unflushed Tap Bias',
      prompt:
        'Look at the three rows: Canal Outfall S-1 (48 NTU) right after a 45 mm cloudburst, Standpost SP-11 first-draw (9.5 NTU), and Standpost SP-11 after a 3-minute flush (2.1 NTU). What sampling bias must be highlighted?',
      plainLanguagePrompt:
        'Canal water was muddy right after heavy rain, and the public tap was dusty on the first cup (9.5 NTU) but clear after 3 minutes of running water (2.1 NTU). What skewed the first reading?',
      hints: [
        'Compare SP-11 first-draw (9.5 NTU) vs. flushed (2.1 NTU), and remember canal stormwater differs from treated drinking-water supply.',
      ],
      options: [
        {
          id: 'wat-bias-storm-flush',
          label:
            'Separate storm-drain runoff (48 NTU) from piped supply, note the unflushed-nozzle first-draw bias (9.5 vs 2.1 NTU), and require upstream + dry-weather paired controls.',
          plainLanguageLabel:
            'Keep dirty rain-drain water separate from drinking tap water, note that flushing the tap cleared the sediment, and add dry-weather comparison samples.',
          isOptimal: true,
          points: 30,
          nextStageId: 'metadata_checklist',
          outcomeTitle: 'Confounding storm & first-draw biases isolated',
          explanation:
            'Mixing stormwater canal turbidity with treated standpost data, or sampling an unflushed tap nozzle right after splashback, creates false contamination alarms. Paired dry-weather and upstream controls clarify whether an issue is persistent.',
          citation:
            'CPCB Guidelines for Water Quality Monitoring (Grab Sampling, Tap Flushing & Upstream/Downstream Control Design).',
        },
        {
          id: 'wat-bias-keep-first-draw',
          label: 'Use only the 9.5 NTU first-draw cup and discard the 3-minute flushed reading.',
          plainLanguageLabel: 'Only report the first dusty cup (9.5 NTU) and throw away the flushed test (2.1 NTU).',
          isOptimal: false,
          points: 6,
          nextStageId: 'metadata_checklist',
          outcomeTitle: 'Selective cherry-picking introduces bias',
          explanation:
            'Discarding the flushed sample hides the difference between local nozzle sediment and the distribution line itself. Both readings belong in the log with context.',
          citation: 'IS 10500:2012 / CPHEEO Distribution Sampling Practice.',
        },
      ],
    },
    {
      id: 'metadata_checklist',
      order: 3,
      stepType: 'metadata_check',
      title: 'Stage 3: Complete Water Evidence Metadata',
      plainLanguageTitle: 'Step 3: Check Missing Water Sample Details',
      prompt:
        'Check every missing metadata item in the Synthetic Water Log that an accredited lab or municipal water engineer needs before acting on this observation.',
      plainLanguagePrompt:
        'Select all the sample details that are missing from this water test log.',
      hints: [
        'Check the Metadata Completeness list: calibration buffer lot, upstream/dry-weather control, field blank/duplicate, and flush duration are all missing.',
      ],
      metadataChecklist: [
        {
          id: 'calibration_buffer_lot',
          label: 'Buffer expiry & 2-point calibration timestamp',
          isMissingInDataset: true,
        },
        {
          id: 'upstream_control',
          label: 'Upstream / dry-weather baseline comparison sample',
          isMissingInDataset: true,
        },
        {
          id: 'field_blank_duplicate',
          label: 'Field blank & duplicate sample check',
          isMissingInDataset: true,
        },
        {
          id: 'flush_duration',
          label: 'Tap flush duration before standpost collection (2–3 min)',
          isMissingInDataset: true,
        },
      ],
      options: [
        {
          id: 'wat-meta-complete',
          label:
            'Document all four missing controls/metadata fields and request an accredited IS 10500 lab grab sample with chain-of-custody.',
          plainLanguageLabel:
            'Record all 4 missing details and ask for a certified lab sample with proper bottle labels.',
          isOptimal: true,
          points: 20,
          nextStageId: 'responsible_reporting',
          outcomeTitle: 'Chain-of-custody & QA metadata gaps logged',
          explanation:
            'Without field blanks, duplicates, flush time, and buffer lot records, field-pen observations serve only as preliminary screening signals—never laboratory proof.',
          citation: 'CPCB Water Quality Chain-of-Custody & Field QA Standard (Synthetic Ref WTR-META-02).',
        },
        {
          id: 'wat-meta-skip',
          label: 'Omit blank and control details because visual muddiness is obvious.',
          plainLanguageLabel: 'Skip those details since the rain canal looked muddy.',
          isOptimal: false,
          points: 5,
          nextStageId: 'responsible_reporting',
          outcomeTitle: 'Missing QA controls block verification',
          explanation:
            'Visual turbidity in a stormwater drain does not document distribution-line contamination without proper sample metadata.',
          citation: 'Synthetic Ref WTR-META-02.',
        },
      ],
    },
    {
      id: 'responsible_reporting',
      order: 4,
      stepType: 'responsible_reporting',
      title: 'Stage 4: Reject Unsupported Health Conclusions',
      plainLanguageTitle: 'Step 4: Remove Unproven Medical Claims',
      prompt:
        'A draft petition states: "The 9.5 NTU first-draw turbidity proves municipal tap water is causing chronic kidney disease across Ward 9." Select the unsupported health claim(s) and choose the responsible wording.',
      plainLanguagePrompt:
        'The draft says the cloudy first cup proves tap water causes kidney disease. Spot the unproven claim and pick the honest summary.',
      hints: [
        'Turbidity (NTU) measures suspended particles/cloudiness, not heavy metals or medical organ pathology.',
      ],
      healthClaimsGuard: [
        {
          id: 'whc-1',
          text: 'First-draw standpost turbidity measured 9.5 NTU before flushing and 2.1 NTU after a 3-minute flush.',
          isUnsupportedHealthClaim: false,
        },
        {
          id: 'whc-2',
          text: 'A single 9.5 NTU turbidity reading proves municipal tap water causes chronic kidney disease.',
          isUnsupportedHealthClaim: true,
        },
        {
          id: 'whc-3',
          text: 'Request dry-weather IS 10500 laboratory testing at Standpost SP-11 and inspect canal drain siltation.',
          isUnsupportedHealthClaim: false,
        },
      ],
      options: [
        {
          id: 'wat-rep-safe',
          label:
            'Remove the kidney-disease claim, report both first-draw (9.5 NTU) and flushed (2.1 NTU) screening values with storm context, and request lab verification.',
          plainLanguageLabel:
            'Delete the kidney-disease claim, share both tap readings with rain notes, and ask for a certified lab test.',
          isOptimal: true,
          points: 20,
          nextStageId: 'debrief',
          outcomeTitle: 'Evidence-bounded water observation ready',
          explanation:
            'Reporting both pre-flush and post-flush readings alongside storm context and flagging uncalibrated pH gives engineers actionable screening facts without making medical diagnoses.',
          citation: 'Civic Help Setu Citizen Science Evidence Policy (Sec 4.1) & IS 10500:2012 Scope.',
        },
        {
          id: 'wat-rep-unsafe',
          label: 'Publish the kidney-disease accusation alongside the raw canal number.',
          plainLanguageLabel: 'Keep the kidney-disease claim in the public complaint.',
          isOptimal: false,
          points: 0,
          nextStageId: 'debrief',
          outcomeTitle: 'Unsupported medical claim retained',
          explanation:
            'Turbidity alone cannot diagnose renal disease or identify dissolved toxins; publishing unverified medical claims risks misinformation.',
          citation: 'Civic Help Setu Citizen Science Evidence Policy (Sec 4.1).',
        },
      ],
    },
  ],
  debrief: {
    summary:
      'You reviewed synthetic water screening logs taken after a 45 mm cloudburst. By flagging expired pH calibration buffers, separating storm-drain turbidity (48 NTU) from a flushed standpost (2.1 NTU), logging missing blanks/controls, and removing unsupported kidney-disease claims, you produced a responsible screening note.',
    plainLanguageSummary:
      'You spotted expired calibration liquid, kept muddy rainwater separate from flushed tap water, listed missing sample controls, and removed unproven medical claims.',
    keyGapsFound: [
      'Calibration gap: pH 7.0 buffer expired 8 months ago; no 2-point slope or temperature check.',
      'Sampling bias: Post-cloudburst canal grab sample conflated with drinking water, and unflushed first-draw (9.5 NTU) cited without flushed comparison (2.1 NTU).',
      'Metadata gaps: Missing buffer expiry lot, upstream/dry-weather control, field blank/duplicate, and flush duration.',
      'Health claim guardrail: Rejected unsupported causal claim linking turbidity to chronic kidney disease.',
    ],
    plainLanguageKeyGapsFound: [
      'The pH pen used expired liquid and skipped its second check.',
      'Muddy storm drain water and an unflushed tap nozzle skewed the first numbers.',
      'Comparison samples, blank checks, and tap flush timing were missing.',
      'Cloudy water readings cannot prove kidney disease.',
    ],
    responsibleReportChecklist: [
      'Keep storm-drain runoff observations separate from treated drinking-water standpost logs.',
      'Record tap flush duration and report both first-draw and flushed readings.',
      'Attach buffer expiry dates, field blanks, and dry-weather comparison notes.',
      'Never infer clinical disease causation from field turbidity or uncalibrated pH pens.',
    ],
    safeTakeaways: [
      'Scores reflect practice reasoning only and do not constitute an IS 10500 compliance certification or medical risk assessment.',
      'Always collect paired dry-weather and flushed comparisons before escalating water quality concerns.',
    ],
    plainLanguageSafeTakeaways: [
      'This score is only for practice—it is not an official lab pass/fail or health ruling.',
      'Run the tap for a few minutes and test again in dry weather before comparing results.',
    ],
  },
  officialReferences: [
    {
      id: 'ref-bis-is10500',
      title: 'BIS IS 10500:2012 Drinking Water Specification (Turbidity & pH Acceptable Limits)',
      sourceVersion: 'IS 10500:2012 (Reaffirmed Benchmark)',
      jurisdiction: 'India (Bureau of Indian Standards — Educational Reference)',
      effectiveDate: '2012-05-01',
      checkedOn: '2026-02-15',
      verificationStatus: 'verified',
      url: 'https://cpcb.nic.in/wqm/BIS_Drinking_Water_Standards.pdf',
      note: 'Defines acceptable drinking-water turbidity (1 NTU acceptable, 5 NTU permissible in absence of alternate source) and pH 6.5–8.5 via accredited laboratory testing.',
      plainLanguageNote: 'Official drinking-water benchmarks checked by certified labs (1–5 NTU cloudiness, pH 6.5–8.5).',
    },
    {
      id: 'ref-syn-water-kit-old',
      title: 'Ward 9 Volunteer Pocket-Kit Quick Card (2022 Edition)',
      sourceVersion: 'v0.9-draft',
      jurisdiction: 'Fictional Ward 9 Water Committee',
      effectiveDate: '2022-04-01',
      checkedOn: '2023-05-10',
      verificationStatus: 'stale',
      url: 'https://example.invalid/ward9-pocket-kit-2022',
      note: 'Stale guide (>2 years since review). Omits mandatory tap-flush timing and field-blank rules.',
      plainLanguageNote: 'Old pocket guide (outdated) that missed tap-flushing rules.',
    },
    {
      id: 'ref-water-rumour-unverified',
      title: 'Unverified Forwarded Voice Transcript: "Ward 9 Tap Water Linked to Kidney Cases"',
      sourceVersion: 'Unverified Community Forward',
      jurisdiction: 'Fictional Ward 9 Messaging Group',
      effectiveDate: '2026-02-01',
      checkedOn: '2026-02-01',
      verificationStatus: 'unverified',
      url: 'https://example.invalid/unverified-ward9-forward',
      note: 'Visibly flagged UNVERIFIED: No hospital registry, lab heavy-metal assay, or causal link exists.',
      plainLanguageNote: 'Unverified rumour — not supported by lab tests or medical records.',
    },
  ],
};

export default waterTurbidityDrainSampling;
