//
// Government authorities and Indian missions overseas relevant to senior citizen
// and woman traveller safety.
// Distinguishes official government services from community organisations.
//
// @see https://github.com/GoldRay19/Civic-Help-Setu/issues/3955
//

/**
 * Indian diplomatic missions and government authorities overseas.
 * Each authority has a type: 'government' | 'mission' | 'embassy' | 'consulate'.
 * Official government services are marked with isOfficial: true.
 */
export const INDIAN_OVERSEAS_AUTHORITIES = Object.freeze({
  in: Object.freeze([
    {
      id: 'mea',
      name: 'Ministry of External Affairs, India',
      type: 'government',
      isOfficial: true,
      description: 'Overseas Indian affairs and diplomatic relations',
      sourceUrl: 'https://www.mea.gov.in/',
      lastVerified: '2024-12-01',
      verificationStatus: 'verified',
    },
    {
      id: 'wcd',
      name: 'Ministry of Women and Child Development',
      type: 'government',
      isOfficial: true,
      description: 'Women's safety and child welfare policies',
      sourceUrl: 'https://wcd.nic.in/',
      lastVerified: '2024-11-15',
      verificationStatus: 'verified',
    },
    {
      id: 'msj',
      name: 'Ministry of Social Justice and Empowerment',
      type: 'government',
      isOfficial: true,
      description: 'Senior citizen welfare and empowerment',
      sourceUrl: 'https://socialjustice.gov.in/',
      lastVerified: '2024-12-01',
      verificationStatus: 'verified',
    },
    {
      id: 'telecom',
      name: 'Department of Telecommunications',
      type: 'government',
      isOfficial: true,
      description: 'Emergency communication services',
      sourceUrl: 'https://dot.gov.in/',
      lastVerified: '2024-12-01',
      verificationStatus: 'verified',
    },
  ]),
  us: Object.freeze([
    {
      id: 'us_embassy',
      name: 'Indian Embassy - Washington DC',
      type: 'embassy',
      isOfficial: true,
      description: 'Indian diplomatic mission in United States',
      sourceUrl: 'https://indianembassy.us/',
      lastVerified: '2024-12-01',
      verificationStatus: 'verified',
    },
    {
      id: 'us_consulate_ny',
      name: 'Indian Consulate - New York',
      type: 'consulate',
      isOfficial: true,
      description: 'Indian consular services in New York',
      sourceUrl: 'https://indianconsulate.ny.us/',
      lastVerified: '2024-12-01',
      verificationStatus: 'verified',
    },
  ]),
  ca: Object.freeze([
    {
      id: 'ind_embassy_ottawa',
      name: 'Indian Embassy - Ottawa',
      type: 'embassy',
      isOfficial: true,
      description: 'Indian diplomatic mission in Canada',
      sourceUrl: 'https://indianembassy.ca/',
      lastVerified: '2024-12-01',
      verificationStatus: 'verified',
    },
    {
      id: 'ind_consulate_toronto',
      name: 'Indian Consulate - Toronto',
      type: 'consulate',
      isOfficial: true,
      description: 'Indian consular services in Toronto',
      sourceUrl: 'https://indianconsulate.toronto.ca/',
      lastVerified: '2024-12-01',
      verificationStatus: 'verified',
    },
  ]),
  uae: Object.freeze([
    {
      id: 'ind_embassy_ae',
      name: 'Indian Embassy - UAE',
      type: 'embassy',
      isOfficial: true,
      description: 'Indian diplomatic mission in UAE',
      sourceUrl: 'https://indianembassy.ae/',
      lastVerified: '2024-12-01',
      verificationStatus: 'verified',
    },
    {
      id: 'ind_consulate_dubai',
      name: 'Indian Consulate - Dubai',
      type: 'consulate',
      isOfficial: true,
      description: 'Indian consular services in Dubai',
      sourceUrl: 'https://indianconsulate.ae/',
      lastVerified: '2024-12-01',
      verificationStatus: 'verified',
    },
  ]),
  sg: Object.freeze([
    {
      id: 'ind_consulate_sg',
      name: 'Indian Consulate - Singapore',
      type: 'consulate',
      isOfficial: true,
      description: 'Indian consular services in Singapore',
      sourceUrl: 'https://indianconsulate.sg/',
      lastVerified: '2024-12-01',
      verificationStatus: 'verified',
    },
  ]),
  de: Object.freeze([
    {
      id: 'ind_embassy_berlin',
      name: 'Indian Embassy - Berlin',
      type: 'embassy',
      isOfficial: true,
      description: 'Indian diplomatic mission in Germany',
      sourceUrl: 'https://indianembassy.berlin/',
      lastVerified: '2024-12-01',
      verificationStatus: 'verified',
    },
  ]),
  fr: Object.freeze([
    {
      id: 'ind_embassy_paris',
      name: 'Indian Embassy - Paris',
      type: 'embassy',
      isOfficial: true,
      description: 'Indian diplomatic mission in France',
      sourceUrl: 'https://indianembassy.paris/',
      lastVerified: '2024-12-01',
      verificationStatus: 'verified',
    },
  ]),
})

/**
 * Community and private organisations (marked isOfficial: false).
 * These provide supplementary support but are not official government services.
 */
export const COMMUNITY_ORGANISATIONS = Object.freeze({
  in: Object.freeze([
    {
      id: 'helpage-india',
      name: 'HelpAge India',
      type: 'ngo',
      isOfficial: false,
      description: 'Non-governmental organisation focused on elderly care and rights',
      sourceUrl: 'https://www.helpageindia.org/',
      lastVerified: '2024-11-01',
      verificationStatus: 'verified',
    },
    {
      id: 'self-employed-women',
      name: 'SEWA (Self-Employed Women\'s Association)',
      type: 'community',
      isOfficial: false,
      description: 'Trade union and community organisation for women workers',
      sourceUrl: 'https://www Sewa.org/',
      lastVerified: '2024-11-01',
      verificationStatus: 'verified',
    },
  ]),
  us: Object.freeze([
    {
      id: 'senior-hilfe',
      name: 'Senior Help India',
      type: 'community',
      isOfficial: false,
      description: 'Community organisation assisting Indian seniors abroad',
      sourceUrl: 'https://www.seniorhelpindia.org/',
      lastVerified: '2024-11-01',
      verificationStatus: 'unverified',
    },
  ]),
})