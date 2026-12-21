/**
 * @file waterCommonsScenarios.js
 * @description Bundled synthetic watershed scenarios, transparent non-forecast assumptions,
 * interactive watershed zones, community reporting pathways, 4-stage branching gameplay,
 * and dated official/unverified source citations for the Local Water Commons Simulation (#3538).
 */

import {
  SIMULATOR_MODES,
  SOURCE_TYPES,
  VERIFICATION_STATUSES,
  WATER_COMMONS_SCHEMA_VERSION,
} from './waterCommonsSchema.js';

export const WATER_COMMONS_DATA_VERSION = '2026.12.1';

export const WATER_COMMONS_SOURCES = {
  'SRC-JJM-WQMIS-2024': {
    id: 'SRC-JJM-WQMIS-2024',
    title: 'Jal Jeevan Mission Operational Guidelines & WQMIS Field Test Kit Protocol',
    authorityName: 'Department of Drinking Water and Sanitation, Ministry of Jal Shakti',
    jurisdiction: 'India (National)',
    effectiveDate: '2024-02-01',
    reviewedAt: '2026-10-15',
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    official: true,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    url: 'https://jaljeevanmission.gov.in',
    summary:
      'Establishes Village Water & Sanitation Committee (VWSC) community water testing using Field Test Kits (FTKs) and public Water Quality Management Information System (WQMIS) escalation.',
  },
  'SRC-BIS-10500-2024': {
    id: 'SRC-BIS-10500-2024',
    title: 'IS 10500:2012 Drinking Water Quality Norms & CPHEEO Operation Manual',
    authorityName: 'Bureau of Indian Standards (BIS) & CPHEEO, MoHUA',
    jurisdiction: 'India (National)',
    effectiveDate: '2024-06-01',
    reviewedAt: '2026-10-20',
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    official: true,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    url: 'https://cpheeo.gov.in',
    summary:
      'Defines acceptable and permissible thresholds for turbidity, residual chlorine, nitrates, fluoride, and bacterial contamination, plus flushing and isolation protocols.',
  },
  'SRC-ATAL-BHUJAL-2025': {
    id: 'SRC-ATAL-BHUJAL-2025',
    title: 'Atal Bhujal Yojana Community Water Budgeting & Aquifer Recharge Guide',
    authorityName: 'Ministry of Jal Shakti & Central Ground Water Board (CGWB)',
    jurisdiction: 'India (Participatory States)',
    effectiveDate: '2025-04-01',
    reviewedAt: '2026-11-05',
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    official: true,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    url: 'https://ataljal.mowr.gov.in',
    summary:
      'Guides community-led groundwater budgeting, seasonal piezometer monitoring, check-dam desilting, and shared recharge before adding new deep borewells.',
  },
  'SRC-AMRUT2-NRW-2025': {
    id: 'SRC-AMRUT2-NRW-2025',
    title: 'AMRUT 2.0 Urban Non-Revenue Water (NRW) & Equitable Supply Advisory',
    authorityName: 'Ministry of Housing and Urban Affairs (MoHUA)',
    jurisdiction: 'India (Urban Local Bodies)',
    effectiveDate: '2025-01-15',
    reviewedAt: '2026-11-10',
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    official: true,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    url: 'https://mohua.gov.in',
    summary:
      'Covers District Metered Areas (DMAs), active pipe leakage repair, equitable pressure zoning for tail-end households, and 135 LPCD urban service benchmarks.',
  },
  'SRC-STATE-GW-2022': {
    id: 'SRC-STATE-GW-2022',
    title: 'State Groundwater Extraction & Borewell Registration Circular (2022)',
    authorityName: 'State Ground Water Department (Illustrative Reference)',
    jurisdiction: 'State Groundwater Authority (India)',
    effectiveDate: '2022-07-01',
    reviewedAt: '2025-03-10',
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    official: true,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    url: 'https://cgwb.gov.in',
    summary:
      'Older borewell spacing and depth registration advisory flagged as stale (>180 days since last verification) pending current state notification check.',
  },
  'SRC-COMM-TANKER-NOTES': {
    id: 'SRC-COMM-TANKER-NOTES',
    title: 'Unverified Ward Tanker & Borewell Anecdotal Log',
    authorityName: 'Fictional Local Watershed Forum (Unverified)',
    jurisdiction: 'Neerpur Sample Basin (Synthetic)',
    effectiveDate: '2026-09-01',
    reviewedAt: '2026-10-01',
    sourceType: SOURCE_TYPES.UNVERIFIED_COMMUNITY,
    official: false,
    verificationStatus: VERIFICATION_STATUSES.UNVERIFIED,
    url: '',
    summary:
      'Illustrative unverified resident rumour log claiming overnight chlorine taste and private borewell recovery. Treated strictly as unverified until lab-tested.',
  },
};

export const WATER_COMMONS_ASSUMPTIONS = [
  {
    id: 'ASM-RECHARGE-RATE',
    isForecast: false,
    parameter: {
      standard: 'Monsoon Catchment Recharge Efficiency',
      plain: 'How Much Rain Soaks Underground',
    },
    assumedValue: '24% of seasonal runoff',
    unit: 'illustrative share',
    rationale: {
      standard:
        'Uses a simplified synthetic retention factor when check dams and recharge trenches are maintained; real aquifer yield depends on local geology and rainfall.',
      plain:
        'Assumes clean check dams and soak pits help about a quarter of rainwater soak into the ground. Real soil and rock vary by village or ward.',
    },
  },
  {
    id: 'ASM-PIPE-NRW',
    isForecast: false,
    parameter: {
      standard: 'Baseline Non-Revenue Water (Pipe Leakage)',
      plain: 'Water Lost Through Broken Pipes',
    },
    assumedValue: '32% baseline loss',
    unit: '% of pumped supply',
    rationale: {
      standard:
        'Models typical un-metered distribution loss before District Metered Area (DMA) valve repairs; not an audit of any real municipal utility.',
      plain:
        'Starts the game assuming about one-third of piped water leaks out before reaching homes unless joints and valves are fixed.',
    },
  },
  {
    id: 'ASM-SAFE-LPCD',
    isForecast: false,
    parameter: {
      standard: 'Household Basic Sufficiency Benchmark',
      plain: 'Minimum Daily Water Per Person',
    },
    assumedValue: '55 rural / 135 urban',
    unit: 'LPCD (synthetic norm)',
    rationale: {
      standard:
        'Reflects standard JJM (55 LPCD) and CPHEEO/AMRUT (135 LPCD) reference norms to score household supply and equity trade-offs.',
      plain:
        'Uses national daily water targets (55 litres per person in villages, 135 in cities) to show whether tail-end homes get enough.',
    },
  },
  {
    id: 'ASM-CONTAM-BUFFER',
    isForecast: false,
    parameter: {
      standard: 'Contamination Response Window',
      plain: 'Time Needed to Make Water Safe',
    },
    assumedValue: '24-hour isolation & FTK check',
    unit: 'synthetic response step',
    rationale: {
      standard:
        'Assumes temporary line isolation, lab confirmation, and safe alternate supply prevent secondary exposure during sewage cross-connection alerts.',
      plain:
        'Assumes shutting the contaminated valve right away and testing samples stops dirty water from reaching families.',
    },
  },
  {
    id: 'ASM-EQUITY-TAILEND',
    isForecast: false,
    parameter: {
      standard: 'Tail-End Pressure & Lifeline Equity Weight',
      plain: 'Fair Pressure for Far-End Homes',
    },
    assumedValue: '40% pressure-balance floor',
    unit: 'relative equity index',
    rationale: {
      standard:
        'Prevents high-demand upstream taps from draining pressure away from low-income or tail-end settlements during peak summer draw.',
      plain:
        'Makes sure homes at the far end of the pipe still get water when richer or upstream areas turn on their taps.',
    },
  },
];

export const WATER_COMMONS_ZONES = [
  {
    id: 'zone-catchment',
    kind: 'catchment',
    linkedStageId: 'stage-1-watershed-groundwater',
    name: {
      standard: 'Upper Catchment & Check-Dam Bund',
      plain: 'Hillside Rainwater Pond & Bund',
    },
    roleSummary: {
      standard:
        'Captures monsoon surface runoff to slow erosion and feed shallow percolation trenches before water leaves the basin.',
      plain:
        'Catches rainwater from higher ground so it can soak into the soil instead of washing away.',
    },
    riskIndicator: {
      standard: 'Siltation and encroached drainage channels cut recharge efficiency sharply.',
      plain: 'If mud fills the pond or drains are blocked, underground water drops fast.',
    },
    reportingChannel: {
      standard: 'Gram Panchayat / Minor Irrigation & ULB Lake Cell',
      plain: 'Report blocked drains or silt buildup to the Panchayat or city lake office.',
    },
  },
  {
    id: 'zone-aquifer',
    kind: 'aquifer',
    linkedStageId: 'stage-1-watershed-groundwater',
    name: {
      standard: 'Shared Unconfined Aquifer & Borewells',
      plain: 'Underground Water Table & Borewells',
    },
    roleSummary: {
      standard:
        'Supplies community handpumps and agricultural/ward borewells; shared underground storage responds slowly to over-pumping.',
      plain:
        'Feeds handpumps and borewells across the whole area—if one group pumps too much, everyone’s wells run low.',
    },
    riskIndicator: {
      standard: 'Unregulated deep drilling causes summer drawdown and dry community handpumps.',
      plain: 'Drilling deeper private borewells dries up nearby public handpumps.',
    },
    reportingChannel: {
      standard: 'VWSC Water Budgeting Register / State Groundwater Cell',
      plain: 'Log falling well levels with the Village Water Committee or Groundwater office.',
    },
  },
  {
    id: 'zone-distribution',
    kind: 'distribution',
    linkedStageId: 'stage-2-leakage-distribution',
    name: {
      standard: 'Distribution Mains, Sluice Valves & Overhead Tank',
      plain: 'Main Water Pipes, Valves & Storage Tank',
    },
    roleSummary: {
      standard:
        'Carries treated water from the overhead reservoir to ward lanes through pressure-zoned District Metered Areas.',
      plain:
        'Brings clean water from the big tank through street pipes and control valves.',
    },
    riskIndicator: {
      standard: 'Cracked joints and leaky sluice valves waste treated water and suck in drain sewage when pressure drops.',
      plain: 'Broken pipes waste water and can pull dirty drain water inside when pressure is low.',
    },
    reportingChannel: {
      standard: 'Municipal Water Engineering Helpline / Standpost Repair Desk',
      plain: 'Report burst pipes or broken standposts to the municipal water repair desk.',
    },
  },
  {
    id: 'zone-quality-node',
    kind: 'quality_node',
    linkedStageId: 'stage-3-contamination-reporting',
    name: {
      standard: 'Public Standpost & Water Quality Sampling Point',
      plain: 'Public Tap & Water Testing Point',
    },
    roleSummary: {
      standard:
        'Primary sentinel point where trained community testers check turbidity, residual chlorine, nitrates, and coliform bacteria.',
      plain:
        'Key public tap where local volunteers or staff test if water is clear, disinfected, and safe.',
    },
    riskIndicator: {
      standard: 'Odour, muddiness, or positive coliform tests require immediate isolation and public advisory.',
      plain: 'Cloudy or smelly water means families must be warned and samples sent to a lab.',
    },
    reportingChannel: {
      standard: 'JJM WQMIS / Municipal Water Quality Lab & Ward Health Officer',
      plain: 'Submit sample alerts to the public water testing lab and ward health officer.',
    },
  },
  {
    id: 'zone-household-cluster',
    kind: 'household_cluster',
    linkedStageId: 'stage-4-demand-equity',
    name: {
      standard: 'Tail-End Household Cluster & Informal Settlement',
      plain: 'Far-End Homes & Shared Standpost Lane',
    },
    roleSummary: {
      standard:
        'Receives piped supply last along the hydraulic gradient; first to lose pressure if upstream demand spikes.',
      plain:
        'Homes at the far end of the pipe that lose water first if upstream users take too much.',
    },
    riskIndicator: {
      standard: 'Low pressure forces costly private tanker reliance and unequal time burden on households.',
      plain: 'When taps run dry here, families spend extra money and hours waiting for tankers.',
    },
    reportingChannel: {
      standard: 'Ward Grievance Portal / Public Water Tanker & Equity Desk',
      plain: 'Report dry-tap schedules or unfair rationing to the ward water grievance desk.',
    },
  },
];

export const WATER_COMMONS_REPORTING_PATHWAYS = [
  {
    id: 'pathway-leakage-ward',
    sourceId: 'SRC-AMRUT2-NRW-2025',
    internalRoute: '/water-standpost-repair',
    issueType: {
      standard: 'Visible Pipe Leakage, Valve Failure or Broken Standpost',
      plain: 'Leaking Street Pipe or Broken Public Tap',
    },
    firstPointOfContact: {
      standard: 'Ward Junior Engineer (Water Supply) / ULB 24x7 Citizen Helpline or Gram Panchayat Pump Operator',
      plain: 'Ward water engineer, city helpline, or village pump operator',
    },
    escalationChannel: {
      standard: 'Municipal Commissioner Public Grievance Cell / State Urban Water Portal if unresolved past SLA',
      plain: 'City grievance portal or state water helpline if not fixed on time',
    },
    evidenceToCollect: {
      standard: 'Landmark or pole number, photo of active leak, approximate hours of loss — zero personal IDs required.',
      plain: 'Nearby landmark, photo of the leak, and how long it has leaked — no ID documents needed.',
    },
  },
  {
    id: 'pathway-contamination-lab',
    sourceId: 'SRC-JJM-WQMIS-2024',
    internalRoute: '/water-quality',
    issueType: {
      standard: 'Turbidity, Foul Odour, Sewage Intrusion or Contamination Alert',
      plain: 'Dirty, Smelly or Unsafe Drinking Water',
    },
    firstPointOfContact: {
      standard: 'VWSC Field Test Kit (FTK) volunteer / Municipal Water Quality Testing Laboratory (WQMIS)',
      plain: 'Village water test kit volunteer or municipal water testing lab',
    },
    escalationChannel: {
      standard: 'District Water & Sanitation Mission / State Pollution Control Board (if industrial effluent suspected)',
      plain: 'District water mission or State Pollution Control Board for factory waste',
    },
    evidenceToCollect: {
      standard: 'Standpost/source code, sample date & time, colour/odour note, and FTK or lab test strip reading.',
      plain: 'Tap location, date and time, colour/smell note, and field test strip result.',
    },
  },
  {
    id: 'pathway-groundwater-vwsc',
    sourceId: 'SRC-ATAL-BHUJAL-2025',
    internalRoute: '/waterbody-restoration',
    issueType: {
      standard: 'Rapid Aquifer Drawdown, Check-Dam Siltation or Encroached Recharge Zone',
      plain: 'Drying Borewells or Blocked Rainwater Pond',
    },
    firstPointOfContact: {
      standard: 'Village Water & Sanitation Committee (VWSC) / Urban Waterbody & Lake Protection Cell',
      plain: 'Village Water Committee or local lake protection office',
    },
    escalationChannel: {
      standard: 'Block/District Groundwater Nodal Officer or State Wetland/Waterbody Authority',
      plain: 'District groundwater officer or state waterbody authority',
    },
    evidenceToCollect: {
      standard: 'Seasonal depth-to-water log (piezometer or well depth), catchment photo, and community meeting minutes.',
      plain: 'Well water-level notes, photo of the pond/drain, and community meeting notes.',
    },
  },
  {
    id: 'pathway-equitable-supply',
    sourceId: 'SRC-BIS-10500-2024',
    internalRoute: '/water-tanker',
    issueType: {
      standard: 'Chronic Tail-End Low Pressure or Unfair Summer Tanker Allocation',
      plain: 'Far-End Homes Not Getting Water or Fair Tankers',
    },
    firstPointOfContact: {
      standard: 'Ward Water Supply Roster Desk / Municipal Emergency Tanker Dispatch Helpline',
      plain: 'Ward water timing desk or official municipal tanker helpline',
    },
    escalationChannel: {
      standard: 'ULB Citizen Charter Grievance Officer / State Public Grievance Redressal Portal',
      plain: 'Municipal Citizen Charter officer or state public grievance portal',
    },
    evidenceToCollect: {
      standard: 'Lane/basti name, scheduled vs actual supply hours, and tanker roster slip or tracking ID.',
      plain: 'Street name, promised vs actual water timings, and official tanker slip number.',
    },
  },
];

export const WATER_COMMONS_SCENARIOS = {
  'BASIN-PERIURBAN-01': {
    id: 'BASIN-PERIURBAN-01',
    synthetic: true,
    availability: 'available',
    jurisdiction: 'Neerpur Municipal Ward Cluster (Synthetic Model)',
    effectiveDate: '2026-10-15',
    label: {
      standard: 'Neerpur Peri-Urban Watershed (Synthetic #01)',
      plain: 'Neerpur Town & Fringe Colony (Sample #01)',
    },
    summary: {
      standard:
        'A fast-growing peri-urban basin combining an upstream silted check-dam, 140 shared/private borewells, ageing ward distribution mains, and a tail-end basti experiencing low pressure.',
      plain:
        'A growing town area where borewells are dropping, old street pipes leak, and far-end homes struggle to get clean water.',
    },
    basinProfile: {
      caseCode: 'SYN-WTR-2026-01',
      populationServed: '3,400 synthetic households (piped + standpost mix)',
      baselineLoss: '32% illustrative pipe leakage + seasonal aquifer drawdown',
      keyTension: 'Preventing contamination & borewell collapse while reaching tail-end homes fairly',
    },
    baselineMetrics: {
      watershedRecharge: 36,
      leakageControl: 34,
      waterQuality: 48,
      householdSupply: 46,
      accessEquity: 38,
    },
    verifiedSourceIds: [
      'SRC-JJM-WQMIS-2024',
      'SRC-BIS-10500-2024',
      'SRC-ATAL-BHUJAL-2025',
      'SRC-AMRUT2-NRW-2025',
    ],
  },
  'BASIN-RURAL-02': {
    id: 'BASIN-RURAL-02',
    synthetic: true,
    availability: 'available',
    jurisdiction: 'Jalgaon Gram Panchayat Basin (Synthetic Model)',
    effectiveDate: '2026-10-15',
    label: {
      standard: 'Jalgaon Gram Panchayat Tank-Watershed (Synthetic #02)',
      plain: 'Jalgaon Village Pond & Handpump Area (Sample #02)',
    },
    summary: {
      standard:
        'A rain-fed Gram Panchayat watershed with a community percolation tank, Jal Jeevan Mission piped standposts, and rising summer nitrate risk near agricultural runoff.',
      plain:
        'A village watershed relying on a shared rain pond and piped taps that faces summer water shortage and farm runoff alerts.',
    },
    basinProfile: {
      caseCode: 'SYN-WTR-2026-02',
      populationServed: '1,250 synthetic rural households',
      baselineLoss: '24% illustrative conveyance loss + 1.8m summer water-table drop',
      keyTension: 'Coordinating VWSC water budgeting, tank desilting, and FTK quality alerts',
    },
    baselineMetrics: {
      watershedRecharge: 44,
      leakageControl: 46,
      waterQuality: 42,
      householdSupply: 40,
      accessEquity: 44,
    },
    verifiedSourceIds: ['SRC-JJM-WQMIS-2024', 'SRC-ATAL-BHUJAL-2025', 'SRC-BIS-10500-2024'],
  },
  'BASIN-COASTAL-03': {
    id: 'BASIN-COASTAL-03',
    synthetic: true,
    availability: 'unavailable',
    label: {
      standard: 'Lavanpur Coastal Salinity Basin (Pending Verification)',
      plain: 'Lavanpur Coastal Area (Data Not Ready)',
    },
    summary: {
      standard:
        'Placeholder synthetic coastal-aquifer scenario awaiting verified salinity intrusion thresholds and state coastal water-board parameters.',
      plain:
        'A sample coastal area that is paused until official salt-water safety numbers are checked.',
    },
    unavailableReason: {
      standard:
        'Coastal brackish-water desalination tariffs and tidal-salinity recharge curves are currently unverified for this dataset version. Switch to an available synthetic watershed to continue.',
      plain:
        'We do not yet have checked safety rules for coastal salt-water intrusion in this sample. Please switch to another sample watershed.',
    },
  },
};

export const WATER_COMMONS_LEVELS = [
  {
    id: 'stage-1-watershed-groundwater',
    order: 1,
    domain: 'watershed_groundwater',
    title: {
      standard: 'Stage 1: Watershed Recharge & Groundwater Use',
      plain: 'Stage 1: Catching Rain & Sharing Underground Water',
      i18nKey: 'waterCommons.stage1Title',
    },
    objective: {
      standard:
        'Stabilise seasonal groundwater recharge before extraction outpaces replenishment across shared community wells.',
      plain:
        'Help rainwater soak into the ground and stop borewells from draining everyone’s wells.',
    },
    entryNodeId: 's1-catchment-recharge',
    nodes: [
      {
        id: 's1-catchment-recharge',
        prompt: {
          standard:
            'Pre-monsoon checks show the upper catchment bund is 40% silted and storm drains bypass the percolation trenches. Which watershed action comes first?',
          plain:
            'Before the rains, mud fills almost half of the hillside pond and drains carry rainwater away from soak pits. What should the community do first?',
        },
        hints: [
          {
            id: 'hint-s1-1',
            text: {
              standard:
                'Atal Bhujal Yojana guidance prioritizes restoring natural recharge structures and clearing silt traps before investing in deeper extraction.',
              plain:
                'Clearing mud from ponds and soak pits lets rain refill the underground water naturally before drilling anything deeper.',
            },
          },
        ],
        preferredOptionId: 's1-desilt-trenches',
        preferredEvidenceSummary: {
          standard:
            'Desilting check dams, clearing contour trenches, and adding rooftop/institutional recharge pits expands shallow aquifer storage without worsening downstream scarcity.',
          plain:
            'Cleaning out the pond and rainwater soak pits refills underground water for all nearby wells safely.',
        },
        options: [
          {
            id: 's1-desilt-trenches',
            label: {
              standard: 'Desilt the check-dam bund, clear recharge trenches, and log pre-monsoon well depths',
              plain: 'Clean mud from the pond, open soak trenches, and record well water levels',
            },
            points: 25,
            outcomeKind: 'optimal_balance',
            metricDeltas: {
              watershedRecharge: 20,
              leakageControl: 2,
              waterQuality: 6,
              householdSupply: 6,
              accessEquity: 8,
            },
            reasoning: {
              standard:
                'Restoring catchment permeability captures monsoon runoff into shallow aquifers, lifting summer water tables for both community handpumps and downstream wells.',
              plain:
                'Clean ponds and trenches help monsoon rain soak underground, keeping community handpumps working longer in summer.',
            },
            nextNodeId: 's1-borewell-governance',
            evidenceSourceIds: ['SRC-ATAL-BHUJAL-2025'],
          },
          {
            id: 's1-deep-borewells',
            label: {
              standard: 'Drill three deeper 450-ft public borewells immediately to offset low recharge',
              plain: 'Drill three much deeper borewells right away without fixing the pond',
            },
            points: 5,
            outcomeKind: 'system_strain',
            metricDeltas: {
              watershedRecharge: -12,
              leakageControl: 0,
              waterQuality: -4,
              householdSupply: 8,
              accessEquity: -10,
            },
            reasoning: {
              standard:
                'Chasing a falling water table with deeper borewells gives short-term pumping relief while accelerating aquifer depletion and drying shallow handpumps used by lower-income households.',
              plain:
                'Deep borewells pump water quickly at first, but they pull water away from shallower community handpumps.',
            },
            nextNodeId: 's1-borewell-governance',
            evidenceSourceIds: ['SRC-ATAL-BHUJAL-2025', 'SRC-STATE-GW-2022'],
          },
          {
            id: 's1-concrete-lining',
            label: {
              standard: 'Concretize the entire catchment channel to move stormwater out of the ward faster',
              plain: 'Pave the drainage stream with concrete so rainwater leaves the area fast',
            },
            points: 10,
            outcomeKind: 'tradeoff_caution',
            metricDeltas: {
              watershedRecharge: -8,
              leakageControl: 4,
              waterQuality: -2,
              householdSupply: 0,
              accessEquity: -4,
            },
            reasoning: {
              standard:
                'Concretized channels speed up drainage but seal off groundwater percolation, sacrificing dry-season aquifer reserves.',
              plain:
                'Concrete drains push water away fast, so very little rain soaks into the ground for summer.',
            },
            nextNodeId: 's1-borewell-governance',
            evidenceSourceIds: ['SRC-ATAL-BHUJAL-2025'],
          },
        ],
      },
      {
        id: 's1-borewell-governance',
        prompt: {
          standard:
            'Summer groundwater extraction is exceeding annual recharge by 18%. How should the basin manage shared aquifer withdrawals?',
          plain:
            'In summer, people pump out 18% more underground water than the rain replaces. How should the community manage shared borewells?',
        },
        hints: [
          {
            id: 'hint-s1-2',
            text: {
              standard:
                'Participatory water budgeting lets the VWSC/ward committee publish seasonal water levels and coordinate crop/commercial shifts rather than relying on unverified rumours.',
              plain:
                'Sharing clear water-level readings and agreeing on fair seasonal rules works better than guessing or ignoring overuse.',
            },
          },
        ],
        preferredOptionId: 's1-water-budget',
        preferredEvidenceSummary: {
          standard:
            'Publishing a participatory seasonal water budget, prioritising drinking-water source protection zones, and scheduling shared pumping caps protects drinking security first.',
          plain:
            'A shared seasonal water budget protects drinking water wells first and prevents neighbours from over-pumping.',
        },
        options: [
          {
            id: 's1-water-budget',
            label: {
              standard: 'Adopt a participatory water budget protecting drinking-water source zones first',
              plain: 'Create a shared water budget that protects drinking-water wells first',
            },
            points: 25,
            outcomeKind: 'optimal_balance',
            metricDeltas: {
              watershedRecharge: 16,
              leakageControl: 4,
              waterQuality: 6,
              householdSupply: 8,
              accessEquity: 12,
            },
            reasoning: {
              standard:
                'Transparent groundwater budgeting aligns pump hours with measured aquifer levels and legally prioritises domestic drinking-water sources during lean months.',
              plain:
                'Tracking well levels together and protecting drinking sources keeps taps and handpumps reliable for every family.',
            },
            nextNodeId: 's1-complete',
            evidenceSourceIds: ['SRC-ATAL-BHUJAL-2025', 'SRC-JJM-WQMIS-2024'],
          },
          {
            id: 's1-unverified-rumour',
            label: {
              standard: 'Increase commercial tanker borewell pumping based on unverified forum recovery claims',
              plain: 'Pump extra commercial tanker water based on unverified local rumours',
            },
            points: 5,
            outcomeKind: 'system_strain',
            metricDeltas: {
              watershedRecharge: -14,
              leakageControl: -2,
              waterQuality: -6,
              householdSupply: -4,
              accessEquity: -12,
            },
            reasoning: {
              standard:
                'Acting on unverified anecdotal claims accelerates drawdown and concentrates water access through high-priced private tankers.',
              plain:
                'Relying on unverified rumours drains underground water faster and leaves families paying more for tankers.',
            },
            nextNodeId: 's1-complete',
            evidenceSourceIds: ['SRC-COMM-TANKER-NOTES', 'SRC-ATAL-BHUJAL-2025'],
          },
          {
            id: 's1-flat-pump-hours',
            label: {
              standard: 'Cut power for all agricultural and domestic wells equally without protecting drinking sources',
              plain: 'Turn off all wells equally without sparing drinking-water pumps',
            },
            points: 15,
            outcomeKind: 'tradeoff_caution',
            metricDeltas: {
              watershedRecharge: 8,
              leakageControl: 0,
              waterQuality: 0,
              householdSupply: -8,
              accessEquity: -6,
            },
            reasoning: {
              standard:
                'Blanket cuts slow extraction slightly but penalise public drinking standposts alongside high-volume commercial pumping.',
              plain:
                'Cutting every well the same way slows pumping, but it also cuts off public drinking taps unfairly.',
            },
            nextNodeId: 's1-complete',
            evidenceSourceIds: ['SRC-ATAL-BHUJAL-2025', 'SRC-STATE-GW-2022'],
          },
        ],
      },
      {
        id: 's1-complete',
        isTerminal: true,
        summary: {
          standard:
            'Stage 1 complete. You balanced catchment recharge maintenance with participatory groundwater budgeting.',
          plain:
            'Stage 1 complete. You saw how cleaning recharge ponds and sharing a water budget protect underground water.',
        },
      },
    ],
  },
  {
    id: 'stage-2-leakage-distribution',
    order: 2,
    domain: 'leakage_distribution',
    title: {
      standard: 'Stage 2: Distribution Leakage & Non-Revenue Water',
      plain: 'Stage 2: Finding & Fixing Leaking Pipes',
      i18nKey: 'waterCommons.stage2Title',
    },
    objective: {
      standard:
        'Reduce pipe leakage and pressure drops so treated water reaches households safely instead of draining underground.',
      plain:
        'Stop treated water from leaking out of street pipes so clean water reaches every lane.',
    },
    entryNodeId: 's2-leak-detection',
    nodes: [
      {
        id: 's2-leak-detection',
        prompt: {
          standard:
            'Overhead tank outflow logs show 32% of treated water never reaches household meters or public standposts. What is the most effective first step?',
          plain:
            'Water leaving the main tank is 32% higher than what reaches homes and public taps. What should happen first?',
        },
        hints: [
          {
            id: 'hint-s2-1',
            text: {
              standard:
                'AMRUT 2.0 NRW guidance pairs District Metered Area (DMA) night-flow checks with targeted repair of leaking valves and standpost joints.',
              plain:
                'Measuring night-time flow by street zone shows exactly where pipes are leaking so crews fix the worst spots first.',
            },
          },
        ],
        preferredOptionId: 's2-dma-leak-audit',
        preferredEvidenceSummary: {
          standard:
            'Zone-wise bulk metering (DMA night-flow audit) combined with rapid valve/standpost repair recovers lost treated water and cuts sewage-suction risk during depressurised hours.',
          plain:
            'Checking street zones at night and fixing broken valves saves huge amounts of clean water and keeps dirt out of pipes.',
        },
        options: [
          {
            id: 's2-dma-leak-audit',
            label: {
              standard: 'Run zone-wise night-flow audits (DMAs) and fix leaking mains & standpost valves first',
              plain: 'Check pipes by street zone at night and repair broken valves and public taps first',
            },
            points: 25,
            outcomeKind: 'optimal_balance',
            metricDeltas: {
              watershedRecharge: 6,
              leakageControl: 24,
              waterQuality: 10,
              householdSupply: 14,
              accessEquity: 10,
            },
            reasoning: {
              standard:
                'Targeted leak detection and valve repair lowers Non-Revenue Water immediately, boosts tail-end pressure, and reduces extra pumping from the aquifer.',
              plain:
                'Fixing the biggest pipe leaks adds more water for homes right away without pumping extra underground water.',
            },
            nextNodeId: 's2-pressure-zoning',
            evidenceSourceIds: ['SRC-AMRUT2-NRW-2025'],
          },
          {
            id: 's2-boost-pump-pressure',
            label: {
              standard: 'Increase booster pump pressure from the tank without repairing existing pipe cracks',
              plain: 'Pump water harder through the old pipes without fixing any cracks',
            },
            points: 5,
            outcomeKind: 'system_strain',
            metricDeltas: {
              watershedRecharge: -6,
              leakageControl: -14,
              waterQuality: -4,
              householdSupply: -4,
              accessEquity: -6,
            },
            reasoning: {
              standard:
                'Raising pressure in un-repaired mains widens cracks, increases burst frequency, and wastes even more treated water before it reaches far lanes.',
              plain:
                'Pushing water harder through broken pipes makes leaks burst wider and wastes even more water.',
            },
            nextNodeId: 's2-pressure-zoning',
            evidenceSourceIds: ['SRC-AMRUT2-NRW-2025'],
          },
          {
            id: 's2-replace-meters-only',
            label: {
              standard: 'Focus solely on replacing household meters while deferring main-line valve repairs',
              plain: 'Only change house water meters and wait to fix main street pipes',
            },
            points: 15,
            outcomeKind: 'tradeoff_caution',
            metricDeltas: {
              watershedRecharge: 0,
              leakageControl: 6,
              waterQuality: 0,
              householdSupply: 4,
              accessEquity: 2,
            },
            reasoning: {
              standard:
                'Household meters help billing accuracy, but physical water loss continues unabated until distribution mains and standpost valves are repaired.',
              plain:
                'New meters improve billing, but water keeps leaking into the ground until street pipes are repaired.',
            },
            nextNodeId: 's2-pressure-zoning',
            evidenceSourceIds: ['SRC-AMRUT2-NRW-2025'],
          },
        ],
      },
      {
        id: 's2-pressure-zoning',
        prompt: {
          standard:
            'Residents report two broken public standposts and an overflowing street valve, yet some hesitate to file complaints fearing personal ID checks. How should reporting be structured?',
          plain:
            'Two public taps are broken and a street valve is flooding, but neighbours worry they will need Aadhaar or IDs to complain. How should reporting work?',
        },
        hints: [
          {
            id: 'hint-s2-2',
            text: {
              standard:
                'Public infrastructure repair tickets only need the asset landmark/ID and issue description—never Aadhaar, bank details, or sensitive documents.',
              plain:
                'Reporting a broken public tap only needs the location and problem—never personal IDs or bank details.',
            },
          },
        ],
        preferredOptionId: 's2-anonymous-repair-pathway',
        preferredEvidenceSummary: {
          standard:
            'Publishing a clear ward repair pathway with landmark-based ticketing, SLA timelines, and zero personal-ID requirement speeds up community leak reporting safely.',
          plain:
            'Letting anyone report a leak with just the street landmark and no personal IDs gets leaks reported and fixed much faster.',
        },
        options: [
          {
            id: 's2-anonymous-repair-pathway',
            label: {
              standard: 'Use landmark-based ward repair tickets with public SLA tracking and zero personal ID checks',
              plain: 'Allow leak reports with just the street landmark and repair timeline—no ID needed',
            },
            points: 25,
            outcomeKind: 'optimal_balance',
            metricDeltas: {
              watershedRecharge: 4,
              leakageControl: 16,
              waterQuality: 6,
              householdSupply: 10,
              accessEquity: 12,
            },
            reasoning: {
              standard:
                'Low-barrier civic reporting catches standpost and valve failures early while safeguarding resident privacy.',
              plain:
                'Easy, privacy-safe reporting helps repair teams find leaks quickly before weeks of water are lost.',
            },
            nextNodeId: 's2-complete',
            evidenceSourceIds: ['SRC-AMRUT2-NRW-2025', 'SRC-JJM-WQMIS-2024'],
          },
          {
            id: 's2-require-kyc-leak',
            label: {
              standard: 'Require Aadhaar verification and utility bill uploads before logging any street leak ticket',
              plain: 'Require Aadhaar and bill uploads before anyone can report a street pipe leak',
            },
            points: 5,
            outcomeKind: 'system_strain',
            metricDeltas: {
              watershedRecharge: 0,
              leakageControl: -10,
              waterQuality: -4,
              householdSupply: -6,
              accessEquity: -12,
            },
            reasoning: {
              standard:
                'Demanding sensitive IDs blocks tenants, migrants, and passers-by from reporting public leaks, leaving pipes broken longer.',
              plain:
                'Asking for Aadhaar stops tenants and neighbours from reporting public leaks, so water keeps wasting.',
            },
            nextNodeId: 's2-complete',
            evidenceSourceIds: ['SRC-AMRUT2-NRW-2025'],
          },
          {
            id: 's2-quarterly-sweep',
            label: {
              standard: 'Wait for a quarterly municipal inspection instead of accepting resident leak alerts',
              plain: 'Skip resident reports and inspect pipes only once every three months',
            },
            points: 12,
            outcomeKind: 'tradeoff_caution',
            metricDeltas: {
              watershedRecharge: 0,
              leakageControl: -4,
              waterQuality: -2,
              householdSupply: 0,
              accessEquity: -2,
            },
            reasoning: {
              standard:
                'Periodic sweeps catch chronic breaks eventually, but active leaks waste thousands of litres between inspections.',
              plain:
                'Waiting three months lets broken taps and valves waste huge amounts of water in between checks.',
            },
            nextNodeId: 's2-complete',
            evidenceSourceIds: ['SRC-AMRUT2-NRW-2025'],
          },
        ],
      },
      {
        id: 's2-complete',
        isTerminal: true,
        summary: {
          standard:
            'Stage 2 complete. You connected zone-wise leakage audits with privacy-safe community repair reporting.',
          plain:
            'Stage 2 complete. You saw how checking leaks by street zone and making reporting easy saves clean water.',
        },
      },
    ],
  },
  {
    id: 'stage-3-contamination-reporting',
    order: 3,
    domain: 'contamination_reporting',
    title: {
      standard: 'Stage 3: Contamination Alerts & Quality Reporting',
      plain: 'Stage 3: Spotting Dirty Water & Warning Neighbours',
      i18nKey: 'waterCommons.stage3Title',
    },
    objective: {
      standard:
        'Respond rapidly to contamination alerts using verified IS 10500 / WQMIS testing and transparent community reporting.',
      plain:
        'React quickly when water looks or tests unsafe, and use official testing and reporting steps.',
    },
    entryNodeId: 's3-turbidity-alert',
    nodes: [
      {
        id: 's3-turbidity-alert',
        prompt: {
          standard:
            'After heavy rain near an open drain, households at Standpost #4 report cloudy water and an H2S Field Test Kit vial turns black. What is the immediate priority?',
          plain:
            'After rain near an open drain, water at Public Tap #4 turns cloudy and a community test kit flags contamination. What should happen right away?',
        },
        hints: [
          {
            id: 'hint-s3-1',
            text: {
              standard:
                'CPHEEO and JJM protocols call for isolating the affected branch, issuing a boil/do-not-drink advisory, providing safe alternate supply, and sending a sample to the accredited lab.',
              plain:
                'Shut off the affected pipe right away, warn families not to drink it, arrange safe water, and send a sample to the lab.',
            },
          },
        ],
        preferredOptionId: 's3-isolate-test-supply',
        preferredEvidenceSummary: {
          standard:
            'Immediate valve isolation, clear community advisory, safe alternate water supply, and accredited lab confirmation under IS 10500 prevents waterborne illness.',
          plain:
            'Closing the bad valve, warning neighbours, bringing safe water, and testing at the lab protects everyone’s health.',
        },
        options: [
          {
            id: 's3-isolate-test-supply',
            label: {
              standard: 'Isolate the branch line, issue a safety advisory, deploy clean alternate supply, and run lab confirmation',
              plain: 'Close that pipe branch, warn families, send clean water, and confirm with a lab test',
            },
            points: 25,
            outcomeKind: 'optimal_balance',
            metricDeltas: {
              watershedRecharge: 2,
              leakageControl: 6,
              waterQuality: 26,
              householdSupply: 8,
              accessEquity: 12,
            },
            reasoning: {
              standard:
                'Rapid isolation halts sewage cross-contamination while emergency safe supply and lab testing restore trust and fix the broken joint.',
              plain:
                'Stopping the dirty pipe right away and bringing safe water keeps families healthy while repairs happen.',
            },
            nextNodeId: 's3-reporting-pathway',
            evidenceSourceIds: ['SRC-JJM-WQMIS-2024', 'SRC-BIS-10500-2024'],
          },
          {
            id: 's3-wait-next-week',
            label: {
              standard: 'Keep the line open and wait until next week’s routine monthly lab cycle before notifying residents',
              plain: 'Leave the tap running and wait for next week’s regular monthly check',
            },
            points: 0,
            outcomeKind: 'system_strain',
            metricDeltas: {
              watershedRecharge: 0,
              leakageControl: -4,
              waterQuality: -24,
              householdSupply: -6,
              accessEquity: -14,
            },
            reasoning: {
              standard:
                'Delaying isolation or warnings exposes families—especially children and older adults—to acute microbial contamination.',
              plain:
                'Waiting to warn people risks making children and elders sick from unsafe water.',
            },
            nextNodeId: 's3-reporting-pathway',
            evidenceSourceIds: ['SRC-BIS-10500-2024'],
          },
          {
            id: 's3-double-chlorine-only',
            label: {
              standard: 'Dump extra chlorine into the overhead tank without locating the drain cross-connection',
              plain: 'Add extra chlorine to the tank without finding where drain water entered',
            },
            points: 12,
            outcomeKind: 'tradeoff_caution',
            metricDeltas: {
              watershedRecharge: 0,
              leakageControl: -2,
              waterQuality: 4,
              householdSupply: 0,
              accessEquity: -4,
            },
            reasoning: {
              standard:
                'Over-chlorination does not fix physical sewage intrusion or turbidity and can leave chemical taste complaints without solving the breach.',
              plain:
                'Extra chlorine alone cannot fix a broken pipe next to a drain—the leak itself must be found and sealed.',
            },
            nextNodeId: 's3-reporting-pathway',
            evidenceSourceIds: ['SRC-BIS-10500-2024'],
          },
        ],
      },
      {
        id: 's3-reporting-pathway',
        prompt: {
          standard:
            'Lab results confirm nitrate and bacterial spikes at the standpost. Which community reporting pathway ensures transparent remediation without exposing private data?',
          plain:
            'Lab tests confirm unsafe water at the public tap. Which reporting path gets it fixed openly without collecting private data?',
        },
        hints: [
          {
            id: 'hint-s3-2',
            text: {
              standard:
                'Log the source ID, timestamp, and test parameters in the public Water Quality / WQMIS register and escalate to the Ward Health Officer & Pollution Board if needed.',
              plain:
                'Record the tap location, date, and test numbers in the public water quality register and alert the health and pollution officers.',
            },
          },
        ],
        preferredOptionId: 's3-wqmis-public-log',
        preferredEvidenceSummary: {
          standard:
            'Recording location-coded lab results in the public Water Quality / WQMIS register and triggering a formal sanitary-survey repair closes the loop transparently.',
          plain:
            'Logging the tap test in the public water quality register and fixing the nearby drain keeps everyone informed.',
        },
        options: [
          {
            id: 's3-wqmis-public-log',
            label: {
              standard: 'Publish the location-coded lab alert in the Water Quality Register / WQMIS and trigger sanitary repair',
              plain: 'Log the tap test result publicly in the Water Quality Register and start pipe-and-drain repair',
            },
            points: 25,
            outcomeKind: 'optimal_balance',
            metricDeltas: {
              watershedRecharge: 4,
              leakageControl: 8,
              waterQuality: 16,
              householdSupply: 6,
              accessEquity: 12,
            },
            reasoning: {
              standard:
                'Open, location-coded quality logs warn residents clearly, document official corrective actions, and link seamlessly to Pollution Control escalation if industrial waste is found.',
              plain:
                'Public tap-by-tap test results warn families clearly and track when repairs make the water safe again.',
            },
            nextNodeId: 's3-complete',
            evidenceSourceIds: ['SRC-JJM-WQMIS-2024', 'SRC-BIS-10500-2024'],
          },
          {
            id: 's3-private-chat-only',
            label: {
              standard: 'Keep the lab slip inside a private staff chat so residents do not worry',
              plain: 'Keep the lab report private in a staff group so people do not get alarmed',
            },
            points: 5,
            outcomeKind: 'system_strain',
            metricDeltas: {
              watershedRecharge: 0,
              leakageControl: 0,
              waterQuality: -12,
              householdSupply: -4,
              accessEquity: -12,
            },
            reasoning: {
              standard:
                'Withholding verified contamination alerts leaves uninformed households drinking unsafe water and erodes civic trust.',
              plain:
                'Hiding test results leaves families drinking unsafe water because they were never warned.',
            },
            nextNodeId: 's3-complete',
            evidenceSourceIds: ['SRC-JJM-WQMIS-2024'],
          },
          {
            id: 's3-unverified-social-post',
            label: {
              standard: 'Forward unverified social media warnings without citing the standpost ID or lab test',
              plain: 'Share unverified rumours online without the tap number or test result',
            },
            points: 10,
            outcomeKind: 'tradeoff_caution',
            metricDeltas: {
              watershedRecharge: 0,
              leakageControl: 0,
              waterQuality: 2,
              householdSupply: -4,
              accessEquity: -4,
            },
            reasoning: {
              standard:
                'Unverified alerts without location codes or lab readings cause confusion across unaffected lanes and delay targeted valve repair.',
              plain:
                'Rumours without the exact tap location confuse everyone and slow down repair crews.',
            },
            nextNodeId: 's3-complete',
            evidenceSourceIds: ['SRC-COMM-TANKER-NOTES', 'SRC-JJM-WQMIS-2024'],
          },
        ],
      },
      {
        id: 's3-complete',
        isTerminal: true,
        summary: {
          standard:
            'Stage 3 complete. You practiced rapid contamination isolation, IS 10500 lab verification, and transparent WQMIS reporting.',
          plain:
            'Stage 3 complete. You saw how quick valve shutoff, lab checks, and public warnings keep drinking water safe.',
        },
      },
    ],
  },
  {
    id: 'stage-4-demand-equity',
    order: 4,
    domain: 'demand_equity',
    title: {
      standard: 'Stage 4: Household Demand & Equitable Access',
      plain: 'Stage 4: Balancing Home Demand & Fair Access',
      i18nKey: 'waterCommons.stage4Title',
    },
    objective: {
      standard:
        'Manage peak summer household demand with fair scheduling, lifeline protections, and tail-end equity.',
      plain:
        'Share limited summer water fairly so far-end homes and vulnerable families are never left dry.',
    },
    entryNodeId: 's4-peak-rationing',
    nodes: [
      {
        id: 's4-peak-rationing',
        prompt: {
          standard:
            'Peak May heat pushes household demand 25% above safe basin yield. Upstream homes receive 3 hours of high-pressure supply while tail-end lanes get zero pressure. How should the schedule adjust?',
          plain:
            'In May heat, demand rises 25% above safe supply. Front-end homes get full taps for 3 hours while far-end lanes get nothing. What should change?',
        },
        hints: [
          {
            id: 'hint-s4-1',
            text: {
              standard:
                'Rotating zonal valve schedules with pressure-balancing and guaranteed public standpost / tanker backup prevents tail-end exclusion.',
              plain:
                'Using street valves to share pressure by zone and sending backup tankers to far-end lanes ensures every home gets basic water.',
            },
          },
        ],
        preferredOptionId: 's4-zonal-pressure-equity',
        preferredEvidenceSummary: {
          standard:
            'Equitable zonal valve rotation, non-essential outdoor-use conservation advisories, and published tanker rosters guarantee basic 55–135 LPCD access across tail-end lanes.',
          plain:
            'Rotating street valves fairly, pausing lawn/car-wash use, and publishing tanker timings ensures far-end families get clean water.',
        },
        options: [
          {
            id: 's4-zonal-pressure-equity',
            label: {
              standard: 'Balance valve pressure across zones, curb non-essential outdoor draws, and publish tail-end tanker rosters',
              plain: 'Balance street valves across zones, pause garden/car washing, and publish fair tanker schedules',
            },
            points: 25,
            outcomeKind: 'optimal_balance',
            metricDeltas: {
              watershedRecharge: 6,
              leakageControl: 6,
              waterQuality: 4,
              householdSupply: 18,
              accessEquity: 24,
            },
            reasoning: {
              standard:
                'Pressure balancing and transparent schedules prevent upstream over-draw and lower household reliance on expensive private tankers.',
              plain:
                'Sharing pipe pressure fairly and posting clear tanker schedules stops far-end families from running out of water.',
            },
            nextNodeId: 's4-tariff-equity',
            evidenceSourceIds: ['SRC-AMRUT2-NRW-2025', 'SRC-BIS-10500-2024'],
          },
          {
            id: 's4-first-come-supply',
            label: {
              standard: 'Keep all valves wide open on a first-come, first-served basis so upstream pumps pull what they need',
              plain: 'Leave all valves open so front-end houses with motors can pump as much as they want',
            },
            points: 5,
            outcomeKind: 'system_strain',
            metricDeltas: {
              watershedRecharge: -10,
              leakageControl: -4,
              waterQuality: -4,
              householdSupply: -8,
              accessEquity: -22,
            },
            reasoning: {
              standard:
                'Unregulated suction pumps drain mains before water reaches tail-end settlements and create negative pressure that draws in groundwater contaminants.',
              plain:
                'Letting front-end motors suck pipes dry leaves far-end homes without water and risks pulling dirt into empty pipes.',
            },
            nextNodeId: 's4-tariff-equity',
            evidenceSourceIds: ['SRC-AMRUT2-NRW-2025'],
          },
          {
            id: 's4-commercial-tankers-only',
            label: {
              standard: 'Shut piped supply to tail-end lanes entirely and ask residents to hire private tankers',
              plain: 'Stop piped water to far-end lanes and tell families to buy private tankers',
            },
            points: 8,
            outcomeKind: 'tradeoff_caution',
            metricDeltas: {
              watershedRecharge: 0,
              leakageControl: 2,
              waterQuality: -6,
              householdSupply: -10,
              accessEquity: -16,
            },
            reasoning: {
              standard:
                'Pushing vulnerable lanes onto unregulated private tankers increases household water expenditure and removes water-quality oversight.',
              plain:
                'Forcing far-end homes to buy private tankers costs much more and gives no guarantee that the water is tested.',
            },
            nextNodeId: 's4-tariff-equity',
            evidenceSourceIds: ['SRC-AMRUT2-NRW-2025', 'SRC-COMM-TANKER-NOTES'],
          },
        ],
      },
      {
        id: 's4-tariff-equity',
        prompt: {
          standard:
            'To fund ongoing pipe maintenance while protecting low-income households, how should local water tariffs and conservation nudges be designed?',
          plain:
            'How should monthly water fees be set so repairs are funded without hurting low-income families?',
        },
        hints: [
          {
            id: 'hint-s4-2',
            text: {
              standard:
                'Increasing block tariffs pair an affordable lifeline slab for basic domestic needs with higher volumetric rates for luxury/bulk consumption.',
              plain:
                'A low "lifeline" rate for basic family water, plus higher rates for heavy luxury use, keeps bills fair and funds repairs.',
            },
          },
        ],
        preferredOptionId: 's4-lifeline-block-tariff',
        preferredEvidenceSummary: {
          standard:
            'An increasing-block tariff with a protected basic lifeline slab, transparent bill breakdown, and targeted greywater reuse rebates balances equity and utility sustainability.',
          plain:
            'Keeping basic household water very affordable while charging more for heavy use protects low-income families and funds pipe repairs.',
        },
        options: [
          {
            id: 's4-lifeline-block-tariff',
            label: {
              standard: 'Use a lifeline block tariff protecting basic household water plus higher rates for bulk luxury use',
              plain: 'Keep basic family water cheap and charge higher rates only for heavy luxury use',
            },
            points: 25,
            outcomeKind: 'optimal_balance',
            metricDeltas: {
              watershedRecharge: 6,
              leakageControl: 10,
              waterQuality: 4,
              householdSupply: 12,
              accessEquity: 18,
            },
            reasoning: {
              standard:
                'Lifeline slabs protect essential drinking and hygiene water for every household while encouraging bulk users to fix leaks and reuse greywater.',
              plain:
                'Every family can afford basic drinking and washing water, while heavy users are encouraged to save water.',
            },
            nextNodeId: 's4-complete',
            evidenceSourceIds: ['SRC-AMRUT2-NRW-2025', 'SRC-ATAL-BHUJAL-2025'],
          },
          {
            id: 's4-flat-high-fee',
            label: {
              standard: 'Charge the exact same high flat monthly fee to every household regardless of volume used',
              plain: 'Charge every home the exact same high flat fee no matter how little water they use',
            },
            points: 8,
            outcomeKind: 'tradeoff_caution',
            metricDeltas: {
              watershedRecharge: -4,
              leakageControl: 4,
              waterQuality: 0,
              householdSupply: 0,
              accessEquity: -14,
            },
            reasoning: {
              standard:
                'Flat fees are regressive on small low-income households and give heavy consumers zero incentive to curb waste.',
              plain:
                'Flat fees are unfair to families who use very little water and do not stop heavy users from wasting water.',
            },
            nextNodeId: 's4-complete',
            evidenceSourceIds: ['SRC-AMRUT2-NRW-2025'],
          },
          {
            id: 's4-cutoff-without-notice',
            label: {
              standard: 'Disconnect tail-end connections immediately over disputed meter estimates without grievance review',
              plain: 'Cut off far-end taps right away over disputed bills without a review option',
            },
            points: 0,
            outcomeKind: 'system_strain',
            metricDeltas: {
              watershedRecharge: 0,
              leakageControl: 0,
              waterQuality: -6,
              householdSupply: -14,
              accessEquity: -20,
            },
            reasoning: {
              standard:
                'Sudden disconnection over estimated bills violates citizen-charter grievance norms and pushes families toward unsafe surface sources.',
              plain:
                'Cutting off taps without checking bill disputes leaves families without safe drinking water.',
            },
            nextNodeId: 's4-complete',
            evidenceSourceIds: ['SRC-AMRUT2-NRW-2025', 'SRC-BIS-10500-2024'],
          },
        ],
      },
      {
        id: 's4-complete',
        isTerminal: true,
        summary: {
          standard:
            'Stage 4 complete. You balanced seasonal household demand with lifeline tariffs and tail-end equity.',
          plain:
            'Stage 4 complete. You saw how fair valve schedules and lifeline water pricing protect every home.',
        },
      },
    ],
  },
];

export const WATER_COMMONS_SCENARIO_PACK = {
  schemaVersion: WATER_COMMONS_SCHEMA_VERSION,
  id: 'local-water-commons-v1',
  dataVersion: WATER_COMMONS_DATA_VERSION,
  syntheticOnly: true,
  defaultMode: SIMULATOR_MODES.PRACTICE_UNTIMED,
  nonForecastNotice: {
    standard:
      'Synthetic Educational Simulation: All watershed scenarios (BASIN-*), borewell yields, pipe losses, and water-balance outputs use fictional figures and explicit assumptions—never live municipal utility forecasts or personal water-bill records.',
    plain:
      'Practice Simulator Only: All watershed stories, well levels, and pipe loss numbers here are fictional examples for learning—never real town data or your personal water bill.',
  },
  scoringRubric: {
    maxPointsPerDecision: 25,
    totalDecisions: 8,
    maxTotalScore: 200,
    educationalOnly: true,
    competitiveRanking: false,
  },
  sources: WATER_COMMONS_SOURCES,
  assumptions: WATER_COMMONS_ASSUMPTIONS,
  watershedZones: WATER_COMMONS_ZONES,
  reportingPathways: WATER_COMMONS_REPORTING_PATHWAYS,
  scenarios: WATER_COMMONS_SCENARIOS,
  levels: WATER_COMMONS_LEVELS,
};
