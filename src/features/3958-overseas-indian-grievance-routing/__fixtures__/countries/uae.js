/**
 * United Arab Emirates Country Fixture
 * 
 * Represents UAE as a destination country for overseas Indian grievances.
 * UAE has a large Indian expatriate community and specific consular channels.
 */

import { createCountry, validateCountry, checkSourceFreshness } from '../../schemas/country-schema.js';

const uaeCountry = createCountry({
  code: 'AE',
  name: 'United Arab Emirates',
  primaryLanguage: 'Arabic',
  secondaryLanguages: ['English', 'Hindi', 'Urdu'],
  indianMissionPresence: {
    embassy: 'https://indembassy.ae',
    consulate: [
      'https://indianconsulate-dubai.ae',
      'https://indianconsulate-abu-dhabi.ae'
    ]
  },
  meaChannel: 'https://www.mea.gov.in',
  meaPrimaryJurisdiction: true,
  localAuthorities: [
    {
      name: 'UAE Ministry of Human Resources',
      jurisdiction: 'employment',
      contactUrl: 'https://www.mohre.gov.ae'
    },
    {
      name: 'Dubai Police',
      jurisdiction: 'law-enforcement',
      contactUrl: 'https://www.dubaipolice.gov.ae'
    }
  ],
  metadata: {
    createdAt: '2024-01-15T00:00:00Z',
    lastVerified: '2025-10-01T00:00:00Z',
    verifiedBy: 'nsoc26-team'
  }
});

const validationErrors = validateCountry(uaeCountry);
console.log('UAE validation errors:', validationErrors);
const freshness = checkSourceFreshness(uaeCountry.metadata.lastVerified);
console.log('UAE source freshness:', freshness);

export default uaeCountry;
export { validationErrors as uaeCountryValidationErrors, freshness as uaeCountryFreshness };