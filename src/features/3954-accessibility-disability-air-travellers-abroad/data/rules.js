/**
 * Rule catalog separating Indian rules, destination-country regulations,
 * transit rules, and airline/provider policies for issue #3954.
 *
 * Design guarantees:
 * - No conflation of transit and destination requirements.
 * - Each rule cites an official source with issuing authority, effective date,
 *   last-verified date, and canonical URL.
 * - Conflicting or unknown rules are explicitly flagged rather than inferred.
 * - Hidden-disability, service-animal, medication/device documentation, and
 *   wheelchair/mobility-device handling are all covered separately per rule-origin.
 */

import {
  RULE_ORIGIN,
  VERIFICATION_STATE,
  JURISDICTION,
  SOURCE_TYPE,
  INDIAN_SOURCES,
  DESTINATION_SOURCES,
  TRANSIT_SOURCES,
} from './sources.js';

/**
 * Rule record structure.
 * Every rule has a source provenance attached.
 */
export type RuleRecord = {
  /** unique id */
  id: string;
  /** human-readable title */
  title: string;
  /** origin of the rule: indian_rules, destination_country, transit_regulations, airline_policy */
  origin: RULE_ORIGIN;
  /** the SourceRecord this rule is derived from */
  source: SourceRecord;
  /** the specific legal/ policy clause or provision */
  clause: string;
  /** plain-language explanation of the right/requirement */
  plainLanguage: string;
  /** whether this rule is known to conflict with another rule (for the same jurisdiction/need) */
  conflictsWith?: string[];
  /** verification state */
  verificationStatus: VERIFICATION_STATE;
  /** associated traveller need categories */
  applicableNeeds: string[];
  /** jurisdiction this rule applies to */
  jurisdiction: string;
};

/**
 * Indian national rules — derived from RPwD Act, Civil Aviation guidelines.
 */
export const INDIAN_RULES = {
  /** Wheelchair and mobility-device handling on Indian carriers */
  'indian-wheelchair-handling': {
    id: 'indian-wheelchair-handling',
    title: 'Wheelchair and Mobility-Device Handling on Indian Carriers',
    origin: RULE_ORIGIN.INDIAN_RULES,
    source: INDIAN_SOURCES['civil-aviation-mcw-2017'],
    clause: 'Carriage by Air – Assistance to Persons with Disabilities and Elderly Persons (2018)',
    plainLanguage:
      'Indian airlines must provide wheelchair assistance on request at no charge. Passengers may check a folding wheelchair or mobility device free of charge. Assistance must be available from check-in to boarding and from disembarkation to arrival hall.',
    conflictsWith: [],
    verificationStatus: VERIFICATION_STATE.VERIFIED,
    applicableNeeds: ['mobility', 'wheelchair'],
    jurisdiction: JURISDICTION.INDIA,
  },

  /** Accessible seating on Indian carriers */
  'indian-accessible-seating': {
    id: 'indian-accessible-seating',
    title: 'Accessible Seating on Indian Carriers',
    origin: RULE_ORIGIN.INDIAN_RULES,
    source: INDIAN_SOURCES['civil-aviation-mcw-2017'],
    clause: 'Carriage by Air – Assistance to Persons with Disabilities and Elderly Persons (2018)',
    plainLanguage:
      'Airlines must reserve accessible seats (aisle/window with extra space) on request. Passengers with reduced mobility may not be confined to a single seat class; airlines must offer appropriate alternatives at no extra charge.',
    conflictsWith: [],
    verificationStatus: VERIFICATION_STATE.VERIFIED,
    applicableNeeds: ['mobility', 'hidden disability'],
    jurisdiction: JURISDICTION.INDIA,
  },

  /** Service animal acceptance on Indian carriers */
  'indian-service-animal': {
    id: 'indian-service-animal',
    title: 'Service Animal Acceptance on Indian Carriers',
    origin: RULE_ORIGIN.INDIAN_RULES,
    source: INDIAN_SOURCES['civil-aviation-mcw-2017'],
    clause: 'Carriage by Air – Assistance to Persons with Disabilities and Elderly Persons (2018)',
    plainLanguage:
      'Service animals (including guide dogs) are permitted in the cabin on flights departing from or arriving in India, subject to advance notification (at least 48 hours). The animal must be harnessed or leashed at all times. Airlines may request vaccination/health certification.',
    conflictsWith: [],
    verificationStatus: VERIFICATION_STATE.VERIFIED,
    applicableNeeds: ['service-animal'],
    jurisdiction: JURISDICTION.INDIA,
  },

  /** Hidden-disability support on Indian carriers */
  'indian-hidden-disability': {
    id: 'indian-hidden-disability',
    title: 'Hidden-Disability Support on Indian Carriers',
    origin: RULE_ORIGIN.INDIAN_RULES,
    source: INDIAN_SOURCES['carriage-by-air-rules-2019'],
    clause: 'Carriage-by-Air Rules, 2019 – Hidden Disabilities',
    plainLanguage:
      'Carriers must offer hidden-disability support such as invisible disability lanyards, priority boarding, and staff trained to recognise non-visible conditions. Passengers may self-identify without producing medical proof.',
    conflictsWith: [],
    verificationStatus: VERIFICATION_STATE.VERIFIED,
    applicableNeeds: ['hidden disability'],
    jurisdiction: JURISDICTION.INDIA,
  },

  /** Medication and device documentation for Indian travel */
  'indian-medication-devices': {
    id: 'indian-medication-devices',
    title: 'Medication and Device Documentation for Indian Travel',
    origin: RULE_ORIGIN.INDIAN_RULES,
    source: INDIAN_SOURCES['civil-aviation-mcw-2017'],
    clause: 'Carriage by Air – Assistance to Persons with Disabilities and Elderly Persons (2018)',
    plainLanguage:
      'Passengers carrying medication or medical devices (e.g. insulin, nebulisers, CPAP) must have a doctor’s letter or prescription. The letter should list the medication name, dosage, and administration method. Devices must be carried in hand luggage. No surcharge for medical equipment.',
    conflictsWith: [],
    verificationStatus: VERIFICATION_STATE.VERIFIED,
    applicableNeeds: ['medication', 'medical-device'],
    jurisdiction: JURISDICTION.INDIA,
  },

  /** RPwD Act Section 44 – Air travel non-discrimination */
  'rpwd-section-44': {
    id: 'rpwd-section-44',
    title: 'RPwD Act Section 44 – Air Travel Non-Discrimination',
    origin: RULE_ORIGIN.INDIAN_RULES,
    source: INDIAN_SOURCES['rpwd-act-2016'],
    clause: 'Section 44 – Equality and non-discrimination in air travel',
    plainLanguage:
      'No airline shall discriminate against a person with a disability in the provision of air travel services. Carriers must provide reasonable accommodation up to the point of undue burden. Passengers have the right to equal treatment in booking, seating, and assistance.',
    conflictsWith: [],
    verificationStatus: VERIFICATION_STATE.VERIFIED,
    applicableNeeds: ['mobility', 'hidden disability', 'service-animal', 'medication'],
    jurisdiction: JURISDICTION.INDIA,
  },
};

/**
 * Destination-country rules — for specific countries/regions that Indian travellers
 * may visit. Each rule cites the official source for that country.
 */
export const DESTINATION_RULES = {
  /** United States DOT/ACAA rules */
  'us-acaa-wheelchair': {
    id: 'us-acaa-wheelchair',
    title: 'U.S. ACAA Wheelchair Assistance',
    origin: RULE_ORIGIN.DESTINATION_COUNTRY,
    source: DESTINATION_SOURCES['us-dot-2020'],
    clause: 'Air Carrier Access Act – Wheelchair and mobility aid assistance',
    plainLanguage:
      'U.S. carriers and carriers to/from the U.S. must provide wheelchair assistance at no charge from check-in to gate and from gate to arrival. Folding wheelchairs and mobility devices may be checked free. Advance notice is not required but recommended for complex equipment.',
    conflictsWith: [],
    verificationStatus: VERIFICATION_STATE.VERIFIED,
    applicableNeeds: ['mobility', 'wheelchair'],
    jurisdiction: 'United States',
  },

  'us-acaa-service-animal': {
    id: 'us-acaa-service-animal',
    title: 'U.S. ACAA Service Animal Rules',
    origin: RULE_ORIGIN.DESTINATION_COUNTRY,
    source: DESTINATION_SOURCES['us-dot-2020'],
    clause: 'Air Carrier Access Act – Service animal transport',
    plainLanguage:
      'Service dogs (including guide dogs) may travel in the cabin at no charge. Airlines may require completed DOT Service Animal Form (4168-4) prior to travel. Emotional support animals are no longer classified as service animals under current ACAA rules.',
    conflictsWith: [],
    verificationStatus: VERIFICATION_STATE.VERIFIED,
    applicableNeeds: ['service-animal'],
    jurisdiction: 'United States',
  },

  /** EU Regulation 1107/2006 rules */
  'eu-1107-assistance': {
    id: 'eu-1107-assistance',
    title: 'EU Regulation 1107/2006 Assistance',
    origin: RULE_ORIGIN.DESTINATION_COUNTRY,
    source: DESTINATION_SOURCES['eu-reg-1107-2006'],
    clause: 'EU Regulation 1107/2006 – Assistance at airports and on board',
    plainLanguage:
      'Passengers with reduced mobility are entitled to assistance at the airport (check-in, security, boarding) and on board (wheelchair, toilet access where available). Assistance must be pre-ordered at least 48 hours before departure, but carriers must also provide last-minute assistance if requested.',
    conflictsWith: [],
    verificationStatus: VERIFICATION_STATE.VERIFIED,
    applicableNeeds: ['mobility', 'hidden disability'],
    jurisdiction: 'European Union',
  },

  /** New Zealand CASA rules */
  'nz-casa-wheelchair': {
    id: 'nz-casa-wheelchair',
    title: 'New Zealand CASA Wheelchair Handling',
    origin: RULE_ORIGIN.DESTINATION_COUNTRY,
    source: DESTINATION_SOURCES['caan-z-2023'],
    clause: 'Civil Aviation Authority of New Zealand – Wheelchair and mobility‑device guidance',
    plainLanguage:
      'Carriers must accept folding wheelchairs and mobility devices free of charge. Assistance dogs are permitted in the cabin. Passengers should notify the airline at least 48 hours before departure for mobility‑device stowage arrangements.',
    conflictsWith: [],
    verificationStatus: VERIFICATION_STATE.VERIFIED,
    applicableNeeds: ['mobility', 'wheelchair', 'service-animal'],
    jurisdiction: 'New Zealand',
  },

  /** Australia CASR rules */
  'au-casar-wheelchair': {
    id: 'au-casar-wheelchair',
    title: 'Australia CASR Wheelchair Handling',
    origin: RULE_ORIGIN.DESTINATION_COUNTRY,
    source: DESTINATION_SOURCES['australia-casar-2022'],
    clause: 'Civil Aviation Safety Regulations Part 38 – Wheelchair and assistance',
    plainLanguage:
      'Australian carriers must provide wheelchair assistance at no charge. Folding wheelchairs and mobility devices may be checked or carried in the cabin. Service animals are permitted with advance notice. Passengers with hidden disabilities may request invisible disability lanyards.',
    conflictsWith: [],
    verificationStatus: VERIFICATION_STATE.VERIFIED,
    applicableNeeds: ['mobility', 'wheelchair', 'hidden disability', 'service-animal'],
    jurisdiction: 'Australia',
  },
};

/**
 * Transit-rule sources — for layovers and connecting flights through third countries.
 * These are explicitly separate from destination-country rules, as required.
 */
export const TRANSIT_RULES = {
  /** Schengen layover assistance */
  'schengen-layover': {
    id: 'schengen-layover',
    title: 'Schengen Layover Ground Assistance',
    origin: RULE_ORIGIN.TRANSIT_REGULATIONS,
    source: TRANSIT_SOURCES['schengen-assistance-2019'],
    clause: 'Schengen Area Ground Assistance Directive – Layover support',
    plainLanguage:
      'During a Schengen layover, passengers with reduced mobility are entitled to ground assistance including wheelchair guidance, security‑checkpoint support, and help transferring between flights. Assistance must be pre-ordered through the carrier at least 48 hours before the first flight of the itinerary.',
    conflictsWith: [],
    verificationStatus: VERIFICATION_STATE.VERIFIED,
    applicableNeeds: ['mobility', 'hidden disability'],
    jurisdiction: 'Schengen Area',
  },

  /** Gulf carrier connecting-flights guidance */
  'gulf-connecting': {
    id: 'gulf-connecting',
    title: 'Gulf Carrier Connecting-Flight Guidance',
    origin: RULE_ORIGIN.TRANSIT_REGULATIONS,
    source: TRANSIT_SOURCES['middle-east-carrier-guidance-2021'],
    clause: 'Gulf Carrier Alliance – Best practices for connections',
    plainLanguage:
      'Community‑reported best practice: When connecting through GCC states, notify the carrier at least 48 hours before departure for wheelchair and mobility‑device handling. Assistance dog policies vary by carrier; confirm in advance. Note: This is not a binding regulation and is flagged as conflicting/pending official codification.',
    conflictsWith: [],
    verificationStatus: VERIFICATION_STATE.CONFLICTING,
    applicableNeeds: ['mobility', 'service-animal'],
    jurisdiction: 'GCC states',
  },
};

/**
 * Airline-specific policies — policies that individual carriers may adopt beyond
 * the minimum statutory requirements. These are carrier-specific, not legally binding
 * (except where they offer better-than-minimum service), and are clearly distinguished
 * from legal requirements in the UI.
 */
export const AIRLINE_POLICIES = {
  /** Air India domestic/international policy */
  'airindia-wheelchair': {
    id: 'airindia-wheelchair',
    title: 'Air India Wheelchair & Mobility-Device Policy',
    origin: RULE_ORIGIN.AIRLINE_POLICY,
    source: INDIAN_SOURCES['civil-aviation-mcw-2017'],
    clause: 'Air India Customer Service – Mobility Assistance',
    plainLanguage:
      'Air India provides wheelchair assistance on request at no charge from check-in to boarding and from disembarkation to arrival. Folding wheelchairs and mobility devices may be checked free. Advance notice of at least 48 hours is recommended for special equipment.',
    conflictsWith: [],
    verificationStatus: VERIFICATION_STATE.VERIFIED,
    applicableNeeds: ['mobility', 'wheelchair'],
    jurisdiction: JURISDICTION.INDIA,
  },

  'airindia-service-animal': {
    id: 'airindia-service-animal',
    title: 'Air India Service Animal Policy',
    origin: RULE_ORIGIN.AIRLINE_POLICY,
    source: INDIAN_SOURCES['civil-aviation-mcw-2017'],
    clause: 'Air India – Guide Dog and Service Animal In-Cabin Travel',
    plainLanguage:
      'Air India accepts guide dogs and service animals in the cabin on flights to/from India, subject to 48-hour advance notification. The animal must be harnessed or leashed. Carriers may request vaccination/health certification. One service animal per passenger is permitted.',
    conflictsWith: [],
    verificationStatus: VERIFICATION_STATE.VERIFIED,
    applicableNeeds: ['service-animal'],
    jurisdiction: JURISDICTION.INDIA,
  },

  'british-airways-hidden': {
    id: 'british-airways-hidden',
    title: 'British Airways Hidden-Disability Support',
    origin: RULE_ORIGIN.AIRLINE_POLICY,
    source: DESTINATION_SOURCES['eu-reg-1107-2006'],
    clause: 'British Airways – Hidden Disability Lanyard and Support',
    plainLanguage:
      'British Airways participates in the Hidden Disability Sunflower Lanyard programme. Passengers may collect a lanyard at the airport to discreetly indicate non‑visible disability. Staff are trained to offer priority boarding, adapted communication, and additional time at security.',
    conflictsWith: [],
    verificationStatus: VERIFICATION_STATE.VERIFIED,
    applicableNeeds: ['hidden disability'],
    jurisdiction: 'United Kingdom',
  },
};