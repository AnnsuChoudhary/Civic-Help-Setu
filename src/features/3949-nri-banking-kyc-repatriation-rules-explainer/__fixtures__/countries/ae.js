/**
 * UAE Country Fixture
 * 
 * Represents the United Arab Emirates for NRI banking guidance. NRIs in the
 * UAE need guidance on NRE/NRO account operations, repatriation of funds,
 * and KYC compliance per RBI guidelines and UAE banking regulations.
 */

import { createCountry, validateCountry } from '../../schemas/country-schema.js';

const aeCountry = createCountry({
  code: 'AE',
  name: 'United Arab Emirates',
  primaryLanguage: 'Arabic',
  secondaryLanguages: ['English', 'Hindi', 'Malayalam'],
  indianMissionPresence: {
    embassy: 'https://www.indembassy.ae',
    consulate: [
      'https://dubaiconsulate.gov.in',
      'https://abudhabiconsulate.gov.in'
    ]
  },
  rbiChannel: 'https://www.rbi.org.in',
  rbiPrimaryJurisdiction: false,
  localAuthorities: [
    {
      name: 'UAE Central Bank',
      jurisdiction: 'banking',
      contactUrl: 'https://www.central.ae'
    }
  ],
  metadata: {
    createdAt: '2024-01-15T00:00:00Z',
    lastVerified: '2025-12-18T08:00:00Z',
    verifiedBy: 'nsoc26-team'
  }
});

const validationErrors = validateCountry(aeCountry);
console.log('AE validation errors:', validationErrors);

export default aeCountry;
export { validationErrors as aeCountryValidationErrors };