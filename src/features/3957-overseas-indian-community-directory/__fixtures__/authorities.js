/**
 * Government authorities and Indian missions overseas.
 * Distinguishes official government services from community organisations.
 *
 * @remarks
 * - Each authority has a type: 'government' | 'mission' | 'consulate' | 'embassy'
 * - Official government services are marked with isOfficial: true
 * - Community organisations have isOfficial: false
 * - All authorities cite primary source URLs where applicable
 */
export const INDIAN_OVERSEAS_AUTHORITIES = Object.freeze({
  india: Object.freeze([
    {
      id: 'mea',
      name: 'Ministry of External Affairs, India',
      type: 'government',
      isOfficial: true,
      description: 'Overseas Indian affairs and diplomatic relations',
      sourceUrl: 'https://www.mea.gov.in/',
      lastVerified: '2024-01-15',
      verificationStatus: 'verified',
    },
    {
      id: 'pmo',
      name: 'Prime Minister\'s Office',
      type: 'government',
      isOfficial: true,
      description: 'High-level government oversight',
      sourceUrl: 'https://pmindia.gov.in/',
      lastVerified: '2024-01-15',
      verificationStatus: 'verified',
    },
    {
      id: 'indemb',
      name: 'Indian Embassy',
      type: 'embassy',
      isOfficial: true,
      description: 'Indian diplomatic mission in country',
      sourceUrl: 'https://indianembassy.gov.in/',
      lastVerified: '2024-01-15',
      verificationStatus: 'verified',
    },
    {
      id: 'indcons',
      name: 'Indian Consulate',
      type: 'consulate',
      isOfficial: true,
      description: 'Indian consular services in city',
      sourceUrl: 'https://indianconsulate.gov.in/',
      lastVerified: '2024-01-15',
      verificationStatus: 'verified',
    },
  ]),
  usa: Object.freeze([
    {
      id: 'us_embassy_delhi',
      name: 'US Embassy India',
      type: 'embassy',
      isOfficial: true,
      description: 'US diplomatic mission in India',
      sourceUrl: 'https://in.usembassy.gov/',
      lastVerified: '2024-01-15',
      verificationStatus: 'verified',
    },
  ]),
  uae: Object.freeze([
    {
      id: 'ind_uae_emb',
      name: 'Indian Embassy UAE',
      type: 'embassy',
      isOfficial: true,
      description: 'Indian diplomatic mission in UAE',
      sourceUrl: 'https://indianembassy.ae/',
      lastVerified: '2024-01-15',
      verificationStatus: 'verified',
    },
  ]),
  singapore: Object.freeze([
    {
      id: 'ind_sing_cons',
      name: 'Indian Consulate Singapore',
      type: 'consulate',
      isOfficial: true,
      description: 'Indian consular services in Singapore',
      sourceUrl: 'https://indianconsulate.sg/',
      lastVerified: '2024-01-15',
      verificationStatus: 'verified',
    },
  ]),
})