/**
 * United States Country Fixture
 * 
 * Represents the United States as a destination country for overseas Indian grievances.
 * US citizens/NRIs/PIOs may need grievance routing for various issues.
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
      'https://www.consulategeneral.org/us',
      'https://indianconsulate-nyc.gov.in'
    ]
  },
  meaChannel: 'https://www.mea.gov.in',
  meaPrimaryJurisdiction: true,
  localAuthorities: [
    {
      name: 'Local Police Departments',
      jurisdiction: 'law-enforcement',
      contactUrl: 'https://www.usa.gov/local-police'
    },
    {
      name: 'Employment Rights Office',
      jurisdiction: 'employment',
      contactUrl: 'https://www.dol.gov/agencies/whd'
    }
  ],
  metadata: {
    createdAt: '2024-01-15T00:00:00Z',
    lastVerified: '2025-12-01T00:00:00Z',
    verifiedBy: 'nsoc26-team'
  }
});

// Validate the country record
const validationErrors = validateCountry(usCountry);
if (validationErrors.length > 0) {
  console.error('US Country validation errors:', validationErrors);
}

export default usCountry;
export { validationErrors as usCountryValidationErrors };