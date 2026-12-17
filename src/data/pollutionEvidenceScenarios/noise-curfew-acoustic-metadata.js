export const noiseCurfewAcousticMetadata = {
  slug: 'noise-curfew-acoustic-metadata',
  schemaVersion: '1.0.0',
  dataVersion: '2026.04.1',
  domain: 'noise',
  level: 'advanced',
  levelNumber: 3,
  title: 'Silence Zone & Night Curfew Acoustic Evidence Check',
  plainLanguageTitle: 'Check Phone Sound Meter Readings Near a Hospital Zone',
  subtitle:
    'Detect uncalibrated smartphone mic gain bias, 15-second peak cherry-picking, wall-reflection/wind artifacts, missing zone & residual-noise metadata, and unsupported clinical hearing-loss claims.',
  plainLanguageSubtitle:
    'Learn why a phone sound app next to a wall in the wind can misread noise levels and what details are needed near a hospital.',
  jurisdiction:
    'Fictional Ward 21 (Ashok Vihar Hospital Corridor) · Educational Benchmark: Noise Pollution (Regulation & Control) Rules, 2000 (Synthetic Practice)',
  sourceVersion: 'v1.5-synthetic-noise',
  effectiveDate: '2026-03-10',
  fictionalNotice:
    'All locations, decibel readings, banquet halls, and acoustic logs are synthetic practice fixtures. Never enter real citizen names, Aadhaar/PAN, phone numbers, OTPs, or financial details.',
  summary:
    'Volunteers recorded 84 dB(A) outside a fictional hospital boundary using an uncalibrated smartphone app during 15-second generator startup bursts while standing 0.3 m from a brick boundary wall in gusty wind. A draft claim alleges the single burst caused permanent deafness.',
  plainLanguageSummary:
    'Volunteers held a smartphone sound app 0.3 m from a wall in windy weather for 15 seconds while a banquet generator started up, getting 84 dB(A). A draft note claims this single burst caused permanent deafness. Audit the evidence first.',
  problemStatement:
    'Validate microphone calibration offset, integration-time & placement sampling bias, zone/distance/residual-ambient metadata, and strip unsupported clinical conclusions before preparing an observation log.',
  plainLanguageProblemStatement:
    'Check if the phone app was calibrated, whether standing by a wall in wind for 15 seconds skewed the score, what zone details are missing, and remove unproven medical claims.',
  observations: {
    datasetId: 'syn-noise-ward21-2026',
    title: 'Synthetic Acoustic Observation Log (Uncalibrated Phone App vs. Calibrated Type-2 SLM)',
    plainLanguageTitle: 'Phone App vs. Calibrated Sound Meter Log',
    sensorType: 'Uncalibrated Smartphone App (App SYN-dB v2.1, internal MEMS mic, no windscreen)',
    referenceMethod: 'Class/Type-2 Sound Level Meter (IEC 61672-1 synthetic reference with 94 dB acoustic calibrator)',
    samplingWindow: '22:15–22:45 IST (Night window); 15-second peak-hold clips vs. 15-min LAeq standard',
    calibrationLogStatus: 'Uncalibrated — no 94 dB / 114 dB acoustic pistonphone check; +8.5 dB wind/mic gain offset observed',
    requiredMetadataFields: [
      { id: 'slm_calibration_cert', label: 'Acoustic calibrator check (94 dB @ 1 kHz) & weighting (dB(A))', present: false },
      { id: 'zone_classification', label: 'Statutory zone class & 100 m Silence Zone boundary check', present: false },
      { id: 'integration_metric', label: 'Integration metric (LAeq 15-min vs. Lmax 15-sec burst)', present: true },
      { id: 'facade_distance_wind', label: 'Distance from reflective wall (>3.5 m) & windscreen status', present: false },
      { id: 'residual_ambient', label: 'Background residual ambient noise (when source paused)', present: false },
      { id: 'timestamp_ist', label: 'Exact start/end timestamp (day 06:00–22:00 vs. night 22:00–06:00)', present: true },
    ],
    columns: [
      { key: 'slot', label: 'Clip & Placement' },
      { key: 'sensorValue', label: 'Phone App (dB(A))' },
      { key: 'referenceValue', label: 'Calibrated Type-2 LAeq (dB(A))' },
      { key: 'clipSeconds', label: 'Sample Duration (s)' },
      { key: 'samplingContext', label: 'Acoustic Placement Note' },
    ],
    unit: 'dB(A)',
    rows: [
      {
        id: 'noi-r1',
        slot: '22:15 Gate Wall (0.3 m, no windscreen)',
        sensorValue: 84,
        referenceValue: 61,
        clipSeconds: 15,
        sampleDurationMinutes: 0.25,
        standardWindowMinutes: 15,
        samplingContext: '15-sec generator ignition peak + wind gust against brick wall',
      },
      {
        id: 'noi-r2',
        slot: '22:25 Open Courtyard (4 m clear, 15-min LAeq)',
        sensorValue: 69,
        referenceValue: 59,
        clipSeconds: 900,
        sampleDurationMinutes: 15,
        standardWindowMinutes: 15,
        samplingContext: 'Steady generator run; phone mic still reads +10 dB high without calibration',
      },
      {
        id: 'noi-r3',
        slot: '22:40 Residual Ambient (Source off)',
        sensorValue: 57,
        referenceValue: 48,
        clipSeconds: 300,
        sampleDurationMinutes: 5,
        standardWindowMinutes: 15,
        samplingContext: 'Background highway traffic after generator switched off',
      },
    ],
  },
  stages: [
    {
      id: 'calibration_audit',
      order: 1,
      stepType: 'calibration_gap',
      title: 'Stage 1: Spot Uncalibrated Phone Mic & Reflection Error',
      plainLanguageTitle: 'Step 1: Check Why the Phone App Read 23 dB Higher',
      prompt:
        'At 22:15 the phone app read 84 dB(A) while a calibrated Type-2 meter in free-field conditions averaged 61 dB(A). Even in the open courtyard at 22:25, the phone app read 69 vs. 59 dB(A). What calibration gap explains this?',
      plainLanguagePrompt:
        'Why did the phone app read 10 to 23 dB higher than the calibrated sound meter even in the open courtyard?',
      hints: [
        'Smartphone microphones vary widely in sensitivity and lack pre/post 94 dB acoustic calibrator verification and windscreens.',
        'Notice that a +10 dB error represents 10x acoustic energy, making uncalibrated smartphone numbers unreliable as standalone statutory proof.',
      ],
      options: [
        {
          id: 'noi-cal-flag-app',
          label:
            'Flag the smartphone app readings as uncalibrated screening indicators only (no 94 dB calibrator log, unknown A-weighting curve, +10 dB gain bias).',
          plainLanguageLabel:
            'Mark the phone app numbers as rough clues only because the phone mic was never calibrated with a 94 dB reference.',
          isOptimal: true,
          points: 30,
          nextStageId: 'sampling_bias_audit',
          outcomeTitle: 'Smartphone acoustic calibration gap identified',
          explanation:
            'Without an acoustic calibrator check and standardized IEC 61672 Class-1/Class-2 weighting, smartphone apps can drift by 8–15 dB—huge on a logarithmic scale. Labelling them as screening notes preserves citizen awareness without misstating calibrated dB(A).',
          citation:
            'CPCB Protocol for Ambient Level Noise Monitoring & Noise Rules 2000 (Type-1/Type-2 SLM Calibration Standard, Synthetic Ref NOI-CAL-03).',
        },
        {
          id: 'noi-cal-treat-exact',
          label:
            'Submit 84 dB(A) as an exact calibrated measurement because the app had a "dB(A)" label on screen.',
          plainLanguageLabel:
            'Report 84 dB(A) as an exact legal measurement because the app showed "dB(A)".',
          isOptimal: false,
          points: 3,
          nextStageId: 'sampling_bias_audit',
          outcomeTitle: 'Uncalibrated app screen treated as Type-2 meter',
          explanation:
            'App labels do not calibrate hardware microphones. Submitting unverified phone numbers as statutory dB(A) risks immediate dismissal during review.',
          citation: 'Noise Pollution (Regulation & Control) Rules, 2000.',
        },
      ],
    },
    {
      id: 'sampling_bias_audit',
      order: 2,
      stepType: 'sampling_bias',
      title: 'Stage 2: Diagnose Peak Burst, Wall Reflection & Wind Bias',
      plainLanguageTitle: 'Step 2: Spot 15-Second Peak, Wall, and Wind Bias',
      prompt:
        'Why is the 22:15 reading (84 dB(A), 15-second burst, 0.3 m from brick wall, no windscreen) a biased sample compared to standard ambient noise assessment?',
      plainLanguagePrompt:
        'Why did recording for 15 seconds right next to a brick wall in the wind give a distorted result?',
      hints: [
        'Three methodological biases stacked up: facade reflection (+3 to +6 dB near a wall), wind buffeting without a foam windscreen, and a 15-second Lmax burst instead of a 15-minute LAeq.',
      ],
      options: [
        {
          id: 'noi-bias-all-three',
          label:
            'Document all three sampling biases: 15-second peak cherry-picking vs. 15-min LAeq, 0.3 m wall reflection (+3–6 dB), and unshielded wind noise—plus compare against residual ambient.',
          plainLanguageLabel:
            'Note the short 15-second clip, the brick wall bounce, and missing wind cover, and compare with quiet-period background noise.',
          isOptimal: true,
          points: 30,
          nextStageId: 'metadata_checklist',
          outcomeTitle: 'Acoustic placement & integration-window bias diagnosed',
          explanation:
            'Standard protocol requires placing the microphone at least 3.5 m from reflecting walls, fitting a windscreen, integrating LAeq over 15–30 minutes, and logging residual background noise.',
          citation:
            'CPCB Noise Monitoring Protocol (Sec 4: Free-field >3.5 m setback, windscreen, LAeq integration & residual background subtraction).',
        },
        {
          id: 'noi-bias-wall-only',
          label:
            'Mention only the short 15-second duration; standing 0.3 m from a wall in wind has no acoustic effect.',
          plainLanguageLabel:
            'Mention only the 15-second clip and ignore the wall and wind.',
          isOptimal: false,
          points: 10,
          nextStageId: 'metadata_checklist',
          outcomeTitle: 'Facade reflection & wind artifacts missed',
          explanation:
            'Standing 0.3 m from a masonry wall adds reflective doubling (+3 to +6 dB), and wind gusts without a foam shield saturate phone mics.',
          citation: 'CPCB Noise Monitoring Protocol Sec 4.',
        },
      ],
    },
    {
      id: 'metadata_checklist',
      order: 3,
      stepType: 'metadata_check',
      title: 'Stage 3: Verify Acoustic & Zone Metadata',
      plainLanguageTitle: 'Step 3: Check Missing Sound & Zone Details',
      prompt:
        'Select every missing metadata field required to evaluate an observation near a hospital Silence Zone, then confirm your documentation step.',
      plainLanguagePrompt:
        'Tick all the missing details needed before checking noise rules near a hospital.',
      hints: [
        'Inspect the Metadata Completeness panel: calibration cert, statutory zone/100 m boundary distance, wall distance/windscreen, and residual ambient are missing.',
      ],
      metadataChecklist: [
        {
          id: 'slm_calibration_cert',
          label: 'Acoustic calibrator check (94 dB @ 1 kHz) & weighting (dB(A))',
          isMissingInDataset: true,
        },
        {
          id: 'zone_classification',
          label: 'Statutory zone class & 100 m Silence Zone boundary check',
          isMissingInDataset: true,
        },
        {
          id: 'facade_distance_wind',
          label: 'Distance from reflective wall (>3.5 m) & windscreen status',
          isMissingInDataset: true,
        },
        {
          id: 'residual_ambient',
          label: 'Background residual ambient noise (when source paused)',
          isMissingInDataset: true,
        },
      ],
      options: [
        {
          id: 'noi-meta-log',
          label:
            'Attach all missing zone, distance, windscreen, residual-noise, and calibration caveats, and request an official Type-1/Type-2 night-curfew inspection.',
          plainLanguageLabel:
            'List all missing zone, wall-distance, wind, and calibration notes, and ask officials to inspect with a certified sound meter.',
          isOptimal: true,
          points: 20,
          nextStageId: 'responsible_reporting',
          outcomeTitle: 'Complete acoustic metadata checklist logged',
          explanation:
            'Even when the calibrated Type-2 courtyard LAeq (59 dB(A)) exceeds a fictional Silence Zone night limit (40 dB(A)), documenting zone boundaries, residual ambient (48 dB(A)), and device limits makes the referral defensible.',
          citation: 'Noise Rules 2000 Schedule (Silence Zone 100 m perimeter & Night 22:00–06:00).',
        },
        {
          id: 'noi-meta-omit',
          label: 'Skip zone boundary and residual ambient metadata; any sound anywhere uses one rule.',
          plainLanguageLabel: 'Skip the hospital boundary distance and background noise details.',
          isOptimal: false,
          points: 4,
          nextStageId: 'responsible_reporting',
          outcomeTitle: 'Zone & residual-noise metadata omitted',
          explanation:
            'Limits vary sharply across Industrial (70 dB night), Commercial (55 dB), Residential (45 dB), and Silence Zones (40 dB within 100 m of hospitals).',
          citation: 'Noise Rules 2000 Schedule.',
        },
      ],
    },
    {
      id: 'responsible_reporting',
      order: 4,
      stepType: 'responsible_reporting',
      title: 'Stage 4: Prevent Unsupported Clinical Hearing Claims',
      plainLanguageTitle: 'Step 4: Keep Conclusions Honest (No Unproven Medical Claims)',
      prompt:
        'A draft report states: "The 15-second 84 dB(A) clip proves residents now have permanent noise-induced hearing loss." Identify the unsupported claim and select the responsible wording.',
      plainLanguagePrompt:
        'The draft says one 15-second clip proves permanent hearing loss. Mark the unproven claim and choose the honest summary.',
      hints: [
        'Audiological diagnosis requires clinical audiometry and sustained exposure data—never a single uncalibrated 15-second phone clip.',
      ],
      healthClaimsGuard: [
        {
          id: 'nhc-1',
          text: 'Nighttime Type-2 courtyard LAeq measured 59 dB(A) vs. 48 dB(A) residual ambient, while the uncalibrated phone read higher.',
          isUnsupportedHealthClaim: false,
        },
        {
          id: 'nhc-2',
          text: 'A single 15-second 84 dB(A) phone clip proves residents suffered permanent hearing loss.',
          isUnsupportedHealthClaim: true,
        },
        {
          id: 'nhc-3',
          text: 'Request calibrated night monitoring and acoustic-enclosure verification within the 100 m hospital perimeter.',
          isUnsupportedHealthClaim: false,
        },
      ],
      options: [
        {
          id: 'noi-rep-clean',
          label:
            'Remove the permanent hearing-loss claim, attach full calibration/placement caveats, and request calibrated night inspection.',
          plainLanguageLabel:
            'Delete the hearing-loss claim, keep the honest meter and placement notes, and ask for an official night check.',
          isOptimal: true,
          points: 20,
          nextStageId: 'debrief',
          outcomeTitle: 'Responsible acoustic observation summary completed',
          explanation:
            'You separated uncalibrated phone artifacts from genuine courtyard observations, documented all statutory zone metadata, and avoided unsupported medical conclusions.',
          citation: 'Civic Help Setu Citizen Science Evidence Policy (Sec 4.1) & Noise Rules 2000.',
        },
        {
          id: 'noi-rep-keep-medical',
          label: 'Include the permanent hearing-loss diagnosis to make the complaint sound stronger.',
          plainLanguageLabel: 'Keep the permanent hearing-loss claim to sound stronger.',
          isOptimal: false,
          points: 0,
          nextStageId: 'debrief',
          outcomeTitle: 'Unsupported audiological claim included',
          explanation:
            'Unsubstantiated clinical diagnoses undermine credible noise-curfew evidence.',
          citation: 'Civic Help Setu Citizen Science Evidence Policy (Sec 4.1).',
        },
      ],
    },
  ],
  debrief: {
    summary:
      'You audited a synthetic night-noise case near a fictional hospital corridor. Although the courtyard Type-2 LAeq (59 dB(A)) exceeded the 40 dB(A) Silence Zone benchmark against a 48 dB(A) residual baseline, the viral 84 dB(A) smartphone reading was inflated by missing calibration, wall reflection, wind buffeting, and 15-second peak clipping. Validating all three layers—calibration, sampling bias, and metadata—plus excluding unsupported hearing-loss claims produces trustworthy evidence.',
    plainLanguageSummary:
      'You caught why the phone read 84 dB(A) by a wall in the wind, listed missing hospital-zone details, and removed unproven hearing-loss claims.',
    keyGapsFound: [
      'Calibration gap: Smartphone app had no 94 dB calibrator verification and drifted +10 dB high even in open air.',
      'Sampling bias: 15-second ignition burst measured 0.3 m from a brick wall without a windscreen instead of free-field 15-min LAeq.',
      'Metadata gaps: Missing 100 m Silence Zone verification, wall setback, windscreen flag, and residual ambient baseline.',
      'Health claim guardrail: Rejected unsupported diagnosis of permanent hearing loss from a 15-second phone clip.',
    ],
    plainLanguageKeyGapsFound: [
      'The phone app was never calibrated and read too high even in open air.',
      'Standing close to a wall in wind for 15 seconds inflated the reading.',
      'Hospital distance, wall distance, wind cover, and background noise were missing.',
      'One short sound clip cannot diagnose permanent hearing loss.',
    ],
    responsibleReportChecklist: [
      'Label smartphone apps as uncalibrated screening notes; rely on calibrated Class-1/Class-2 LAeq for compliance.',
      'Measure >=3.5 m from walls with a windscreen over a 15–30 minute LAeq window.',
      'Record zone class, distance to hospital/school Silence Zone boundary, and residual ambient noise.',
      'Avoid diagnosing hearing loss or medical conditions in observation logs.',
    ],
    safeTakeaways: [
      'This training score evaluates evidence-hygiene practice only—never a legal enforcement notice or clinical assessment.',
      'Even when a genuine nuisance exists, documenting calibration and placement limits protects citizen credibility.',
    ],
    plainLanguageSafeTakeaways: [
      'This score is only for practice—it is not a legal fine or medical check.',
      'Honest notes about meter limits make community reports stronger.',
    ],
  },
  officialReferences: [
    {
      id: 'ref-noise-rules-2000',
      title: 'Noise Pollution (Regulation and Control) Rules, 2000 — Ambient Schedule & Silence Zones',
      sourceVersion: 'S.O. 123(E) (Educational Reference)',
      jurisdiction: 'India (MoEFCC / CPCB — Educational Reference)',
      effectiveDate: '2000-02-14',
      checkedOn: '2026-03-05',
      verificationStatus: 'verified',
      url: 'https://cpcb.nic.in/noise-pollution-rules/',
      note: 'Establishes day (06:00–22:00) and night (22:00–06:00) limits including Silence Zone (50/40 dB(A) within 100 m of hospitals, schools, and courts).',
      plainLanguageNote: 'Official rules setting quieter night limits and 100 m Silence Zones around hospitals and schools.',
    },
    {
      id: 'ref-syn-phone-app-blog',
      title: 'Archived Volunteer Note: Smartphone dB App Guide (v1.0)',
      sourceVersion: 'v1.0-archived',
      jurisdiction: 'Fictional Ward 21 Community Lab',
      effectiveDate: '2021-08-20',
      checkedOn: '2022-09-01',
      verificationStatus: 'stale',
      url: 'https://example.invalid/ward21-phone-db-2021',
      note: 'Stale reference (>3 years since review). Predates windscreen and free-field setback guidance.',
      plainLanguageNote: 'Old guide (not updated recently) that missed wind and wall rules.',
    },
    {
      id: 'ref-noise-unverified-clinic',
      title: 'Unverified Social Post: "15-Second Generator Spike Caused Permanent Hearing Loss"',
      sourceVersion: 'Unverified Citizen Post',
      jurisdiction: 'Fictional Ward 21 Forum',
      effectiveDate: '2026-03-09',
      checkedOn: '2026-03-09',
      verificationStatus: 'unverified',
      url: 'https://example.invalid/unverified-ward21-hearing',
      note: 'Visibly flagged UNVERIFIED: No audiological evaluation or sustained exposure measurement supports this claim.',
      plainLanguageNote: 'Unverified post — no medical test backs up the hearing-loss claim.',
    },
  ],
};

export default noiseCurfewAcousticMetadata;
