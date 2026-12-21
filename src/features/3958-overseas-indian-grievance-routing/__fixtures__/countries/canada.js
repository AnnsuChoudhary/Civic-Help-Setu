/**
 * Canada Country Fixture
 * 
 * Represents Canada as a destination country for overseas Indian grievances.
 * Canadian missions and local authorities for NRI/PIO grievance handling.
 */

import { createCountry, validateCountry, checkSourceFreshness } from '../../schemas/country-schema.js';

const canadaCountry = createCountry({
  code: 'CA',
  name: 'Canada',
  primaryLanguage: 'English',
  secondaryLanguages: ['French', 'Punjabi', 'Chinese'],
  indianMissionPresence: {
    embassy: 'https://www.canadianembassy.org.in',
    consulate: [
      'https://indianconsulate-vancouver.ca'
    ]
  },
  meaChannel: 'https://www.mea.gov.in',
  meaPrimaryJurisdiction: true,
  localAuthorities: [
    {
      name: 'Provincial/Territorial Government',
      jurisdiction: 'government-services',
      contactUrl: 'https://www.canada.ca/en/services.html'
    },
    {
      name: 'Immigration, Refugees and Citizenship Canada',
      jurisdiction: 'immigration',
      contactUrl: 'https://www.cic.gc.ca'
    }
  ],
  metadata: {
    createdAt: '2024-01-15T00:00:00Z',
    lastVerified: '2025-11-15T00:00:00Z',
    verifiedBy: 'nsoc26-team'
  }
});

// Validate and check freshness
const validationErrors = validateCountry(canadaCountry);
console.log('Canada validation errors:', validationErrors);
const freshness = checkSourceFreshness(canadaCountry.metadata.lastVerified);
console.log('Canada source freshness:', freshness);

export default canadaCountry;
export { validationErrors as canadaCountryValidationErrors, freshness as canadaCountryFreshness };