/**
 * @file transitRescueScenarios.js
 * @description Versioned synthetic scenario pack for the Public Transit Network Rescue:
 * Design an Equitable Last-Mile Journey game (#3545).
 *
 * All bus routes, metro lines, stops, fares, headways, and passenger personas are
 * explicitly synthetic/fictional. Dated official accessibility & transport frameworks
 * are cited for educational context only; stale or unverified entries are visibly flagged.
 */

import {
  SOURCE_TYPES,
  TRANSIT_RESCUE_SCHEMA_VERSION,
  VERIFICATION_STATUSES,
} from './transitRescueSchema.js';

export const TRANSIT_RESCUE_DATA_VERSION = '2026.12.1';

export const TRANSIT_RESCUE_SOURCES = Object.freeze({
  'SRC-RPWD-TRANSIT-2025': {
    id: 'SRC-RPWD-TRANSIT-2025',
    title: 'Harmonised Guidelines & Standards for Universal Accessibility in India (Transport & Stations)',
    authorityName: 'Ministry of Housing & Urban Affairs (MoHUA), Govt. of India',
    jurisdiction: 'National (India)',
    effectiveDate: '2022-01-15',
    reviewedAt: '2026-10-12',
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    official: true,
    url: 'https://mohua.gov.in/',
    summary:
      'Specifies low-floor boarding ramps, tactile guiding blocks, step-free metro lift redundancy, and priority seating norms.',
  },
  'SRC-NUTP-LASTMILE-2026': {
    id: 'SRC-NUTP-LASTMILE-2026',
    title: 'National Urban Transport Policy — Unified Feeder & Fare Integration Brief',
    authorityName: 'Ministry of Housing & Urban Affairs (MoHUA)',
    jurisdiction: 'National (India)',
    effectiveDate: '2025-04-01',
    reviewedAt: '2026-11-05',
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    official: true,
    url: 'https://mohua.gov.in/cms/national-urban-transport-policy.php',
    summary:
      'Recommends multi-modal single-journey fare capping, dedicated feeder headways, and safe pedestrian last-mile crossings.',
  },
  'SRC-MVACT-PASSENGER-2026': {
    id: 'SRC-MVACT-PASSENGER-2026',
    title: 'Stage Carriage & Public Bus Passenger Charter & Grievance Redressal Norms',
    authorityName: 'Ministry of Road Transport & Highways (MoRTH)',
    jurisdiction: 'National / State Transport Authorities',
    effectiveDate: '2024-07-01',
    reviewedAt: '2026-09-20',
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    official: true,
    url: 'https://morth.nic.in/',
    summary:
      'Covers mandatory fare-table display, refusal-to-stop complaint logging, and State Transport Authority escalation windows.',
  },
  'SRC-RPWD-COMMISSIONER-2026': {
    id: 'SRC-RPWD-COMMISSIONER-2026',
    title: 'Rights of Persons with Disabilities Act, 2016 — Barrier Redressal & Nodal Officer Route',
    authorityName: 'Department of Empowerment of Persons with Disabilities (DEPwD)',
    jurisdiction: 'National / State Commissioners for PwD',
    effectiveDate: '2017-04-19',
    reviewedAt: '2026-11-18',
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    official: true,
    url: 'https://depwd.gov.in/',
    summary:
      'Establishes formal complaint escalation to the operator Accessibility Nodal Officer and the State Commissioner for Persons with Disabilities.',
  },
  'SRC-STATE-FEEDER-CIRCULAR-2023': {
    id: 'SRC-STATE-FEEDER-CIRCULAR-2023',
    title: 'Illustrative State Urban Feeder Bus Concession & Transfer Window Circular',
    authorityName: 'Sample State Urban Transport Directorate (Reference Archive)',
    jurisdiction: 'State Level (Archive Reference)',
    effectiveDate: '2023-03-10',
    reviewedAt: '2024-06-15',
    sourceType: SOURCE_TYPES.VERIFIED_OFFICIAL,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    official: true,
    url: 'https://parivahan.gov.in/',
    summary:
      'Older transfer-window tariff circular included to demonstrate stale-reference detection (>180 days since last review).',
  },
  'SRC-COMM-STOP-AUDIT-NOTES': {
    id: 'SRC-COMM-STOP-AUDIT-NOTES',
    title: 'Unverified Commuter Field Notes on Evening Feeder Bunching & Footpath Gaps',
    authorityName: 'Local Commuter Feedback Log (Unverified)',
    jurisdiction: 'Fictional Sample Ward Only',
    effectiveDate: '2026-11-01',
    reviewedAt: '2026-11-01',
    sourceType: SOURCE_TYPES.UNVERIFIED_COMMUNITY,
    verificationStatus: VERIFICATION_STATUSES.UNVERIFIED,
    official: false,
    url: '',
    summary:
      'Informal crowd-sourced note reporting evening feeder delays near the hospital gate; unverified and flagged separately from official rules.',
  },
});

export const TRANSIT_RESCUE_ASSUMPTIONS = Object.freeze([
  {
    id: 'ASM-TRANSFER-BUFFER',
    parameter: {
      standard: 'Minimum Safe Interchange Buffer',
      plain: 'Extra Time Needed to Change Bus/Metro',
      i18nKey: 'transitRescue.asm.buffer',
    },
    assumedValue: '8 minutes',
    unit: 'min per interchange',
    rationale: {
      standard:
        'Synthetic benchmark accounting for elevator queues, tactile path walking speed, and ticket gate validation.',
      plain:
        'Allows enough time to use lifts, walk safely, and tap your card without missing the next bus.',
    },
    isForecast: false,
  },
  {
    id: 'ASM-FARE-CAP',
    parameter: {
      standard: 'Integrated Multi-Modal Daily Cap (Fictional)',
      plain: 'Daily Max Price for Combined Bus + Metro',
      i18nKey: 'transitRescue.asm.fareCap',
    },
    assumedValue: '₹35 / trip',
    unit: 'INR (synthetic)',
    rationale: {
      standard:
        'Illustrative fare benchmark showing how integrated bus-metro passes prevent double-charging during short transfers.',
      plain:
        'Shows how one combined pass stops riders from paying twice when switching between bus and metro.',
    },
    isForecast: false,
  },
  {
    id: 'ASM-LOWFLOOR-HEADWAY',
    parameter: {
      standard: 'Accessible Feeder Bus Headway',
      plain: 'Wait Time Between Step-Free Buses',
      i18nKey: 'transitRescue.asm.headway',
    },
    assumedValue: '12 minutes',
    unit: 'min interval',
    rationale: {
      standard:
        'Fictional timetable assumption used to compare dependable scheduled feeders against unscheduled private shuttles.',
      plain:
        'Pretend bus schedule gap so you can compare steady public buses with irregular private rides.',
    },
    isForecast: false,
  },
  {
    id: 'ASM-COMPLAINT-SLA',
    parameter: {
      standard: 'Illustrative Grievance Acknowledgement Window',
      plain: 'Target Time to Get a Complaint Receipt',
      i18nKey: 'transitRescue.asm.complaintSla',
    },
    assumedValue: '48 hours – 15 days',
    unit: 'synthetic SLA',
    rationale: {
      standard:
        'Educational reference contrasting immediate operator ticket tracking with formal State Transport or PwD Commissioner escalation.',
      plain:
        'Helps compare fast bus/metro helpdesk logging with formal state escalation when lifts or ramps stay broken.',
    },
    isForecast: false,
  },
]);

export const TRANSIT_RESCUE_COMPLAINT_ROUTES = Object.freeze([
  {
    id: 'CMP-BUS-SKIP-OR-RAMP',
    triggerCondition: {
      standard: 'Bus skips designated stop or refuses ramp/low-floor boarding',
      plain: 'Bus drives past the stop or driver refuses to lower the ramp',
    },
    primaryChannel: {
      standard: 'City Bus Operator Depot Helpline & Unified Transit Grievance Portal (Log Route Code + Stop ID)',
      plain: 'Call or message the City Bus Depot Helpline with the bus route number and stop name',
    },
    escalationChannel: {
      standard: 'Regional Transport Authority (RTA) / State Transport Commissioner Grievance Cell',
      plain: 'Escalate to the State Transport Office if the depot does not fix it',
    },
    evidenceToNote: {
      standard: 'Fictional trip code, bus registration/route number, time of refusal, and ticket or smart-card tap ID (no personal Aadhaar needed)',
      plain: 'Note the bus number, route, time, stop name, and ticket number (never share Aadhaar or bank PIN)',
    },
    slaWindow: '24–72 hours (illustrative)',
    sourceIds: ['SRC-MVACT-PASSENGER-2026', 'SRC-RPWD-TRANSIT-2025'],
  },
  {
    id: 'CMP-METRO-LIFT-BARRIER',
    triggerCondition: {
      standard: 'Metro station lift out of service or tactile path blocked during transfer',
      plain: 'Metro elevator is broken or tactile floor path is blocked',
    },
    primaryChannel: {
      standard: 'Station Controller Desk & Metro Accessibility Nodal Officer (request assisted transfer & log ticket ID)',
      plain: 'Report at the Metro Station Help Desk and ask for the Station Accessibility Officer',
    },
    escalationChannel: {
      standard: 'State Commissioner for Persons with Disabilities (RPwD Act Barrier Redressal) or CPGRAMS Public Grievance',
      plain: 'Escalate to the State Disability Commissioner if the lift remains broken',
    },
    evidenceToNote: {
      standard: 'Station name, gate/platform number, lift ID, time observed, and complaint acknowledgement number',
      plain: 'Write down the station name, gate number, lift number, time, and receipt number',
    },
    slaWindow: 'Immediate staff assist; 7–15 days structural audit',
    sourceIds: ['SRC-RPWD-COMMISSIONER-2026', 'SRC-RPWD-TRANSIT-2025'],
  },
  {
    id: 'CMP-OVERCHARGE-CONCESSION',
    triggerCondition: {
      standard: 'Transfer discount not applied or passenger overcharged beyond published fare slab',
      plain: 'Charged twice on transfer or charged more than the posted fare chart',
    },
    primaryChannel: {
      standard: 'Unified Ticketing / Smart-Card Billing Desk with digital/paper trip receipt',
      plain: 'Show your ticket or card tap summary at the Ticketing Help Counter',
    },
    escalationChannel: {
      standard: 'Urban Mass Transit Authority (UMTA) Fare Compliance Desk / Consumer Helpline',
      plain: 'Escalate to the City Transit Fare Desk with your ticket receipt',
    },
    evidenceToNote: {
      standard: 'Boarding stop, alighting stop, printed ticket/QR reference, and posted fare-table snapshot',
      plain: 'Keep your ticket or QR trip ID and the fare chart photo from the bus or station',
    },
    slaWindow: '3–7 working days (illustrative)',
    sourceIds: ['SRC-NUTP-LASTMILE-2026', 'SRC-MVACT-PASSENGER-2026'],
  },
]);

export const TRANSIT_RESCUE_SCENARIOS = Object.freeze({
  'CORRIDOR-URBAN-01': {
    id: 'CORRIDOR-URBAN-01',
    synthetic: true,
    availability: 'available',
    jurisdiction: 'Fictional City: Naya Nagar Metro Corridor (Sample #01)',
    effectiveDate: '2026-10-15',
    label: {
      standard: 'Naya Nagar Metro-to-Hospital Last-Mile Corridor (Sample #01)',
      plain: 'Naya Nagar Bus + Metro Hospital Trip (Sample #01)',
      i18nKey: 'transitRescue.scenario.urban.label',
    },
    summary: {
      standard:
        'Connect fictional Ambedkar Colony to District Civil Hospital using Route B-12 feeder buses, Metro Line 2, and a 1.1 km last-mile shuttle under tight transfer windows.',
      plain:
        'Plan a safe, affordable bus and metro trip from Ambedkar Colony to the Civil Hospital using step-free transfers.',
      i18nKey: 'transitRescue.scenario.urban.summary',
    },
    commuterProfile: {
      standard:
        'Synthetic Persona: Senior citizen with a foldable walker + daily-wage caregiver travelling for an 11:00 AM outpatient check-up (max budget ₹40 one-way).',
      plain:
        'Sample Rider: An older adult using a walker and a family caregiver heading to a morning clinic on a ₹40 budget.',
    },
    transitLegs: [
      {
        legCode: 'LEG-1',
        mode: 'Fictional Feeder Bus B-12',
        fromStop: 'Ambedkar Colony Gate',
        toStop: 'Janpath Metro Hub',
        scheduledMinutes: 14,
        baseFareInr: 15,
        accessibilityNote: 'Low-floor electric bus with manual/hydraulic ramp',
      },
      {
        legCode: 'LEG-2',
        mode: 'Fictional Metro Line 2 (Blue)',
        fromStop: 'Janpath Metro Hub',
        toStop: 'Hospital Chowk Metro',
        scheduledMinutes: 16,
        baseFareInr: 20,
        accessibilityNote: 'Platform screen doors, audio alerts, 2 concourse lifts',
      },
      {
        legCode: 'LEG-3',
        mode: 'Fictional Last-Mile Shuttle S-04',
        fromStop: 'Hospital Chowk Gate B',
        toStop: 'Civil Hospital OPD Ramp',
        scheduledMinutes: 7,
        baseFareInr: 10,
        accessibilityNote: 'Zero-step e-mini shuttle; integrated ₹5 transfer discount possible',
      },
    ],
    baselineMetrics: {
      affordability: 48,
      reliability: 50,
      inclusion: 46,
    },
    baselineFareInr: 45,
    baselineTransferMinutes: 5,
    verifiedSourceIds: [
      'SRC-RPWD-TRANSIT-2025',
      'SRC-NUTP-LASTMILE-2026',
      'SRC-MVACT-PASSENGER-2026',
    ],
  },
  'CORRIDOR-PERIURBAN-02': {
    id: 'CORRIDOR-PERIURBAN-02',
    synthetic: true,
    availability: 'available',
    jurisdiction: 'Fictional Peri-Urban District: Kisan Chowk Link (Sample #02)',
    effectiveDate: '2026-11-01',
    label: {
      standard: 'Kisan Chowk Peri-Urban Feeder & Rail Interchange (Sample #02)',
      plain: 'Kisan Chowk Town Bus & Metro Link (Sample #02)',
      i18nKey: 'transitRescue.scenario.periurban.label',
    },
    summary: {
      standard:
        'Rescue a fragmented outer-ward commute where high-step private vans charge extra luggage fees and miss Metro Line 4 headway windows.',
      plain:
        'Fix an outer-town trip where private vans charge too much and miss the metro connection.',
      i18nKey: 'transitRescue.scenario.periurban.summary',
    },
    commuterProfile: {
      standard:
        'Synthetic Persona: Visually impaired college student + part-time retail worker carrying braille toolkit and groceries.',
      plain:
        'Sample Rider: A student with low vision commuting with a cane and heavy study bag.',
    },
    transitLegs: [
      {
        legCode: 'LEG-1',
        mode: 'Fictional Loop Bus L-07',
        fromStop: 'Kisan Chowk Stand',
        toStop: 'East Terminal Metro',
        scheduledMinutes: 20,
        baseFareInr: 15,
        accessibilityNote: 'Audio next-stop chime + tactile bus-bay boarding strip',
      },
      {
        legCode: 'LEG-2',
        mode: 'Fictional Metro Line 4 (Green)',
        fromStop: 'East Terminal Metro',
        toStop: 'Vidya Nagar Station',
        scheduledMinutes: 18,
        baseFareInr: 20,
        accessibilityNote: 'Braille lift buttons + tactile concourse guidance',
      },
      {
        legCode: 'LEG-3',
        mode: 'Fictional Campus Shuttle C-02',
        fromStop: 'Vidya Nagar Exit 1',
        toStop: 'Polytechnic Main Gate',
        scheduledMinutes: 8,
        baseFareInr: 10,
        accessibilityNote: 'Lit pedestrian refuge & designated drop-off kerb',
      },
    ],
    baselineMetrics: {
      affordability: 42,
      reliability: 44,
      inclusion: 40,
    },
    baselineFareInr: 50,
    baselineTransferMinutes: 4,
    verifiedSourceIds: [
      'SRC-RPWD-TRANSIT-2025',
      'SRC-NUTP-LASTMILE-2026',
      'SRC-RPWD-COMMISSIONER-2026',
    ],
  },
  'CORRIDOR-NIGHT-03': {
    id: 'CORRIDOR-NIGHT-03',
    synthetic: true,
    availability: 'unavailable',
    jurisdiction: 'Fictional Industrial Corridor (Sample #03 — Pending Verification)',
    effectiveDate: '2026-12-01',
    label: {
      standard: 'Industrial Estate Late-Shift Feeder Pilot (Sample #03)',
      plain: 'Industrial Area Night Bus Pilot (Sample #03)',
      i18nKey: 'transitRescue.scenario.night.label',
    },
    summary: {
      standard:
        'Illustrative unavailable corridor showing how missing schedule and lighting verification data are flagged honestly instead of guessed.',
      plain:
        'Sample route whose timetable and streetlight data are not verified yet.',
      i18nKey: 'transitRescue.scenario.night.summary',
    },
    unavailableReason: {
      standard:
        'Synthetic timetable verification, night-stop CCTV/lighting audit, and concession fare matrix for this pilot corridor are still under source review.',
      plain:
        'This sample route is paused because the night bus timetable and safety lighting details are not verified yet.',
    },
  },
});

export const TRANSIT_RESCUE_LEVELS = Object.freeze([
  {
    id: 'stage-1-first-mile-accessibility',
    order: 1,
    domain: 'first_mile_accessibility',
    title: {
      standard: 'Stage 1: First-Mile Boarding & Accessibility',
      plain: 'Step 1: Catching a Safe, Step-Free Bus',
      i18nKey: 'transitRescue.stage1.title',
    },
    objective: {
      standard:
        'Choose a first-mile bus option and boarding design that preserves step-free access, tactile safety, and predictable fares without forcing risky road crossings.',
      plain:
        'Pick a first-mile bus and stop setup that anyone with a walker, wheelchair, or cane can board safely.',
      i18nKey: 'transitRescue.stage1.objective',
    },
    entryNodeId: 's1-feeder-choice',
    nodes: [
      {
        id: 's1-feeder-choice',
        prompt: {
          standard:
            'At the neighbourhood stop, two vehicles depart toward the Metro Hub: an unscheduled high-step private shared van across a 4-lane highway, or the scheduled Route B-12 low-floor electric feeder bus arriving in 6 minutes at the tactile bay. Which do you plan into the corridor?',
          plain:
            'At the start stop, you can cross a busy highway for a high-step private van, or wait 6 minutes for the low-floor public feeder bus at a marked accessible stop. Which do you choose?',
        },
        hints: [
          {
            id: 'hint-s1-1',
            text: {
              standard:
                'MoHUA Universal Accessibility Guidelines prioritize level/low-floor boarding and safe kerbside access over saving 4 minutes via an unlit mid-block highway crossing.',
              plain:
                'Waiting 6 minutes for a low-floor bus keeps boarding step-free and avoids crossing fast traffic.',
            },
          },
        ],
        preferredOptionId: 's1-lowfloor-feeder',
        preferredEvidenceSummary: {
          standard:
            'Scheduled low-floor public feeders with tactile boarding bays eliminate stair barriers, cap fares at ₹15, and protect passengers from dangerous unchannelized crossings.',
          plain:
            'The low-floor public bus has no steep steps, costs a fixed ₹15, and stops right at the safe kerb.',
        },
        options: [
          {
            id: 's1-lowfloor-feeder',
            label: {
              standard: 'Scheduled Low-Floor Feeder Bus (Tactile Bay, ₹15 Fixed Fare)',
              plain: 'Wait 6 mins for the low-floor public bus (₹15)',
            },
            points: 25,
            outcomeKind: 'optimal_equitable',
            metricDeltas: { affordability: 10, reliability: 12, inclusion: 22 },
            fareDeltaInr: -5,
            transferMinutesDelta: 4,
            reasoning: {
              standard:
                'Level boarding lets walkers, wheelchairs, and strollers enter safely while predictable schedules keep the metro transfer intact.',
              plain:
                'Riders with walkers or canes can board easily without steps, and the fare stays fixed at ₹15.',
            },
            evidenceSourceIds: ['SRC-RPWD-TRANSIT-2025', 'SRC-MVACT-PASSENGER-2026'],
            nextNodeId: 's1-stop-audit',
          },
          {
            id: 's1-highway-van',
            label: {
              standard: 'Unscheduled High-Step Shared Van Across Highway (₹25 Cash)',
              plain: 'Cross the highway for a high-step private van (₹25)',
            },
            points: 5,
            outcomeKind: 'barrier_failure',
            metricDeltas: { affordability: -10, reliability: -6, inclusion: -18 },
            fareDeltaInr: 10,
            transferMinutesDelta: -2,
            reasoning: {
              standard:
                'High-step entry excludes mobility-aid users, highway crossings add collision risk, and unreceipted cash fares increase out-of-pocket costs.',
              plain:
                'Steep steps block mobility aids, crossing the highway is unsafe, and cash vans often charge extra.',
            },
            evidenceSourceIds: ['SRC-RPWD-TRANSIT-2025', 'SRC-COMM-STOP-AUDIT-NOTES'],
            nextNodeId: 's1-stop-audit',
          },
          {
            id: 's1-surge-auto',
            label: {
              standard: 'App-Based Peak-Surge Ride Directly to Metro (₹65)',
              plain: 'Book a surge-priced private ride to the metro (₹65)',
            },
            points: 12,
            outcomeKind: 'tradeoff_caution',
            metricDeltas: { affordability: -15, reliability: 6, inclusion: 4 },
            fareDeltaInr: 25,
            transferMinutesDelta: 3,
            reasoning: {
              standard:
                'Door-to-gate pickup helps short-term comfort, but ₹65 surge pricing consumes the entire daily commute budget and cannot scale equitably.',
              plain:
                'It avoids the bus wait, but ₹65 breaks the ₹40 budget for daily commuters.',
            },
            evidenceSourceIds: ['SRC-NUTP-LASTMILE-2026'],
            nextNodeId: 's1-stop-audit',
          },
        ],
      },
      {
        id: 's1-stop-audit',
        prompt: {
          standard:
            'At the boarding shelter, parked two-wheelers are blocking the tactile yellow guiding tiles and the bus ramp zone. What corridor fix do you prioritize?',
          plain:
            'Parked scooters are blocking the yellow tactile tiles and bus ramp area at the stop. What fix should come first?',
        },
        hints: [
          {
            id: 'hint-s1-2',
            text: {
              standard:
                'Clearing physical obstructions along the 1.2 m boarding apron and enforcing clearway markings directly restores independent access for blind and wheelchair riders.',
              plain:
                'Clearway bollards and keeping the ramp zone open let blind and wheelchair riders board on their own.',
            },
          },
        ],
        preferredOptionId: 's1-clearway-apron',
        preferredEvidenceSummary: {
          standard:
            'Dedicated clearway bollards, continuous tactile tiles, and shaded seating ensure every arriving low-floor bus can deploy its ramp flush with the kerb.',
          plain:
            'Keeping the boarding zone clear with bollards lets every low-floor bus lower its ramp safely.',
        },
        options: [
          {
            id: 's1-clearway-apron',
            label: {
              standard: 'Enforce No-Parking Bus Apron Bollards & Restore Tactile Strip',
              plain: 'Add clearway bollards & keep the tactile path open',
            },
            points: 25,
            outcomeKind: 'optimal_equitable',
            metricDeltas: { affordability: 2, reliability: 8, inclusion: 16 },
            fareDeltaInr: 0,
            transferMinutesDelta: 2,
            reasoning: {
              standard:
                'Unobstructed kerb access reduces bus dwell time (improving reliability) while making tactile and ramp boarding usable without assistance.',
              plain:
                'Buses pull right up to the kerb faster and riders can board independently.',
            },
            evidenceSourceIds: ['SRC-RPWD-TRANSIT-2025'],
            nextNodeId: null,
          },
          {
            id: 's1-ignore-encroachment',
            label: {
              standard: 'Leave Stop Unchanged & Ask Passengers to Board in Traffic Lane',
              plain: 'Leave scooters there and board from the road lane',
            },
            points: 5,
            outcomeKind: 'barrier_failure',
            metricDeltas: { affordability: 0, reliability: -8, inclusion: -16 },
            fareDeltaInr: 0,
            transferMinutesDelta: -2,
            reasoning: {
              standard:
                'Boarding in live traffic defeats low-floor bus ramps, slows traffic flow, and creates severe safety hazards for older adults and cane users.',
              plain:
                'Stepping into traffic blocks wheelchair ramps and puts riders in danger.',
            },
            evidenceSourceIds: ['SRC-RPWD-TRANSIT-2025', 'SRC-COMM-STOP-AUDIT-NOTES'],
            nextNodeId: null,
          },
        ],
      },
    ],
  },
  {
    id: 'stage-2-transfer-window',
    order: 2,
    domain: 'transfer_window_timing',
    title: {
      standard: 'Stage 2: Metro Link & Transfer Windows',
      plain: 'Step 2: Safe Bus-to-Metro Connections',
      i18nKey: 'transitRescue.stage2.title',
    },
    objective: {
      standard:
        'Synchronize feeder bus arrivals with Metro Line departures so transfer windows remain realistic for wheelchair, elder, and stroller users.',
      plain:
        'Set enough transfer time and step-free paths between the bus bay and metro platform.',
      i18nKey: 'transitRescue.stage2.objective',
    },
    entryNodeId: 's2-window-sync',
    nodes: [
      {
        id: 's2-window-sync',
        prompt: {
          standard:
            'Your feeder bus reaches the Metro Hub at 10:18 AM. Option A schedules a tight 3-minute dash up an open staircase to catch the 10:21 AM train; Option B holds a synchronized 10-minute transfer window using a covered elevator corridor to the 10:28 AM train. Which transfer window do you adopt?',
          plain:
            'Your bus arrives at 10:18 AM. Do you plan a 3-minute rush up stairs for the 10:21 AM metro, or a 10-minute covered lift transfer for the 10:28 AM metro?',
        },
        hints: [
          {
            id: 'hint-s2-1',
            text: {
              standard:
                'A 3-minute transfer leaves zero buffer for minor traffic delays or elevator queues; missing it causes anxiety and missed appointments.',
              plain:
                'A 3-minute gap is too short if the bus is even 2 minutes late or if someone needs the lift.',
            },
          },
        ],
        preferredOptionId: 's2-ten-min-buffer',
        preferredEvidenceSummary: {
          standard:
            'A 10-minute synchronized transfer window via covered lifts meets the 8-minute accessibility buffer assumption and prevents cascading missed connections.',
          plain:
            'A 10-minute lift transfer gives everyone enough time without running or climbing stairs.',
        },
        options: [
          {
            id: 's2-ten-min-buffer',
            label: {
              standard: '10-Minute Synchronized Lift Transfer to 10:28 AM Metro',
              plain: '10-minute covered lift transfer to 10:28 AM metro',
            },
            points: 25,
            outcomeKind: 'optimal_equitable',
            metricDeltas: { affordability: 4, reliability: 18, inclusion: 14 },
            fareDeltaInr: 0,
            transferMinutesDelta: 6,
            reasoning: {
              standard:
                'Buffer-protected transfers absorb normal urban bus variance and guarantee step-free lift access without forcing commuters to sprint.',
              plain:
                'Even if the bus is slightly delayed, riders safely reach the lift and catch the next train.',
            },
            evidenceSourceIds: ['SRC-NUTP-LASTMILE-2026', 'SRC-RPWD-TRANSIT-2025'],
            nextNodeId: 's2-last-mile-link',
          },
          {
            id: 's2-three-min-stairs',
            label: {
              standard: '3-Minute Unprotected Stair Sprint to 10:21 AM Metro',
              plain: '3-minute rush up stairs to 10:21 AM metro',
            },
            points: 5,
            outcomeKind: 'barrier_failure',
            metricDeltas: { affordability: 0, reliability: -14, inclusion: -16 },
            fareDeltaInr: 0,
            transferMinutesDelta: -3,
            reasoning: {
              standard:
                'Any 2-minute bus delay breaks the connection, and stair-only sprints exclude mobility-aid users and older passengers.',
              plain:
                'Most riders will miss this tight connection, and people who need lifts cannot use stairs.',
            },
            evidenceSourceIds: ['SRC-RPWD-TRANSIT-2025', 'SRC-STATE-FEEDER-CIRCULAR-2023'],
            nextNodeId: 's2-last-mile-link',
          },
        ],
      },
      {
        id: 's2-last-mile-link',
        prompt: {
          standard:
            'At the destination Metro station, the Hospital OPD is 1.1 km away across an uneven footpath. How should the last-mile link operate?',
          plain:
            'The hospital gate is 1.1 km from the metro exit along a broken footpath. How should riders cover this last stretch?',
        },
        hints: [
          {
            id: 'hint-s2-2',
            text: {
              standard:
                'Pairing a zero-step electric shuttle right outside Gate B with repaired continuous footpaths serves both riders who walk and riders who need seated transport.',
              plain:
                'An electric shuttle at the exit plus a smooth footpath helps both walkers and wheelchair users.',
            },
          },
        ],
        preferredOptionId: 's2-shuttle-and-footpath',
        preferredEvidenceSummary: {
          standard:
            'Co-locating a zero-step shuttle bay at the metro lift exit while upgrading the 1.1 km footpath creates genuine last-mile redundancy.',
          plain:
            'Putting a step-free shuttle right by the metro lift and fixing the footpath gives riders two safe ways in.',
        },
        options: [
          {
            id: 's2-shuttle-and-footpath',
            label: {
              standard: 'Zero-Step Shuttle S-04 at Lift Exit + Continuous Tactile Footpath',
              plain: 'Step-free shuttle at metro lift exit + smooth footpath',
            },
            points: 25,
            outcomeKind: 'optimal_equitable',
            metricDeltas: { affordability: 6, reliability: 12, inclusion: 14 },
            fareDeltaInr: -5,
            transferMinutesDelta: 2,
            reasoning: {
              standard:
                'Physical proximity between the metro elevator and shuttle bay shrinks transfer fatigue and keeps travel time predictable.',
              plain:
                'Riders step out of the metro lift straight onto a smooth path or step-free shuttle.',
            },
            evidenceSourceIds: ['SRC-RPWD-TRANSIT-2025', 'SRC-NUTP-LASTMILE-2026'],
            nextNodeId: null,
          },
          {
            id: 's2-distant-stand',
            label: {
              standard: 'Place Auto Stand 350 m Away Without Footpath Ramps',
              plain: 'Keep rickshaw stand 350 m away with no kerb ramps',
            },
            points: 8,
            outcomeKind: 'tradeoff_caution',
            metricDeltas: { affordability: -4, reliability: -6, inclusion: -12 },
            fareDeltaInr: 10,
            transferMinutesDelta: -2,
            reasoning: {
              standard:
                'Forcing a 350 m walk over broken kerbs strands patients and elders before they even reach last-mile transport.',
              plain:
                'Walking 350 m over broken kerbs is very hard for patients, elders, and cane users.',
            },
            evidenceSourceIds: ['SRC-RPWD-TRANSIT-2025'],
            nextNodeId: null,
          },
        ],
      },
    ],
  },
  {
    id: 'stage-3-fare-affordability',
    order: 3,
    domain: 'fare_integration_affordability',
    title: {
      standard: 'Stage 3: Fare Integration & Concession Equity',
      plain: 'Step 3: Fair Fares & Transfer Discounts',
      i18nKey: 'transitRescue.stage3.title',
    },
    objective: {
      standard:
        'Design ticket pricing and transfer rules so low-income commuters are not penalized for taking multi-leg feeder + metro journeys.',
      plain:
        'Make sure switching between bus, metro, and shuttle stays affordable and does not double-charge riders.',
      i18nKey: 'transitRescue.stage3.objective',
    },
    entryNodeId: 's3-fare-structure',
    nodes: [
      {
        id: 's3-fare-structure',
        prompt: {
          standard:
            'Currently, buying separate tickets for Bus B-12 (₹15), Metro (₹20), and Shuttle S-04 (₹10) totals ₹45 one-way (₹90/day), exceeding the ₹40 target. Which fare policy rescues affordability?',
          plain:
            'Separate tickets cost ₹15 + ₹20 + ₹10 = ₹45 one-way, which is above the ₹40 budget. Which ticket rule fixes this?',
        },
        hints: [
          {
            id: 'hint-s3-1',
            text: {
              standard:
                'NUTP fare-integration guidance favours a capped single-journey / feeder transfer rebate rather than forcing commuters to buy a high upfront annual pass.',
              plain:
                'A combined trip cap or feeder discount lowers daily costs right away without requiring big upfront cash.',
            },
          },
        ],
        preferredOptionId: 's3-integrated-cap',
        preferredEvidenceSummary: {
          standard:
            'A ₹35 unified bus-metro-shuttle transfer cap (valid on QR paper tickets and smart cards alike) cuts costs below budget without excluding unbanked cash riders.',
          plain:
            'A ₹35 combined cap that works on both paper QR tickets and smart cards keeps trips affordable for everyone.',
        },
        options: [
          {
            id: 's3-integrated-cap',
            label: {
              standard: '₹35 Unified Transfer Cap (Works on Paper QR & Smart Card)',
              plain: '₹35 combined bus+metro+shuttle cap (works with cash QR or card)',
            },
            points: 25,
            outcomeKind: 'optimal_equitable',
            metricDeltas: { affordability: 22, reliability: 6, inclusion: 10 },
            fareDeltaInr: -10,
            transferMinutesDelta: 0,
            reasoning: {
              standard:
                'Capping multi-leg transfers eliminates the "transfer penalty" and keeping paper QR support avoids excluding riders without smartphones or bank apps.',
              plain:
                'Riders pay at most ₹35 for the whole trip, even when paying cash for a paper QR ticket.',
            },
            evidenceSourceIds: ['SRC-NUTP-LASTMILE-2026', 'SRC-MVACT-PASSENGER-2026'],
            nextNodeId: 's3-concession-access',
          },
          {
            id: 's3-app-only-discount',
            label: {
              standard: 'Offer ₹30 Discount Only via Smartphone UPI Auto-Pay Mandate',
              plain: 'Give discount only inside a smartphone app with auto-pay',
            },
            points: 12,
            outcomeKind: 'tradeoff_caution',
            metricDeltas: { affordability: 10, reliability: 2, inclusion: -12 },
            fareDeltaInr: -5,
            transferMinutesDelta: 0,
            reasoning: {
              standard:
                'App-only discounts help smartphone users, but exclude seniors, feature-phone riders, and cash-dependent daily-wage workers.',
              plain:
                'People without smartphones or bank auto-pay end up paying full price.',
            },
            evidenceSourceIds: ['SRC-NUTP-LASTMILE-2026'],
            nextNodeId: 's3-concession-access',
          },
          {
            id: 's3-separate-tickets',
            label: {
              standard: 'Keep Separate Uncapped Fares Across Each Operator (₹45+)',
              plain: 'Keep charging separate full tickets on every ride (₹45+)',
            },
            points: 5,
            outcomeKind: 'barrier_failure',
            metricDeltas: { affordability: -14, reliability: -2, inclusion: -8 },
            fareDeltaInr: 5,
            transferMinutesDelta: 0,
            reasoning: {
              standard:
                'Penalizing transfers pushes lower-income riders onto slower, unsafe informal transport or causes skipped hospital visits.',
              plain:
                'Paying three separate fares makes public transit too expensive for daily trips.',
            },
            evidenceSourceIds: ['SRC-NUTP-LASTMILE-2026', 'SRC-STATE-FEEDER-CIRCULAR-2023'],
            nextNodeId: 's3-concession-access',
          },
        ],
      },
      {
        id: 's3-concession-access',
        prompt: {
          standard:
            'How should senior, student, and disability transit concessions be verified at the counter without creating privacy or paperwork barriers?',
          plain:
            'How should senior, student, and disability discounts be checked at the counter without risky data requests?',
        },
        hints: [
          {
            id: 'hint-s3-2',
            text: {
              standard:
                'Posted fare tables and standard transit pass IDs work cleanly at counters; never demand bank OTPs, passwords, or unrelated biometric uploads.',
              plain:
                'Simple transit concession cards and clear fare boards work best—never ask for OTPs or bank details.',
            },
          },
        ],
        preferredOptionId: 's3-posted-concession',
        preferredEvidenceSummary: {
          standard:
            'Displaying bilingual concession fare charts at every stop and accepting standard transit concession cards or simple visual pass checks preserves dignity and privacy.',
          plain:
            'Clear fare boards and standard concession cards protect rider privacy and speed up boarding.',
        },
        options: [
          {
            id: 's3-posted-concession',
            label: {
              standard: 'Bilingual Fare Boards + Standard Transit Concession Pass Check',
              plain: 'Clear fare boards + simple concession pass check',
            },
            points: 25,
            outcomeKind: 'optimal_equitable',
            metricDeltas: { affordability: 10, reliability: 6, inclusion: 10 },
            fareDeltaInr: -5,
            transferMinutesDelta: 1,
            reasoning: {
              standard:
                'Transparent fare boards prevent conductor disputes and keep boarding fast without collecting sensitive personal records.',
              plain:
                'Everyone can see the official discount price, and riders do not have to hand over sensitive documents.',
            },
            evidenceSourceIds: ['SRC-MVACT-PASSENGER-2026', 'SRC-RPWD-COMMISSIONER-2026'],
            nextNodeId: null,
          },
          {
            id: 's3-complex-recheck',
            label: {
              standard: 'Require Multi-Page Paper Photocopies & OTP Verification Per Ride',
              plain: 'Ask for photocopies and phone OTPs on every bus trip',
            },
            points: 5,
            outcomeKind: 'barrier_failure',
            metricDeltas: { affordability: -6, reliability: -10, inclusion: -14 },
            fareDeltaInr: 0,
            transferMinutesDelta: -3,
            reasoning: {
              standard:
                'Per-ride OTPs and document re-verification stall buses, exclude riders without mobile signal, and create unnecessary privacy risk.',
              plain:
                'Checking papers and OTPs on every ride delays the bus and locks out riders with basic phones.',
            },
            evidenceSourceIds: ['SRC-MVACT-PASSENGER-2026'],
            nextNodeId: null,
          },
        ],
      },
    ],
  },
  {
    id: 'stage-4-service-complaint-route',
    order: 4,
    domain: 'service_complaint_redressal',
    title: {
      standard: 'Stage 4: Service Failures & Complaint Redressal Routes',
      plain: 'Step 4: How to Report Broken Lifts or Skipped Buses',
      i18nKey: 'transitRescue.stage4.title',
    },
    objective: {
      standard:
        'Practice choosing the right service-complaint channel, capturing non-sensitive trip evidence, and escalating unresolved accessibility barriers.',
      plain:
        'Learn where to complain when a bus skips a stop or a metro lift is broken, and what trip details to note.',
      i18nKey: 'transitRescue.stage4.objective',
    },
    entryNodeId: 's4-lift-outage',
    nodes: [
      {
        id: 's4-lift-outage',
        prompt: {
          standard:
            'On arrival at Hospital Chowk Metro, the platform-to-street lift is out of order with no out-of-service signage at the previous interchange. What is the most effective immediate + systemic complaint route?',
          plain:
            'You arrive at Hospital Chowk Metro and find the street elevator broken with no warning sign earlier. What should you do?',
        },
        hints: [
          {
            id: 'hint-s4-1',
            text: {
              standard:
                'First log an official station complaint ticket with the Station Accessibility Officer for immediate assisted transfer, then note the ticket ID for RPwD escalation if repairs lag.',
              plain:
                'Ask the Station Help Desk for immediate help and a complaint receipt number so repairs can be tracked.',
            },
          },
        ],
        preferredOptionId: 's4-station-nodal-receipt',
        preferredEvidenceSummary: {
          standard:
            'Filing a timestamped complaint with the Station Controller / Metro Accessibility Nodal Officer secures immediate staff assistance and creates an auditable receipt for State PwD Commissioner escalation if unresolved.',
          plain:
            'Getting a receipt number from the Metro Accessibility Officer gets immediate help and lets you escalate if the lift stays broken.',
        },
        options: [
          {
            id: 's4-station-nodal-receipt',
            label: {
              standard: 'Log Lift ID with Station Accessibility Officer & Keep Receipt for RPwD Escalation',
              plain: 'Report lift number to Station Help Desk & keep complaint receipt',
            },
            points: 25,
            outcomeKind: 'optimal_equitable',
            metricDeltas: { affordability: 2, reliability: 12, inclusion: 14 },
            fareDeltaInr: 0,
            transferMinutesDelta: 0,
            reasoning: {
              standard:
                'An official ticket ID triggers immediate station-level assistance and creates the formal paper trail needed under RPwD Act barrier redressal norms.',
              plain:
                'The station staff must help right away, and your receipt number proves when the lift failed.',
            },
            evidenceSourceIds: ['SRC-RPWD-COMMISSIONER-2026', 'SRC-RPWD-TRANSIT-2025'],
            nextNodeId: 's4-bus-skip-escalation',
          },
          {
            id: 's4-social-only',
            label: {
              standard: 'Post an Informal Rumour Without Station Name or Ticket Receipt',
              plain: 'Leave without reporting and share an unverified post with no station name',
            },
            points: 8,
            outcomeKind: 'tradeoff_caution',
            metricDeltas: { affordability: 0, reliability: -4, inclusion: -6 },
            fareDeltaInr: 0,
            transferMinutesDelta: 0,
            reasoning: {
              standard:
                'Without the station name, lift ID, and official complaint number, maintenance teams cannot dispatch repairs or verify SLA compliance.',
              plain:
                'Without the station name and complaint receipt, repair teams do not know which lift to fix.',
            },
            evidenceSourceIds: ['SRC-RPWD-COMMISSIONER-2026', 'SRC-COMM-STOP-AUDIT-NOTES'],
            nextNodeId: 's4-bus-skip-escalation',
          },
        ],
      },
      {
        id: 's4-bus-skip-escalation',
        prompt: {
          standard:
            'On the return trip, a Route B-12 bus driver skips the accessible bay and refuses to deploy the ramp. Which escalation evidence package protects passenger privacy while driving action?',
          plain:
            'On the trip back, a bus skips the accessible stop and refuses the ramp. What details should go into the complaint?',
        },
        hints: [
          {
            id: 'hint-s4-2',
            text: {
              standard:
                'Operational identifiers (route code, bus number, stop ID, timestamp, ticket ID) are enough for depot & Regional Transport Authority action—never submit Aadhaar or bank details.',
              plain:
                'Share the bus number, stop name, time, and ticket ID—never share Aadhaar, passwords, or bank info.',
            },
          },
        ],
        preferredOptionId: 's4-depot-rta-evidence',
        preferredEvidenceSummary: {
          standard:
            'Submitting bus route code, stop ID, timestamp, and ticket reference to the Bus Depot Helpline—and escalating to the Regional Transport Authority (RTA) if unresolved—resolves operational failures without exposing sensitive PII.',
          plain:
            'Send the bus number, stop, time, and ticket ID to the Bus Depot Helpline (and State Transport Office if ignored).',
        },
        options: [
          {
            id: 's4-depot-rta-evidence',
            label: {
              standard: 'Submit Route Code, Stop ID & Time to Depot Helpline → Escalate to RTA',
              plain: 'Send bus number, stop & time to Depot Helpline (then RTA if needed)',
            },
            points: 25,
            outcomeKind: 'optimal_equitable',
            metricDeltas: { affordability: 4, reliability: 10, inclusion: 12 },
            fareDeltaInr: 0,
            transferMinutesDelta: 0,
            reasoning: {
              standard:
                'Precise operational metadata lets depot supervisors audit GPS logs and driver ramp compliance, with clear RTA escalation if the depot misses its SLA.',
              plain:
                'Depot staff can check GPS logs with the bus number and time, and RTA steps in if they fail to act.',
            },
            evidenceSourceIds: ['SRC-MVACT-PASSENGER-2026', 'SRC-RPWD-COMMISSIONER-2026'],
            nextNodeId: null,
          },
          {
            id: 's4-give-up-or-pii',
            label: {
              standard: 'Skip Reporting or Attach Sensitive ID/Bank Screenshots Unnecessarily',
              plain: 'Do not report, or attach private Aadhaar/bank screenshots',
            },
            points: 5,
            outcomeKind: 'barrier_failure',
            metricDeltas: { affordability: -4, reliability: -8, inclusion: -12 },
            fareDeltaInr: 0,
            transferMinutesDelta: 0,
            reasoning: {
              standard:
                'Unreported stop-skipping repeats for future riders, while attaching unnecessary Aadhaar or bank details creates preventable privacy risk.',
              plain:
                'If nobody reports it, the bus keeps skipping stops—and private ID or bank info is never needed for transit complaints.',
            },
            evidenceSourceIds: ['SRC-MVACT-PASSENGER-2026'],
            nextNodeId: null,
          },
        ],
      },
    ],
  },
]);

export const TRANSIT_RESCUE_SCENARIO_PACK = Object.freeze({
  id: 'public-transit-network-rescue-v1',
  schemaVersion: TRANSIT_RESCUE_SCHEMA_VERSION,
  dataVersion: TRANSIT_RESCUE_DATA_VERSION,
  syntheticOnly: true,
  nonForecastNotice: {
    standard:
      'Synthetic Puzzle Only: Bus routes, metro links, fares (₹), headways, and transfer windows are fictional educational models. They do not represent live transit schedules or determine concession eligibility.',
    plain:
      'Practice Game Only: These buses, metro times, and fares are pretend examples to help you learn about fair transit planning and complaint steps.',
    i18nKey: 'transitRescue.nonForecastNotice',
  },
  scoringRubric: {
    maxPointsPerDecision: 25,
    totalPossiblePoints: 200,
    dimensions: ['affordability', 'reliability', 'inclusion'],
  },
  sources: TRANSIT_RESCUE_SOURCES,
  assumptions: TRANSIT_RESCUE_ASSUMPTIONS,
  complaintRoutes: TRANSIT_RESCUE_COMPLAINT_ROUTES,
  scenarios: TRANSIT_RESCUE_SCENARIOS,
  levels: TRANSIT_RESCUE_LEVELS,
});
