/**
 * US Country Fixture
 * 
 * Represents the United States for NRI banking guidance. NRIs in the US
 * need specific guidance on NRE/NRO account maintenance, repatriation rules,
 * and KYC updates per RBI and US regulations.
 */

import { createCountry, validateCountry } from '../../schemas/country-schema.js';

const usCountry = createCountry({
  code: 'US',
  name: 'United States',
  primaryLanguage: 'English',
  secondaryLanguages: ['Spanish', 'Chinese', 'Hindi'],
  indianMissionPresence: {
    embassy: 'https://india.usembassy.gov',
    consulate: [
      'https://www.consulate.gov.in-chennai.gov.in',
      'https://www.consulate.gov.in-mumbai.gov.in',
      'https://www.consulate.gov.in-newdelhi.gov.in'
    ]
  },
  rbiChannel: 'https://www.rbi.org.in',
  rbiPrimaryJurisdiction: false,
  localAuthorities: [
    {
      name: 'US Federal Reserve',
      jurisdiction: ' banking',
      contactUrl: 'https://www.federalreserve.gov'
    },
    {
      name: 'OCC (Office of the Comptroller of the Currency)',
      jurisdiction: 'banking-regulation',
      contactUrl: 'https://www.occ.treas.gov'
    }
  ],
  metadata: {
    createdAt: '2024-01-15T00:00:00Z',
    lastVerified: '2025-12-15T10:30:00Z',
    verifiedBy: 'nsoc26-team'
  }
});

const validationErrors = validateCountry(usCountry);
console.log('US validation errors:', validationErrors);

export default usCountry;
export { validationErrors as usCountryValidationErrors };