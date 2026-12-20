/**
 * @file accessibilityRouteScenarios.js
 * @description Synthetic, reusable scenario pack for the Accessibility Route Builder Challenge (#3537).
 * Uses fictional ward corridors and facilities, transparent educational assumptions,
 * dated official accessibility standards, and flagged stale/unverified inputs.
 */

import {
  ACCESSIBILITY_ROUTE_SCHEMA_VERSION,
  SOURCE_TYPES,
  VERIFICATION_STATUSES,
} from './accessibilityRouteSchema.js';

export const ACCESSIBILITY_ROUTE_DATA_VERSION = '2026.12.1';

export const ACCESSIBILITY_ROUTE_SOURCES = Object.freeze({
  'SRC-MOHUA-HG-2021': {
    id: 'SRC-MOHUA-HG-2021',
    title:
      'Harmonised Guidelines and Standards for Universal Accessibility in India (2021)',
    authorityName: 'Ministry of Housing and Urban Affairs (MoHUA)',
    jurisdiction: 'India (Urban Local Bodies & Public Buildings)',
    effectiveDate: '2021-12-27',
    reviewedAt: '2026-11-15',
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    official: true,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    url: 'https://mohua.gov.in/',
    summary:
      'Specifies 1:12 maximum ramp gradient, 1500 mm level landings, continuous tactile guiding blocks, audible/tactile crossings, and high-contrast signage.',
  },
  'SRC-RPWD-ACT-2016': {
    id: 'SRC-RPWD-ACT-2016',
    title:
      'Rights of Persons with Disabilities Act, 2016 (Sections 40–46) & Rules 2017',
    authorityName:
      'Department of Empowerment of Persons with Disabilities (DEPwD)',
    jurisdiction: 'India (Central Legislation & Public Facilities)',
    effectiveDate: '2017-04-19',
    reviewedAt: '2026-11-10',
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    official: true,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    url: 'https://depwd.gov.in/',
    summary:
      'Establishes mandatory accessibility standards for public buildings, transport hubs, pedestrian access, and public information.',
  },
  'SRC-IRC-103-2022': {
    id: 'SRC-IRC-103-2022',
    title: 'IRC:103-2022 Guidelines for Pedestrian Facilities',
    authorityName: 'Indian Roads Congress (IRC) / MoRTH Reference',
    jurisdiction: 'India (Urban Roads & Signalised Crossings)',
    effectiveDate: '2022-06-01',
    reviewedAt: '2026-11-05',
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    official: true,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    url: 'https://morth.nic.in/',
    summary:
      'Covers kerb ramps flush with carriageway, tabletop raised crossings, pedestrian refuge islands, and minimum 1.8 m unobstructed footpath width.',
  },
  'SRC-DEPWD-AIC-2023': {
    id: 'SRC-DEPWD-AIC-2023',
    title:
      'Sugamya Bharat Abhiyan (Accessible India Campaign) Public Facility Audit Checklist',
    authorityName: 'DEPwD, Ministry of Social Justice & Empowerment',
    jurisdiction: 'India (Central & State Nodal Agencies)',
    effectiveDate: '2023-03-15',
    reviewedAt: '2026-10-20',
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    official: true,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    url: 'https://accessibleindia.gov.in/',
    summary:
      'Lists multi-sensory signage, Braille/tactile plates, visual token screens, hearing-loop counters, and shaded rest seating intervals.',
  },
  'SRC-STALE-CIRCULAR-2021': {
    id: 'SRC-STALE-CIRCULAR-2021',
    title: 'Older State Municipal Ramp Retrofitting Advisory (Review Overdue)',
    authorityName: 'Sample State Urban Directorate (Archived Reference)',
    jurisdiction: 'Sample State Municipal Reference',
    effectiveDate: '2021-01-15',
    reviewedAt: '2024-02-01',
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    official: true,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    url: 'https://mohua.gov.in/',
    summary:
      'Older circular whose 180-day verification window has expired; flagged as stale until re-verified against current 2026 municipal circulars.',
  },
  'SRC-UNVERIFIED-WARD-NOTE': {
    id: 'SRC-UNVERIFIED-WARD-NOTE',
    title: 'Unverified Informal Resident WhatsApp Walkability Note',
    authorityName: 'Unverified Community Submission (Not Official)',
    jurisdiction: 'Fictional Ward Walkability Note',
    effectiveDate: '2024-05-10',
    reviewedAt: '2024-05-10',
    sourceType: SOURCE_TYPES.UNVERIFIED_COMMUNITY,
    official: false,
    verificationStatus: VERIFICATION_STATUSES.UNVERIFIED,
    url: '',
    summary:
      'Informal unverified claim suggesting temporary wooden wedges or unlabelled paint stripes are adequate; flagged unverified and non-compliant.',
  },
});

export const ACCESSIBILITY_ROUTE_ASSUMPTIONS = Object.freeze([
  {
    id: 'ASM-RAMP-SLOPE',
    parameter: {
      standard: 'Ramp Slope & Landing Model',
      plain: 'How Ramp Fixes Are Scored',
      i18nKey: 'routeBuilder.asmRampSlope',
    },
    assumedValue: '1:12 max gradient + 1500 mm landing',
    unit: 'educational model threshold',
    rationale: {
      standard:
        'A synthetic corridor leg passes step-free wheelchair checks only when kerb cuts and entrance slopes meet 1:12 gradient with level landings and handrails.',
      plain:
        'Steep ramps without flat resting landings still block wheelchair users and older adults, so partial patches stay marked as caution.',
    },
    isForecast: false,
  },
  {
    id: 'ASM-CROSSING-TIME',
    parameter: {
      standard: 'Crossing Refuge & Signal Timing',
      plain: 'How Safe Road Crossings Work',
      i18nKey: 'routeBuilder.asmCrossingTime',
    },
    assumedValue: '1.0 m/s walk speed + audible-tactile push button',
    unit: 'synthetic crossing rule',
    rationale: {
      standard:
        'Wide roads require raised crossings, refuge islands, and audible-tactile signals rather than paint alone so low-vision and slower walkers cross safely.',
      plain:
        'Painted lines without traffic calming, refuge islands, or sound-and-touch signals leave crossings unsafe.',
    },
    isForecast: false,
  },
  {
    id: 'ASM-SENSORY-SIGNAGE',
    parameter: {
      standard: 'Multi-Sensory Wayfinding Rule',
      plain: 'How Signs & Counter Alerts Work',
      i18nKey: 'routeBuilder.asmSensorySignage',
    },
    assumedValue: 'High-contrast matte + Braille + visual display',
    unit: 'educational clarity gate',
    rationale: {
      standard:
        'Information is accessible only when available in both visual (high-contrast matte icons/displays) and tactile/audio formats.',
      plain:
        'Deaf visitors miss audio-only announcements, and blind visitors miss visual-only boards—so both formats are needed.',
    },
    isForecast: false,
  },
  {
    id: 'ASM-NON-INFERENCE',
    parameter: {
      standard: 'Fictional Ward Corridor Scope',
      plain: 'Practice Map Only — No Personal Data',
      i18nKey: 'routeBuilder.asmNonInference',
    },
    assumedValue: '100% synthetic facilities & barriers',
    unit: 'educational simulation',
    rationale: {
      standard:
        'Ward names, distances, and repair budgets are fictional for learning accessibility prioritisation; never used to assess legal entitlement or live routing.',
      plain:
        'All places on this game map are fictional examples for practice and never replace real municipal inspection data.',
    },
    isForecast: false,
  },
]);

export const ACCESS_NEED_PROFILE_DEFS = Object.freeze([
  {
    id: 'wheelchair_mobility',
    label: {
      standard: 'Wheelchair & Mobility-Aid User',
      plain: 'Wheelchair or Mobility-Aid User',
    },
    summary: {
      standard:
        'Requires step-free 1:12 ramps, flush drain gratings, level landings, and unobstructed 1.8 m clear path width.',
      plain:
        'Needs gentle ramps without steep steps, flat drain covers, and wide obstacle-free paths.',
    },
    criticalDimensions: ['stepFreeAccess', 'crossingSafety', 'restContinuity'],
  },
  {
    id: 'low_vision_tactile',
    label: {
      standard: 'Blind / Low-Vision & Tactile User',
      plain: 'Blind or Low-Vision Visitor',
    },
    summary: {
      standard:
        'Depends on continuous tactile paving clear of poles, audible pelican signals, high-contrast matte signs, and Braille plates.',
      plain:
        'Needs unbroken raised tactile tiles, talking crossing signals, and bold high-contrast or Braille signs.',
    },
    criticalDimensions: ['crossingSafety', 'wayfindingClarity', 'restContinuity'],
  },
  {
    id: 'deaf_hard_of_hearing',
    label: {
      standard: 'Deaf / Hard-of-Hearing User',
      plain: 'Deaf or Hard-of-Hearing Visitor',
    },
    summary: {
      standard:
        'Relies on visual token boards, clear directional pictograms, visual crossing countdowns, and induction-loop/written counter support.',
      plain:
        'Needs visual queue screens, clear picture signs, and written or hearing-loop counter alerts instead of loudspeaker-only calls.',
    },
    criticalDimensions: ['wayfindingClarity', 'crossingSafety'],
  },
  {
    id: 'older_adult_stroller',
    label: {
      standard: 'Older Adult / Caregiver with Stroller',
      plain: 'Older Adult or Parent with Stroller',
    },
    summary: {
      standard:
        'Needs handrails on ramps, shorter crossing spans with refuge islands, shaded rest benches, and clear plain-language wayfinding.',
      plain:
        'Needs handrails, safe middle-of-road waiting islands, shaded benches to rest, and easy-to-read signs.',
    },
    criticalDimensions: ['stepFreeAccess', 'crossingSafety', 'restContinuity'],
  },
]);

export const ACCESSIBILITY_ROUTE_SCENARIOS = Object.freeze({
  'WARD-SURYA-01': {
    id: 'WARD-SURYA-01',
    synthetic: true,
    availability: 'available',
    jurisdiction: 'Fictional Municipality: Suryanagar Ward 04 (Sample)',
    effectiveDate: '2026-11-15',
    verifiedSourceIds: [
      'SRC-MOHUA-HG-2021',
      'SRC-RPWD-ACT-2016',
      'SRC-IRC-103-2022',
      'SRC-DEPWD-AIC-2023',
    ],
    label: {
      standard: 'Suryanagar Civic Corridor (Sample #01 — Fictional)',
      plain: 'Suryanagar Bus Stop to Citizen Office (Practice Map #01)',
      i18nKey: 'routeBuilder.scenarioSurya',
    },
    summary: {
      standard:
        'Repair a broken 650 m public journey connecting the fictional Janata Bus & Metro Stop, Hospital Junction, Suryanagar Health Centre, Public Library, and Ward Citizen Service Kendra.',
      plain:
        'Fix missing ramps, an unsafe wide road crossing, and confusing signs along a fictional neighbourhood route from the bus stop to the Citizen Office.',
    },
    corridorProfile: {
      caseCode: 'FICTIONAL-CORRIDOR-01',
      corridorLength: '650 m synthetic civic stretch',
      facilitiesCount: '5 fictional public facilities',
      keyChallenge: 'Steep kerb lips, un-signalised 4-lane crossing, audio-only tokens & missing rest benches',
    },
    baselineMetrics: {
      stepFreeAccess: 24,
      crossingSafety: 22,
      wayfindingClarity: 28,
      restContinuity: 32,
    },
    mapData: {
      originNodeId: 'N-BUS',
      destinationNodeId: 'N-KENDRA',
      nodes: [
        {
          id: 'N-BUS',
          facilityType: 'transit_stop',
          x: 90,
          y: 290,
          name: {
            standard: 'Janata Bus & Metro Stop (Fictional)',
            plain: 'Janata Bus & Metro Stop',
          },
          initialCondition: 'broken',
        },
        {
          id: 'N-CROSS',
          facilityType: 'crossing',
          x: 270,
          y: 210,
          name: {
            standard: 'Hospital Junction Crossing (Fictional)',
            plain: 'Hospital Road Crossing',
          },
          initialCondition: 'broken',
        },
        {
          id: 'N-PHC',
          facilityType: 'health_centre',
          x: 430,
          y: 120,
          name: {
            standard: 'Suryanagar Health Centre (Fictional)',
            plain: 'Suryanagar Clinic',
          },
          initialCondition: 'caution',
        },
        {
          id: 'N-LIB',
          facilityType: 'library',
          x: 590,
          y: 220,
          name: {
            standard: 'Civic Public Library (Fictional)',
            plain: 'Public Library',
          },
          initialCondition: 'caution',
        },
        {
          id: 'N-KENDRA',
          facilityType: 'citizen_office',
          x: 730,
          y: 130,
          name: {
            standard: 'Ward Citizen Kendra (Fictional)',
            plain: 'Ward Citizen Office',
          },
          initialCondition: 'broken',
        },
      ],
      segments: [
        {
          id: 'SEG-1-RAMP',
          fromNodeId: 'N-BUS',
          toNodeId: 'N-CROSS',
          label: {
            standard: 'Transit Stop Kerb & Approach Footpath',
            plain: 'Bus Stop Kerb & Sidewalk',
          },
          barrierCategory: 'missing_ramp',
          initialStatus: 'blocked',
          barrierSummary: {
            standard:
              'Missing kerb cut (180 mm drop) and steep makeshift 1:6 concrete lip; open parallel drain grating traps wheelchair castors.',
            plain:
              'High kerb with no ramp and an open drain grate that blocks wheelchairs and strollers.',
          },
          affectedProfiles: ['wheelchair_mobility', 'older_adult_stroller'],
        },
        {
          id: 'SEG-2-CROSSING',
          fromNodeId: 'N-CROSS',
          toNodeId: 'N-PHC',
          label: {
            standard: 'Hospital Junction 4-Lane Crossing',
            plain: 'Wide Hospital Road Crossing',
          },
          barrierCategory: 'unsafe_crossing',
          initialStatus: 'blocked',
          barrierSummary: {
            standard:
              'Faded zebra paint only, no pedestrian refuge island, no audible-tactile pelican signal, and bollards blocking tactile tiles.',
            plain:
              'No working signal, no middle waiting island, and poles blocking tactile guiding tiles.',
          },
          affectedProfiles: [
            'wheelchair_mobility',
            'low_vision_tactile',
            'deaf_hard_of_hearing',
            'older_adult_stroller',
          ],
        },
        {
          id: 'SEG-3-SIGNAGE',
          fromNodeId: 'N-PHC',
          toNodeId: 'N-LIB',
          label: {
            standard: 'Health Centre to Library Wayfinding Corridor',
            plain: 'Clinic to Library Walkway & Signs',
          },
          barrierCategory: 'inaccessible_signage',
          initialStatus: 'caution',
          barrierSummary: {
            standard:
              'Glossy overhead English-only boards without Braille or pictograms; token calls are audio-only without visual screens.',
            plain:
              'Hard-to-read glossy signs with no Braille or pictures, and loudspeaker-only queue numbers.',
          },
          affectedProfiles: ['low_vision_tactile', 'deaf_hard_of_hearing', 'older_adult_stroller'],
        },
        {
          id: 'SEG-4-REST',
          fromNodeId: 'N-LIB',
          toNodeId: 'N-KENDRA',
          label: {
            standard: 'Library Plaza & Citizen Kendra Entrance',
            plain: 'Library Path & Citizen Office Entrance',
          },
          barrierCategory: 'surface_obstruction',
          initialStatus: 'blocked',
          barrierSummary: {
            standard:
              'Two-step entrance with locked side ramp gate and zero shaded rest benches along the 220 m stretch.',
            plain:
              'Steps at the office door, locked ramp gate, and nowhere to sit and rest in the shade.',
          },
          affectedProfiles: ['wheelchair_mobility', 'older_adult_stroller', 'low_vision_tactile'],
        },
      ],
    },
  },
  'WARD-KAVERI-02': {
    id: 'WARD-KAVERI-02',
    synthetic: true,
    availability: 'available',
    jurisdiction: 'Fictional Municipality: Kaveri Ward 11 (Sample)',
    effectiveDate: '2026-11-12',
    verifiedSourceIds: [
      'SRC-MOHUA-HG-2021',
      'SRC-RPWD-ACT-2016',
      'SRC-IRC-103-2022',
      'SRC-DEPWD-AIC-2023',
    ],
    label: {
      standard: 'Kaveri Market & Welfare Corridor (Sample #02 — Fictional)',
      plain: 'Kaveri Feeder Stand to Zonal Office (Practice Map #02)',
      i18nKey: 'routeBuilder.scenarioKaveri',
    },
    summary: {
      standard:
        'Prioritise accessibility upgrades along a busy fictional market stretch from Kaveri Feeder Stand through Bazaar Chowk, the Ration Kendra, Shaded Park, and Zonal Municipal Office.',
      plain:
        'Fix barriers on a busy fictional market route from the bus stand to the Ration Shop and Municipal Office.',
    },
    corridorProfile: {
      caseCode: 'FICTIONAL-CORRIDOR-02',
      corridorLength: '720 m synthetic market stretch',
      facilitiesCount: '5 fictional public facilities',
      keyChallenge: 'Broken footpath encroachments, missing tabletop crossing & illegible kiosk signage',
    },
    baselineMetrics: {
      stepFreeAccess: 28,
      crossingSafety: 18,
      wayfindingClarity: 25,
      restContinuity: 26,
    },
    mapData: {
      originNodeId: 'N-BUS',
      destinationNodeId: 'N-KENDRA',
      nodes: [
        {
          id: 'N-BUS',
          facilityType: 'transit_stop',
          x: 90,
          y: 160,
          name: {
            standard: 'Kaveri Feeder Stand (Fictional)',
            plain: 'Kaveri Bus Stand',
          },
          initialCondition: 'broken',
        },
        {
          id: 'N-CROSS',
          facilityType: 'crossing',
          x: 270,
          y: 260,
          name: {
            standard: 'Bazaar Four-Way Crossing (Fictional)',
            plain: 'Bazaar Road Crossing',
          },
          initialCondition: 'broken',
        },
        {
          id: 'N-PHC',
          facilityType: 'ration_kendra',
          x: 450,
          y: 280,
          name: {
            standard: 'Fair Price & Ration Kendra (Fictional)',
            plain: 'Ration Shop Kendra',
          },
          initialCondition: 'caution',
        },
        {
          id: 'N-LIB',
          facilityType: 'rest_park',
          x: 600,
          y: 180,
          name: {
            standard: 'Shaded Neighbourhood Park Link (Fictional)',
            plain: 'Neighbourhood Park Path',
          },
          initialCondition: 'caution',
        },
        {
          id: 'N-KENDRA',
          facilityType: 'citizen_office',
          x: 730,
          y: 250,
          name: {
            standard: 'Zonal Municipal Office (Fictional)',
            plain: 'Zonal Municipal Office',
          },
          initialCondition: 'broken',
        },
      ],
      segments: [
        {
          id: 'SEG-1-RAMP',
          fromNodeId: 'N-BUS',
          toNodeId: 'N-CROSS',
          label: {
            standard: 'Feeder Stand Boarding Apron & Kerb Cut',
            plain: 'Bus Stand Boarding Path',
          },
          barrierCategory: 'missing_ramp',
          initialStatus: 'blocked',
          barrierSummary: {
            standard:
              'Broken kerb apron with 150 mm step down to carriageway and unguarded stormwater grate.',
            plain:
              'Broken kerb step and unsafe drain grate right outside the bus stand.',
          },
          affectedProfiles: ['wheelchair_mobility', 'older_adult_stroller'],
        },
        {
          id: 'SEG-2-CROSSING',
          fromNodeId: 'N-CROSS',
          toNodeId: 'N-PHC',
          label: {
            standard: 'Bazaar Four-Way Market Crossing',
            plain: 'Busy Market Crossing',
          },
          barrierCategory: 'unsafe_crossing',
          initialStatus: 'blocked',
          barrierSummary: {
            standard:
              'High turning speeds, no raised crossing table, no audio signal, and bollards obstructing tactile path.',
            plain:
              'Fast traffic, no raised crossing, no audio signal, and blocked tactile tiles.',
          },
          affectedProfiles: [
            'wheelchair_mobility',
            'low_vision_tactile',
            'deaf_hard_of_hearing',
            'older_adult_stroller',
          ],
        },
        {
          id: 'SEG-3-SIGNAGE',
          fromNodeId: 'N-PHC',
          toNodeId: 'N-LIB',
          label: {
            standard: 'Ration Kendra Counter & Park Signage',
            plain: 'Ration Shop Counter & Park Signs',
          },
          barrierCategory: 'inaccessible_signage',
          initialStatus: 'caution',
          barrierSummary: {
            standard:
              'Small low-contrast notice board behind counter grille; no visual queue indicator or tactile directions.',
            plain:
              'Tiny low-contrast notice behind grille with no visual queue screen or Braille labels.',
          },
          affectedProfiles: ['low_vision_tactile', 'deaf_hard_of_hearing'],
        },
        {
          id: 'SEG-4-REST',
          fromNodeId: 'N-LIB',
          toNodeId: 'N-KENDRA',
          label: {
            standard: 'Park Walkway to Zonal Municipal Office',
            plain: 'Park Path to Municipal Office',
          },
          barrierCategory: 'surface_obstruction',
          initialStatus: 'blocked',
          barrierSummary: {
            standard:
              'Stepped plinth without ramp at office entrance and missing rest benches along exposed stretch.',
            plain:
              'Steps at office entrance without a ramp and no shaded seating along the walk.',
          },
          affectedProfiles: ['wheelchair_mobility', 'older_adult_stroller'],
        },
      ],
    },
  },
  'WARD-MEERA-03': {
    id: 'WARD-MEERA-03',
    synthetic: true,
    availability: 'unavailable',
    jurisdiction: 'Fictional Municipality: Meeranagar Hillside Ward (Sample)',
    effectiveDate: '2026-11-01',
    verifiedSourceIds: ['SRC-MOHUA-HG-2021'],
    label: {
      standard: 'Meeranagar Hillside Link (Sample #03 — Pending Audit)',
      plain: 'Meeranagar Hillside Route (Currently Unavailable)',
    },
    summary: {
      standard:
        'Synthetic hill-road ward scenario currently marked unavailable pending gradient audit verification.',
      plain:
        'This sample practice route is paused right now while gradient rules are checked.',
    },
    unavailableReason: {
      standard:
        'Gradient feasibility data and retaining-wall setback notes for this synthetic hillside corridor are pending verification. Switch to Suryanagar or Kaveri to play without fabricated engineering rules.',
      plain:
        'This practice map is temporarily unavailable because slope safety checks are not ready yet. Please choose Suryanagar or Kaveri instead.',
    },
  },
});

export const ACCESSIBILITY_ROUTE_LEVELS = Object.freeze([
  {
    id: 'stage-1-ramps',
    order: 1,
    domain: 'entry_ramp_prioritisation',
    title: {
      standard: 'Stage 1: Missing Ramps & Entry Approaches',
      plain: 'Stage 1: Fix Missing Ramps & Doorways',
      i18nKey: 'routeBuilder.stage1Title',
    },
    objective: {
      standard:
        'Prioritise standards-compliant 1:12 kerb ramps, level landings, and safe drain gratings so mobility-aid users and strollers can safely enter and leave the corridor.',
      plain:
        'Fix the broken kerb and entrance steps first so wheelchairs, walkers, and strollers can pass safely.',
    },
    entryNodeId: 'n1-curb-priority',
    nodes: [
      {
        id: 'n1-curb-priority',
        prompt: {
          standard:
            'At the Transit Stop (Segment 1), there is a 180 mm vertical kerb drop and a broken makeshift 1:6 concrete lip. Which repair do you prioritise first?',
          plain:
            'At the Bus Stop (Segment 1), there is a tall kerb with no proper ramp. Which fix should you pick first?',
        },
        hints: [
          {
            id: 'hint-s1-1',
            text: {
              standard:
                'MoHUA Harmonised Guidelines require a gentle 1:12 maximum ramp slope, flared sides or kerbs, and a flat 1500 mm landing at top and bottom.',
              plain:
                'A gentle 1:12 ramp with flat resting space at the top and bottom is safe; steep makeshift wedges can tip wheelchairs over.',
            },
          },
        ],
        preferredOptionId: 's1-ramp-compliant',
        preferredEvidenceSummary: {
          standard:
            'Building a flush 1:12 flared kerb ramp with a 1500 mm level landing and handrails meets MoHUA Harmonised Guidelines (2021) and IRC:103-2022, removing the hard step barrier without tipping hazards.',
          plain:
            'A gentle 1:12 ramp with flat landings and handrails follows national guidelines and safely removes the kerb barrier.',
        },
        options: [
          {
            id: 's1-ramp-compliant',
            label: {
              standard:
                'Build a 1:12 flared kerb ramp with 1500 mm level landings and tactile edge warning',
              plain:
                'Build a gentle 1:12 kerb ramp with flat landings and warning tiles',
            },
            points: 25,
            outcomeKind: 'optimal_accessible',
            metricDeltas: {
              stepFreeAccess: 32,
              crossingSafety: 4,
              wayfindingClarity: 4,
              restContinuity: 10,
            },
            reasoning: {
              standard:
                'A 1:12 gradient with level landings allows independent manual and powered wheelchair transit without tipping, while tactile warning blocks alert low-vision commuters before the carriageway.',
              plain:
                'The gentle slope and flat landing let wheelchair and stroller users roll safely without tipping, and warning tiles alert blind pedestrians.',
            },
            evidenceSourceIds: ['SRC-MOHUA-HG-2021', 'SRC-IRC-103-2022'],
            mapPatch: {
              segmentUpdates: {
                'SEG-1-RAMP': {
                  status: 'caution',
                  repairedPart: 'kerb_ramp',
                  note: '1:12 kerb ramp installed; entrance drain grating still pending.',
                },
              },
              nodeUpdates: {
                'N-BUS': { condition: 'accessible' },
              },
            },
            nextNodeId: 'n1-drain-threshold',
          },
          {
            id: 's1-ramp-steep-wedge',
            label: {
              standard:
                'Pour a quick steep 1:6 cement wedge and rely on an unverified local note saying it is fine',
              plain:
                'Add a quick steep cement wedge based on an unverified local note',
            },
            points: 5,
            outcomeKind: 'barrier_persists',
            metricDeltas: {
              stepFreeAccess: 4,
              crossingSafety: -4,
              wayfindingClarity: 0,
              restContinuity: -2,
            },
            reasoning: {
              standard:
                'A 1:6 slope exceeds safe manual propulsion limits and creates a backward-tipping risk. Relying on an unverified community note does not satisfy RPwD Act accessibility standards.',
              plain:
                'A 1:6 slope is far too steep and risks tipping wheelchairs backward. Unverified notes do not meet official safety rules.',
            },
            evidenceSourceIds: ['SRC-UNVERIFIED-WARD-NOTE', 'SRC-MOHUA-HG-2021'],
            mapPatch: {
              segmentUpdates: {
                'SEG-1-RAMP': {
                  status: 'blocked',
                  repairedPart: 'steep_wedge_rejected',
                  note: '1:6 steep wedge still blocks safe wheelchair access.',
                },
              },
            },
            nextNodeId: 'n1-drain-threshold',
          },
          {
            id: 's1-cosmetic-paint',
            label: {
              standard:
                'Repaint the kerb yellow without cutting the 180 mm vertical step',
              plain:
                'Paint the kerb bright yellow without adding a ramp',
            },
            points: 0,
            outcomeKind: 'barrier_persists',
            metricDeltas: {
              stepFreeAccess: 0,
              crossingSafety: 0,
              wayfindingClarity: 4,
              restContinuity: 0,
            },
            reasoning: {
              standard:
                'Visual contrast paint helps low-vision edge detection slightly, but a 180 mm vertical kerb remains a total physical block for wheelchairs and strollers.',
              plain:
                'Yellow paint helps people see the edge, but a tall kerb without a ramp still completely blocks wheelchairs.',
            },
            evidenceSourceIds: ['SRC-RPWD-ACT-2016'],
            mapPatch: {
              segmentUpdates: {
                'SEG-1-RAMP': {
                  status: 'blocked',
                  repairedPart: 'paint_only',
                  note: 'Paint added, but 180 mm vertical kerb step still blocks wheels.',
                },
              },
            },
            nextNodeId: 'n1-drain-threshold',
          },
        ],
      },
      {
        id: 'n1-drain-threshold',
        prompt: {
          standard:
            'Along Segment 1 and at the Citizen Kendra approach, wide drain slots run parallel to walking direction and trap wheels, while a 2-step threshold blocks the entrance. What is the best fix?',
          plain:
            'Drain slots trap wheels along the path, and two steps block the Citizen Office door. What should you fix?',
        },
        hints: [
          {
            id: 'hint-s1-2',
            text: {
              standard:
                'Drain grating slots should be ≤ 13 mm wide and oriented perpendicular to travel, paired with an unlocked permanent ramp (not a locked side gate).',
              plain:
                'Cover drains with narrow slots going across the path, and keep a permanent ramp unlocked at the main entrance.',
            },
          },
        ],
        preferredOptionId: 's1-flush-grate-permanent-ramp',
        preferredEvidenceSummary: {
          standard:
            'MoHUA Harmonised Guidelines (2021) require flush drain covers with openings ≤ 13 mm perpendicular to travel and unobstructed step-free primary entrances rather than locked side gates.',
          plain:
            'Flush narrow-slot drain covers and an unlocked permanent front ramp keep the whole approach safe and usable without needing staff keys.',
        },
        options: [
          {
            id: 's1-flush-grate-permanent-ramp',
            label: {
              standard:
                'Install flush ≤ 13 mm perpendicular drain gratings and unlock/upgrade the permanent entrance ramp with handrails',
              plain:
                'Fit safe narrow drain covers and open a permanent front ramp with handrails',
            },
            points: 25,
            outcomeKind: 'optimal_accessible',
            metricDeltas: {
              stepFreeAccess: 30,
              crossingSafety: 6,
              wayfindingClarity: 4,
              restContinuity: 14,
            },
            reasoning: {
              standard:
                'Perpendicular ≤ 13 mm grating prevents caster and crutch entrapment, and a permanent unlocked ramp with bilateral handrails ensures dignified access without asking a guard for keys.',
              plain:
                'Narrow crosswise drain covers stop wheels and crutches from getting stuck, and an open ramp with handrails lets everyone enter independently.',
            },
            evidenceSourceIds: ['SRC-MOHUA-HG-2021', 'SRC-DEPWD-AIC-2023'],
            mapPatch: {
              segmentUpdates: {
                'SEG-1-RAMP': {
                  status: 'accessible',
                  repairedPart: 'drain_and_kerb',
                  note: '1:12 kerb ramp + flush perpendicular drain cover complete.',
                },
                'SEG-4-REST': {
                  status: 'caution',
                  repairedPart: 'entrance_ramp_unlocked',
                  note: 'Permanent entrance ramp open; shaded rest benches still needed.',
                },
              },
            },
            nextNodeId: 'n1-terminal',
          },
          {
            id: 's1-call-bell-only',
            label: {
              standard:
                'Keep the side ramp locked and attach a bell sign asking visitors to wait outside for staff',
              plain:
                'Keep the ramp gate locked and hang a bell for visitors to call staff',
            },
            points: 10,
            outcomeKind: 'partial_tradeoff',
            metricDeltas: {
              stepFreeAccess: 8,
              crossingSafety: 0,
              wayfindingClarity: 2,
              restContinuity: 2,
            },
            reasoning: {
              standard:
                'Locked ramps create delays, weather exposure, and dependency if staff are away or a visitor cannot reach or hear the bell. Drain slots also remain a hazard.',
              plain:
                'Locked gates force people to wait outside and fail if staff are busy, while the unsafe drain still traps wheels.',
            },
            evidenceSourceIds: ['SRC-RPWD-ACT-2016'],
            mapPatch: {
              segmentUpdates: {
                'SEG-4-REST': {
                  status: 'blocked',
                  repairedPart: 'locked_gate_bell',
                  note: 'Gate remains locked; independent entry blocked.',
                },
              },
            },
            nextNodeId: 'n1-terminal',
          },
        ],
      },
      {
        id: 'n1-terminal',
        isTerminal: true,
        summary: {
          standard:
            'Stage 1 complete. Check the live map to see how ramp and drain repairs changed Step-Free Access before moving to unsafe road crossings.',
          plain:
            'Stage 1 done! Look at the map to see how your ramp and drain fixes changed the path before fixing road crossings.',
        },
      },
    ],
  },
  {
    id: 'stage-2-crossings',
    order: 2,
    domain: 'crossing_safety_repairs',
    title: {
      standard: 'Stage 2: Unsafe Crossings & Tactile Continuity',
      plain: 'Stage 2: Make Road Crossings & Tactile Paths Safe',
      i18nKey: 'routeBuilder.stage2Title',
    },
    objective: {
      standard:
        'Repair Segment 2’s high-risk 4-lane crossing with traffic-calming geometry, refuge space, audible-tactile signals, and unobstructed tactile guiding paths.',
      plain:
        'Make the wide road crossing safe with traffic calming, a middle waiting island, sound-and-light signals, and clear raised floor tiles.',
    },
    entryNodeId: 'n2-signal-refuge',
    nodes: [
      {
        id: 'n2-signal-refuge',
        prompt: {
          standard:
            'At the Junction Crossing (Segment 2), fast traffic ignores faded zebra stripes and pedestrians cannot cross 4 lanes in one short cycle. Which upgrade works for all access needs?',
          plain:
            'At the wide road crossing (Segment 2), cars speed past faded stripes. Which upgrade makes crossing safe for everyone?',
        },
        hints: [
          {
            id: 'hint-s2-1',
            text: {
              standard:
                'IRC:103-2022 recommends raised tabletop crossings, a 1.8 m+ pedestrian refuge island, and audible-tactile push-button signals with visual countdowns.',
              plain:
                'A raised crossing slows cars, a middle waiting island splits the road in half, and talking + countdown signals help blind and deaf walkers.',
            },
          },
        ],
        preferredOptionId: 's2-tabletop-refuge-signal',
        preferredEvidenceSummary: {
          standard:
            'IRC:103-2022 and MoHUA Harmonised Guidelines (2021) combine a raised tabletop crossing, cut-through refuge island, and audible-tactile + visual countdown pelican signal so wheelchair, blind, deaf, and slower walkers cross safely.',
          plain:
            'Combining a raised speed-calming crossing, middle waiting island, and audio + visual countdown signals protects all four commuter groups.',
        },
        options: [
          {
            id: 's2-tabletop-refuge-signal',
            label: {
              standard:
                'Install raised tabletop crossing, cut-through refuge island, and audible-tactile + visual countdown signal',
              plain:
                'Build a raised crossing, flat middle island, and talking + visual countdown signal',
            },
            points: 25,
            outcomeKind: 'optimal_accessible',
            metricDeltas: {
              stepFreeAccess: 12,
              crossingSafety: 38,
              wayfindingClarity: 10,
              restContinuity: 10,
            },
            reasoning: {
              standard:
                'Raised tabletop geometry slows vehicles physically, the cut-through refuge island halves crossing exposure without kerbs, and dual audio-tactile + visual countdown cues serve blind, deaf, and older walkers simultaneously.',
              plain:
                'The raised crossing slows traffic, the flat middle island gives a safe halfway pause, and both sound and visual countdowns guide everyone.',
            },
            evidenceSourceIds: ['SRC-IRC-103-2022', 'SRC-MOHUA-HG-2021'],
            mapPatch: {
              segmentUpdates: {
                'SEG-2-CROSSING': {
                  status: 'caution',
                  repairedPart: 'refuge_and_signal',
                  note: 'Raised crossing & dual signal active; tactile path obstacles still to clear.',
                },
              },
              nodeUpdates: {
                'N-CROSS': { condition: 'accessible' },
              },
            },
            nextNodeId: 'n2-tactile-paving',
          },
          {
            id: 's2-bright-paint-only',
            label: {
              standard:
                'Repaint bright thermoplastic zebra stripes without a signal or refuge island',
              plain:
                'Just repaint bright white zebra stripes with no signal or middle island',
            },
            points: 5,
            outcomeKind: 'barrier_persists',
            metricDeltas: {
              stepFreeAccess: 0,
              crossingSafety: 6,
              wayfindingClarity: 2,
              restContinuity: 0,
            },
            reasoning: {
              standard:
                'Paint alone does not force high-speed traffic to yield and offers zero crossing guidance for blind pedestrians or extra time for slower walkers.',
              plain:
                'Fresh paint alone does not slow cars down and gives blind or slower walkers no safe way to cross.',
            },
            evidenceSourceIds: ['SRC-IRC-103-2022'],
            mapPatch: {
              segmentUpdates: {
                'SEG-2-CROSSING': {
                  status: 'blocked',
                  repairedPart: 'zebra_paint_only',
                  note: 'Paint refreshed, but un-signalised 4-lane crossing remains unsafe.',
                },
              },
            },
            nextNodeId: 'n2-tactile-paving',
          },
          {
            id: 's2-foot-overbridge-stairs',
            label: {
              standard:
                'Build a steep staircase-only foot overbridge instead of an at-grade crossing',
              plain:
                'Build a staircase foot-bridge over the road instead of a ground crossing',
            },
            points: 0,
            outcomeKind: 'barrier_persists',
            metricDeltas: {
              stepFreeAccess: -10,
              crossingSafety: 4,
              wayfindingClarity: 0,
              restContinuity: -8,
            },
            reasoning: {
              standard:
                'Stair-only foot overbridges exclude wheelchair users, strollers, and older adults entirely and force long detours, violating IRC:103-2022 at-grade priority.',
              plain:
                'Stairs over the road block wheelchairs and strollers completely and exhaust older pedestrians.',
            },
            evidenceSourceIds: ['SRC-IRC-103-2022', 'SRC-RPWD-ACT-2016'],
            mapPatch: {
              segmentUpdates: {
                'SEG-2-CROSSING': {
                  status: 'blocked',
                  repairedPart: 'stairs_overbridge',
                  note: 'Stair-only overbridge blocks step-free crossing.',
                },
              },
            },
            nextNodeId: 'n2-tactile-paving',
          },
        ],
      },
      {
        id: 'n2-tactile-paving',
        prompt: {
          standard:
            'Steel bollards and an electric pole sit directly inside the tactile guiding strip leading to the crossing, and warning tiles are missing at the kerb edge. How do you fix this?',
          plain:
            'Metal poles block the raised guiding tiles at the crossing, and edge warning tiles are missing. What should you do?',
        },
        hints: [
          {
            id: 'hint-s2-2',
            text: {
              standard:
                'Tactile paving must maintain at least 600 mm clear lateral buffer from poles/bollards and place blister warning blocks 300 mm back from the kerb edge.',
              plain:
                'Move obstacles out of the raised tile path and place bumpy warning tiles right before the road edge.',
            },
          },
        ],
        preferredOptionId: 's2-clear-continuous-tactile',
        preferredEvidenceSummary: {
          standard:
            'MoHUA Harmonised Guidelines (2021) require continuous guiding blocks with ≥ 600 mm clearance from obstacles and blister warning tiles before carriageways so cane users are never guided into poles.',
          plain:
            'Clearing poles away from the raised tiles and adding warning tiles before the road stops blind pedestrians from walking into hazards.',
        },
        options: [
          {
            id: 's2-clear-continuous-tactile',
            label: {
              standard:
                'Relocate bollards to preserve 1.8 m clear width, maintain 600 mm clearance around continuous tactile strips, and add kerbside blister warning tiles',
              plain:
                'Move poles clear of the path, connect unbroken guiding tiles, and add bumpy warning tiles at the kerb',
            },
            points: 25,
            outcomeKind: 'optimal_accessible',
            metricDeltas: {
              stepFreeAccess: 10,
              crossingSafety: 26,
              wayfindingClarity: 16,
              restContinuity: 10,
            },
            reasoning: {
              standard:
                'Unobstructed tactile strips safely guide cane users straight to the push-button pole and across the refuge island, while 1.8 m clear width lets two wheelchairs or strollers pass.',
              plain:
                'Clear guiding tiles lead cane users straight to the crossing button and safety island, while wide footpaths leave room for wheelchairs.',
            },
            evidenceSourceIds: ['SRC-MOHUA-HG-2021', 'SRC-IRC-103-2022'],
            mapPatch: {
              segmentUpdates: {
                'SEG-2-CROSSING': {
                  status: 'accessible',
                  repairedPart: 'tactile_and_crossing',
                  note: 'Raised crossing, refuge island, dual signal, and clear tactile path complete.',
                },
              },
              nodeUpdates: {
                'N-PHC': { condition: 'accessible' },
              },
            },
            nextNodeId: 'n2-terminal',
          },
          {
            id: 's2-tactile-around-pole',
            label: {
              standard:
                'Leave the pole in place and lay broken tactile tiles right up against it',
              plain:
                'Keep the pole there and lay broken tiles right into the pole',
            },
            points: 5,
            outcomeKind: 'barrier_persists',
            metricDeltas: {
              stepFreeAccess: 0,
              crossingSafety: -4,
              wayfindingClarity: 2,
              restContinuity: -2,
            },
            reasoning: {
              standard:
                'Tactile lines that lead directly into poles or stop abruptly mid-footpath cause collisions and disorientation for blind pedestrians.',
              plain:
                'Leading guiding tiles straight into a metal pole causes painful bumps and confusion.',
            },
            evidenceSourceIds: ['SRC-MOHUA-HG-2021'],
            mapPatch: {
              segmentUpdates: {
                'SEG-2-CROSSING': {
                  status: 'caution',
                  repairedPart: 'tactile_obstructed',
                  note: 'Poles still obstruct tactile path.',
                },
              },
            },
            nextNodeId: 'n2-terminal',
          },
        ],
      },
      {
        id: 'n2-terminal',
        isTerminal: true,
        summary: {
          standard:
            'Stage 2 complete. Crossing safety and tactile continuity updates are reflected on the schematic map.',
          plain:
            'Stage 2 done! Your crossing and tactile path updates now show on the map.',
        },
      },
    ],
  },
  {
    id: 'stage-3-signage',
    order: 3,
    domain: 'signage_wayfinding_clarity',
    title: {
      standard: 'Stage 3: Inaccessible Signage & Wayfinding',
      plain: 'Stage 3: Fix Confusing Signs & Queue Alerts',
      i18nKey: 'routeBuilder.stage3Title',
    },
    objective: {
      standard:
        'Replace inaccessible glossy text-only boards and audio-only counter calls along Segment 3 with multi-sensory, plain-language signage and visual alerts.',
      plain:
        'Replace hard-to-read signs and loudspeaker-only calls with clear pictures, Braille, and visual token screens.',
    },
    entryNodeId: 'n3-multisensory-signs',
    nodes: [
      {
        id: 'n3-multisensory-signs',
        prompt: {
          standard:
            'At the Health Centre / Ration Kendra and Library link (Segment 3), visitors face glossy small-print English boards hung 2.5 m overhead. Which signage redesign removes barriers?',
          plain:
            'Along Segment 3, signs are tiny glossy English text hung high overhead. Which new sign design helps everyone?',
        },
        hints: [
          {
            id: 'hint-s3-1',
            text: {
              standard:
                'Accessible signage uses non-glare matte contrast ≥ 70% LRV, eye-level placement (1200–1600 mm), clear pictograms, plain local language, and tactile/Braille plates.',
              plain:
                'Place non-shiny, bold-contrast signs at eye level with simple pictures, local language, and raised Braille letters.',
            },
          },
        ],
        preferredOptionId: 's3-matte-tactile-pictogram',
        preferredEvidenceSummary: {
          standard:
            'DEPwD Sugamya Bharat Checklist and MoHUA Harmonised Guidelines (2021) specify glare-free matte surfaces, high contrast, plain-language pictograms, and tactile/Braille labels mounted within reachable height.',
          plain:
            'Eye-level non-glare signs with bold contrast, simple pictures, and Braille follow national accessibility standards.',
        },
        options: [
          {
            id: 's3-matte-tactile-pictogram',
            label: {
              standard:
                'Install matte high-contrast multilingual directional signs with clear pictograms and raised Braille at 1400 mm height',
              plain:
                'Put up non-glare bold signs at eye level with simple pictures, local text, and Braille',
            },
            points: 25,
            outcomeKind: 'optimal_accessible',
            metricDeltas: {
              stepFreeAccess: 2,
              crossingSafety: 2,
              wayfindingClarity: 32,
              restContinuity: 6,
            },
            reasoning: {
              standard:
                'Matte high-contrast typography helps low-vision and older readers, plain-language icons support all literacy levels, and reachable Braille plates assist blind commuters.',
              plain:
                'Bold non-shiny letters help people with low vision, pictures help everyone understand fast, and reachable Braille supports blind visitors.',
            },
            evidenceSourceIds: ['SRC-DEPWD-AIC-2023', 'SRC-MOHUA-HG-2021'],
            mapPatch: {
              segmentUpdates: {
                'SEG-3-SIGNAGE': {
                  status: 'caution',
                  repairedPart: 'wayfinding_signs',
                  note: 'Multi-sensory signs installed; service counter visual alerts pending.',
                },
              },
              nodeUpdates: {
                'N-LIB': { condition: 'accessible' },
              },
            },
            nextNodeId: 'n3-counter-alerts',
          },
          {
            id: 's3-qr-only-poster',
            label: {
              standard:
                'Tape up a paper notice with only a tiny QR code linking to an unlabelled PDF map',
              plain:
                'Tape a paper poster with only a QR code linking to a PDF file',
            },
            points: 5,
            outcomeKind: 'barrier_persists',
            metricDeltas: {
              stepFreeAccess: 0,
              crossingSafety: 0,
              wayfindingClarity: 4,
              restContinuity: 0,
            },
            reasoning: {
              standard:
                'QR-only signage fails citizens without smartphones, mobile data, or screen-reader-accessible PDFs, and offers no physical spatial orientation.',
              plain:
                'A QR code alone leaves out anyone without a smartphone or data and gives no on-the-spot directions.',
            },
            evidenceSourceIds: ['SRC-RPWD-ACT-2016'],
            mapPatch: {
              segmentUpdates: {
                'SEG-3-SIGNAGE': {
                  status: 'caution',
                  repairedPart: 'qr_only_poster',
                  note: 'QR-only notice leaves tactile and offline wayfinding broken.',
                },
              },
            },
            nextNodeId: 'n3-counter-alerts',
          },
        ],
      },
      {
        id: 'n3-counter-alerts',
        prompt: {
          standard:
            'Inside public service desks along the corridor, queue numbers are shouted over a crackling PA speaker only. What counter upgrade ensures Deaf, Hard-of-Hearing, and low-vision citizens are served fairly?',
          plain:
            'At the service counters, queue numbers are only called out on a loudspeaker. What fix helps Deaf, Hard-of-Hearing, and low-vision visitors?',
        },
        hints: [
          {
            id: 'hint-s3-2',
            text: {
              standard:
                'Pair high-contrast visual token display screens with clear audio chime/announcements, plus an induction-loop and written notepad option at accessible-height counters.',
              plain:
                'Use BOTH a big clear screen for queue numbers and clear sound calls, plus a hearing-loop or written desk option.',
            },
          },
        ],
        preferredOptionId: 's3-dual-visual-audio-counter',
        preferredEvidenceSummary: {
          standard:
            'RPwD Act Section 42 & DEPwD Accessible India Checklist require dual-channel (visual + audio) public information and assistive listening / written communication support at public counters.',
          plain:
            'Using both visual screens and clear audio calls—plus hearing-loop or written help—ensures Deaf and low-vision visitors never miss their turn.',
        },
        options: [
          {
            id: 's3-dual-visual-audio-counter',
            label: {
              standard:
                'Add high-contrast visual token screens + clear audio announcements + hearing-loop & written support at a lowered 800 mm counter',
              plain:
                'Add bright queue screens + clear sound calls + hearing-loop & notepad support at a lowered desk',
            },
            points: 25,
            outcomeKind: 'optimal_accessible',
            metricDeltas: {
              stepFreeAccess: 6,
              crossingSafety: 0,
              wayfindingClarity: 32,
              restContinuity: 6,
            },
            reasoning: {
              standard:
                'Visual displays serve Deaf and HoH citizens, crisp audio announcements serve blind visitors, and a lowered 800 mm counter knee-clearance accommodates seated wheelchair users.',
              plain:
                'Big screens help Deaf visitors, clear sound helps blind visitors, and a lower desk lets wheelchair users roll up comfortably.',
            },
            evidenceSourceIds: ['SRC-RPWD-ACT-2016', 'SRC-DEPWD-AIC-2023'],
            mapPatch: {
              segmentUpdates: {
                'SEG-3-SIGNAGE': {
                  status: 'accessible',
                  repairedPart: 'dual_counter_and_signs',
                  note: 'Multi-sensory signage and dual visual/audio counter alerts complete.',
                },
              },
            },
            nextNodeId: 'n3-terminal',
          },
          {
            id: 's3-louder-pa-only',
            label: {
              standard:
                'Turn up the loudspeaker volume without adding visual screens or lowered counters',
              plain:
                'Just turn the loudspeaker louder with no screen or lower desk',
            },
            points: 0,
            outcomeKind: 'barrier_persists',
            metricDeltas: {
              stepFreeAccess: 0,
              crossingSafety: 0,
              wayfindingClarity: 2,
              restContinuity: 0,
            },
            reasoning: {
              standard:
                'Louder distorted audio does not make speech intelligible for Deaf visitors or many hearing-aid users, and excludes visual confirmation.',
              plain:
                'A louder speaker still leaves Deaf visitors unable to know when their number is called.',
            },
            evidenceSourceIds: ['SRC-DEPWD-AIC-2023'],
            mapPatch: {
              segmentUpdates: {
                'SEG-3-SIGNAGE': {
                  status: 'caution',
                  repairedPart: 'louder_pa_only',
                  note: 'Audio-only queue still blocks Deaf and Hard-of-Hearing visitors.',
                },
              },
            },
            nextNodeId: 'n3-terminal',
          },
        ],
      },
      {
        id: 'n3-terminal',
        isTerminal: true,
        summary: {
          standard:
            'Stage 3 complete. Wayfinding clarity and counter accessibility updates are live on the map.',
          plain:
            'Stage 3 done! Sign and counter updates now show on the map.',
        },
      },
    ],
  },
  {
    id: 'stage-4-journey-test',
    order: 4,
    domain: 'multi_need_journey_verification',
    title: {
      standard: 'Stage 4: Multi-Need Journey Testing & Audit Follow-Up',
      plain: 'Stage 4: Test the Route for Everyone & Finish Audit',
      i18nKey: 'routeBuilder.stage4Title',
    },
    objective: {
      standard:
        'Test the repaired journey across all 4 access-need profiles, close remaining shaded rest-point gaps on Segment 4, and document dated, privacy-safe evidence for municipal follow-up.',
      plain:
        'Test the fixed route for all four visitor needs, add shaded rest benches on Segment 4, and save a clean privacy-safe audit summary.',
    },
    entryNodeId: 'n4-rest-multi-test',
    nodes: [
      {
        id: 'n4-rest-multi-test',
        prompt: {
          standard:
            'Before signing off on Segment 4, you test the route across Wheelchair, Low-Vision, Deaf/HoH, and Older Adult/Stroller profiles. Segment 4 still lacks shaded rest benches every 100 m and clear surface contrast. What do you do?',
          plain:
            'When testing the route for all four visitor groups, Segment 4 still lacks shaded benches to rest. What is your next step?',
        },
        hints: [
          {
            id: 'hint-s4-1',
            text: {
              standard:
                'MoHUA Harmonised Guidelines recommend shaded resting benches with armrests every 50–100 m along civic corridors, placed clear of the 1.8 m walking zone.',
              plain:
                'Place shaded benches with armrests out of the main walking lane so older adults and tired walkers can rest without blocking wheelchairs.',
            },
          },
        ],
        preferredOptionId: 's4-benches-and-full-test',
        preferredEvidenceSummary: {
          standard:
            'Placing shaded benches with armrests in recessed bays (clear of the 1.8 m path) and verifying all 4 access-need profiles guarantees continuous end-to-end usability without creating new footpath obstructions.',
          plain:
            'Adding shaded benches in side bays and testing all four visitor needs makes the whole journey continuous without blocking the sidewalk.',
        },
        options: [
          {
            id: 's4-benches-and-full-test',
            label: {
              standard:
                'Add recessed shaded benches with armrests every 100 m (clear of 1.8 m path) and verify all 4 access-need profiles end-to-end',
              plain:
                'Add shaded benches with armrests in side bays and test the full route for all four visitor needs',
            },
            points: 25,
            outcomeKind: 'optimal_accessible',
            metricDeltas: {
              stepFreeAccess: 12,
              crossingSafety: 4,
              wayfindingClarity: 4,
              restContinuity: 32,
            },
            reasoning: {
              standard:
                'Recessed seating with armrests helps older adults, pregnant visitors, and people with fatigue sit and stand safely while preserving an unobstructed tactile and wheelchair corridor.',
              plain:
                'Benches with armrests set back from the walking path help older visitors rest while keeping the path wide and clear.',
            },
            evidenceSourceIds: ['SRC-MOHUA-HG-2021', 'SRC-DEPWD-AIC-2023'],
            mapPatch: {
              segmentUpdates: {
                'SEG-4-REST': {
                  status: 'accessible',
                  repairedPart: 'benches_and_entrance',
                  note: 'Unlocked ramp + recessed shaded rest benches complete.',
                },
              },
              nodeUpdates: {
                'N-KENDRA': { condition: 'accessible' },
              },
            },
            nextNodeId: 'n4-audit-handoff',
          },
          {
            id: 's4-benches-middle-path',
            label: {
              standard:
                'Bolt backless benches directly into the middle of the footpath and test only wheelchair width',
              plain:
                'Put backless benches in the middle of the sidewalk and only test wheelchair space',
            },
            points: 5,
            outcomeKind: 'partial_tradeoff',
            metricDeltas: {
              stepFreeAccess: -6,
              crossingSafety: 0,
              wayfindingClarity: -4,
              restContinuity: 6,
            },
            reasoning: {
              standard:
                'Obstructing the central path blocks wheelchairs and creates tripping hazards for low-vision cane users; testing only one profile misses multi-sensory barriers.',
              plain:
                'Benches placed in the middle of the path block wheelchairs and trip blind walkers.',
            },
            evidenceSourceIds: ['SRC-MOHUA-HG-2021'],
            mapPatch: {
              segmentUpdates: {
                'SEG-4-REST': {
                  status: 'caution',
                  repairedPart: 'benches_obstructing_path',
                  note: 'Benches placed in walking lane create new obstruction.',
                },
              },
            },
            nextNodeId: 'n4-audit-handoff',
          },
        ],
      },
      {
        id: 'n4-audit-handoff',
        prompt: {
          standard:
            'Finally, how should a civic volunteer record remaining field observations or maintenance requests without exposing personal data or relying on unverified rumours?',
          plain:
            'Last step: how should a civic volunteer report any leftover barrier for repair safely and accurately?',
        },
        hints: [
          {
            id: 'hint-s4-2',
            text: {
              standard:
                'Reference dated official standards (e.g., RPwD Act 2016 / MoHUA 2021), describe objective physical measurements, and never collect Aadhaar, bank details, or private identities.',
              plain:
                'Describe the physical barrier clearly using dated official rules, and never include Aadhaar numbers or private personal details.',
            },
          },
        ],
        preferredOptionId: 's4-dated-privacy-safe-log',
        preferredEvidenceSummary: {
          standard:
            'Privacy-safe functional audits citing dated standards (RPwD Act 2016, MoHUA 2021, IRC:103-2022) and exact segment locations make municipal repair requests actionable while protecting citizen privacy.',
          plain:
            'Sharing clear location details and dated official standards without any personal ID numbers creates an accurate, privacy-safe repair request.',
        },
        options: [
          {
            id: 's4-dated-privacy-safe-log',
            label: {
              standard:
                'Log segment ID, objective barrier measurement, and dated official standard reference with zero personal IDs',
              plain:
                'Record the map segment, what is broken, and the official standard date without any personal IDs',
            },
            points: 25,
            outcomeKind: 'optimal_accessible',
            metricDeltas: {
              stepFreeAccess: 6,
              crossingSafety: 6,
              wayfindingClarity: 6,
              restContinuity: 6,
            },
            reasoning: {
              standard:
                'Objective, standards-backed functional records enable transparent prioritisation without risking personal data leaks or misattributing eligibility.',
              plain:
                'Clear, privacy-safe notes linked to official standards help engineers fix the right problem quickly.',
            },
            evidenceSourceIds: ['SRC-RPWD-ACT-2016', 'SRC-MOHUA-HG-2021'],
            mapPatch: null,
            nextNodeId: 'n4-terminal',
          },
          {
            id: 's4-forward-unverified-rumour',
            label: {
              standard:
                'Forward the unverified chat note and ask residents to attach personal ID copies to prove disability',
              plain:
                'Forward the unverified chat message and ask people to attach personal ID copies',
            },
            points: 0,
            outcomeKind: 'barrier_persists',
            metricDeltas: {
              stepFreeAccess: 0,
              crossingSafety: 0,
              wayfindingClarity: -6,
              restContinuity: 0,
            },
            reasoning: {
              standard:
                'Physical accessibility audits evaluate infrastructure barriers, never individual medical or identity documents. Unverified chat rumours delay accountable municipal repairs.',
              plain:
                'Fixing public streets never requires anyone’s personal ID or medical papers, and unverified rumours are unreliable.',
            },
            evidenceSourceIds: ['SRC-UNVERIFIED-WARD-NOTE', 'SRC-RPWD-ACT-2016'],
            mapPatch: null,
            nextNodeId: 'n4-terminal',
          },
        ],
      },
      {
        id: 'n4-terminal',
        isTerminal: true,
        summary: {
          standard:
            'Stage 4 complete. Review your repaired route map, multi-need journey test outcomes, and educational debrief.',
          plain:
            'Stage 4 done! View your repaired map, visitor test results, and final summary.',
        },
      },
    ],
  },
]);

export const ACCESSIBILITY_ROUTE_SCENARIO_PACK = Object.freeze({
  schemaVersion: ACCESSIBILITY_ROUTE_SCHEMA_VERSION,
  id: 'accessibility-route-builder-v1',
  dataVersion: ACCESSIBILITY_ROUTE_DATA_VERSION,
  syntheticOnly: true,
  nonForecastNotice: {
    standard:
      'Fictional Ward Corridors Only: Public facilities, distances, and barriers in this challenge are synthetic educational examples. Gameplay scores never determine legal eligibility, disability status, entitlement, or live municipal routing.',
    plain:
      'Practice Map Only: Every bus stop, crossing, and office on this map is fictional. Your game score is just for learning and never decides legal rights or live street safety.',
    i18nKey: 'routeBuilder.nonForecastNotice',
  },
  scoringRubric: {
    maxPointsPerDecision: 25,
    totalMaxPoints: 200,
    hintsZeroPenalty: true,
  },
  sources: ACCESSIBILITY_ROUTE_SOURCES,
  assumptions: ACCESSIBILITY_ROUTE_ASSUMPTIONS,
  accessProfiles: ACCESS_NEED_PROFILE_DEFS,
  scenarios: ACCESSIBILITY_ROUTE_SCENARIOS,
  levels: ACCESSIBILITY_ROUTE_LEVELS,
});
