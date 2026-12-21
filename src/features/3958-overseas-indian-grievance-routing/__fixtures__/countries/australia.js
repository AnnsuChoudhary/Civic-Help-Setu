/**
 * Australia Country Fixture
 * 
 * Represents Australia as a destination country for overseas Indian grievances.
 * Australian missions and local authorities for Indian community grievance handling.
 */

import { createCountry, validateCountry, checkSourceFreshness } from '../../schemas/country-schema.js';

const australiaCountry = createCountry({
  code: 'AU',
  name: 'Australia',
  primaryLanguage: 'English',
  secondaryLanguages: ['Mandarin', 'Arabic', 'Vietnamese'],
  indianMissionPresence: {
    embassy: 'https://wwwindia-au.gov.in',
    consulate: [
      'https://indianconsulate-sydney.gov.in',
      'https://indianconsulate-melbourne.gov.in'
    ]
  },
  meaChannel: 'https://www.mea.gov.in',
  meaPrimaryJurisdiction: true,
  localAuthorities: [
    {
      name: 'State/Territory Government',
      jurisdiction: 'government-services',
      contactUrl: 'https://www.australia.gov.au'
    },
    {
      name: 'Fair Work Ombudsman',
      jurisdiction: 'employment',
      contactUrl: 'https://www.fairwork.gov.au'
    }
  ],
  metadata: {
    createdAt: '2024-01-15T00:00:00Z',
    lastVerified: '2025-12-15T00:00:00Z',
    verifiedBy: 'nsoc26-team'
  }
});

const validationErrors = validateCountry(australiaCountry);
console.log('Australia validation errors:', validationErrors);
const freshness = checkSourceFreshness(australiaCountry.metadata.lastVerified);
console.log('Australia source freshness:', freshness);

export default australiaCountry;
export { validationErrors as australiaCountryValidationErrors, freshness as australiaCountryFreshness };