/**
 * Unknown Country Fixture
 * 
 * Represents an unsupported or unknown country for overseas Indian grievance routing.
 * This handles the "unsupported-country" error state described in the requirements.
 */

import { createCountry, validateCountry } from '../../schemas/country-schema.js';

const unknownCountry = createCountry({
  code: 'XX',
  name: 'Unknown / Unsupported Country',
  primaryLanguage: 'English',
  secondaryLanguages: [],
  indianMissionPresence: {},
  meaChannel: null,
  meaPrimaryJurisdiction: false,
  localAuthorities: [],
  metadata: {
    createdAt: new Date().toISOString(),
    lastVerified: new Date().toISOString(),
    verifiedBy: 'system'
  }
});

const validationErrors = validateCountry(unknownCountry);
console.log('Unknown country validation errors:', validationErrors);

export default unknownCountry;
export { validationErrors as unknownCountryValidationErrors };