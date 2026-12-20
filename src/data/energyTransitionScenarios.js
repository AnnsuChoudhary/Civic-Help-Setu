/**
 * @file energyTransitionScenarios.js
 * @description Reusable synthetic scenario pack for the Community Energy Transition Simulator (#3548).
 * All ward profiles, feeder telemetry, and household counts are fictional educational constructs.
 * Explicit modeling assumptions are surfaced to players so simulated outcomes are never mistaken for forecasts.
 */

import {
  ENERGY_SIM_SCHEMA_VERSION,
  SOURCE_TYPES,
  VERIFICATION_STATUSES,
} from './energyTransitionSchema.js';

export const ENERGY_TRANSITION_DATA_VERSION = '2026.12.1';

export const ENERGY_TRANSITION_SOURCES = Object.freeze({
  'SRC-MNRE-SURYAGHAR': {
    id: 'SRC-MNRE-SURYAGHAR',
    title: 'PM Surya Ghar: Muft Bijli Yojana — Central Financial Assistance & Rooftop Solar Guidelines',
    authorityName: 'Ministry of New and Renewable Energy (MNRE), Government of India',
    jurisdiction: 'India (Central)',
    effectiveDate: '2024-02-29',
    reviewedAt: '2026-10-15',
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    official: true,
    url: 'https://pmsuryaghar.gov.in/',
    summary:
      'Sets illustrative residential rooftop solar subsidy tiers (up to 3 kW) and national portal processing norms without replacing state DISCOM technical feasibility checks.',
  },
  'SRC-MOP-ERC-RULES': {
    id: 'SRC-MOP-ERC-RULES',
    title: 'Electricity (Rights of Consumers) Rules, 2020 & Net-Metering Amendments',
    authorityName: 'Ministry of Power, Government of India',
    jurisdiction: 'India (Central)',
    effectiveDate: '2020-12-31',
    reviewedAt: '2026-09-20',
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    official: true,
    url: 'https://powermin.gov.in/',
    summary:
      'Establishes prosumer rights, transparent billing, smart/prepaid meter transparency, and time-bound DISCOM grievance and outage standards.',
  },
  'SRC-CEA-GRID-STD': {
    id: 'SRC-CEA-GRID-STD',
    title: 'Technical Standards for Connectivity of Distributed Generation Resources',
    authorityName: 'Central Electricity Authority (CEA)',
    jurisdiction: 'India (Central)',
    effectiveDate: '2019-02-06',
    reviewedAt: '2026-08-30',
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    official: true,
    url: 'https://cea.nic.in/',
    summary:
      'Defines voltage/frequency protection, anti-islanding safety, and feeder hosting capacity limits when adding rooftop solar and community battery storage.',
  },
  'SRC-UPERC-SOLAR-2023': {
    id: 'SRC-UPERC-SOLAR-2023',
    title: 'UPERC Rooftop Solar PV Grid Interactive Systems & Net-Metering Regulations (Review Due)',
    authorityName: 'Uttar Pradesh Electricity Regulatory Commission (UPERC)',
    jurisdiction: 'Uttar Pradesh (State)',
    effectiveDate: '2023-05-12',
    reviewedAt: '2025-11-10',
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    official: true,
    url: 'https://uperc.org/',
    summary:
      'Illustrative state net-metering & virtual net-metering rules; marked for periodic review because reviewedAt is older than 180 days.',
  },
  'SRC-COMM-RURAL-NOTES': {
    id: 'SRC-COMM-RURAL-NOTES',
    title: 'Synthetic Ward RWA & Local Installer Field Anecdote Log (Unverified)',
    authorityName: 'Synthetic Community Discussion Digest (Non-Official)',
    jurisdiction: 'Local Synthetic Ward Sample',
    effectiveDate: '2026-04-01',
    reviewedAt: '2026-04-01',
    sourceType: SOURCE_TYPES.UNVERIFIED_COMMUNITY,
    verificationStatus: VERIFICATION_STATUSES.UNVERIFIED,
    official: false,
    url: '',
    summary:
      'Unverified citizen anecdotes claiming zero-cost instant feeder upgrades and guaranteed zero bills; shown strictly to practise spotting unverified claims.',
  },
});

export const ENERGY_TRANSITION_ASSUMPTIONS = Object.freeze([
  {
    id: 'ASM-SOLAR-CF',
    parameter: {
      standard: 'Synthetic Rooftop Solar Capacity Utilization Factor (CUF)',
      plain: 'How much electricity synthetic rooftop panels make on an average day',
    },
    assumedValue: '18.5',
    unit: '% annual average',
    rationale: {
      standard:
        'Fixed synthetic baseline used to compare clean-energy share across choices without claiming site-specific irradiance.',
      plain:
        'A simple practice number so we can compare solar choices fairly. Real roofs vary by shade and weather.',
    },
    isForecast: false,
  },
  {
    id: 'ASM-BESS-LOSS',
    parameter: {
      standard: 'Community Battery Round-Trip Efficiency & Reserve Margin',
      plain: 'Energy kept vs lost when storing daytime solar in a shared battery',
    },
    assumedValue: '86',
    unit: '% round-trip (14% loss)',
    rationale: {
      standard:
        'Models storage conversion losses and capital cost pressure on tariffs when shifting midday solar to evening peak.',
      plain:
        'Storing solar power loses a small slice of energy and adds cost, so battery size must balance reliability and bills.',
    },
    isForecast: false,
  },
  {
    id: 'ASM-LAND-RATIO',
    parameter: {
      standard: 'Ground-Mounted vs Rooftop Land Footprint',
      plain: 'Land needed on the ground compared to placing panels on existing roofs',
    },
    assumedValue: '4.2 acres/MW (ground) vs 0 net acres (rooftop)',
    unit: 'acres per MW',
    rationale: {
      standard:
        'Highlights why rooftops, canal tops, and degraded commons preserve multi-crop agricultural land.',
      plain:
        'Panels on roofs or canals do not take away farmland, whereas ground solar farms need open land.',
    },
    isForecast: false,
  },
  {
    id: 'ASM-TARIFF-BENCHMARK',
    parameter: {
      standard: 'Illustrative Synthetic Tariff Spread (Lifeline vs Evening Peak)',
      plain: 'Practice electricity rates for low-use homes vs busy evening hours',
    },
    assumedValue: '4.50 lifeline / 7.80 evening peak',
    unit: 'synthetic units per kWh',
    rationale: {
      standard:
        'Used solely to illustrate cross-subsidy and bill-shock trade-offs; does not reflect your actual DISCOM bill.',
      plain:
        'Practice numbers to show how evening peaks raise bills if the grid relies on expensive backup.',
    },
    isForecast: false,
  },
  {
    id: 'ASM-NON-FORECAST',
    parameter: {
      standard: 'Educational Weighting Rule (Non-Forecast)',
      plain: 'Practice score rule — not a real engineering prediction',
    },
    assumedValue: '0–100 bounded educational indices',
    unit: 'index points',
    rationale: {
      standard:
        'Metrics reflect simplified relative trade-offs from synthetic assumptions and must never be cited as DISCOM load-flow or subsidy forecasts.',
      plain:
        'These meters show learning trade-offs only. They are not real grid forecasts or legal eligibility decisions.',
    },
    isForecast: false,
  },
]);

export const ENERGY_TRANSITION_SCENARIOS = Object.freeze({
  'WARD-URBAN-01': {
    id: 'WARD-URBAN-01',
    synthetic: true,
    availability: 'available',
    label: {
      standard: 'Suryapur Urban Feeder (Synthetic Ward #04)',
      plain: 'Suryapur City Neighbourhood (Sample #04)',
    },
    summary: {
      standard:
        'Fictional dense urban feeder serving 4,200 metered flats, rented tenements, and local schools with an 18 MW evening cooling peak.',
      plain:
        'A sample city neighbourhood with 4,200 homes, many renters, schools, and heavy evening fan/AC use.',
    },
    jurisdiction: 'Uttar Pradesh / Central Framework (Synthetic Case #ENE-SYN-04)',
    effectiveDate: '2026-09-01',
    feederProfile: {
      caseCode: 'ENE-SYN-04',
      households: '4,200 synthetic households (45% renters)',
      peakDemand: '18 MW synthetic evening peak (18:00–22:00)',
      keyTension: 'High midday rooftop potential vs evening transformer congestion and renter exclusion',
    },
    baselineMetrics: {
      rooftopSolar: 28,
      gridReliability: 66,
      affordability: 60,
      landUse: 74,
      energyAccess: 58,
    },
    verifiedSourceIds: ['SRC-MNRE-SURYAGHAR', 'SRC-MOP-ERC-RULES', 'SRC-CEA-GRID-STD'],
  },
  'WARD-PERI-02': {
    id: 'WARD-PERI-02',
    synthetic: true,
    availability: 'available',
    label: {
      standard: 'Kaveri Peri-Urban Cluster (Synthetic Ward #09)',
      plain: 'Kaveri Town & Farm Edge Cluster (Sample #09)',
    },
    summary: {
      standard:
        'Fictional peri-urban feeder combining 2,800 homes, small grain mills, and irrigation pumps facing daytime voltage drops and farmland siting debates.',
      plain:
        'A sample town-edge area with 2,800 homes, small shops, and farm pumps dealing with low voltage and land choices.',
    },
    jurisdiction: 'Central / State DISCOM Framework (Synthetic Case #ENE-SYN-09)',
    effectiveDate: '2026-09-01',
    feederProfile: {
      caseCode: 'ENE-SYN-09',
      households: '2,800 synthetic households + 140 small workshops/pumps',
      peakDemand: '12 MW synthetic mixed daytime & evening load',
      keyTension: 'Voltage dips at tail-end homes vs pressure to convert multi-crop farmland for solar parks',
    },
    baselineMetrics: {
      rooftopSolar: 22,
      gridReliability: 52,
      affordability: 54,
      landUse: 68,
      energyAccess: 48,
    },
    verifiedSourceIds: [
      'SRC-MNRE-SURYAGHAR',
      'SRC-MOP-ERC-RULES',
      'SRC-CEA-GRID-STD',
      'SRC-UPERC-SOLAR-2023',
    ],
  },
  'WARD-MICRO-03': {
    id: 'WARD-MICRO-03',
    synthetic: true,
    availability: 'unavailable',
    label: {
      standard: 'Narmada Remote Microgrid Pilot (Synthetic Ward #12)',
      plain: 'Narmada Village Microgrid Pilot (Sample #12)',
    },
    summary: {
      standard:
        'Fictional off-grid / fringe microgrid scenario awaiting verified state tariff and safety review.',
      plain:
        'A sample village microgrid scenario that is currently paused until official rule details are checked.',
    },
    unavailableReason: {
      standard:
        'Scenario telemetry and state mini-grid tariff rules for Ward #12 are marked unavailable pending verified regulatory review. Select an available feeder scenario rather than guessing unverified tariff rules.',
      plain:
        'This sample area is paused because its official electricity rules have not been verified yet. Please pick another sample area above.',
    },
  },
});

export const ENERGY_TRANSITION_SCENARIO_PACK = Object.freeze({
  schemaVersion: ENERGY_SIM_SCHEMA_VERSION,
  id: 'community-energy-transition-v1',
  dataVersion: ENERGY_TRANSITION_DATA_VERSION,
  syntheticOnly: true,
  nonForecastNotice: {
    standard:
      'Synthetic Educational Simulator: All feeder numbers, tariffs, and scores illustrate relative trade-offs from explicit assumptions. They are not engineering forecasts and never determine real subsidy eligibility, credit risk, or legal entitlement.',
    plain:
      'Practice Simulator Only: All neighbourhood numbers are fictional examples. Scores help you explore trade-offs and never decide real government subsidies or legal rights.',
  },
  sources: ENERGY_TRANSITION_SOURCES,
  assumptions: ENERGY_TRANSITION_ASSUMPTIONS,
  scenarios: ENERGY_TRANSITION_SCENARIOS,
  scoringRubric: {
    maxPointsPerDecision: 25,
    totalDecisions: 8,
    maxDecisionPoints: 200,
    targetBalanceThreshold: 70,
  },
  levels: [
    {
      id: 'stage-1-rooftop-solar',
      order: 1,
      domain: 'rooftop_solar_deployment',
      title: {
        standard: 'Stage 1: Rooftop Solar & Fair Metering Design',
        plain: 'Stage 1: Putting Solar on Roofs & Fair Billing',
        i18nKey: 'energySim.stage1Title',
      },
      objective: {
        standard:
          'Expand rooftop solar capacity across homes and public buildings without shifting grid upkeep costs onto low-income non-solar households.',
        plain:
          'Add solar panels to roofs without making electricity pricier for families who cannot put solar on their own roof.',
      },
      entryNodeId: 's1-allocation',
      nodes: [
        {
          id: 's1-allocation',
          isTerminal: false,
          prompt: {
            standard:
              'Your synthetic ward has capital budget for 1.5 MW of Phase-1 solar grants. Which rooftop rollout plan balances clean generation, household bills, and roof access?',
            plain:
              'Your sample neighbourhood can fund Phase-1 solar grants. Which plan shares solar fairly across homes and public roofs?',
          },
          preferredOptionId: 's1-alloc-mixed',
          preferredEvidenceSummary: {
            standard:
              'Combining residential PM Surya Ghar subsidies with shared school/tenement roofs grows rooftop solar without consuming farmland and lifts energy access for families lacking private roofs.',
            plain:
              'Supporting both home roofs and shared school/apartment roofs spreads solar savings to more families without using farmland.',
          },
          hints: [
            {
              id: 'hint-s1-1',
              text: {
                standard:
                  'Look at who gets excluded if grants go only to large independent bungalows: tenants and low-income flats still pay full grid tariffs.',
                plain:
                  'If grants only go to big private houses, renters and low-income flats miss out on savings.',
              },
            },
          ],
          options: [
            {
              id: 's1-alloc-mixed',
              label: {
                standard:
                  'Blended rollout: 60% residential rooftop grants + 40% public school & cooperative tenement roofs with shared bill credits',
                plain:
                  'Share grants between private homes (60%) and public schools/apartments (40%) so more families share savings',
              },
              points: 25,
              outcomeKind: 'optimal_balance',
              nextNodeId: 's1-metering',
              metricDeltas: {
                rooftopSolar: 18,
                gridReliability: 4,
                affordability: 10,
                landUse: 6,
                energyAccess: 14,
              },
              reasoning: {
                standard:
                  'Balanced public-private rooftop siting avoids greenfield land conversion, lowers daytime school/clinic loads directly at the point of use, and extends solar savings to multi-family buildings.',
                plain:
                  'Putting solar on both houses and schools uses zero farmland and helps families in shared buildings lower their bills.',
              },
              evidenceSourceIds: ['SRC-MNRE-SURYAGHAR', 'SRC-CEA-GRID-STD'],
            },
            {
              id: 's1-alloc-villas',
              label: {
                standard:
                  'First-come-first-served grants exclusively for large independent villas (>5 kW systems)',
                plain:
                  'Give all grants first-come-first-served only to large single-family houses',
              },
              points: 10,
              outcomeKind: 'tradeoff_caution',
              nextNodeId: 's1-metering',
              metricDeltas: {
                rooftopSolar: 16,
                gridReliability: -2,
                affordability: -6,
                landUse: 2,
                energyAccess: -8,
              },
              reasoning: {
                standard:
                  'While total MW rises quickly, concentrating subsidies on high-consumption homes leaves renters and small dwellings carrying fixed network charges alone.',
                plain:
                  'Solar MW goes up fast, but renters and lower-income homes get left behind and may face higher fixed grid charges.',
              },
              evidenceSourceIds: ['SRC-MNRE-SURYAGHAR', 'SRC-MOP-ERC-RULES'],
            },
            {
              id: 's1-alloc-delay',
              label: {
                standard:
                  'Pause all rooftop solar and rely on unverified contractor promises of free future grid upgrades',
                plain:
                  'Wait on rooftop solar and trust unverified local claims that the grid will become free later',
              },
              points: 5,
              outcomeKind: 'system_strain',
              nextNodeId: 's1-metering',
              metricDeltas: {
                rooftopSolar: -4,
                gridReliability: -4,
                affordability: -4,
                landUse: 0,
                energyAccess: -6,
              },
              reasoning: {
                standard:
                  'Relying on unverified community anecdotes delays clean generation and keeps peak-import bills high without reducing transformer stress.',
                plain:
                  'Waiting based on unverified rumours leaves households paying high grid bills with no extra solar power.',
              },
              evidenceSourceIds: ['SRC-COMM-RURAL-NOTES', 'SRC-MOP-ERC-RULES'],
            },
          ],
        },
        {
          id: 's1-metering',
          isTerminal: false,
          prompt: {
            standard:
              'Feeder exports are rising at noon. How should the community recommend metering & fixed-cost recovery rules for prosumers?',
            plain:
              'Solar homes are sending extra power at noon. Which billing rule keeps prices fair for both solar and non-solar homes?',
          },
          preferredOptionId: 's1-meter-transparent-net',
          preferredEvidenceSummary: {
            standard:
              'Electricity (Rights of Consumers) Rules & SERC net-metering frameworks pair transparent smart-meter exports with fair fixed-network contributions so lifeline tariffs stay protected.',
            plain:
              'Fair net-metering pays for exported solar while keeping a small shared grid fee so non-solar families do not pay extra.',
          },
          hints: [
            {
              id: 'hint-s1-2',
              text: {
                standard:
                  'Even solar homes still rely on poles, wires, and transformers after sunset—zero network recovery shifts those fixed costs to non-solar neighbours.',
                plain:
                  'Solar homes still use the grid at night, so fair grid upkeep fees keep non-solar neighbours’ bills from rising.',
              },
            },
          ],
          options: [
            {
              id: 's1-meter-transparent-net',
              label: {
                standard:
                  'Transparent net-metering for <=5 kW homes with modest grid-upkeep fee and clear billing statements',
                plain:
                  'Use clear net-metering for small home solar with a fair grid upkeep fee and simple bills',
              },
              points: 25,
              outcomeKind: 'optimal_balance',
              nextNodeId: 's1-complete',
              metricDeltas: {
                rooftopSolar: 10,
                gridReliability: 6,
                affordability: 10,
                landUse: 0,
                energyAccess: 8,
              },
              reasoning: {
                standard:
                  'Preserves solar payback for small households while preventing hidden cross-subsidy deficits that would otherwise push up lifeline tariffs.',
                plain:
                  'Keeps home solar worthwhile while protecting low-income electricity bills from hidden price hikes.',
              },
              evidenceSourceIds: ['SRC-MOP-ERC-RULES', 'SRC-UPERC-SOLAR-2023'],
            },
            {
              id: 's1-meter-zero-export',
              label: {
                standard:
                  'Mandate strict zero-export limiters on all rooftop systems regardless of feeder capacity',
                plain:
                  'Block all rooftop panels from sending any extra power to the neighbourhood grid',
              },
              points: 12,
              outcomeKind: 'tradeoff_caution',
              nextNodeId: 's1-complete',
              metricDeltas: {
                rooftopSolar: -6,
                gridReliability: 6,
                affordability: -8,
                landUse: 0,
                energyAccess: -4,
              },
              reasoning: {
                standard:
                  'Zero-export reduces midday reverse flow but wastes clean surplus that could power nearby shops and schools during afternoon peaks.',
                plain:
                  'Prevents extra solar flow on wires, but wastes clean daytime electricity that neighbours could use.',
              },
              evidenceSourceIds: ['SRC-CEA-GRID-STD'],
            },
          ],
        },
        {
          id: 's1-complete',
          isTerminal: true,
          summary: {
            standard:
              'Stage 1 Complete: You set the initial rooftop deployment mix and metering policy. Next, manage evening peaks and feeder voltage stability.',
            plain:
              'Stage 1 Done: You chose how rooftops and billing work. Next, let us keep the power steady in the evening.',
          },
        },
      ],
    },
    {
      id: 'stage-2-grid-reliability',
      order: 2,
      domain: 'grid_reliability_storage',
      title: {
        standard: 'Stage 2: Grid Reliability, Storage & Peak Shifting',
        plain: 'Stage 2: Keeping Power Steady After Sunset',
        i18nKey: 'energySim.stage2Title',
      },
      objective: {
        standard:
          'Prevent midday solar voltage spikes and 18:00–22:00 brownouts while keeping storage costs affordable.',
        plain:
          'Stop daytime voltage swings and evening power cuts without making electricity too expensive.',
      },
      entryNodeId: 's2-storage',
      nodes: [
        {
          id: 's2-storage',
          isTerminal: false,
          prompt: {
            standard:
              'Feeder telemetry shows midday over-voltage and a sharp 6–10 PM peak. How should the local grid bridge the evening ramp?',
            plain:
              'Wires get overloaded by noon sun and strained from 6–10 PM. How should the neighbourhood handle evening demand?',
          },
          preferredOptionId: 's2-bess-transformer',
          preferredEvidenceSummary: {
            standard:
              'CEA distributed generation standards favour right-sized community Battery Energy Storage (BESS) paired with distribution transformer upgrades and smart inverter volt-var control.',
            plain:
              'Pairing a shared neighbourhood battery with transformer upgrades and smart inverters keeps voltage steady cleanly.',
          },
          hints: [
            {
              id: 'hint-s2-1',
              text: {
                standard:
                  'Remember Assumption ASM-BESS-LOSS: batteries lose ~14% round-trip and cost capital, so sizing a shared feeder battery + transformer upgrade beats oversized diesel or zero-storage grids.',
                plain:
                  'Shared neighbourhood batteries lose a little energy (about 14%), so combining a right-sized battery with wire upgrades works best.',
              },
            },
          ],
          options: [
            {
              id: 's2-bess-transformer',
              label: {
                standard:
                  'Install smart-inverter volt-var controls + right-sized 2 MWh community BESS + targeted transformer upgrade',
                plain:
                  'Upgrade overloaded transformers and add a shared neighbourhood battery with smart inverters',
              },
              points: 25,
              outcomeKind: 'optimal_balance',
              nextNodeId: 's2-demand',
              metricDeltas: {
                rooftopSolar: 8,
                gridReliability: 20,
                affordability: 2,
                landUse: 2,
                energyAccess: 8,
              },
              reasoning: {
                standard:
                  'Absorbs surplus midday solar locally, prevents inverter tripping, and shaves evening transformer peaks without diesel emissions.',
                plain:
                  'Saves extra daytime solar for evening use and keeps tail-end homes from facing low voltage.',
              },
              evidenceSourceIds: ['SRC-CEA-GRID-STD', 'SRC-MOP-ERC-RULES'],
            },
            {
              id: 's2-diesel-backup',
              label: {
                standard:
                  'Skip grid/battery upgrades and let apartments run diesel generators during evening brownouts',
                plain:
                  'Leave the grid as-is and let buildings burn diesel generators during evening cuts',
              },
              points: 6,
              outcomeKind: 'system_strain',
              nextNodeId: 's2-demand',
              metricDeltas: {
                rooftopSolar: -4,
                gridReliability: -8,
                affordability: -14,
                landUse: 0,
                energyAccess: -10,
              },
              reasoning: {
                standard:
                  'Diesel backup is 3–4x costlier per kWh, worsens local air pollution, and leaves low-income households without backup in complete darkness.',
                plain:
                  'Diesel is very expensive and smoky, and poorer households without generators still lose power.',
              },
              evidenceSourceIds: ['SRC-MOP-ERC-RULES'],
            },
            {
              id: 's2-oversized-bess',
              label: {
                standard:
                  'Build an oversized 12 MWh standalone battery bank for 100% islanding immediately',
                plain:
                  'Buy a massive battery bank big enough to disconnect completely from the main grid right away',
              },
              points: 14,
              outcomeKind: 'tradeoff_caution',
              nextNodeId: 's2-demand',
              metricDeltas: {
                rooftopSolar: 4,
                gridReliability: 18,
                affordability: -12,
                landUse: -4,
                energyAccess: 2,
              },
              reasoning: {
                standard:
                  'Very high reliability, but paying for rarely-used battery capacity pushes up local per-unit charges and increases siting footprint.',
                plain:
                  'Power stays very steady, but buying way too much battery capacity raises monthly bills for everyone.',
              },
              evidenceSourceIds: ['SRC-CEA-GRID-STD'],
            },
          ],
        },
        {
          id: 's2-demand',
          isTerminal: false,
          prompt: {
            standard:
              'Municipal water pumps, EV e-rickshaw chargers, and cold-storage units currently run during the 7 PM peak. How should flexible loads be scheduled?',
            plain:
              'Water pumps, e-rickshaw chargers, and cold storage all run at 7 PM. When should they run instead?',
          },
          preferredOptionId: 's2-solar-window-shift',
          preferredEvidenceSummary: {
            standard:
              'Shifting flexible public loads (water pumping, municipal charging, pre-cooling) into the 10:00–15:30 solar window lowers evening grid strain while keeping household lifeline power uninterrupted.',
            plain:
              'Running water pumps and chargers during sunny midday hours uses cheap solar and saves evening grid capacity for homes.',
          },
          hints: [
            {
              id: 'hint-s2-2',
              text: {
                standard:
                  'Shifting flexible pumps to noon uses abundant solar without touching residential cooking/lighting hours.',
                plain:
                  'Moving water pumping to sunny noon hours keeps evening power free for family lighting and fans.',
              },
            },
          ],
          options: [
            {
              id: 's2-solar-window-shift',
              label: {
                standard:
                  'Shift municipal water pumps & public e-rickshaw charging to 10:00–15:30 solar hours with optional time-of-day rebates',
                plain:
                  'Run city water pumps and shared chargers during sunny midday hours with bill discounts',
              },
              points: 25,
              outcomeKind: 'optimal_balance',
              nextNodeId: 's2-complete',
              metricDeltas: {
                rooftopSolar: 8,
                gridReliability: 12,
                affordability: 10,
                landUse: 0,
                energyAccess: 6,
              },
              reasoning: {
                standard:
                  'Matches flexible loads directly to midday solar generation, cutting curtailment and avoiding expensive peak-hour wholesale purchases.',
                plain:
                  'Uses sunny daytime power directly and reduces costly evening electricity purchases.',
              },
              evidenceSourceIds: ['SRC-MOP-ERC-RULES', 'SRC-CEA-GRID-STD'],
            },
            {
              id: 's2-rotational-blackout',
              label: {
                standard:
                  'Impose unannounced 2-hour evening rotational power cuts on residential lanes',
                plain:
                  'Turn off power to residential streets for 2 hours every evening without warning',
              },
              points: 5,
              outcomeKind: 'system_strain',
              nextNodeId: 's2-complete',
              metricDeltas: {
                rooftopSolar: 0,
                gridReliability: -14,
                affordability: 0,
                landUse: 0,
                energyAccess: -14,
              },
              reasoning: {
                standard:
                  'Rotational cuts hurt home-based workers, students, and medical devices, and violate transparent outage notice & compensation norms.',
                plain:
                  'Sudden power cuts harm students, small home businesses, and elders who need medical devices.',
              },
              evidenceSourceIds: ['SRC-MOP-ERC-RULES'],
            },
          ],
        },
        {
          id: 's2-complete',
          isTerminal: true,
          summary: {
            standard:
              'Stage 2 Complete: Storage and daytime load shifting stabilized the feeder. Next, decide how to site additional community solar fairly.',
            plain:
              'Stage 2 Done: Batteries and daytime pumping steadied the wires. Next, pick where to place shared solar panels.',
          },
        },
      ],
    },
    {
      id: 'stage-3-land-use',
      order: 3,
      domain: 'land_use_siting',
      title: {
        standard: 'Stage 3: Land Use, Agrivoltaics & Local Siting',
        plain: 'Stage 3: Placing Shared Solar Without Harming Farmland',
        i18nKey: 'energySim.stage3Title',
      },
      objective: {
        standard:
          'Add 2 MW of community solar capacity while protecting multi-crop farmland, wetlands, and shared grazing commons.',
        plain:
          'Add shared solar panels while keeping good farmland, water bodies, and community open spaces safe.',
      },
      entryNodeId: 's3-siting',
      nodes: [
        {
          id: 's3-siting',
          isTerminal: false,
          prompt: {
            standard:
              'To serve households without usable roofs, the ward plans 2 MW of community solar. Where should it be sited?',
            plain:
              'The neighbourhood needs shared solar for families without roofs. Where should the panels go?',
          },
          preferredOptionId: 's3-dual-use-degraded',
          preferredEvidenceSummary: {
            standard:
              'Combining canal-top/parking canopies, municipal warehouse roofs, and elevated agrivoltaics on degraded/single-crop plots preserves food output and saves ~8.4 synthetic acres of prime land.',
            plain:
              'Putting panels over canals, parking lots, and raised frames above hardy crops keeps food growing and saves open farmland.',
          },
          hints: [
            {
              id: 'hint-s3-1',
              text: {
                standard:
                  'Check Assumption ASM-LAND-RATIO: ground-mounted solar uses ~4.2 acres per MW. Dual-use canopies and rooftops avoid displacing fertile soil.',
                plain:
                  'Regular ground solar farms take over 4 acres per MW. Roofs and canal tops avoid taking away farmland.',
              },
            },
          ],
          options: [
            {
              id: 's3-dual-use-degraded',
              label: {
                standard:
                  'Dual-use mix: canal-top + transit depot canopies + elevated agrivoltaics on consent-leased degraded plots',
                plain:
                  'Put panels over canals, bus depots, and raised frames on unused degraded land with owner consent',
              },
              points: 25,
              outcomeKind: 'optimal_balance',
              nextNodeId: 's3-governance',
              metricDeltas: {
                rooftopSolar: 6,
                gridReliability: 6,
                affordability: 6,
                landUse: 18,
                energyAccess: 8,
              },
              reasoning: {
                standard:
                  'Canal shading also trims water evaporation while avoiding prime agricultural conversion and keeping generation close to local substations.',
                plain:
                  'Protects good farmland, shades canals to save water, and keeps solar close to homes.',
              },
              evidenceSourceIds: ['SRC-MNRE-SURYAGHAR', 'SRC-CEA-GRID-STD'],
            },
            {
              id: 's3-prime-farmland',
              label: {
                standard:
                  'Convert 9 acres of irrigated multi-crop farmland at the ward edge into a fenced ground-mounted solar park',
                plain:
                  'Clear 9 acres of fertile irrigated farmland for a fenced ground solar farm',
              },
              points: 8,
              outcomeKind: 'system_strain',
              nextNodeId: 's3-governance',
              metricDeltas: {
                rooftopSolar: 4,
                gridReliability: 4,
                affordability: 4,
                landUse: -22,
                energyAccess: -4,
              },
              reasoning: {
                standard:
                  'Displaces local food production and agricultural livelihoods, creating ecological and community land-conflict risks.',
                plain:
                  'Takes away active farmland and farm jobs, creating conflict over local food and land.',
              },
              evidenceSourceIds: ['SRC-CEA-GRID-STD'],
            },
            {
              id: 's3-remote-import-only',
              label: {
                standard:
                  'Cancel all local community solar and import 100% power from a distant 250 km desert park',
                plain:
                  'Skip local solar and buy all power from a desert solar park 250 km away',
              },
              points: 13,
              outcomeKind: 'tradeoff_caution',
              nextNodeId: 's3-governance',
              metricDeltas: {
                rooftopSolar: -2,
                gridReliability: -4,
                affordability: -6,
                landUse: 8,
                energyAccess: -4,
              },
              reasoning: {
                standard:
                  'Avoids local land use but incurs transmission line losses, corridor fees, and provides zero local feeder voltage support.',
                plain:
                  'Saves local land, but long-distance wires lose energy and add extra delivery charges.',
              },
              evidenceSourceIds: ['SRC-MOP-ERC-RULES'],
            },
          ],
        },
        {
          id: 's3-governance',
          isTerminal: false,
          prompt: {
            standard:
              'Before signing land or roof leases for community solar, what transparency and ecological safeguard should be required?',
            plain:
              'Before signing agreements for shared solar sites, what fairness rule should protect residents?',
          },
          preferredOptionId: 's3-public-register',
          preferredEvidenceSummary: {
            standard:
              'Written plain-language lease terms, public Gram Sabha / ward notice disclosure, and native ground-cover buffers protect small landholders and local biodiversity.',
            plain:
              'Clear written lease terms in local language and open neighbourhood review protect small owners and local nature.',
          },
          hints: [
            {
              id: 'hint-s3-2',
              text: {
                standard:
                  'Verbal promises about lease escalation or decommissioning often leave communities with abandoned hardware later.',
                plain:
                  'Written rules on rent and panel cleanup prevent disputes years later.',
              },
            },
          ],
          options: [
            {
              id: 's3-public-register',
              label: {
                standard:
                  'Publish plain-language lease terms, decommissioning bond, and pollinator-friendly ground cover rules',
                plain:
                  'Require clear written leases, cleanup funds, and native grass/plant cover under panels',
              },
              points: 25,
              outcomeKind: 'optimal_balance',
              nextNodeId: 's3-complete',
              metricDeltas: {
                rooftopSolar: 2,
                gridReliability: 2,
                affordability: 6,
                landUse: 12,
                energyAccess: 6,
              },
              reasoning: {
                standard:
                  'Builds long-term community trust, prevents soil erosion under arrays, and guarantees end-of-life panel recycling responsibility.',
                plain:
                  'Protects soil and guarantees old panels get cleaned up safely without burdening residents.',
              },
              evidenceSourceIds: ['SRC-MOP-ERC-RULES', 'SRC-UPERC-SOLAR-2023'],
            },
            {
              id: 's3-verbal-agreement',
              label: {
                standard:
                  'Rely on informal verbal assurances from a private broker with no cleanup clause',
                plain:
                  'Use verbal promises from a broker with no written cleanup plan',
              },
              points: 6,
              outcomeKind: 'system_strain',
              nextNodeId: 's3-complete',
              metricDeltas: {
                rooftopSolar: 0,
                gridReliability: -2,
                affordability: -6,
                landUse: -12,
                energyAccess: -6,
              },
              reasoning: {
                standard:
                  'Unverified informal promises expose residents to lease disputes and unmanaged e-waste at end of life.',
                plain:
                  'Informal deals risk unfair rent changes and leftover broken panels later.',
              },
              evidenceSourceIds: ['SRC-COMM-RURAL-NOTES'],
            },
          ],
        },
        {
          id: 's3-complete',
          isTerminal: true,
          summary: {
            standard:
              'Stage 3 Complete: Dual-use siting and transparent governance safeguarded land and community trust. Final stage: make sure every household shares the benefits.',
            plain:
              'Stage 3 Done: Shared solar is placed carefully without taking good farmland. Now let us make sure every family can afford power.',
          },
        },
      ],
    },
    {
      id: 'stage-4-energy-access',
      order: 4,
      domain: 'tariff_equity_access',
      title: {
        standard: 'Stage 4: Affordability, Energy Access & Citizen Redressal',
        plain: 'Stage 4: Fair Bills & Helping Every Home Stay Powered',
        i18nKey: 'energySim.stage4Title',
      },
      objective: {
        standard:
          'Ensure renters, shaded homes, and low-income families receive clean-energy bill relief and accessible DISCOM support.',
        plain:
          'Make sure renters, elders, and low-income families share solar savings and get easy help when bills or power go wrong.',
      },
      entryNodeId: 's4-inclusion',
      nodes: [
        {
          id: 's4-inclusion',
          isTerminal: false,
          prompt: {
            standard:
              'Roughly 40% of synthetic ward households are tenants or live under shaded roofs. How should they participate in clean-energy savings?',
            plain:
              'Many families rent their homes or have shaded roofs. How can they also benefit from local solar?',
          },
          preferredOptionId: 's4-virtual-net-lifeline',
          preferredEvidenceSummary: {
            standard:
              'Virtual / group net-metering shares from community canopies paired with targeted lifeline-slab protection ensure renters and vulnerable homes see bill relief without needing roof ownership.',
            plain:
              'Sharing credits from community solar panels lets renters and shaded homes lower their electricity bills too.',
          },
          hints: [
            {
              id: 'hint-s4-1',
              text: {
                standard:
                  'Community solar bill credits can be linked to electricity consumer numbers via virtual net metering where state regulations permit, without requiring roof ownership.',
                plain:
                  'Shared solar credits can reduce a tenant’s monthly meter bill even if they do not own a roof.',
              },
            },
          ],
          options: [
            {
              id: 's4-virtual-net-lifeline',
              label: {
                standard:
                  'Allocate virtual community-solar bill credits to lifeline/renter meters and preserve cross-subsidized basic units',
                plain:
                  'Give shared solar bill credits to renters and low-use homes while protecting low basic rates',
              },
              points: 25,
              outcomeKind: 'optimal_balance',
              nextNodeId: 's4-redressal',
              metricDeltas: {
                rooftopSolar: 4,
                gridReliability: 4,
                affordability: 18,
                landUse: 0,
                energyAccess: 20,
              },
              reasoning: {
                standard:
                  'Directly closes the renter-homeowner equity gap while maintaining an affordable lifeline cushion for essential lighting, cooling, and study.',
                plain:
                  'Helps renters and low-income families get lower, fairer bills without needing to own a roof.',
              },
              evidenceSourceIds: ['SRC-UPERC-SOLAR-2023', 'SRC-MOP-ERC-RULES'],
            },
            {
              id: 's4-flat-tariff-hike',
              label: {
                standard:
                  'Remove lifeline slab protections and charge every household a uniform high fixed monthly fee',
                plain:
                  'Remove low-use discounts and charge every home the exact same high monthly fee',
              },
              points: 5,
              outcomeKind: 'system_strain',
              nextNodeId: 's4-redressal',
              metricDeltas: {
                rooftopSolar: 2,
                gridReliability: 2,
                affordability: -22,
                landUse: 0,
                energyAccess: -18,
              },
              reasoning: {
                standard:
                  'Flat fixed fees hit low-consumption households hardest, pushing vulnerable families toward arrears and disconnection.',
                plain:
                  'A high flat fee hurts small-use families the most and risks power disconnections.',
              },
              evidenceSourceIds: ['SRC-MOP-ERC-RULES'],
            },
          ],
        },
        {
          id: 's4-redressal',
          isTerminal: false,
          prompt: {
            standard:
              'Residents report confusing net-metering bills and delays in outage restoration. Which support & grievance setup keeps the transition fair?',
            plain:
              'Some residents find bills confusing or face slow repairs. What support setup helps everyone equally?',
          },
          preferredOptionId: 's4-assisted-multichannel',
          preferredEvidenceSummary: {
            standard:
              'Electricity (Rights of Consumers) Rules require 24x7 toll-free helplines, multiple offline/online complaint channels, transparent itemized bills, and CGRF escalation paths.',
            plain:
              'Providing simple bills, phone helpdesks, and local walk-in support ensures seniors and offline citizens are never locked out.',
          },
          hints: [
            {
              id: 'hint-s4-2',
              text: {
                standard:
                  'App-only portals exclude citizens without smartphones or reliable mobile data.',
                plain:
                  'Phone lines and walk-in desks make sure people without smartphones can still get help.',
              },
            },
          ],
          options: [
            {
              id: 's4-assisted-multichannel',
              label: {
                standard:
                  'Provide plain-language itemized bills, 24x7 helpline + ward helpdesk, and CGRF outage compensation guidance',
                plain:
                  'Offer easy-to-read bills, a phone helpline, local helpdesk, and clear steps to report outages',
              },
              points: 25,
              outcomeKind: 'optimal_balance',
              nextNodeId: 's4-complete',
              metricDeltas: {
                rooftopSolar: 2,
                gridReliability: 8,
                affordability: 10,
                landUse: 0,
                energyAccess: 16,
              },
              reasoning: {
                standard:
                  'Guarantees accessible grievance redressal for elders, persons with disabilities, and low-connectivity households while holding feeder maintenance accountable.',
                plain:
                  'Makes sure everyone—including elders and people offline—can understand their bills and get faults fixed.',
              },
              evidenceSourceIds: ['SRC-MOP-ERC-RULES'],
            },
            {
              id: 's4-app-only-otp',
              label: {
                standard:
                  'Move all billing queries exclusively to a third-party app requiring OTP & Aadhaar upload',
                plain:
                  'Accept complaints only through a private phone app asking for OTPs and ID uploads',
              },
              points: 4,
              outcomeKind: 'system_strain',
              nextNodeId: 's4-complete',
              metricDeltas: {
                rooftopSolar: 0,
                gridReliability: -4,
                affordability: -6,
                landUse: 0,
                energyAccess: -16,
              },
              reasoning: {
                standard:
                  'Digital-only gates and unnecessary sensitive-ID collection exclude offline citizens and increase privacy/scam exposure.',
                plain:
                  'Forcing everyone onto an app with ID uploads locks out offline residents and creates privacy risks.',
              },
              evidenceSourceIds: ['SRC-MOP-ERC-RULES', 'SRC-COMM-RURAL-NOTES'],
            },
          ],
        },
        {
          id: 's4-complete',
          isTerminal: true,
          summary: {
            standard:
              'Transition Plan Complete! Review your five-dimension power mix balance, modeling assumptions, and educational debrief below.',
            plain:
              'All Stages Done! Look at your final neighbourhood power balance, assumptions, and learning summary below.',
          },
        },
      ],
    },
  ],
});
