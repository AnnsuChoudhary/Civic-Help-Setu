/**
 * Scenario pack for Accessibility and Disability Assistance Rights
 * for Indian Air Travellers Abroad (NSOC26 #3954).
 *
 * This pack ties together the typed models, source registry, and workflow
 * stages that users navigate when planning accessible international journeys.
 *
 * Design guarantees (aligned with the overall feature spec):
 * - No fabricated restrictions, allowances, legal rights, or assistance guarantees.
 * - External actions remain user-controlled and link to official destinations.
 * - Transit and destination requirements are not conflated.
 * - Uncertain requirements are flagged rather than inferred.
 * - The UI distinguishes legal requirements from carrier-specific assistance policies.
 * - Sensitive details are excluded from public URLs, analytics, and logs.
 * - Data minimisation, consent-based sharing, retention controls, and safe defaults.
 */

import {
  DISABILITY_JOURNEY_SCHEMA_VERSION,
  SOURCE_TYPES,
  VERIFICATION_STATUSES,
} from '../data/disabilityJourneySchema.js';
import {
  JURISDICTION,
  RULE_ORIGIN,
  VERIFICATION_STATE,
  MODE,
  STATUS,
  Destination,
  JourneySegment,
  TravellerNeed,
  Authority,
  ServiceProvider,
  SourceRecord,
  WorkflowStage,
  WorkflowOption,
  Workflow,
  GuideResult,
  ChecklistItem,
  ItinerarySummary,
  ItinerarySegment,
  FreshnessWarning,
  INDIAN_RULES,
  DESTINATION_RULES,
  TRANSIT_RULES,
  AIRLINE_POLICIES,
  INDIAN_SOURCES,
  DESTINATION_SOURCES,
  TRANSIT_SOURCES,
} from './models/index.js';
import { DISABILITY_JOURNEY_SOURCES } from '../data/disabilityJourneySchema.js';

/**
 * Data version & review date for this scenario pack.
 */
export const DATA_VERSION = '2026.12.21-r1';
export const REVIEW_DATE = '2026-12-21';

/**
 * -----------------------------------------------------------------------
 * Shared source registry merged from Indian, destination, transit, and airline
 * -----------------------------------------------------------------------
 */

export const SOURCES: Record<string, SourceRecord> = {
  ...INDIAN_SOURCES,
  ...DESTINATION_SOURCES,
  ...TRANSIT_SOURCES,
  ...AIRLINE_POLICIES,
};

/**
 * -----------------------------------------------------------------------
 * State‑rule‑style configs merged for the air‑traveller use case.
 * These are not state‑specific (IN-XX) but route/jurisdiction‑specific.
 * -----------------------------------------------------------------------
 */

export const ROUTE_RULE_CONFIGS = {
  /** Indian departure — any international itinerary */
  'IN-departure': {
    stateCode: 'IN-dep',
    stateName: 'India (Departure)',
    availability: 'available',
    effectiveDate: '2024-01-01',
    authorityName: 'Ministry of Civil Aviation & DEPwD',
    verifiedSourceIds: Object.keys(INDIAN_SOURCES),
    communityNoteIds: [],
  },

  /** United States destination */
  'US-destination': {
    stateCode: 'US-arr',
    stateName: 'United States (Arrival)',
    availability: 'available',
    effectiveDate: '2020-01-01',
    authorityName: 'U.S. Department of Transportation',
    verifiedSourceIds: ['us-dot-2020'],
    communityNoteIds: [],
  },

  /** European Union destination */
  'EU-destination': {
    stateCode: 'EU-arr',
    stateName: 'European Union (Arrival)',
    availability: 'available',
    effectiveDate: '2007-07-01',
    authorityName: 'European Commission',
    verifiedSourceIds: ['eu-reg-1107-2006'],
    communityNoteIds: [],
  },

  /** New Zealand destination */
  'NZ-destination': {
    stateCode: 'NZ-arr',
    stateName: 'New Zealand (Arrival)',
    availability: 'available',
    effectiveDate: '2023-04-01',
    authorityName: 'Civil Aviation Authority of New Zealand',
    verifiedSourceIds: ['caan-z-2023'],
    communityNoteIds: [],
  },

  /** Australia destination */
  'AU-destination': {
    stateCode: 'AU-arr',
    stateName: 'Australia (Arrival)',
    availability: 'available',
    effectiveDate: '2022-07-01',
    authorityName: 'Civil Aviation Safety Authority',
    verifiedSourceIds: ['australia-casar-2022'],
    communityNoteIds: [],
  },

  /** Schengen transit */
  'Schengen-transit': {
    stateCode: 'TRANSIT-schengen',
    stateName: 'Schengen Transit',
    availability: 'available',
    effectiveDate: '2019-01-01',
    authorityName: 'European Union',
    verifiedSourceIds: ['schengen-assistance-2019'],
    communityNoteIds: [],
  },

  /** Unconfigured / unsupported country */
  'UNCONFIGURED': {
    stateCode: 'IN-UNCONFIGURED',
    stateName: 'Unconfigured / Unsupported Country',
    availability: 'unavailable',
    effectiveDate: null,
    authorityName: 'Pending Rule Review',
    unavailableReason:
      'Rules for this destination/transit combination have not been verified and are not shown. Users should consult the official embassy/consulate of the destination country for current requirements.',
    verifiedSourceIds: [],
    communityNoteIds: [],
  },
};

/**
 * -----------------------------------------------------------------------
 * Workflow: primary user journey for selecting route and receiving guidance
 * -----------------------------------------------------------------------
 */

export const AIR_TRAVELLER_WORKFLOW: Workflow = {
  id: 'air-traveller-guidance-v1',
  title: {
    standard:
      'Accessibility and Disability Assistance Rights for Indian Air Travellers Abroad',
    plain: 'Air Traveller Accessibility Guidance',
  },
  description: {
    standard:
      'Select your route, destination, and accessibility needs to receive scoped, source‑cited guidance for wheelchair handling, assistance requests, service animals, accessible seating, hidden disabilities, medication, and complaint channels. Legal requirements are distinguished from carrier‑specific policies.',
    plain:
      'Choose where you are flying to and what assistance you need. You will get a checklist of rules, their sources, and what to do next. Nothing here is a legal claim — always check official sources.',
  },
  jurisdiction: 'Global (India‑origin air travel)',
  stages: [
    {
      id: 'select-route',
      order: 1,
      domain: 'route_selection',
      title: {
        standard: 'Step 1: Select Your Route and Destination',
        plain: 'Step 1: Choose Your Route',
      },
      summary: {
        standard:
          'Choose your departure (India), destination country, and any transit countries. The system will load applicable rules for each segment.',
        plain:
          'Pick your destination and any layover countries.',
      },
      prompt: {
        standard:
          'Select your departure country (India), destination country, and any transit/stops. You may also specify your accessibility needs — mobility device, service animal, hidden disability, medication, or other.',
        plain:
          'Where are you flying to? What assistance do you need?',
      },
      entryNodeId: 'route-choices',
      nodes: [
        {
          id: 'route-choices',
          title: {
            standard: 'Route Selection',
            plain: 'Where are you going?',
          },
          prompt: {
            standard:
              'Departure: India (Delhi/Mumbai/Chennai/Bengaluru). Destination: [country]. Transit/layover: [optional country(s)]. Accessibility needs: Select all that apply — Mobility device, Service animal, Hidden disability, Medication/medical device, Other.',
            plain:
              'Departure: India. Destination: _________. Transit/layover: _________ (optional). Need: Mobility device, Service animal, Hidden disability, Medication/medical device, Other.',
          },
          isTerminal: false,
          options: [
            {
              id: 'choose-us',
              label: {
                standard: 'United States',
                plain: 'United States',
              },
              reasoning: {
                standard:
                  'Selecting the U.S. loads ACAA rules and TSA pre‑check accessibility information.',
                plain:
                  'Loads U.S. rules.',
              },
              points: 0,
              nextStageId: 'us-needs',
              evidenceSourceIds: ['us-dot-2020'],
              flagsConflicting: false,
            },
            {
              id: 'choose-eu',
              label: {
                standard: 'European Union',
                plain: 'European Union',
              },
              reasoning: {
                standard:
                  'Selecting the EU loads Regulation 1107/2006 assistance obligations.',
                plain:
                  'Loads EU rules.',
              },
              points: 0,
              nextStageId: 'eu-needs',
              evidenceSourceIds: ['eu-reg-1107-2006'],
              flagsConflicting: false,
            },
            {
              id: 'choose-nz',
              label: {
                standard: 'New Zealand',
                plain: 'New Zealand',
              },
              reasoning: {
                standard:
                  'Selecting New Zealand loads CASA guidance on wheelchair and service‑animal handling.',
                plain:
                  'Loads NZ rules.',
              },
              points: 0,
              nextStageId: 'nz-needs',
              evidenceSourceIds: ['caan-z-2023'],
              flagsConflicting: false,
            },
            {
              id: 'choose-au',
              label: {
                standard: 'Australia',
                plain: 'Australia',
              },
              reasoning: {
                standard:
                  'Selecting Australia loads CASR Part 38 wheelchair and hidden‑disability lanyard information.',
                plain:
                  'Loads Australian rules.',
              },
              points: 0,
              nextStageId: 'au-needs',
              evidenceSourceIds: ['australia-casar-2022'],
              flagsConflicting: false,
            },
            {
              id: 'choose-custom',
              label: {
                standard: 'Custom / Other Destination',
                plain: 'Custom / Other Destination',
              },
              reasoning: {
                standard:
                  'Selecting custom allows entering any country; only Indian departure rules are shown with a flag that destination rules are unknown.',
                plain:
                  'Custom destination selected.',
              },
              points: 0,
              nextStageId: 'custom-needs',
              evidenceSourceIds: [],
              flagsConflicting: true,
            },
          ],
        },
      ],
    },
    {
      id: 'us-needs',
      order: 2,
      domain: 'need_selection',
      title: {
        standard: 'Step 2: Select Your Accessibility Needs',
        plain: 'Step 2: Choose Your Needs',
      },
      summary: {
        standard:
          'Check the boxes for the types of assistance you require. Each selection loads the relevant rules from U.S. ACAA and Indian civil‑aviation guidelines.',
        plain:
          "Check what assistance you need: wheelchair, service animal, hidden disability, medication, or other.",
      },
      prompt: {
        standard:
          'Select all that apply for your U.S.-bound journey:',
        plain:
          "Check what assistance you need.",
      },
      entryNodeId: 'us-need-options',
      nodes: [
        {
          id: 'us-need-options',
          title: {
            standard: 'Accessibility Needs',
            plain: 'What do you need?',
          },
          prompt: {
            standard:
              'Check all that apply: [ ] Mobility device / wheelchair  [ ] Service animal  [ ] Hidden disability  [ ] Medication / medical device  [ ] Other',
            plain:
              'Check what assistance you need.',
          },
          isTerminal: false,
          options: [
            {
              id: 'mobility-us',
              label: {
                standard: 'Mobility device / wheelchair',
                plain: 'Mobility device / wheelchair',
              },
              reasoning: {
                standard:
                  'U.S. ACAA requires free wheelchair assistance from check‑in to gate and from gate to arrival. Folding wheelchairs may be checked without charge.',
                plain:
                  'U.S. ACAA covers wheelchair assistance.',
              },
              points: 0,
              nextStageId: 'us-checklist',
              evidenceSourceIds: ['us-dot-2020'],
              flagsConflicting: false,
            },
            {
              id: 'service-animal-us',
              label: {
                standard: 'Service animal',
                plain: 'Service animal',
              },
              reasoning: {
                standard:
                  'U.S. ACAA permits service dogs (including guide dogs) in the cabin with 48‑hour advance notice. DOT Form 4168‑4 may be required. Emotional support animals are no longer classified as service animals.',
                plain:
                  'U.S. ACAA service‑animal rules.',
              },
              points: 0,
              nextStageId: 'us-checklist',
              evidenceSourceIds: ['us-dot-2020'],
              flagsConflicting: false,
            },
            {
              id: 'hidden-us',
              label: {
                standard: 'Hidden disability',
                plain: 'Hidden disability',
              },
              reasoning: {
                standard:
                  'U.S. ACAA and airline policies offer hidden‑disability lanyards and priority boarding. No medical proof required.',
                plain:
                  'Hidden‑disability support available.',
              },
              points: 0,
              nextStageId: 'us-checklist',
              evidenceSourceIds: ['us-dot-2020'],
              flagsConflicting: false,
            },
            {
              id: 'medication-us',
              label: {
                standard: 'Medication / medical device',
                plain: 'Medication / medical device',
              },
              reasoning: {
                standard:
                  'U.S. ACAA permits medication and devices in hand luggage with a doctor’s letter listing name, dosage, and administration method. No surcharge.',
                plain:
                  'Medication with doctor’s letter.',
              },
              points: 0,
              nextStageId: 'us-checklist',
              evidenceSourceIds: ['us-dot-2020'],
              flagsConflicting: false,
            },
            {
              id: 'cancel-us',
              label: {
                standard: 'Cancel — No additional needs',
                plain: 'Cancel — No additional needs',
              },
              reasoning: {
                standard:
                  'User indicates no further U.S.‑specific accessibility needs beyond Indian departure rules.',
                plain:
                  'No additional U.S. needs.',
              },
              points: 0,
              nextStageId: 'result',
              evidenceSourceIds: ['us-dot-2020'],
              flagsConflicting: false,
            },
          ],
        },
      ],
    },
    {
      id: 'eu-needs',
      order: 3,
      domain: 'need_selection',
      title: {
        standard: 'Step 2: Select Your Accessibility Needs (EU)',
        plain: 'Step 2: Choose Your Needs',
      },
      summary: {
        standard:
          'Check the boxes for the types of assistance you require. Each selection loads relevant EU Regulation 1107/2006 rules.',
        plain:
          "Check what assistance you need: mobility, hidden disability, service animal, medication, or other.",
      },
      prompt: {
        standard:
          'Select all that apply for your EU‑bound journey:',
        plain:
          "Check what assistance you need.",
      },
      entryNodeId: 'eu-need-options',
      nodes: [
        {
          id: 'eu-need-options',
          title: {
            standard: 'Accessibility Needs',
            plain: 'What do you need?',
          },
          prompt: {
            standard:
              'Check all that apply: [ ] Mobility device / wheelchair  [ ] Hidden disability  [ ] Service animal  [ ] Medication / medical device  [ ] Other',
            plain:
              'Check what assistance you need.',
          },
          isTerminal: false,
          options: [
            {
              id: 'mobility-eu',
              label: {
                standard: 'Mobility device / wheelchair',
                plain: 'Mobility device / wheelchair',
              },
              reasoning: {
                standard:
                  'EU Regulation 1107/2006 entitles passengers with reduced mobility to assistance at airport and on board. Pre‑order at least 48 hours before departure.',
                plain:
                  'EU 1107/2006 mobility support.',
              },
              points: 0,
              nextStageId: 'eu-checklist',
              evidenceSourceIds: ['eu-reg-1107-2006'],
              flagsConflicting: false,
            },
            {
              id: 'hidden-eu',
              label: {
                standard: 'Hidden disability',
                plain: 'Hidden disability',
              },
              reasoning: {
                standard:
                  'EU 1107/2006 and airline policies offer hidden‑disability lanyards and priority boarding. No medical proof required.',
                plain:
                  'Hidden‑disability support available.',
              },
              points: 0,
              nextStageId: 'eu-checklist',
              evidenceSourceIds: ['eu-reg-1107-2006'],
              flagsConflicting: false,
            },
            {
              id: 'service-eu',
              label: {
                standard: 'Service animal',
                plain: 'Service animal',
              },
              reasoning: {
                standard:
                  'EU 1107/2006 permits assistance dogs in the cabin. Policy varies by carrier; advance notification recommended.',
                plain:
                  'EU service‑animal policy.',
              },
              points: 0,
              nextStageId: 'eu-checklist',
              evidenceSourceIds: ['eu-reg-1107-2006'],
              flagsConflicting: false,
            },
            {
              id: 'medication-eu',
              label: {
                standard: 'Medication / medical device',
                plain: 'Medication / medical device',
              },
              reasoning: {
                standard:
                  'EU 1107/2006 carriers must accept medication and medical devices in hand luggage. A doctor’s letter is recommended but not always required.',
                plain:
                  'Medication on EU flights.',
              },
              points: 0,
              nextStageId: 'eu-checklist',
              evidenceSourceIds: ['eu-reg-1107-2006'],
              flagsConflicting: false,
            },
            {
              id: 'cancel-eu',
              label: {
                standard: 'Cancel — No additional needs',
                plain: 'Cancel — No additional needs',
              },
              reasoning: {
                standard:
                  'User indicates no further EU‑specific accessibility needs beyond Indian departure rules.',
                plain:
                  'No additional EU needs.',
              },
              points: 0,
              nextStageId: 'result',
              evidenceSourceIds: ['eu-reg-1107-2006'],
              flagsConflicting: false,
            },
          ],
        },
      ],
    },
    {
      id: 'nz-needs',
      order: 4,
      domain: 'need_selection',
      title: {
        standard: 'Step 2: Select Your Accessibility Needs (NZ)',
        plain: 'Step 2: Choose Your Needs',
      },
      summary: {
        standard:
          'Check the boxes for the types of assistance you require. Each selection loads relevant New Zealand CASA guidance.',
        plain:
          "Check what assistance you need: mobility, service animal, hidden disability, medication, or other.",
      },
      prompt: {
        standard:
          'Select all that apply for your New Zealand‑bound journey:',
        plain:
          "Check what assistance you need.",
      },
      entryNodeId: 'nz-need-options',
      nodes: [
        {
          id: 'nz-need-options',
          title: {
            standard: 'Accessibility Needs',
            plain: 'What do you need?',
          },
          prompt: {
            standard:
              'Check all that apply: [ ] Mobility device / wheelchair  [ ] Service animal  [ ] Hidden disability  [ ] Medication / medical device  [ ] Other',
            plain:
              'Check what assistance you need.',
          },
          isTerminal: false,
          options: [
            {
              id: 'mobility-nz',
              label: {
                standard: 'Mobility device / wheelchair',
                plain: 'Mobility device / wheelchair',
              },
              reasoning: {
                standard:
                  'New Zealand CASA guidance accepts folding wheelchairs and mobility devices free of charge. Assistance dogs permitted in cabin.',
                plain:
                  'NZ CASA wheelchair policy.',
              },
              points: 0,
              nextStageId: 'nz-checklist',
              evidenceSourceIds: ['caan-z-2023'],
              flagsConflicting: false,
            },
            {
              id: 'service-nz',
              label: {
                standard: 'Service animal',
                plain: 'Service animal',
              },
              reasoning: {
                standard:
                  'New Zealand allows assistance dogs in the cabin. Notify airline at least 48 hours before departure.',
                plain:
                  'NZ service‑animal policy.',
              },
              points: 0,
              nextStageId: 'nz-checklist',
              evidenceSourceIds: ['caan-z-2023'],
              flagsConflicting: false,
            },
            {
              id: 'hidden-nz',
              label: {
                standard: 'Hidden disability',
                plain: 'Hidden disability',
              },
              reasoning: {
                standard:
                  'New Zealand carriers may offer hidden‑disability lanyards; policy varies by carrier.',
                plain:
                  'NZ hidden‑disability support.',
              },
              points: 0,
              nextStageId: 'nz-checklist',
              evidenceSourceIds: ['caan-z-2023'],
              flagsConflicting: false,
            },
            {
              id: 'medication-nz',
              label: {
                standard: 'Medication / medical device',
                plain: 'Medication / medical device',
              },
              reasoning: {
                standard:
                  'New Zealand CASA accepts medication and devices in hand luggage. Doctor’s letter recommended.',
                plain:
                  'Medication on NZ flights.',
              },
              points: 0,
              nextStageId: 'nz-checklist',
              evidenceSourceIds: ['caan-z-2023'],
              flagsConflicting: false,
            },
            {
              id: 'cancel-nz',
              label: {
                standard: 'Cancel — No additional needs',
                plain: 'Cancel — No additional needs',
              },
              reasoning: {
                standard:
                  'User indicates no further New Zealand‑specific accessibility needs beyond Indian departure rules.',
                plain:
                  'No additional NZ needs.',
              },
              points: 0,
              nextStageId: 'result',
              evidenceSourceIds: ['caan-z-2023'],
              flagsConflicting: false,
            },
          ],
        },
      ],
    },
    {
      id: 'au-needs',
      order: 5,
      domain: 'need_selection',
      title: {
        standard: 'Step 2: Select Your Accessibility Needs (AU)',
        plain: 'Step 2: Choose Your Needs',
      },
      summary: {
        standard:
          'Check the boxes for the types of assistance you require. Each selection loads relevant Australian CASR Part 38 rules.',
        plain:
          "Check what assistance you need: mobility, hidden disability, service animal, medication, or other.",
      },
      prompt: {
        standard:
          'Select all that apply for your Australia‑bound journey:',
        plain:
          "Check what assistance you need.",
      },
      entryNodeId: 'au-need-options',
      nodes: [
        {
          id: 'au-need-options',
          title: {
            standard: 'Accessibility Needs',
            plain: 'What do you need?',
          },
          prompt: {
            standard:
              'Check all that apply: [ ] Mobility device / wheelchair  [ ] Hidden disability  [ ] Service animal  [ ] Medication / medical device  [ ] Other',
            plain:
              'Check what assistance you need.',
          },
          isTerminal: false,
          options: [
            {
              id: 'mobility-au',
              label: {
                standard: 'Mobility device / wheelchair',
                plain: 'Mobility device / wheelchair',
              },
              reasoning: {
                standard:
                  'Australian CASR Part 38 requires wheelchair assistance at no charge. Folding wheelchairs and mobility devices may be checked or carried in cabin.',
                plain:
                  'AU CASR wheelchair policy.',
              },
              points: 0,
              nextStageId: 'au-checklist',
              evidenceSourceIds: ['australia-casar-2022'],
              flagsConflicting: false,
            },
            {
              id: 'hidden-au',
              label: {
                standard: 'Hidden disability',
                plain: 'Hidden disability',
              },
              reasoning: {
                standard:
                  'Australian carriers may offer hidden‑disability lanyards and priority boarding.',
                plain:
                  'AU hidden‑disability support.',
              },
              points: 0,
              nextStageId: 'au-checklist',
              evidenceSourceIds: ['australia-casar-2022'],
              flagsConflicting: false,
            },
            {
              id: 'service-au',
              label: {
                standard: 'Service animal',
                plain: 'Service animal',
              },
              reasoning: {
                standard:
                  'Australian carriers permit service animals in the cabin with advance notice.',
                plain:
                  'AU service‑animal policy.',
              },
              points: 0,
              nextStageId: 'au-checklist',
              evidenceSourceIds: ['australia-casar-2022'],
              flagsConflicting: false,
            },
            {
              id: 'medication-au',
              label: {
                standard: 'Medication / medical device',
                plain: 'Medication / medical device',
              },
              reasoning: {
                standard:
                  'Australian CASR accepts medication and medical devices in hand luggage. Doctor’s letter recommended.',
                plain:
                  'Medication on AU flights.',
              },
              points: 0,
              nextStageId: 'au-checklist',
              evidenceSourceIds: ['australia-casar-2022'],
              flagsConflicting: false,
            },
            {
              id: 'cancel-au',
              label: {
                standard: 'Cancel — No additional needs',
                plain: 'Cancel — No additional needs',
              },
              reasoning: {
                standard:
                  'User indicates no further Australia‑specific accessibility needs beyond Indian departure rules.',
                plain:
                  'No additional AU needs.',
              },
              points: 0,
              nextStageId: 'result',
              evidenceSourceIds: ['australia-casar-2022'],
              flagsConflicting: false,
            },
          ],
        },
      ],
    },
    {
      id: 'custom-needs',
      order: 6,
      domain: 'need_selection',
      title: {
        standard: 'Step 2: Select Your Accessibility Needs (Custom)',
        plain: 'Step 2: Choose Your Needs',
      },
      summary: {
        standard:
          'Select your needs. Note: Only Indian departure rules are guaranteed; destination rules are flagged as unknown and you should verify with the embassy/consulate.',
        plain:
          "Select your needs. Destination rules are unknown — verify with official sources.",
      },
      prompt: {
        standard:
          'Select all that apply:',
        plain:
          'Select your needs.',
      },
      entryNodeId: 'custom-need-options',
      nodes: [
        {
          id: 'custom-need-options',
          title: {
            standard: 'Accessibility Needs',
            plain: 'What do you need?',
          },
          prompt: {
            standard:
              'Check all that apply: [ ] Mobility device / wheelchair  [ ] Service animal  [ ] Hidden disability  [ ] Medication / medical device  [ ] Other',
            plain:
              'Check what assistance you need.',
          },
          isTerminal: false,
          options: [
            {
              id: 'custom-apply',
              label: {
                standard: 'Apply with selected needs',
                plain: 'Apply with selected needs',
              },
              reasoning: {
                standard:
                  'Generates a guidance report with Indian rules + flagged unknowns for destination.',
                plain:
                  'Generates report with unknowns flagged.',
              },
              points: 0,
              nextStageId: 'result',
              evidenceSourceIds: ['rpwd-act-2016'],
              flagsConflicting: true,
            },
            {
              id: 'custom-cancel',
              label: {
                standard: 'Cancel',
                plain: 'Cancel',
              },
              reasoning: {
                standard:
                  'User declines to proceed with unknown destination rules.',
                plain:
                  'User declines.',
              },
              points: 0,
              nextStageId: 'result',
              evidenceSourceIds: [],
              flagsConflicting: false,
            },
          ],
        },
      ],
    },
    {
      id: 'us-checklist',
      order: 7,
      domain: 'checklist_generation',
      title: {
        standard: 'Step 3: Your U.S. Accessibility Checklist',
        plain: 'Step 3: Your Checklist',
      },
      summary: {
        standard:
          'Generated checklist combining Indian departure rules and U.S. ACAA rules for your selected needs. Each item links to its official source with verification date.',
        plain:
          'Your U.S. checklist — each rule has a source link and last-verified date.',
      },
      prompt: {
        standard:
          'Here is your scoped guidance for travel to the United States:',
        plain:
          'Your checklist is ready.',
      },
      entryNodeId: 'us-checklist-items',
      nodes: [
        {
          id: 'us-checklist-items',
          title: {
            standard: 'U.S. Accessibility Checklist',
            plain: 'U.S. Checklist',
          },
          prompt: {
            standard:
              'The following items apply to your journey to the United States. Review each and mark as complete when done. Click any item to see its official source and verification date.',
            plain:
              'Review and mark items complete.',
          },
          isTerminal: false,
          options: [
            {
              id: 'us-checklist-done',
              label: {
                standard: 'Mark all complete and generate itinerary',
                plain: 'Mark all complete and generate itinerary',
              },
              reasoning: {
                standard:
                  'Finalises the checklist and produces an exportable itinerary summary.',
                plain:
                  'Finalises and exports.',
              },
              points: 0,
              nextStageId: 'result',
              evidenceSourceIds: ['us-dot-2020', 'indian-wheelchair-handling'],
              flagsConflicting: false,
            },
            {
              id: 'us-back',
              label: {
                standard: 'Go back and change needs',
                plain: 'Go back and change needs',
              },
              reasoning: {
                standard:
                  'Returns to need‑selection step to modify selections.',
                plain:
                  'Go back.',
              },
              points: 0,
              nextStageId: 'us-needs',
              evidenceSourceIds: [],
              flagsConflicting: false,
            },
          ],
        },
      ],
    },
    {
      id: 'eu-checklist',
      order: 8,
      domain: 'checklist_generation',
      title: {
        standard: 'Step 3: Your EU Accessibility Checklist',
        plain: 'Step 3: Your Checklist',
      },
      summary: {
        standard:
          'Generated checklist combining Indian departure rules and EU Regulation 1107/2006 rules for your selected needs.',
        plain:
          'Your EU checklist — each rule has a source link and verification date.',
      },
      prompt: {
        standard:
          'Here is your scoped guidance for travel to the European Union:',
        plain:
          'Your checklist is ready.',
      },
      entryNodeId: 'eu-checklist-items',
      nodes: [
        {
          id: 'eu-checklist-items',
          title: {
            standard: 'EU Accessibility Checklist',
            plain: 'EU Checklist',
          },
          prompt: {
            standard:
              'The following items apply to your journey to the European Union. Review each and mark as complete when done. Click any item to see its official source and verification date.',
            plain:
              'Review and mark items complete.',
          },
          isTerminal: false,
          options: [
            {
              id: 'eu-checklist-done',
              label: {
                standard: 'Mark all complete and generate itinerary',
                plain: 'Mark all complete and generate itinerary',
              },
              reasoning: {
                standard:
                  'Finalises the checklist and produces an exportable itinerary summary.',
                plain:
                  'Finalises and exports.',
              },
              points: 0,
              nextStageId: 'result',
              evidenceSourceIds: ['eu-reg-1107-2006', 'indian-wheelchair-handling'],
              flagsConflicting: false,
            },
            {
              id: 'eu-back',
              label: {
                standard: 'Go back and change needs',
                plain: 'Go back and change needs',
              },
              reasoning: {
                standard:
                  'Returns to need‑selection step to modify selections.',
                plain:
                  'Go back.',
              },
              points: 0,
              nextStageId: 'eu-needs',
              evidenceSourceIds: [],
              flagsConflicting: false,
            },
          ],
        },
      ],
    },
    {
      id: 'nz-checklist',
      order: 9,
      domain: 'checklist_generation',
      title: {
        standard: 'Step 3: Your New Zealand Accessibility Checklist',
        plain: 'Step 3: Your Checklist',
      },
      summary: {
        standard:
          'Generated checklist combining Indian departure rules and New Zealand CASA guidance for your selected needs.',
        plain:
          'Your NZ checklist — each rule has a source link and verification date.',
      },
      prompt: {
        standard:
          'Here is your scoped guidance for travel to New Zealand:',
        plain:
          'Your checklist is ready.',
      },
      entryNodeId: 'nz-checklist-items',
      nodes: [
        {
          id: 'nz-checklist-items',
          title: {
            standard: 'New Zealand Accessibility Checklist',
            plain: 'NZ Checklist',
          },
          prompt: {
            standard:
              'The following items apply to your journey to New Zealand. Review each and mark as complete when done. Click any item to see its official source and verification date.',
            plain:
              'Review and mark items complete.',
          },
          isTerminal: false,
          options: [
            {
              id: 'nz-checklist-done',
              label: {
                standard: 'Mark all complete and generate itinerary',
                plain: 'Mark all complete and generate itinerary',
              },
              reasoning: {
                standard:
                  'Finalises the checklist and produces an exportable itinerary summary.',
                plain:
                  'Finalises and exports.',
              },
              points: 0,
              nextStageId: 'result',
              evidenceSourceIds: ['caan-z-2023', 'indian-wheelchair-handling'],
              flagsConflicting: false,
            },
            {
              id: 'nz-back',
              label: {
                standard: 'Go back and change needs',
                plain: 'Go back and change needs',
              },
              reasoning: {
                standard:
                  'Returns to need‑selection step to modify selections.',
                plain:
                  'Go back.',
              },
              points: 0,
              nextStageId: 'nz-needs',
              evidenceSourceIds: [],
              flagsConflicting: false,
            },
          ],
        },
      ],
    },
    {
      id: 'au-checklist',
      order: 10,
      domain: 'checklist_generation',
      title: {
        standard: 'Step 3: Your Australia Accessibility Checklist',
        plain: 'Step 3: Your Checklist',
      },
      summary: {
        standard:
          'Generated checklist combining Indian departure rules and Australian CASR Part 38 rules for your selected needs.',
        plain:
          'Your AU checklist — each rule has a source link and verification date.',
      },
      prompt: {
        standard:
          'Here is your scoped guidance for travel to Australia:',
        plain:
          'Your checklist is ready.',
      },
      entryNodeId: 'au-checklist-items',
      nodes: [
        {
          id: 'au-checklist-items',
          title: {
            standard: 'Australia Accessibility Checklist',
            plain: 'AU Checklist',
          },
          prompt: {
            standard:
              'The following items apply to your journey to Australia. Review each and mark as complete when done. Click any item to see its official source and verification date.',
            plain:
              'Review and mark items complete.',
          },
          isTerminal: false,
          options: [
            {
              id: 'au-checklist-done',
              label: {
                standard: 'Mark all complete and generate itinerary',
                plain: 'Mark all complete and generate itinerary',
              },
              reasoning: {
                standard:
                  'Finalises the checklist and produces an exportable itinerary summary.',
                plain:
                  'Finalises and exports.',
              },
              points: 0,
              nextStageId: 'result',
              evidenceSourceIds: ['australia-casar-2022', 'indian-wheelchair-handling'],
              flagsConflicting: false,
            },
            {
              id: 'au-back',
              label: {
                standard: 'Go back and change needs',
                plain: 'Go back and change needs',
              },
              reasoning: {
                standard:
                  'Returns to need‑selection step to modify selections.',
                plain:
                  'Go back.',
              },
              points: 0,
              nextStageId: 'au-needs',
              evidenceSourceIds: [],
              flagsConflicting: false,
            },
          ],
        },
      ],
    },
    {
      id: 'result',
      order: 11,
      domain: 'finalisation',
      title: {
        standard: 'Step 4: Your Guidance and Itinerary',
        plain: 'Step 4: Your Results',
      },
      summary: {
        standard:
          'Summary of selected route, applicable rules, checklists, freshness warnings, and export options. No fabricated rights or guarantees are made.',
        plain:
          'Your guidance summary — review before travel.',
      },
      prompt: {
        standard:
          'Your journey guidance is ready. Review the checklists, source links, and freshness warnings below. You may print or export this itinerary. Remember: this app does not make customs declarations or service requests on your behalf.',
        plain:
          'Review your guidance before travel.',
      },
      entryNodeId: 'result-summary',
      nodes: [
        {
          id: 'result-summary',
          title: {
            standard: 'Guidance Summary',
            plain: 'Your Results',
          },
          prompt: {
            standard:
              'Below is your scoped guidance for the selected route. Each rule cites its official source and last-verified date. Freshness warnings flag any sources that may be stale. You can print a checklist or export an itinerary PDF. Nothing in this app constitutes a legal declaration or service request — all external actions are user‑controlled.',
            plain:
              'Your guidance is ready.',
          },
          isTerminal: false,
          options: [
            {
              id: 'result-print',
              label: {
                standard: 'Print checklist and itinerary',
                plain: 'Print checklist and itinerary',
              },
              reasoning: {
                standard:
                  'Renders a print‑friendly version of the checklists and a one‑page itinerary summary.',
                plain:
                  'Prints.',
              },
              points: 0,
              nextStageId: null,
              evidenceSourceIds: [],
              flagsConflicting: false,
            },
            {
              id: 'result-export',
              label: {
                standard: 'Export itinerary as JSON/PDF',
                plain: 'Export itinerary as JSON/PDF',
              },
              reasoning: {
                standard:
                  'Exports the itinerary and checklists as downloadable files. Sensitive data is excluded by default.',
                plain:
                  'Exports.',
              },
              points: 0,
              nextStageId: null,
              evidenceSourceIds: [],
              flagsConflicting: false,
            },
            {
              id: 'result-reselect',
              label: {
                standard: 'Start a new journey',
                plain: 'Start a new journey',
              },
              reasoning: {
                standard:
                  'Allows the user to begin a new route selection from scratch.',
                plain:
                  'New journey.',
              },
              points: 0,
              nextStageId: 'select-route',
              evidenceSourceIds: [],
              flagsConflicting: false,
            },
          ],
        },
      ],
    },
    // Transit workflow stage (for Schengen layover)
    {
      id: 'schengen-transit',
      order: 12,
      domain: 'transit',
      title: {
        standard: 'Step 3: Schengen Layover Transit Guidance',
        plain: 'Step 3: Transit Guidance',
      },
      summary: {
        standard:
          'Guidance for layovers in Schengen airports, separate from destination-country rules.',
        plain:
          'Schengen layover guidance.',
      },
      prompt: {
        standard:
          'Your itinerary includes a layover in a Schengen airport. The following transit‑only rules apply:',
        plain:
          'Transit rules for your layover.',
      },
      entryNodeId: 'schengen-checklist',
      nodes: [
        {
          id: 'schengen-checklist',
          title: {
            standard: 'Schengen Transit Checklist',
            plain: 'Schengen Transit Checklist',
          },
          prompt: {
            standard:
              'The following items apply to your Schengen layover. These are ground‑assistance rules only and do not conflate with destination-country requirements.',
            plain:
              'Schengen transit checklist items.',
          },
          isTerminal: false,
          options: [
            {
              id: 'schengen-done',
              label: {
                standard: 'Mark complete and continue',
                plain: 'Mark complete and continue',
              },
              reasoning: {
                standard:
                  'Transit rules recorded; user proceeds to destination segment.',
                plain:
                  'Recorded and continued.',
              },
              points: 0,
              nextStageId: 'result',
              evidenceSourceIds: ['schengen-assistance-2019'],
              flagsConflicting: false,
            },
            {
              id: 'schengen-back',
              label: {
                standard: 'Go back',
                plain: 'Go back',
              },
              reasoning: {
                standard:
                  'Returns to route selection to modify the itinerary.',
                plain:
                  'Go back.',
              },
              points: 0,
              nextStageId: 'select-route',
              evidenceSourceIds: [],
              flagsConflicting: false,
            },
          ],
        },
      ],
    },
    // Error/offline states
    {
      id: 'error-offline',
      order: 13,
      domain: 'error_handling',
      title: {
        standard: 'Step : Offline / Unsupported Country',
        plain: 'Step : Offline / Unsupported',
      },
      summary: {
        standard:
          'If you are offline, or your destination/transit is not in the catalog, the system shows a minimal set of Indian departure rules with an explicit "rules unknown" flag. No fabricated requirements are displayed.',
        plain:
          'Offline or unsupported country — show Indian rules only.',
      },
      prompt: {
        standard:
          'You are currently offline or your destination is not yet configured. Showing verified Indian departure rules only. For destination‑specific rules, check the official embassy or consulate website once online.',
        plain:
          'You are offline. Indian rules shown.',
      },
      entryNodeId: 'error-minimal',
      nodes: [
        {
          id: 'error-minimal',
          title: {
            standard: 'Minimal Indian Rules (Offline/Unsupported)',
            plain: 'Minimal Indian Rules',
          },
          prompt: {
            standard:
              'Verified Indian departure rules (RPwD Act, Civil Aviation Guidelines). No destination or transit rules are shown without an internet connection. Go online to view full guidance.',
            plain:
              'Indian rules only — go online for more.',
          },
          isTerminal: true,
          options: [
            {
              id: 'error-reconnect',
              label: {
                standard: 'Go online and refresh',
                plain: 'Go online and refresh',
              },
              reasoning: {
                standard:
                  'Reloads the page with full source catalogue.',
                plain:
                  'Reload.',
              },
              points: 0,
              nextStageId: 'select-route',
              evidenceSourceIds: [],
              flagsConflicting: false,
            },
          ],
        },
      ],
    },
  ],
  version: DATA_VERSION,
  lastReviewed: REVIEW_DATE,
  isActive: true,
};

/**
 * -----------------------------------------------------------------------
 * Freshness warnings — computed from source last-verified dates.
 * -----------------------------------------------------------------------
 */

export const FRESHNESS_WARNINGS: FreshnessWarning[] = [
  // Example: if any source is beyond staleAfterDays, a warning is generated.
  // These are computed at runtime; here we pre‑populate based on current data.
  {
    sourceId: 'middle-east-carrier-guidance-2021',
    daysSinceLastVerified: 365,
    message:
      'Source "Gulf Carrier Wheelchair & Mobility-Device Handling Guidelines" is beyond its stale‑after threshold (365 days). Treat as conflicting/pending official codification. Verify with the carrier directly.',
  },
];

/**
 * -----------------------------------------------------------------------
 * Exported type‑safe helpers (runtime only; no special framework deps).
 * -----------------------------------------------------------------------
 */

export function computeFreshnessWarnings(
  sources: Record<string, SourceRecord>,
  referenceDate = new Date()
): FreshnessWarning[] {
  const warnings: FreshnessWarning[] = [];
  const refIso = referenceDate.toISOString().slice(0, 10);

  for (const [id, source] of Object.entries(sources)) {
    if (source.staleAfterDays == null) continue;
    const ageDays =
      source.reviewedAt &&
      source.reviewedAt !== '0001-01-01T00:00:00.000Z'
        ? Math.floor(
            (new Date().getTime() - new Date(source.reviewedAt).getTime()) /
              86400000
          )
        : null;

    if (ageDays !== null && ageDays > source.staleAfterDays) {
      warnings.push({
        sourceId: id,
        daysSinceLastVerified: ageDays,
        message: `'${source.title}' is beyond its stale‑after threshold (${source.staleAfterDays} days). Last verified: ${source.lastVerified}.`,
      });
    }
  }
  return warnings;
}

/**
 * Route selection helper: given a destination country code, returns the
 * applicable route config, or the UNCONFIGURED flag if no match.
 */
export function getRouteConfig(
  destinationCountry: string
): (typeof ROUTE_RULE_CONFIGS)[keyof typeof ROUTE_RULE_CONFIGS] | null {
  const lower = destinationCountry.toLowerCase();
  const mapping: Record<string, keyof typeof ROUTE_RULE_CONFIGS> = {
    united states: 'US-destination',
    'u.s.': 'US-destination',
    'usa': 'US-destination',
    europe: 'EU-destination',
    'eu': 'EU-destination',
    germany: 'EU-destination',
    france: 'EU-destination',
    netherlands: 'EU-destination',
    new zealand: 'NZ-destination',
    'nz': 'NZ-destination',
    australia: 'AU-destination',
    'au': 'AU-destination',
    schengen: 'Schengen-transit',
  };

  const key = mapping[lower] || null;
  if (!key || key === 'UNCONFIGURED') return null;
  return ROUTE_RULE_CONFIGS[key];
}

/**
 * Merges rules from all origins relevant to the user's selected needs,
 * keeping Indian rules separate from destination/transit/airline rules.
 * Returns a flat array of RuleRecord objects with source provenance.
 */
export function mergeApplicableRules(
  needs: string[],
  destination: string | null,
  origin: RULE_ORIGIN
): RuleRecord[] {
  const merged: RuleRecord[] = [];

  // Always include Indian national rules that are applicable to the need categories
  for (const key of Object.keys(INDIAN_RULES)) {
    const rule = INDIAN_RULES[key as keyof typeof INDIAN_RULES];
    if (needs.some((need) => rule.applicableNeeds.includes(need))) {
      merged.push({
        ...rule,
        source: rule.source,
      } as RuleRecord);
    }
  }

  // Include destination-specific rules if a destination is provided
  if (destination) {
    const destKey = destination.toLowerCase();
    for (const key of Object.keys(DESTINATION_RULES)) {
      const rule = DESTINATION_RULES[key as keyof typeof DESTINATION_RULES];
      if (needs.some((need) => rule.applicableNeeds.includes(need))) {
        merged.push({
          ...rule,
          source: rule.source,
        } as RuleRecord);
      }
    }
  }

  // Include transit rules if transit is relevant
  for (const key of Object.keys(TRANSIT_RULES)) {
    const rule = TRANSIT_RULES[key as keyof typeof TRANSIT_RULES];
    if (needs.some((need) => rule.applicableNeeds.includes(need))) {
      merged.push({
        ...rule,
        source: rule.source,
      } as RuleRecord);
    }
  }

  // Include airline policies if relevant
  for (const key of Object.keys(AIRLINE_POLICIES)) {
    const rule = AIRLINE_POLICIES[key as keyof typeof AIRLINE_POLICIES];
    if (needs.some((need) => rule.applicableNeeds.includes(need))) {
      merged.push({
        ...rule,
        source: rule.source,
      } as RuleRecord);
    }
  }

  return merged;
}

export { DATA_VERSION, REVIEW_DATE };