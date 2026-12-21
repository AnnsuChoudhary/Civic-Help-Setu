/**
 * India Country Fixture
 * 
 * Represents India for domestic grievance routing (for comparison with overseas routing).
 * This is included for reference on how Indian government channels differ from overseas.
 */

import { createCountry, validateCountry } from '../../schemas/country-schema.js';

const indiaCountry = createCountry({
  code: 'IN',
  name: 'India',
  primaryLanguage: 'Hindi',
  secondaryLanguages: ['English', 'Bengali', 'Telugu', 'Tamil', 'Marathi'],
  indianMissionPresence: {
    embassy: 'https://www.mea.gov.in',
    consulate: []
  },
  meaChannel: 'https://www.mea.gov.in',
  meaPrimaryJurisdiction: true,
  localAuthorities: [
    {
      name: 'District Administration',
      jurisdiction: 'administrative',
      contactUrl: 'https://www.india.gov'
    },
    {
      name: 'State Government Portals',
      jurisdiction: 'state-level',
      contactUrl: 'https://www.state.gov.in'
    }
  ],
  metadata: {
    createdAt: '2024-01-15T00:00:00Z',
    lastVerified: '2025-12-20T00:00:00Z',
    verifiedBy: 'nsoc26-team'
  }
});

const validationErrors = validateCountry(indiaCountry);
console.log('India validation errors:', validationErrors);

export default indiaCountry;
export { validationErrors as indiaCountryValidationErrors };