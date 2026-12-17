export const airPm25RoadsideCalibration = {
  slug: 'air-pm25-roadside-calibration',
  schemaVersion: '1.0.0',
  dataVersion: '2026.04.1',
  domain: 'air',
  level: 'foundational',
  levelNumber: 1,
  title: 'Roadside PM2.5 Sensor vs. Reference Station Audit',
  plainLanguageTitle: 'Check Roadside Dust Sensor Readings Before Reporting',
  subtitle:
    'Identify optical sensor humidity drift, rush-hour kerbside sampling bias, missing siting metadata, and unsupported respiratory claims in a synthetic air log.',
  plainLanguageSubtitle:
    'Learn why a cheap handheld air sensor can spike in morning fog and what details you must check before sending a report.',
  jurisdiction:
    'Fictional Ward 14 (Suryapur Nagar Nigam) · Educational Benchmark: CPCB NAAQS 2009 & CAAQMS Guidelines (Synthetic Practice)',
  sourceVersion: 'v1.2-synthetic-air',
  effectiveDate: '2026-01-15',
  fictionalNotice:
    'All stations, ward names, sensor IDs, and particulate readings are 100% fictional training records. Do not enter real names, ID numbers, phone numbers, OTPs, or financial details.',
  summary:
    'Community volunteers placed a low-cost optical PM2.5 sensor 1.2 metres from a busy bus layby during early-morning winter mist. Raw readings hit 245 ug/m3, triggering a viral post claiming an acute asthma outbreak.',
  plainLanguageSummary:
    'Volunteers put a small air meter next to a smoky bus stop on a foggy morning. The meter showed a very high number, and someone posted online that the air was causing an asthma outbreak. Check the sensor data first.',
  problemStatement:
    'Before submitting an environmental evidence note to the fictional Ward Environment Desk, validate calibration records, sampling bias, required siting metadata, and ensure no unsupported health conclusions are included.',
  plainLanguageProblemStatement:
    'Check if the meter was calibrated, if the time and place skewed the reading, what basic details are missing, and remove any unproven health claims.',
  observations: {
    datasetId: 'syn-air-ward14-2026',
    title: 'Synthetic PM2.5 Comparison Log (Ward 14 Bus Layby vs. Reference BAM)',
    plainLanguageTitle: 'Hand-held Air Meter vs. Official Station Log',
    sensorType: 'Low-cost Optical Particle Counter (Model SYN-OPC-2)',
    referenceMethod: 'Beta Attenuation Monitor (Synthetic Reference Station REF-04, 1.8 km upwind)',
    samplingWindow: '06:30–08:30 IST (Morning rush hour + winter mist), 15-minute slots',
    calibrationLogStatus: 'Unverified — last zero-air and co-location check missing (overdue by 110 days)',
    requiredMetadataFields: [
      { id: 'device_id', label: 'Sensor hardware & firmware ID', present: true },
      { id: 'co_location_date', label: 'Last reference co-location calibration date', present: false },
      { id: 'relative_humidity', label: 'Ambient relative humidity (%) & RH correction flag', present: true },
      { id: 'inlet_height_distance', label: 'Inlet height & distance from kerbside exhaust', present: false },
      { id: 'wind_direction', label: 'Wind direction & speed at sampling slot', present: false },
      { id: 'averaging_period', label: 'Averaging interval (15-min vs. 24-hr NAAQS)', present: true },
    ],
    columns: [
      { key: 'slot', label: 'Time Slot (IST)' },
      { key: 'sensorValue', label: 'OPC Sensor PM2.5 (ug/m3)' },
      { key: 'referenceValue', label: 'Ref Station PM2.5 (ug/m3)' },
      { key: 'humidityPct', label: 'Relative Humidity (%)' },
      { key: 'samplingContext', label: 'Site & Sampling Note' },
    ],
    unit: 'ug/m3',
    rows: [
      {
        id: 'air-r1',
        slot: '06:30–06:45',
        sensorValue: 245,
        referenceValue: 88,
        humidityPct: 91,
        sampleDurationMinutes: 15,
        standardWindowMinutes: 1440,
        samplingContext: 'Dense fog (91% RH); 1.2 m from idling bus tailpipe',
      },
      {
        id: 'air-r2',
        slot: '07:00–07:15',
        sensorValue: 218,
        referenceValue: 92,
        humidityPct: 88,
        sampleDurationMinutes: 15,
        standardWindowMinutes: 1440,
        samplingContext: 'High moisture mist; peak school-bus queue downwind',
      },
      {
        id: 'air-r3',
        slot: '07:30–07:45',
        sensorValue: 162,
        referenceValue: 84,
        humidityPct: 79,
        sampleDurationMinutes: 15,
        standardWindowMinutes: 1440,
        samplingContext: 'Mist clearing; steady traffic flow',
      },
      {
        id: 'air-r4',
        slot: '08:00–08:15',
        sensorValue: 112,
        referenceValue: 78,
        humidityPct: 68,
        sampleDurationMinutes: 15,
        standardWindowMinutes: 1440,
        samplingContext: 'Sunlight warming air; RH dropped below 70%',
      },
    ],
  },
  stages: [
    {
      id: 'calibration_audit',
      order: 1,
      stepType: 'calibration_gap',
      title: 'Stage 1: Identify the Calibration Gap',
      plainLanguageTitle: 'Step 1: Check If the Air Meter Was Calibrated',
      prompt:
        'Look at the OPC Sensor vs. Reference Station readings between 06:30 and 08:15. Why does the low-cost sensor read 245 ug/m3 while the reference station reads 88 ug/m3 at 91% relative humidity?',
      plainLanguagePrompt:
        'Why did the handheld meter show 245 while the official station showed 88 when morning fog was at 91% humidity?',
      hints: [
        'Compare the gap between sensorValue and referenceValue as Relative Humidity drops from 91% to 68%.',
        'Optical particle counters scatter light off water droplets (hygroscopic growth) unless humidity-corrected and co-located against a reference monitor.',
      ],
      options: [
        {
          id: 'cal-opt-rh-drift',
          label:
            'Flag missing co-location calibration and hygroscopic water-droplet interference above 75% RH before trusting the 245 ug/m3 peak.',
          plainLanguageLabel:
            'Note that fog droplets inflate optical sensor readings and the meter lacks a recent calibration check.',
          isOptimal: true,
          points: 30,
          nextStageId: 'sampling_bias_audit',
          outcomeTitle: 'Calibration gap & RH artifact identified',
          explanation:
            'Low-cost optical counters without heated inlets or RH regression curves over-report PM2.5 during >75% humidity fog. Notice the sensor error narrows sharply once RH falls to 68%.',
          citation:
            'CPCB Guidelines for Ambient Air Quality Monitoring (NAAQS 2009 / Low-Cost Sensor Co-location Practice Note, Synthetic Ref AIR-CAL-01).',
        },
        {
          id: 'cal-opt-verify-only-zero',
          label:
            'Run a quick indoor zero-air check on the device first, then re-examine whether site bias also explains the remaining gap.',
          plainLanguageLabel:
            'First mark that the meter needs a baseline zero check indoors, then check the site location too.',
          isOptimal: false,
          points: 18,
          nextStageId: 'calibration_recheck',
          outcomeTitle: 'Partial check — baseline zero check helps, but co-location & RH remain missing',
          explanation:
            'A zero-air check catches baseline offset, yet it does not correct high-humidity slope drift. Let us do a quick follow-up check on humidity correction.',
          citation:
            'Synthetic Sensor QA/QC SOP Sec 3.2: Zero-air check vs. field co-location regression.',
        },
        {
          id: 'cal-opt-accept-raw',
          label:
            'Accept 245 ug/m3 as an exact 24-hour exceedance because the screen displayed a digital number.',
          plainLanguageLabel:
            'Trust the 245 number right away because it came from a digital meter.',
          isOptimal: false,
          points: 5,
          nextStageId: 'sampling_bias_audit',
          outcomeTitle: 'Uncalibrated raw value accepted prematurely',
          explanation:
            'Digital readouts are not automatically reference-grade. Treating an uncalibrated 15-minute fog-inflated optical reading as a 24-hour NAAQS breach produces false alarms and weakens citizen credibility.',
          citation:
            'CPCB NAAQS Notification (Nov 2009): 24-hour averaging basis & gravimetric/BAM equivalence requirement.',
        },
      ],
    },
    {
      id: 'calibration_recheck',
      order: 2,
      isBranchOnly: true,
      stepType: 'calibration_gap',
      title: 'Branch Check: Slope Drift vs. Zero Offset',
      plainLanguageTitle: 'Extra Check: Why Humidity Still Skewed the Reading',
      prompt:
        'After confirming the zero-air baseline is near 0 ug/m3 indoors, the 06:30 fog reading is still 2.7x higher than the reference station. Which calibration factor explains that?',
      plainLanguagePrompt:
        'Even if the meter reads 0 in clean indoor air, why is it still much higher outside in 91% fog?',
      hints: [
        'Water vapour condenses on fine particles in fog, making droplets appear larger to the optical laser.',
      ],
      options: [
        {
          id: 'recheck-rh-curve',
          label:
            'Document the missing field co-location & relative-humidity correction curve as an explicit calibration limitation.',
          plainLanguageLabel:
            'Write down that the meter needs an outdoor humidity correction factor.',
          isOptimal: true,
          points: 12,
          nextStageId: 'sampling_bias_audit',
          outcomeTitle: 'Humidity correction gap documented',
          explanation:
            'Recording the missing RH correction and co-location slope ensures reviewers do not mistake fog scatter for true dry particulate mass.',
          citation: 'Synthetic QA/QC SOP Sec 3.4: Hygroscopic growth bias in nephelometers.',
        },
        {
          id: 'recheck-ignore',
          label: 'Skip humidity notes since the sensor passed an indoor zero check.',
          plainLanguageLabel: 'Skip the fog note because indoor clean air read zero.',
          isOptimal: false,
          points: 2,
          nextStageId: 'sampling_bias_audit',
          outcomeTitle: 'Slope bias omitted',
          explanation:
            'Zero checks only test the intercept, not humidity-driven gain error under ambient mist.',
          citation: 'Synthetic QA/QC SOP Sec 3.4.',
        },
      ],
    },
    {
      id: 'sampling_bias_audit',
      order: 2,
      stepType: 'sampling_bias',
      title: 'Stage 2: Diagnose Sampling & Siting Bias',
      plainLanguageTitle: 'Step 2: Spot How Place and Time Skewed the Data',
      prompt:
        'All four readings were captured during 06:30–08:15 (15-minute bursts) at 1.2 m from a bus tailpipe. What sampling bias makes this unrepresentative of ward-wide 24-hour exposure?',
      plainLanguagePrompt:
        'All readings were taken for 15 minutes right behind idling buses at morning rush hour. Why does that bias the whole-day picture?',
      hints: [
        'Think about both micro-siting (tailpipe plume at 1.2 m) and temporal windowing (15-min peak vs. 24-hr NAAQS period).',
      ],
      options: [
        {
          id: 'bias-both-plume-window',
          label:
            'Identify both kerbside micro-plume bias (1.2 m from tailpipe) and peak-hour temporal windowing (60 min total vs. 24-hour standard), and recommend an upwind/background control point.',
          plainLanguageLabel:
            'Note both the bus tailpipe proximity and the short morning-only window, and add a comparison spot away from the road.',
          isOptimal: true,
          points: 30,
          nextStageId: 'metadata_checklist',
          outcomeTitle: 'Spatial and temporal sampling bias diagnosed',
          explanation:
            'Measuring 1.2 m from idling exhaust captures an unmixed micro-plume, not neighbourhood ambient air. Comparing 15-minute rush-hour bursts against a 24-hour standard without off-peak and upwind controls introduces severe sampling bias.',
          citation:
            'CPCB Guidelines for Ambient Air Monitoring Siting Criteria (min setback from immediate kerb/obstruction & 24-hr representative averaging).',
        },
        {
          id: 'bias-only-time',
          label: 'Only note the morning time slot; keep the 1.2 m tailpipe spot as representative of all homes.',
          plainLanguageLabel: 'Only mention morning rush hour, and treat the bus tailpipe spot as typical for all homes.',
          isOptimal: false,
          points: 12,
          nextStageId: 'metadata_checklist',
          outcomeTitle: 'Spatial micro-plume bias missed',
          explanation:
            'A monitor 1.2 m from tailpipes overstates residential ambient levels further from the carriageway.',
          citation: 'CPCB Siting Criteria: Kerbside vs. Urban Background classification.',
        },
        {
          id: 'bias-claim-ward-average',
          label: 'Average the four 15-minute slots and report it as the official 24-hour ward air quality.',
          plainLanguageLabel: 'Average the 4 morning readings and call it the whole-day air quality for the ward.',
          isOptimal: false,
          points: 4,
          nextStageId: 'metadata_checklist',
          outcomeTitle: 'Peak-window average mislabelled as 24-hour baseline',
          explanation:
            'Averaging four rush-hour readings yields a peak-hour mean, not a valid 24-hour daily average.',
          citation: 'CPCB NAAQS 24-hour data completeness rule (>=16 hours valid hourly data).',
        },
      ],
    },
    {
      id: 'metadata_checklist',
      order: 3,
      stepType: 'metadata_check',
      title: 'Stage 3: Verify Missing Metadata Before Filing',
      plainLanguageTitle: 'Step 3: Check Which Required Details Are Missing',
      prompt:
        'Select every missing metadata field from the Synthetic Log that must be recorded before a responsible observation report can be reviewed, then choose your action.',
      plainLanguagePrompt:
        'Tick the details that are missing from this air log before anyone can review it fairly, then pick the next step.',
      hints: [
        'Inspect the Metadata Completeness list in the Observation Inspector: look for fields marked Missing.',
        'Co-location calibration date, inlet height/kerb distance, and wind direction/speed are all missing.',
      ],
      metadataChecklist: [
        {
          id: 'co_location_date',
          label: 'Last reference co-location calibration date',
          isMissingInDataset: true,
        },
        {
          id: 'inlet_height_distance',
          label: 'Inlet height & distance from kerbside exhaust',
          isMissingInDataset: true,
        },
        {
          id: 'wind_direction',
          label: 'Wind direction & speed at sampling slot',
          isMissingInDataset: true,
        },
        {
          id: 'device_id',
          label: 'Sensor hardware & firmware ID (already present)',
          isMissingInDataset: false,
        },
      ],
      options: [
        {
          id: 'meta-attach-gaps',
          label:
            'Attach the missing siting, wind, and calibration fields as open caveats (or collect them first) before submitting the observation log.',
          plainLanguageLabel:
            'List the missing calibration, distance, and wind details clearly before sending the log.',
          isOptimal: true,
          points: 20,
          nextStageId: 'responsible_reporting',
          outcomeTitle: 'Metadata gaps documented cleanly',
          explanation:
            'Explicitly logging inlet distance, wind vector, and calibration status lets environmental engineers interpret the spike accurately without discarding citizen effort.',
          citation: 'Citizen Science Air Observation Metadata Standard (Synthetic Ref CS-META-Air-v1).',
        },
        {
          id: 'meta-submit-without',
          label: 'Submit only the raw numbers; siting and wind metadata are unnecessary.',
          plainLanguageLabel: 'Send only the numbers and leave out location, wind, and calibration details.',
          isOptimal: false,
          points: 5,
          nextStageId: 'responsible_reporting',
          outcomeTitle: 'Incomplete metadata lowers evidentiary value',
          explanation:
            'Without siting distance, wind direction, and calibration date, regulators cannot verify whether a spike reflects local tailpipes, sensor drift, or neighbourhood emissions.',
          citation: 'Citizen Science Air Observation Metadata Standard (Synthetic Ref CS-META-Air-v1).',
        },
      ],
    },
    {
      id: 'responsible_reporting',
      order: 4,
      stepType: 'responsible_reporting',
      title: 'Stage 4: Guard Against Unsupported Health Conclusions',
      plainLanguageTitle: 'Step 4: Keep Conclusions Honest (No Unproven Health Claims)',
      prompt:
        'A neighbour drafts a cover note claiming: "These 245 ug/m3 readings prove 40% of ward children now have chronic asthma." Review the statements below and pick the responsible reporting wording.',
      plainLanguagePrompt:
        'A neighbour wants to write that these readings prove 40% of children got asthma. Pick which statements are safe facts and choose how to write the final note.',
      hints: [
        'Environmental observations can describe sensor values, caveats, and requests for calibrated monitoring—never diagnose disease prevalence.',
      ],
      healthClaimsGuard: [
        {
          id: 'hc-1',
          text: 'Uncalibrated OPC logged 112–245 ug/m3 during 06:30–08:15 at 68–91% RH, 1.2 m from a bus layby.',
          isUnsupportedHealthClaim: false,
        },
        {
          id: 'hc-2',
          text: 'This single morning reading proves 40% of local children have chronic asthma caused by buses.',
          isUnsupportedHealthClaim: true,
        },
        {
          id: 'hc-3',
          text: 'Request calibrated reference-grade co-location monitoring during peak and off-peak hours.',
          isUnsupportedHealthClaim: false,
        },
      ],
      options: [
        {
          id: 'rep-evidence-bounded',
          label:
            'Report only verified sensor values with RH/siting caveats and request calibrated official monitoring; reject the unsupported asthma claim.',
          plainLanguageLabel:
            'Share only the measured numbers with fog/location notes, ask for official calibrated testing, and remove the asthma claim.',
          isOptimal: true,
          points: 20,
          nextStageId: 'debrief',
          outcomeTitle: 'Responsible, evidence-bounded observation summary prepared',
          explanation:
            'Citizen air logs cannot establish clinical diagnoses or disease causation. Reporting transparent measurements + caveats and asking for calibrated verification keeps reporting credible and ethical.',
          citation:
            'Civic Help Setu Citizen Science Evidence Policy (Sec 4.1: No Unsupported Health or Legal Determinations).',
        },
        {
          id: 'rep-keep-health-claim',
          label:
            'Keep the asthma prevalence claim so authorities respond faster.',
          plainLanguageLabel:
            'Leave the asthma claim in the report to make officials act faster.',
          isOptimal: false,
          points: 0,
          nextStageId: 'debrief',
          outcomeTitle: 'Unsupported health conclusion included',
          explanation:
            'Exaggerating or fabricating epidemiological claims undermines public trust and can trigger harmful panic or dismissal of legitimate citizen data.',
          citation:
            'Civic Help Setu Citizen Science Evidence Policy (Sec 4.1).',
        },
      ],
    },
  ],
  debrief: {
    summary:
      'You audited a synthetic roadside PM2.5 dataset: optical readings spiked to 245 ug/m3 in 91% RH mist 1.2 m from idling buses, while a reference station 1.8 km upwind read 88 ug/m3. Validating calibration, siting, metadata, and removing unsupported health claims turns a misleading alert into an actionable request for calibrated monitoring.',
    plainLanguageSummary:
      'You checked why the handheld air meter read so high in morning fog next to buses, spotted the missing details, and kept out unproven health claims.',
    keyGapsFound: [
      'Calibration gap: Missing reference co-location check (overdue 110 days) and no RH correction above 75% humidity.',
      'Sampling bias: All 4 slots were 15-minute morning rush-hour readings 1.2 m from idling bus exhaust—not a 24-hour ward baseline.',
      'Metadata gaps: Inlet height/kerb distance, wind direction/speed, and calibration ID/date were missing.',
      'Health claim guardrail: Rejected unsupported causal claim about childhood asthma rates from a 2-hour optical sensor log.',
    ],
    plainLanguageKeyGapsFound: [
      'Fog inflated the handheld meter because it lacked a humidity fix and recent calibration.',
      'Taking readings right behind morning buses does not show air quality for the whole day or ward.',
      'Height, distance from the road, wind direction, and calibration date were missing.',
      'A short air reading cannot prove disease rates in children.',
    ],
    responsibleReportChecklist: [
      'State sensor model, firmware, and last co-location calibration date (or flag as uncalibrated).',
      'Record ambient RH%, distance from kerbside/exhaust, inlet height, and wind direction.',
      'State exact averaging interval (e.g., 15-min morning slot) instead of calling it a 24-hr NAAQS exceedance.',
      'Exclude medical diagnoses or causal health percentages; request calibrated reference verification.',
    ],
    safeTakeaways: [
      'Practice score reflects observation-validation reasoning only and is never an environmental compliance order or health risk assessment.',
      'Always pair low-cost optical sensors with humidity notes, siting distance, and upwind/off-peak comparisons.',
    ],
    plainLanguageSafeTakeaways: [
      'This practice score is only for learning—it is not an official air ruling or health check.',
      'Always note fog/humidity, distance from traffic, and time of day when recording air readings.',
    ],
  },
  officialReferences: [
    {
      id: 'ref-cpcb-naaqs-2009',
      title: 'CPCB National Ambient Air Quality Standards (NAAQS 2009) — Averaging & Method Basis',
      sourceVersion: 'Gazette Notification B-29016/20/90/PCI-I (Educational Reference)',
      jurisdiction: 'India (Central Pollution Control Board — Referenced for Synthetic Practice)',
      effectiveDate: '2009-11-18',
      checkedOn: '2026-03-01',
      verificationStatus: 'verified',
      url: 'https://cpcb.nic.in/air-quality-standard/',
      note: 'Sets 24-hour and annual PM2.5 benchmark methods (gravimetric / TEOM / BAM). Used here solely as an educational benchmark.',
      plainLanguageNote: 'Official rules explaining that air standards use 24-hour averages and approved reference machines.',
    },
    {
      id: 'ref-syn-lowcost-2023',
      title: 'Archived Draft Field Note: Low-Cost Optical Sensor Co-Location Protocol',
      sourceVersion: 'Draft-2023.1',
      jurisdiction: 'Fictional Municipal Technical Cell (Ward 14 Practice)',
      effectiveDate: '2023-02-10',
      checkedOn: '2024-06-15',
      verificationStatus: 'stale',
      url: 'https://example.invalid/synthetic-air-protocol-v1',
      note: 'Stale reference (>12 months since last verification). Retained visibly with warning so contributors know to re-verify before citing.',
      plainLanguageNote: 'Older practice note (not checked recently). Check for a newer version before using.',
    },
    {
      id: 'ref-community-social-post',
      title: 'Unverified Neighbourhood Social Thread: "Fog Smoke Causing Asthma Surge"',
      sourceVersion: 'Unreviewed Community Post',
      jurisdiction: 'Fictional Ward 14 Chat Forum',
      effectiveDate: '2026-01-14',
      checkedOn: '2026-01-14',
      verificationStatus: 'unverified',
      url: 'https://example.invalid/unverified-ward14-post',
      note: 'Visibly flagged UNVERIFIED: Contains uncalibrated sensor screenshots and unsupported medical causation claims.',
      plainLanguageNote: 'Unverified social post — do not treat as proof of air levels or health impacts.',
    },
  ],
};

export default airPm25RoadsideCalibration;
