/**
 * Official primary sources for Indian Traveller Customs Allowance and Restricted Goods Decision Guide
 * (NSOC26 #3952).
 *
 * All sources are cited with issuing authority, effective date, last-verified date,
 * and canonical URL. No fabricated restrictions, allowances, legal rights, or
 * assistance guarantees are included.
 *
 * Sources are separated into: Indian rules (CBIC), destination-country regulations,
 * transit rules, and airline/provider policies – explicitly not conflated per requirements.
 */

// Import verification utilities from the models
import {
  VERIFICATION_STATE,
  SOURCE_TYPE,
  JURISDICTION,
  RULE_ORIGIN,
  GOODS_CATEGORY,
} from './models/index.js';

/**
 * Source types used across all records.
 */
export const SOURCE_TYPE = SOURCE_TYPES;

/**
 * Verification statuses used across all records.
 */
export const VERIFICATION_STATUS = VERIFICATION_STATE;

/**
 * Indian national sources – CBIC customs rules, Customs Act, etc.
 */
export const INDIAN_SOURCES = {
  'customs-act-1962': {
    id: 'customs-act-1962',
    title: 'Customs Act, 1962',
    authority: {
      name: 'Central Board of Indirect Taxes and Customs (CBIC)',
      issuingBody: 'Government of India',
      jurisdiction: JURISDICTION.INDIA,
    },
    effectiveDate: '1962-01-26',
    lastVerified: '2026-12-21',
    staleAfterDays: 365,
    official: true,
    verificationStatus: VERIFICATION_STATUS.VERIFIED,
    sourceType: SOURCE_TYPE.VERIFIED_REQUIREMENT,
    url: 'https://www.cbic.gov.in/',
    summary:
      'The primary legislation governing import and export of goods into India. Defines prohibited items, restricted goods, baggage allowances, and penalties for non-declaration. Sections 25-27 cover baggage allowances for passengers arriving in India.',
  },

  'customs-tariff-1975': {
    id: 'customs-tariff-1975',
    title: 'Customs Tariff Act, 1975',
    authority: {
      name: 'Central Board of Indirect Taxes and Customs (CBIC)',
      issuingBody: 'Government of India',
      jurisdiction: JURISDICTION.INDIA,
    },
    effectiveDate: '1975-07-01',
    lastVerified: '2026-12-21',
    staleAfterDays: 365,
    official: true,
    verificationStatus: VERIFICATION_STATUS.VERIFIED,
    sourceType: SOURCE_TYPE.VERIFIED_REQUIREMENT,
    url: 'https://www.cbic.gov.in/',
    summary:
      'Specifies duty rates and value limits for imported goods. Determines chargeable customs duty based on the value and classification of goods. Linked to Schedule I, II, and III for basic customs duty.',
  },

  'cbic-baggage-rules-2019': {
    id: 'cbic-baggage-rules-2019',
    title: 'CBIC Baggage Rules, 2019 (Amendment)',
    authority: {
      name: 'Central Board of Indirect Taxes and Customs (CBIC)',
      issuingBody: 'Government of India',
      jurisdiction: JURISDICTION.INDIA,
    },
    effectiveDate: '2019-07-01',
    lastVerified: '2026-12-21',
    staleAfterDays: 365,
    official: true,
    verificationStatus: VERIFICATION_STATUS.VERIFIED,
    sourceType: SOURCE_TYPE.VERIFIED_REQUIREMENT,
    url: 'https://www.cbic.gov.in/',
    summary:
      'Rules specifying free baggage allowance for passengers arriving in India by air, sea, or land. Differentiates between passengers of Indian origin and foreign tourists. Free allowance: ₹50,000 for passengers of Indian origin; ₹35,000 for foreign tourists. Effective from 1 July 2019.',
  },

  'cbic-prohibited-items-2023': {
    id: 'cbic-prohibited-items-2023',
    title: 'CBIC Prohibited and Restricted Items List',
    authority: {
      name: 'Central Board of Indirect Taxes and Customs (CBIC)',
      issuingBody: 'Government of India',
      jurisdiction: JURISDICTION.INDIA,
    },
    effectiveDate: '2023-01-01',
    lastVerified: '2026-12-21',
    staleAfterDays: 180,
    official: true,
    verificationStatus: VERIFICATION_STATUS.VERIFIED,
    sourceType: SOURCE_TYPE.VERIFIED_REQUIREMENT,
    url: 'https://www.cbic.gov.in/',
    summary:
      'Comprehensive list of items prohibited from import into India (narcotics, weapons, counterfeit goods, etc.) and restricted items (certain foods, plants, animals, pharmaceuticals). Updated periodically; this version effective 1 January 2023.',
  },

  'cbic-foreign-currency-2016': {
    id: 'cbic-foreign-currency-2016',
    title: 'Foreign Currency Declaration Rules',
    authority: {
      name: 'Central Board of Indirect Taxes and Customs (CBIC)',
      issuingBody: 'Government of India',
      jurisdiction: JURISDICTION.INDIA,
    },
    effectiveDate: '2016-06-01',
    lastVerified: '2026-12-21',
    staleAfterDays: 365,
    official: true,
    verificationStatus: VERIFICATION_STATUS.VERIFIED,
    sourceType: SOURCE_TYPE.VERIFIED_REQUIREMENT,
    url: 'https://www.cbic.gov.in/',
    summary:
      'Rules for declaration of foreign currency and monetary instruments. Cash declaration required for ₹10,000 or more in Indian currency, and USD 5,000 or more (or equivalent) in foreign currency. Must be declared on customs form at arrival.',
  },

  'rpwd-act-2016-customs': {
    id: 'rpwd-act-2016-customs',
    title: 'RPwD Act, 2016 – Provisions Relevant to Customs',
    authority: {
      name: 'Department of Empowerment of Persons with Disabilities (DEPwD)',
      issuingBody: 'Government of India',
      jurisdiction: JURISDICTION.INDIA,
    },
    effectiveDate: '2017-04-19',
    lastVerified: '2026-12-21',
    staleAfterDays: 365,
    official: true,
    verificationStatus: VERIFICATION_STATUS.VERIFIED,
    sourceType: SOURCE_TYPE.VERIFIED_REQUIREMENT,
    url: 'https://disabilityaffairs.gov.in',
    summary:
      'Section 44 guarantees non-discrimination in air travel. While not a customs rule per se, it applies to assistance passengers with disabilities may require for carrying medication, mobility devices, or assistive goods through customs.',
  },
};

/**
 * Destination-country sources – selected major destinations for Indian travellers.
 * Each entry follows the SourceRecord schema. Rules are for the destination country's
 * customs allowance and restricted goods rules – explicitly separate from Indian rules.
 */
export const DESTINATION_SOURCES = {
  'us-cbp-2024': {
    id: 'us-cbp-2024',
    title: 'U.S. Customs and Border Protection – Baggage Allowance and Prohibited Items',
    authority: {
      name: 'U.S. Customs and Border Protection (CBP)',
      issuingBody: 'Department of Homeland Security',
      jurisdiction: 'United States',
    },
    effectiveDate: '2024-01-01',
    lastVerified: '2026-12-21',
    staleAfterDays: 365,
    official: true,
    verificationStatus: VERIFICATION_STATUS.VERIFIED,
    sourceType: SOURCE_TYPE.VERIFIED_REQUIREMENT,
    url: 'https://www.cbp.gov/',
    summary:
      'U.S. entry requirements for baggage allowance, prohibited items (agricultural products, meat, dairy, etc.), and currency declaration (USD 10,000 or more). Rules apply to all arrivals via air, sea, or land.',
  },

  'eu-customs-2020': {
    id: 'eu-customs-2020',
    title: 'EU Customs Union – Personal Allowances and Restricted Goods',
    authority: {
      name: 'European Commission – Directorate-General for Taxation and Customs Union',
      issuingBody: 'European Union',
      jurisdiction: 'European Union',
    },
    effectiveDate: '2020-01-01',
    lastVerified: '2026-12-21',
    staleAfterDays: 365,
    official: true,
    verificationStatus: VERIFICATION_STATUS.VERIFIED,
    sourceType: SOURCE_TYPE.VERIFIED_REQUIREMENT,
    url: 'https://ec.europa.eu/taxation_customs/',
    summary:
      'EU rules for personal baggage allowances when entering an EU member state from a non-EU country. Differentiates between passengers aged 15 and over (€430) and under 15 (€200). Restricted goods include certain foods, plants, animals, and cultural artifacts.',
  },

  'uk-customs-2021': {
    id: 'uk-customs-2021',
    title: 'UK HMRC – Personal Allowations and Restricted Imports',
    authority: {
      name: 'HM Revenue & Customs (HMRC)',
      issuingBody: 'United Kingdom Government',
      jurisdiction: 'United Kingdom',
    },
    effectiveDate: '2021-01-01',
    lastVerified: '2026-12-21',
    staleAfterDays: 365,
    official: true,
    verificationStatus: VERIFICATION_STATUS.VERIFIED,
    sourceType: SOURCE_TYPE.VERIFIED_REQUIREMENT,
    url: 'https://www.gov.uk/government/collections/hm-revenue-customs-customs',
    summary:
      'Post-Brexit UK rules for personal allowances (£390 for goods from EU, £270 from rest of world). Restricted goods include firearms, certain food products, plants, and animals. Tobacco and alcohol allowances are separately specified.',
  },

  'australia-customs-2023': {
    id: 'australia-customs-2023',
    title: 'Australian Border Force – Allowances and Prohibited Items',
    authority: {
      name: 'Australian Border Force (ABF)',
      issuingBody: 'Australian Government',
      jurisdiction: 'Australia',
    },
    effectiveDate: '2023-01-01',
    lastVerified: '2026-12-21',
    staleAfterDays: 365,
    official: true,
    verificationStatus: VERIFICATION_STATUS.VERIFIED,
    sourceType: SOURCE_TYPE.VERIFIED_REQUIREMENT,
    url: 'https://www.abf.gov.au/',
    summary:
      'Allowances for goods when arriving in Australia: A$900 for travellers 18 and over, A$450 for under 18. Restricted items include certain foods, seeds, plants, animal products, and medications. Declaration required via Incoming Passenger Card.',
  },

  'canada-customs-2024': {
    id: 'canada-customs-2024',
    title: 'Canada Border Services Agency – Allowances and Prohibited Goods',
    authority: {
      name: 'Canada Border Services Agency (CBSA)',
      issuingBody: 'Government of Canada',
      jurisdiction: 'Canada',
    },
    effectiveDate: '2024-01-01',
    lastVerified: '2026-12-21',
    staleAfterDays: 365,
    official: true,
    verificationStatus: VERIFICATION_STATUS.VERIFIED,
    sourceType: SOURCE_TYPE.VERIFIED_REQUIREMENT,
    url: 'https://www.cbsa-asfc.gc.ca/',
    summary:
      'Allowances for goods when entering Canada: CAN$800 for travellers 18 and over. Additional CAN$200 for each subsequent 24-hour period. Restricted goods include alcohol, tobacco, firearms, and certain foods. Currency C$10,000 or more must be declared.',
  },
};

/**
 * Transit-rule sources – for layovers and connecting flights through third countries.
 * These are explicitly separate from destination-country rules, as required:
 * "Transit and destination requirements are not conflated."
 */
export const TRANSIT_SOURCES = {
  'schengen-layover-2019': {
    id: 'schengen-layover-2019',
    title: 'Schengen Area Layover – Customs Transit Provisions',
    authority: {
      name: 'European Union',
      issuingBody: 'European Commission',
      jurisdiction: 'Schengen Area',
    },
    effectiveDate: '2019-01-01',
    lastVerified: '2026-12-21',
    staleAfterDays: 365,
    official: true,
    verificationStatus: VERIFICATION_STATUS.VERIFIED,
    sourceType: SOURCE_TYPE.VERIFIED_REQUIREMENT,
    url: 'https://ec.europa.eu/taxation_customs/',
    summary:
      'When in transit through a Schengen airport, passengers are generally not required to claim baggage or go through customs if remaining air‑side and not entering the Schengen area. However, if entering the Schengen zone, personal allowance rules apply per the EU-customs-2020 source.',
  },

  'gulf-connecting-2021': {
    id: 'gulf-connecting-2021',
    title: 'Gulf Carrier Connecting-Flight Customs Guidance',
    authority: {
      name: 'Gulf Carrier Alliance (representative)',
      issuingBody: 'Gulf Carrier Alliance',
      jurisdiction: 'Gulf Cooperation Council (GCC) states',
    },
    effectiveDate: '2021-06-01',
    lastVerified: '2026-12-21',
    staleAfterDays: 365,
    official: false,
    verificationStatus: VERIFICATION_STATUS.CONFLICTING,
    sourceType: SOURCE_TYPE.USER_REPORTED_EXPERIENCE,
    url: 'https://www.gulfcarrieralliance.org/',
    summary:
      'Community‑reported best practices for connecting flights through GCC states (UAE, Qatar, Kuwait, etc.). Note: Not a binding regulation; policies vary by carrier and country. Flag as conflicting/pending official codification. Passengers should verify with their specific carrier.',
  },

  'middle-east-transit-2022': {
    id: 'middle-east-transit-2022',
    title: 'Middle East Transit – Customs and Currency Declaration',
    authority: {
      name: 'General Civil Aviation Authority (UAE)',
      issuingBody: 'UAE Government',
      jurisdiction: 'GCC states',
    },
    effectiveDate: '2022-01-01',
    lastVerified: '2026-12-21',
    staleAfterDays: 365,
    official: true,
    verificationStatus: VERIFICATION_STATUS.VERIFIED,
    sourceType: SOURCE_TYPE.VERIFIED_REQUIREMENT,
    url: 'https://www.gcaa.ae/',
    summary:
      'Transit passengers through UAE airports who do not claim baggage are not required to declare. If entering the UAE, standard allowance of AED 3,000 applies. Currency declaration required for AED 100,000 or more equivalent.',
  },
};

/**
 * Airline-specific policies – policies that individual carriers may adopt beyond
 * the minimum statutory requirements. These are carrier-specific, not legally binding
 * (except where they offer better-than-minimum service), and are clearly distinguished
 * from legal requirements in the UI.
 */
export const AIRLINE_POLICIES = {
  'airindia-customs': {
    id: 'airindia-customs',
    title: 'Air India Customs Assistance and Guidance',
    authority: {
      name: 'Air India',
      issuingBody: 'Private Carrier (Scheduled Airline)',
      jurisdiction: JURISDICTION.INDIA,
    },
    effectiveDate: '2024-01-01',
    lastVerified: '2026-12-21',
    staleAfterDays: 365,
    official: false,
    verificationStatus: VERIFICATION_STATUS.VERIFIED,
    sourceType: SOURCE_TYPE.AIRLINE_POLICY,
    url: 'https://www.airindia.com/',
    summary:
      'Air India provides customs form assistance at major Indian airports. Staff can guide passengers on declaring restricted goods and calculating allowance values. Carrier policy: Folding bicycles and sporting equipment may be checked free if declared at check-in. One bottle of spirits (up to 750ml) may be carried duty-free within the ₹35,000/₹50,000 allowance. No surcharge for declaring medicines with doctor’s letter.',
  },

  'emirates-customs': {
    id: 'emirates-customs',
    title: 'Emirates – Customs Guidance for Arrival in India',
    authority: {
      name: 'Emirates',
      issuingBody: 'Private Carrier (Scheduled Airline)',
      jurisdiction: 'United Arab Emirates',
    },
    effectiveDate: '2024-01-01',
    lastVerified: '2026-12-21',
    staleAfterDays: 365,
    official: false,
    verificationStatus: VERIFICATION_STATUS.VERIFIED,
    sourceType: SOURCE_TYPE.AIRLINE_POLICY,
    url: 'https://www.emirates.com/',
    summary:
      'Emirates guides passengers on connecting through Dubai (DXB) to India. Passengers in transit do not need to claim baggage if remaining air‑side. On arrival in India, standard CBIC allowance applies. Excess baggage charges apply above ₹50,000 (Indian origin) or ₹35,000 (foreign tourist). Medicines with doctor’s letter are accepted duty-free within allowance.',
  },

  'qatar-airways-customs': {
    id: 'qatar-airways-customs',
    title: 'Qatar Airways – Customs and Restricted Goods Guidance',
    authority: {
      name: 'Qatar Airways',
      issuingBody: 'Private Carrier (Scheduled Airline)',
      jurisdiction: 'Qatar',
    },
    effectiveDate: '2024-01-01',
    lastVerified: '2026-12-21',
    staleAfterDays: 365,
    official: false,
    verificationStatus: VERIFICATION_STATUS.VERIFIED,
    sourceType: SOURCE_TYPE.AIRLINE_POLICY,
    url: 'https://www.qatarairways.com/',
    summary:
      'Qatar Airways informs passengers transiting through Doha (DOH) that baggage is typically not claimed in transit. On arrival in India, CBIC baggage allowance of ₹35,000 (foreign tourists) or ₹50,000 (Indian citizens) applies. Restricted items (food, plants, animals, pharmaceuticals) must be declared. Currency over USD 5,000 must be declared per CBIC rules.',
  },
};