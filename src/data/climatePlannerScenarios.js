/**
 * @file climatePlannerScenarios.js
 * @description Synthetic ward scenarios, dated official-source references (plus stale & unverified
 * examples for provenance transparency), 5 inclusive climate adaptation interventions, and
 * multi-stage branching challenges for the Climate Adaptation Town Planner (#3534).
 */

import {
  CLIMATE_PLANNER_SCHEMA_VERSION,
  SOURCE_TYPES,
  VERIFICATION_STATUSES,
} from './climatePlannerSchema.js';

export const CLIMATE_PLANNER_DATA_VERSION = '2026.12.21-r1';

export const CLIMATE_PLANNER_SOURCES = Object.freeze({
  ndma_heat_action_2024: {
    id: 'ndma_heat_action_2024',
    title: 'NDMA National Guidelines for Preparation of Action Plan — Prevention and Management of Heat-Wave',
    authority: 'National Disaster Management Authority (NDMA), Government of India',
    jurisdiction: 'National (India)',
    effectiveDate: '2024-03-15',
    reviewedAt: '2026-10-12',
    url: 'https://ndma.gov.in/Natural-Hazards/Heat-Wave',
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    official: true,
    summary:
      'Recommends shaded waiting zones, public drinking water kiosks, community cooling shelters, and prioritised outreach for outdoor workers, elders, and low-income settlements.',
  },
  harmonised_accessibility_2021: {
    id: 'harmonised_accessibility_2021',
    title: 'Harmonised Guidelines and Standards for Universal Accessibility in India (2021)',
    authority: 'Ministry of Housing and Urban Affairs (MoHUA), Government of India',
    jurisdiction: 'National (India)',
    effectiveDate: '2021-12-27',
    reviewedAt: '2026-09-28',
    url: 'https://mohua.gov.in/cms/harmonised-guidelines.php',
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    official: true,
    summary:
      'Specifies continuous step-free footpaths, tactile paving, kerb ramps, accessible drinking-water standpost heights, and shaded rest seating at regular intervals.',
  },
  mohua_stormwater_2023: {
    id: 'mohua_stormwater_2023',
    title: 'MoHUA Urban Stormwater Drainage & Blue-Green Infrastructure Advisory',
    authority: 'Central Public Health & Environmental Engineering Organisation (CPHEEO), MoHUA',
    jurisdiction: 'National (India)',
    effectiveDate: '2023-06-10',
    reviewedAt: '2026-11-05',
    url: 'https://mohua.gov.in/cms/cpheeo-manuals.php',
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    official: true,
    summary:
      'Advocates permeable pavements, vegetated bioswales, and silt-trapped street drains to cut peak monsoon runoff while protecting pedestrian corridors.',
  },
  jjm_urban_water_2025: {
    id: 'jjm_urban_water_2025',
    title: 'Urban Public Drinking Water Standpost & Heat-Relief Quality Advisory',
    authority: 'Ministry of Housing and Urban Affairs / AMRUT 2.0',
    jurisdiction: 'National / State Urban Local Bodies',
    effectiveDate: '2025-04-01',
    reviewedAt: '2026-10-20',
    url: 'https://mohua.gov.in/cms/amrut.php',
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    official: true,
    summary:
      'Requires wheelchair-accessible tap clearance, greywater soakaway drainage aprons around standposts, and regular residual-chlorine testing.',
  },
  state_canopy_circular_stale: {
    id: 'state_canopy_circular_stale',
    title: 'State Urban Forestry & Avenue Shade Plantation Circular (2022)',
    authority: 'State Urban Development & Environment Department',
    jurisdiction: 'Uttar Pradesh (State Urban Bodies)',
    effectiveDate: '2022-07-01',
    reviewedAt: '2025-11-10',
    url: 'https://urbandevelopment.up.gov.in/shade-circular-archive',
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    official: true,
    summary:
      'Older state circular covering native shade species and tree-pit widths; flagged for re-verification because last review exceeds 180 days.',
  },
  community_field_observation_unverified: {
    id: 'community_field_observation_unverified',
    title: 'Resident Walkability & Monsoon Puddle Note (Unverified Community Input)',
    authority: 'Simulated Neighbourhood Walk Audit Note',
    jurisdiction: 'Synthetic Ward Field Note',
    effectiveDate: '2026-11-18',
    reviewedAt: '2026-11-18',
    url: '',
    sourceType: SOURCE_TYPES.UNVERIFIED_COMMUNITY,
    verificationStatus: VERIFICATION_STATUSES.UNVERIFIED,
    official: false,
    summary:
      'Fictional resident observation noting evening waterlogging near market standposts; unverified until municipal engineering inspection.',
  },
});

export const CLIMATE_PLANNER_INTERVENTIONS = Object.freeze([
  {
    id: 'int_shade_canopy',
    type: 'shade',
    costLakhs: 4,
    name: {
      standard: 'Native Shade Canopy & Queue Pergola',
      plain: 'Shade Trees & Covered Waiting Shelter',
      locales: { hi: 'छायादार पेड़ और ढका हुआ प्रतीक्षा शेड' },
    },
    description: {
      standard: 'Clusters native drought-hardy shade trees with breathable bamboo/metal queue pergolas along exposed crossings and bus stops.',
      plain: 'Plants hardy shade trees and adds airy roofs where people wait in the sun.',
    },
    tradeoffNote: {
      standard: 'Cuts radiant heat quickly, but needs sapling watering in year 1 and cannot alone stop flood runoff or indoor overnight heat.',
      plain: 'Cools people outside fast, but young trees need water at first and do not stop floods.',
    },
    effects: {
      heatSafety: 16,
      floodResilience: 4,
      waterSecurity: 0,
      universalAccess: 8,
      equityCoverage: 11,
    },
    waterDemandUnits: 1,
    heatReductionC: 2.2,
    runoffBufferPct: 5,
    evidenceSourceIds: ['ndma_heat_action_2024', 'state_canopy_circular_stale'],
  },
  {
    id: 'int_bioswale_drainage',
    type: 'drainage',
    costLakhs: 5,
    name: {
      standard: 'Permeable Paving & Bioswale Trench',
      plain: 'Flood Drains & Water-Soaking Paving',
      locales: { hi: 'पानी सोखने वाला फुटपाथ और बायोस्वेल नाली' },
    },
    description: {
      standard: 'Replaces sealed concrete margins with permeable pavers, silt traps, and planted bioswale channels that drain monsoon surges safely.',
      plain: 'Lets rainwater soak into the ground and clears blocked drains so streets do not flood.',
    },
    tradeoffNote: {
      standard: 'Prevents sewage overflow and slippery waterlogged paths, but offers minimal midday shade without canopy or cooling shelters.',
      plain: 'Stops flooded walkways and mud, but does not give shade on hot sunny days.',
    },
    effects: {
      heatSafety: 3,
      floodResilience: 22,
      waterSecurity: 6,
      universalAccess: 9,
      equityCoverage: 10,
    },
    waterDemandUnits: -1,
    heatReductionC: 0.5,
    runoffBufferPct: 24,
    evidenceSourceIds: ['mohua_stormwater_2023', 'community_field_observation_unverified'],
  },
  {
    id: 'int_water_standpost',
    type: 'water_point',
    costLakhs: 3,
    name: {
      standard: 'Accessible Drinking Water Standpost & Mist Point',
      plain: 'Wheelchair-Friendly Water Tap & Cool Mist',
      locales: { hi: 'सुगम पेयजल स्टैंडपोस्ट और मिस्ट पॉइंट' },
    },
    description: {
      standard: 'Dual-height (75 cm / 95 cm) shaded drinking-water kiosk with greywater soakaway apron and tactile floor marker.',
      plain: 'Clean water taps at both standing and wheelchair height with a drain underneath so puddles do not form.',
    },
    tradeoffNote: {
      standard: 'Low cost and high hydration impact, but increases local water draw and creates slip hazards if placed without drainage.',
      plain: 'Affordable and prevents dehydration, but needs a drain nearby so spilled water does not make paths slippery.',
    },
    effects: {
      heatSafety: 11,
      floodResilience: 0,
      waterSecurity: 22,
      universalAccess: 7,
      equityCoverage: 12,
    },
    waterDemandUnits: 2,
    heatReductionC: 1.1,
    runoffBufferPct: 0,
    evidenceSourceIds: ['jjm_urban_water_2025', 'ndma_heat_action_2024'],
  },
  {
    id: 'int_accessible_route',
    type: 'accessible_route',
    costLakhs: 5,
    name: {
      standard: 'Step-Free Tactile & Shaded Corridor',
      plain: 'Smooth Ramp, Tactile Tiles & Rest Bench Path',
      locales: { hi: 'रैंप, स्पर्शनीय टाइल्स और विश्राम बेंच वाला सुगम मार्ग' },
    },
    description: {
      standard: 'Continuous 1:12 kerb ramps, high-contrast tactile guiding blocks, anti-skid surfacing, and rest benches every 50 m.',
      plain: 'Continuous smooth paths with ramps, tactile strips for blind walkers, and benches to rest.',
    },
    tradeoffNote: {
      standard: 'Essential so wheelchair users, elders, and strollers actually reach water and cooling shelters; higher civil cost reduces leftover budget.',
      plain: 'Makes sure everyone can safely reach water taps and cool rooms, though it costs more upfront.',
    },
    effects: {
      heatSafety: 5,
      floodResilience: 6,
      waterSecurity: 2,
      universalAccess: 24,
      equityCoverage: 15,
    },
    waterDemandUnits: 0,
    heatReductionC: 0.7,
    runoffBufferPct: 6,
    evidenceSourceIds: ['harmonised_accessibility_2021'],
  },
  {
    id: 'int_cooling_space',
    type: 'cooling_space',
    costLakhs: 6,
    name: {
      standard: 'Community Cooling Shelter & Health Hub Retrofit',
      plain: 'Cool Public Rest Room with Fans, ORS & Seating',
      locales: { hi: 'पंखे, ओआरएस और बैठने की व्यवस्था वाला सामुदायिक कूलिंग शेल्टर' },
    },
    description: {
      standard: 'Cool-roof reflective paint, cross-ventilation, solar backup fans, accessible toilet access, and ORS station inside an Anganwadi or ward hall.',
      plain: 'Upgrades a public hall with cool roof paint, solar fans, seating, and accessible toilets during heatwaves.',
    },
    tradeoffNote: {
      standard: 'Life-saving refuge during peak 45°C+ heatwaves, but highest single-item cost and under-used if surrounding routes flood or lack ramps.',
      plain: 'Protects people during severe heatwaves, but it is expensive and hard to reach if paths outside are flooded or blocked.',
    },
    effects: {
      heatSafety: 22,
      floodResilience: 2,
      waterSecurity: 8,
      universalAccess: 10,
      equityCoverage: 14,
    },
    waterDemandUnits: 1,
    heatReductionC: 3.1,
    runoffBufferPct: 2,
    evidenceSourceIds: ['ndma_heat_action_2024', 'harmonised_accessibility_2021'],
  },
]);

export const CLIMATE_PLANNER_SCENARIO_PACK = Object.freeze({
  schemaVersion: CLIMATE_PLANNER_SCHEMA_VERSION,
  id: 'climate-adaptation-town-planner-v1',
  dataVersion: CLIMATE_PLANNER_DATA_VERSION,
  reviewedAt: '2026-12-21',
  isSynthetic: true,
  syntheticNotice: {
    standard:
      'Synthetic Civic Simulation: All wards, population counts, budgets, and resident profiles are fictional practice data. No live municipal GIS feeds or real citizen records are used.',
    plain:
      'Practice Simulation Only: These neighbourhoods, budgets, and stories are made-up examples for learning.',
  },
  nonInferenceNotice: {
    standard:
      'Educational Non-Determination Notice: Planning scores and trade-off metrics are educational only. They never determine a person’s legal eligibility, disaster-relief entitlement, risk, or credibility.',
    plain:
      'Learning Score Only: Your score is just for practice. It never decides real-life benefits, legal rights, or risk.',
  },
  sources: CLIMATE_PLANNER_SOURCES,
  interventions: CLIMATE_PLANNER_INTERVENTIONS,
  scenarios: {
    'ward-surajpur-canal': {
      id: 'ward-surajpur-canal',
      availability: 'available',
      isSynthetic: true,
      level: 'foundational',
      title: {
        standard: 'Ward 14 — Surajpur Canal Settlement (Heat & Monsoon Basin)',
        plain: 'Ward 14 — Surajpur Canal Neighbourhood (Hot Streets & Flood Lanes)',
        locales: { hi: 'वार्ड 14 — सूरजपुर नहर बस्ती (गर्मी और जलभराव क्षेत्र)' },
      },
      summary: {
        standard:
          'Balance a ₹22 Lakh ward resilience grant across heat-exposed market lanes, low-lying canal housing, and step-free access to the primary health post.',
        plain:
          'Use a ₹22 Lakh practice budget to add shade, drains, water taps, safe paths, and a cool room across six neighbourhood spots.',
      },
      fictionalLabel: 'Fictional Ward #SYN-W14 (Synthetic Practice Map)',
      budgetLakhs: 22,
      baselineMetrics: {
        heatSafety: 26,
        floodResilience: 24,
        waterSecurity: 28,
        universalAccess: 22,
        equityCoverage: 25,
      },
      climateConstraints: {
        peakHeatAnomalyC: 4.5,
        monsoonSurgeMmHr: 78,
        minHeatSafetyTarget: 55,
        minFloodResilienceTarget: 52,
        minUniversalAccessTarget: 50,
        maxWaterDrawUnits: 5,
      },
      zones: [
        {
          id: 'zone_market_chowk',
          name: {
            standard: '1. Daily Vendor Chowk',
            plain: '1. Street Market Square',
          },
          context: {
            standard: 'Unshaded asphalt market with 420 daily street vendors, cart pullers, and shoppers; zero drinking water taps.',
            plain: 'Very hot open market where vendors and shoppers have no shade or clean water.',
          },
          heatHazard: 92,
          floodHazard: 45,
          accessBarrier: 62,
          vulnerableGroup: 'Outdoor street vendors & older shoppers',
          recommendedTypes: ['shade', 'water_point'],
          maxSlots: 2,
        },
        {
          id: 'zone_canal_basti',
          name: {
            standard: '2. Canal-Side Low Lane',
            plain: '2. Low Lane by the Canal',
          },
          context: {
            standard: 'Tin-roofed homes sit 0.6 m below road grade; clogged storm drains flood doorways within 25 minutes of heavy rain.',
            plain: 'Low-lying houses flood fast in rain and get dangerously hot inside.',
          },
          heatHazard: 84,
          floodHazard: 94,
          accessBarrier: 74,
          vulnerableGroup: 'Informal settlement households & children',
          recommendedTypes: ['drainage', 'cooling_space'],
          maxSlots: 2,
        },
        {
          id: 'zone_health_corridor',
          name: {
            standard: '3. Health Post Approach Road',
            plain: '3. Path to the Local Clinic',
          },
          context: {
            standard: 'Broken kerbs, open drain slabs, and 280 m of glare block wheelchair users and elders reaching the primary health clinic.',
            plain: 'Broken paths and missing ramps stop wheelchairs and elders from reaching the clinic.',
          },
          heatHazard: 70,
          floodHazard: 68,
          accessBarrier: 95,
          vulnerableGroup: 'Wheelchair users, blind commuters & pregnant women',
          recommendedTypes: ['accessible_route', 'shade'],
          maxSlots: 2,
        },
        {
          id: 'zone_anganwadi_hub',
          name: {
            standard: '4. Ward Community Hall & Anganwadi',
            plain: '4. Community Hall & Childcare Centre',
          },
          context: {
            standard: 'Concrete roof traps indoor heat above 43°C in May; currently closes at noon when heat-stroke risk peaks.',
            plain: 'Public hall gets boiling hot inside and closes right when people need a cool place.',
          },
          heatHazard: 88,
          floodHazard: 35,
          accessBarrier: 58,
          vulnerableGroup: 'Infants, older adults & night-shift workers',
          recommendedTypes: ['cooling_space', 'accessible_route'],
          maxSlots: 2,
        },
        {
          id: 'zone_bus_spine',
          name: {
            standard: '5. East Bus & Auto Stand',
            plain: '5. Bus & Auto Stop',
          },
          context: {
            standard: 'Exposed waiting island where commuters stand 25+ minutes in direct afternoon sun; stormwater pools near kerb.',
            plain: 'Hot waiting stop with no roof, no water, and big puddles during rain.',
          },
          heatHazard: 86,
          floodHazard: 64,
          accessBarrier: 70,
          vulnerableGroup: 'Daily wage commuters & older adults',
          recommendedTypes: ['shade', 'water_point', 'drainage'],
          maxSlots: 2,
        },
        {
          id: 'zone_school_lane',
          name: {
            standard: '6. Primary School & Play Yard',
            plain: '6. Primary School Entrance',
          },
          context: {
            standard: 'Unpaved approach turns into knee-deep mud during monsoon; lacks safe drinking water standpost at child height.',
            plain: 'Muddy flood path outside school and no safe child-height water tap.',
          },
          heatHazard: 74,
          floodHazard: 78,
          accessBarrier: 66,
          vulnerableGroup: 'Schoolchildren & caregivers with strollers',
          recommendedTypes: ['drainage', 'water_point', 'accessible_route'],
          maxSlots: 2,
        },
      ],
      stages: [
        {
          id: 'stage_1_audit',
          order: 1,
          domain: 'hazard_audit',
          title: {
            standard: 'Stage 1: Ward Hazard & Inclusion Audit',
            plain: 'Step 1: Spot the Biggest Risks First',
          },
          objective: {
            standard:
              'Before spending capital funds, identify which planning approach prevents blind spots between heat, monsoon flooding, and physical accessibility.',
            plain:
              'Pick the best first planning rule so we do not miss people facing heat, floods, and blocked paths.',
          },
          hints: [
            {
              id: 'hint_w14_s1_1',
              text: {
                standard: 'Look at Zones 2, 3, and 4: cooling shelters and water points fail vulnerable residents if approach roads flood or lack kerb ramps.',
                plain: 'If paths outside are flooded or have steps, elders and wheelchair users cannot reach a cool room.',
              },
            },
          ],
          options: [
            {
              id: 'opt_w14_s1_integrated',
              label: {
                standard: 'Pair heat relief (shade/cooling/water) with drainage and step-free access along high-vulnerability corridors',
                plain: 'Combine cool spaces and water with flood drains and smooth ramps along high-need streets',
              },
              outcomeKind: 'preferred_resilient',
              points: 30,
              metricDelta: { equityCoverage: 6, universalAccess: 5, heatSafety: 4 },
              reasoning: {
                standard:
                  'Preferred strategy: NDMA Heat Action guidelines and MoHUA Universal Accessibility standards emphasise that cooling centres and water points only protect high-risk residents when connected by flood-resilient, step-free corridors.',
                plain:
                  'Best choice: Cool rooms and water taps only protect everyone when drains keep paths dry and ramps make them easy to reach.',
              },
              tradeoffSummary: {
                standard: 'Requires coordinating civil works across departments instead of a single quick installation, but prevents stranded cooling assets.',
                plain: 'Takes a bit more coordination across teams, but stops cooling rooms from being cut off.',
              },
              evidenceSourceIds: ['ndma_heat_action_2024', 'harmonised_accessibility_2021'],
            },
            {
              id: 'opt_w14_s1_shade_only',
              label: {
                standard: 'Spend the entire first phase solely on avenue tree planting along main roads',
                plain: 'Spend all first-phase money only on planting trees on the main road',
              },
              outcomeKind: 'partial_tradeoff',
              points: 15,
              metricDelta: { heatSafety: 5, floodResilience: -2 },
              reasoning: {
                standard:
                  'Trees provide valuable long-term shade, but focusing solely on main-road saplings leaves low-lying Canal Lane exposed to monsoon flooding and does not fix clinic wheelchair barriers.',
                plain: 'Trees help later, but main-road trees alone leave low lanes flooded and clinic paths broken.',
              },
              tradeoffSummary: {
                standard: 'Lower short-term coordination effort, high equity gap in flooded side lanes.',
                plain: 'Easy to start, but leaves side lanes and disabled residents behind.',
              },
              evidenceSourceIds: ['state_canopy_circular_stale', 'mohua_stormwater_2023'],
            },
            {
              id: 'opt_w14_s1_concrete',
              label: {
                standard: 'Pour impermeable concrete paving across all lanes to cover mud quickly',
                plain: 'Cover every dirt lane with thick solid concrete right away',
              },
              outcomeKind: 'maladaptation_risk',
              points: 5,
              metricDelta: { heatSafety: -6, floodResilience: -8 },
              reasoning: {
                standard:
                  'Maladaptation alert: Full-width impermeable concrete traps radiant surface heat (+3°C) and blocks rainwater infiltration, worsening flash flooding in Canal-Side Low Lane.',
                plain: 'Risky choice: Solid concrete makes streets hotter and stops rain from soaking in, making floods worse.',
              },
              tradeoffSummary: {
                standard: 'Looks tidy in dry weather, severely worsens heat island and flood runoff.',
                plain: 'Looks neat when dry, but causes worse heat and flooding.',
              },
              evidenceSourceIds: ['mohua_stormwater_2023', 'ndma_heat_action_2024'],
            },
          ],
        },
        {
          id: 'stage_2_placement',
          order: 2,
          domain: 'intervention_placement',
          title: {
            standard: 'Stage 2: Place Inclusive Ward Interventions Under Budget & Climate Limits',
            plain: 'Step 2: Place Shade, Drains, Water, Paths & Cool Rooms on the Map',
          },
          objective: {
            standard:
              'Allocate up to ₹22 Lakh across the 6 ward zones. Aim to satisfy heat safety (≥55), flood resilience (≥52), universal access (≥50), and keep net water draw ≤5 units.',
            plain:
              'Place at least 3 upgrades on the map within ₹22 Lakh so heat, flood, and access scores all reach green targets.',
          },
          hints: [
            {
              id: 'hint_w14_s2_1',
              text: {
                standard: 'Placing a Water Point in the same or adjacent zone as Permeable Drainage creates a soakaway synergy (+5 Flood & Water bonus). Pairing Shade + Accessible Route boosts Universal Access.',
                plain: 'Tip: Put a water tap with a flood drain to stop puddles, and pair shade with a smooth ramp path.',
              },
            },
          ],
        },
        {
          id: 'stage_3_stress_branch',
          order: 3,
          domain: 'climate_stress_branch',
          title: {
            standard: 'Stage 3: Compound Heatwave & Early Cloudburst Stress Test',
            plain: 'Step 3: Sudden Heatwave & Heavy Rain Trade-Off',
          },
          objective: {
            standard:
              'A 45.8°C pre-monsoon heatwave is followed within 48 hours by an intense 75 mm/hr downpour and a 4-hour grid outage. Choose how the ward adapts operations.',
            plain:
              'Extreme heat hits first, then heavy rain and a power cut. Pick the fairest emergency design adjustment.',
          },
          hints: [
            {
              id: 'hint_w14_s3_1',
              text: {
                standard: 'Solar-backed passive ventilation plus cleared bioswale silt traps protects both heat-shelter users and wheelchair routes during grid outages.',
                plain: 'Pick an option that keeps cooling working without grid power and keeps paths drain-cleared.',
              },
            },
          ],
          options: [
            {
              id: 'opt_w14_s3_hybrid_resilience',
              label: {
                standard: 'Activate solar-backed cross-ventilated cooling shelter + pre-clear bioswale grates + deploy shaded mobile water along step-free clinic path',
                plain: 'Run solar fans in the cool room, clear drain grates early, and place shaded water on the ramp path',
              },
              outcomeKind: 'preferred_resilient',
              points: 35,
              metricDelta: { heatSafety: 8, floodResilience: 8, universalAccess: 7, equityCoverage: 8 },
              reasoning: {
                standard:
                  'Preferred response: Combines passive/solar cooling continuity with preventive drain clearance so power cuts and cloudbursts do not isolate elders or persons with disabilities.',
                plain:
                  'Best choice: Keeps cooling running during power cuts and keeps drains and ramps clear before heavy rain.',
              },
              tradeoffSummary: {
                standard: 'Requires pre-season maintenance checklist and community volunteers, but avoids single-point grid failure.',
                plain: 'Needs advance volunteer prep, but stays reliable when power fails.',
              },
              evidenceSourceIds: ['ndma_heat_action_2024', 'mohua_stormwater_2023', 'harmonised_accessibility_2021'],
            },
            {
              id: 'opt_w14_s3_ac_diesel',
              label: {
                standard: 'Rely solely on diesel generator air-conditioning inside the main hall and close outer gates during rain',
                plain: 'Use a diesel AC generator inside the hall and lock outer gates when rain starts',
              },
              outcomeKind: 'partial_tradeoff',
              points: 15,
              metricDelta: { heatSafety: 5, equityCoverage: -6, universalAccess: -5 },
              reasoning: {
                standard:
                  'Provides indoor AC for those already inside, but diesel exhaust warms surrounding lanes, fuel costs spike, and locked outer gates strand outdoor vendors and wheelchair commuters.',
                plain: 'Keeps people inside cool, but exhaust adds heat outside and locked gates leave commuters stranded.',
              },
              tradeoffSummary: {
                standard: 'High fuel cost and excludes late-arriving vulnerable residents.',
                plain: 'Expensive fuel and shuts out people arriving late.',
              },
              evidenceSourceIds: ['ndma_heat_action_2024', 'community_field_observation_unverified'],
            },
            {
              id: 'opt_w14_s3_evac_notice_only',
              label: {
                standard: 'Issue an English PDF advisory asking residents to stay indoors without opening ward facilities',
                plain: 'Post an English PDF notice telling people to stay home without opening public rooms',
              },
              outcomeKind: 'maladaptation_risk',
              points: 5,
              metricDelta: { heatSafety: -8, equityCoverage: -10, universalAccess: -8 },
              reasoning: {
                standard:
                  'Inequitable & inaccessible: Tin-roofed dwellings in Zone 2 trap lethal indoor heat, and English-only PDFs exclude non-English speakers, low-literacy households, and screen-reader users.',
                plain: 'Harmful choice: Tin-roof homes stay dangerously hot inside, and an English PDF leaves many families behind.',
              },
              tradeoffSummary: {
                standard: 'Zero upfront ward spend, severe heat and exclusion harm.',
                plain: 'Saves money on paper, but puts vulnerable neighbours in danger.',
              },
              evidenceSourceIds: ['ndma_heat_action_2024', 'harmonised_accessibility_2021'],
            },
          ],
        },
        {
          id: 'stage_4_debrief',
          order: 4,
          domain: 'debrief_replay',
          title: {
            standard: 'Stage 4: Inclusive Resilience Review & Scenario Replay',
            plain: 'Step 4: Replay Your Decisions & Review Trade-Offs',
          },
          objective: {
            standard:
              'Step through your decision timeline, examine spatial trade-offs, and review dated official guidelines.',
            plain:
              'Walk through each choice you made, see what helped or traded off, and check the official sources.',
          },
        },
      ],
    },

    'ward-kasba-market': {
      id: 'ward-kasba-market',
      availability: 'available',
      isSynthetic: true,
      level: 'intermediate',
      title: {
        standard: 'Ward 07 — Kasba Heritage Market (Tight Budget Urban Heat Island)',
        plain: 'Ward 07 — Kasba Busy Market (Tight Budget & Extreme Heat)',
      },
      summary: {
        standard:
          'Plan cooling, safe water, and step-free market lanes with a tighter ₹20 Lakh budget across dense pedestrian alleys.',
        plain:
          'Use ₹20 Lakh wisely in a crowded market with narrow lanes and severe afternoon heat.',
      },
      fictionalLabel: 'Fictional Ward #SYN-W07 (Synthetic Practice Map)',
      budgetLakhs: 20,
      baselineMetrics: {
        heatSafety: 20,
        floodResilience: 34,
        waterSecurity: 24,
        universalAccess: 20,
        equityCoverage: 24,
      },
      climateConstraints: {
        peakHeatAnomalyC: 5.1,
        monsoonSurgeMmHr: 60,
        minHeatSafetyTarget: 56,
        minFloodResilienceTarget: 46,
        minUniversalAccessTarget: 50,
        maxWaterDrawUnits: 4,
      },
      zones: [
        {
          id: 'zone_kasba_bazaar',
          name: { standard: '1. Central Cloth Bazaar', plain: '1. Main Market Lane' },
          context: {
            standard: 'Narrow masonry lane hits 47°C radiant temperature; pushcarts block wheelchair passage.',
            plain: 'Crowded hot market alley where pushcarts block wheelchairs.',
          },
          heatHazard: 95,
          floodHazard: 48,
          accessBarrier: 82,
          vulnerableGroup: 'Loaders, vendors & disabled shoppers',
          recommendedTypes: ['shade', 'accessible_route'],
          maxSlots: 2,
        },
        {
          id: 'zone_kasba_stand',
          name: { standard: '2. Rickshaw & Transit Forecourt', plain: '2. Rickshaw & Bus Stand' },
          context: {
            standard: 'Zero drinking water points; e-rickshaw drivers wait 4 hours without shade.',
            plain: 'No water tap and no shade for drivers and passengers.',
          },
          heatHazard: 90,
          floodHazard: 52,
          accessBarrier: 68,
          vulnerableGroup: 'E-rickshaw drivers & elders',
          recommendedTypes: ['water_point', 'shade'],
          maxSlots: 2,
        },
        {
          id: 'zone_kasba_library',
          name: { standard: '3. Municipal Reading Room', plain: '3. Public Reading Hall' },
          context: {
            standard: 'Stepped entry prevents wheelchair access to an otherwise sturdy public hall.',
            plain: 'Stairs at the door block wheelchairs from entering a sturdy hall.',
          },
          heatHazard: 78,
          floodHazard: 30,
          accessBarrier: 88,
          vulnerableGroup: 'Older adults & students with disabilities',
          recommendedTypes: ['cooling_space', 'accessible_route'],
          maxSlots: 2,
        },
        {
          id: 'zone_kasba_nala',
          name: { standard: '4. Culvert Crossing Junction', plain: '4. Low Drain Crossing' },
          context: {
            standard: 'Flash runoff backs up at the culvert, flooding the accessible transit path.',
            plain: 'Drain overflows in rain and floods the main walkway.',
          },
          heatHazard: 68,
          floodHazard: 88,
          accessBarrier: 76,
          vulnerableGroup: 'All ward pedestrians & low-income workers',
          recommendedTypes: ['drainage', 'accessible_route'],
          maxSlots: 2,
        },
      ],
      stages: [
        {
          id: 'stage_1_audit',
          order: 1,
          domain: 'hazard_audit',
          title: {
            standard: 'Stage 1: Dense Market Heat & Water Budget Triage',
            plain: 'Step 1: Pick the Best Cool-Market Strategy',
          },
          objective: {
            standard: 'Under a strict ₹20 Lakh cap and tight water draw (≤4 units), pick the audit strategy.',
            plain: 'Choose how to cool the crowded market without wasting water or money.',
          },
          hints: [
            {
              id: 'hint_w07_s1',
              text: {
                standard: 'High-albedo shade sails plus dual-height water standposts with drain aprons cut heat stress at lower water draw than misting fans everywhere.',
                plain: 'Shade covers and smart taps with drains cool people without wasting water.',
              },
            },
          ],
          options: [
            {
              id: 'opt_w07_s1_targeted',
              label: {
                standard: 'Prioritise breathable shade pergolas, step-free reading-hall access, and drain-paired water points',
                plain: 'Use shade roofs, make the public hall ramp-ready, and pair water taps with drains',
              },
              outcomeKind: 'preferred_resilient',
              points: 30,
              metricDelta: { heatSafety: 7, universalAccess: 6, waterSecurity: 5 },
              reasoning: {
                standard:
                  'Preferred strategy: Maximises radiant cooling and wheelchair inclusion within tight alley footprints and water limits.',
                plain: 'Best choice: Fits narrow lanes, saves water, and lets wheelchair users enter cool spaces.',
              },
              tradeoffSummary: {
                standard: 'Requires vendor consultation on pergola post spacing, avoids blocking pushcarts.',
                plain: 'Needs talking with vendors on pole placement so carts can still pass.',
              },
              evidenceSourceIds: ['ndma_heat_action_2024', 'jjm_urban_water_2025'],
            },
            {
              id: 'opt_w07_s1_fountain_only',
              label: {
                standard: 'Install decorative water fountains across the bazaar without drainage aprons',
                plain: 'Put water fountains around the market without drains underneath',
              },
              outcomeKind: 'maladaptation_risk',
              points: 5,
              metricDelta: { waterSecurity: -5, floodResilience: -6 },
              reasoning: {
                standard: 'High evaporative water loss exceeds water budget and creates slippery puddles in narrow lanes.',
                plain: 'Wastes scarce water and makes narrow paths slippery.',
              },
              tradeoffSummary: {
                standard: 'Visual appeal only; fails water and safety constraints.',
                plain: 'Looks nice, but wastes water and causes slips.',
              },
              evidenceSourceIds: ['jjm_urban_water_2025'],
            },
          ],
        },
        {
          id: 'stage_2_placement',
          order: 2,
          domain: 'intervention_placement',
          title: {
            standard: 'Stage 2: Allocate ₹20 Lakh Across Kasba Market Zones',
            plain: 'Step 2: Place Upgrades Within ₹20 Lakh',
          },
          objective: {
            standard: 'Meet heat safety (≥56), flood resilience (≥46), universal access (≥50), and water draw ≤4 units.',
            plain: 'Place upgrades within ₹20 Lakh and keep water use within limits.',
          },
          hints: [
            {
              id: 'hint_w07_s2',
              text: {
                standard: 'Combining a Cooling Space + Accessible Route at the Reading Room plus Shade + Drainage keeps water draw low.',
                plain: 'Pair the cool hall with a ramp path, and add drains to keep water use balanced.',
              },
            },
          ],
        },
        {
          id: 'stage_3_stress_branch',
          order: 3,
          domain: 'climate_stress_branch',
          title: {
            standard: 'Stage 3: Peak Afternoon Market Heat Alert (47°C)',
            plain: 'Step 3: 47°C Afternoon Market Heatwave',
          },
          objective: {
            standard: 'Decide how street vendors and disabled commuters are supported during peak 12 PM – 4 PM heat.',
            plain: 'Choose how to protect market workers and commuters during peak afternoon heat.',
          },
          hints: [
            {
              id: 'hint_w07_s3',
              text: {
                standard: 'Shifted market hours plus open accessible cooling halls protect livelihoods without forced evictions.',
                plain: 'Opening cool halls and shifting rush hours protects income and health together.',
              },
            },
          ],
          options: [
            {
              id: 'opt_w07_s3_shifted_cooling',
              label: {
                standard: 'Keep shaded reading-room cooling hub open with step-free entry + shift peak unloading to cool evening hours',
                plain: 'Keep the ramp-ready cool hall open and shift heavy unloading to cooler evening hours',
              },
              outcomeKind: 'preferred_resilient',
              points: 35,
              metricDelta: { heatSafety: 8, equityCoverage: 9, universalAccess: 6 },
              reasoning: {
                standard: 'Protects vendor livelihoods while cutting afternoon heatstroke exposure and ensuring barrier-free shelter access.',
                plain: 'Keeps vendors earning safely and gives everyone step-free shade.',
              },
              tradeoffSummary: {
                standard: 'Needs streetlighting check for evening unloading.',
                plain: 'Needs working streetlights for evening hours.',
              },
              evidenceSourceIds: ['ndma_heat_action_2024', 'harmonised_accessibility_2021'],
            },
            {
              id: 'opt_w07_s3_ban_vendors',
              label: {
                standard: 'Shut down all street vending during summer afternoons with zero shade alternatives',
                plain: 'Ban all street stalls during summer afternoons with no cool rest area',
              },
              outcomeKind: 'maladaptation_risk',
              points: 5,
              metricDelta: { equityCoverage: -12, waterSecurity: -4 },
              reasoning: {
                standard: 'Punishes informal workers financially without improving cooling infrastructure or water access.',
                plain: 'Hurts daily earners without fixing heat or water access.',
              },
              tradeoffSummary: {
                standard: 'Severe livelihood loss and equity harm.',
                plain: 'Causes income loss without solving heat.',
              },
              evidenceSourceIds: ['ndma_heat_action_2024'],
            },
          ],
        },
        {
          id: 'stage_4_debrief',
          order: 4,
          domain: 'debrief_replay',
          title: {
            standard: 'Stage 4: Inclusive Resilience Review & Scenario Replay',
            plain: 'Step 4: Replay Your Decisions & Review Trade-Offs',
          },
          objective: {
            standard: 'Inspect every placement and policy choice in your Kasba Market replay.',
            plain: 'Walk through your market choices and review the evidence.',
          },
        },
      ],
    },

    'ward-himalayan-pilot': {
      id: 'ward-himalayan-pilot',
      availability: 'unavailable',
      isSynthetic: true,
      level: 'pilot',
      title: {
        standard: 'Ward 99 — Himalayan Slope Pilot (Content Unavailable)',
        plain: 'Ward 99 — Hill-Town Pilot (Not Ready Yet)',
      },
      summary: {
        standard: 'Draft hill-town landslide & cold-resilience module pending verified engineering norms.',
        plain: 'This hill-town practice map is still waiting for verified guidelines.',
      },
      unavailableReason: {
        standard:
          'Unavailable Content: Hill-slope retaining drainage and cold-weather shelter rules have not yet completed official source verification. Please select an active ward scenario.',
        plain:
          'Not Available Yet: Official rules for this hill-town map are still being checked. Please pick another ward.',
      },
    },
  },
});
