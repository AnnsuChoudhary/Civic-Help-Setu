/**
 * Canada Country Fixture
 * 
 * Represents Canada for NRI banking guidance. NRIs in Canada need specific
 * guidance on NRE/NRO account maintenance, pension repatriation, and KYC
 * updates per RBI and Canadian financial regulations.
 */

import { createCountry, validateCountry } from '../../schemas/country-schema.js';

const caCountry = createCountry({
  code: 'CA',
  name: 'Canada',
  primaryLanguage: 'English',
  secondaryLanguages: ['French', 'Punjabi', 'Chinese'],
  indianMissionPresence: {
    embassy: 'https://www.canadianhighcommission.gov.in',
    consulate: [
      'https://www.consulate.gov.in-vancouver.ca',
      'https://www.consulate.gov.in-toronto.ca'
    ]
  },
  rbiChannel: 'https://www.rbi.org.in',
  rbiPrimaryJurisdiction: false,
  localAuthorities: [
    {
      name: 'Office of the Superintendent of Financial Institutions (OSFI)',
      jurisdiction: 'banking',
      contactUrl: 'https://www.osfi-bsif.gc.ca'
    }
  ],
  metadata: {
    createdAt: '2024-01-15T00:00:00Z',
    lastVerified: '2025-12-10T12:00:00Z',
    verifiedBy: 'nsoc26-team'
  }
});

const validationErrors = validateCountry(caCountry);
console.log('CA validation errors:', validationErrors);

export default caCountry;
export { validationErrors as caCountryValidationErrors };