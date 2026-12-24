/**
 * India Country Fixture
 * 
 * Represents India for NRI banking guidance (domestic context for comparison
 * with overseas NRI routing). Includes RBI channels and domestic banking
 * authorities.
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
  rbiChannel: 'https://www.rbi.org.in',
  rbiPrimaryJurisdiction: true,
  localAuthorities: [
    {
      name: 'Reserve Bank of India',
      jurisdiction: 'banking',
      contactUrl: 'https://www.rbi.org.in'
    },
    {
      name: 'Ministry of Finance',
      jurisdiction: 'financial-policy',
      contactUrl: 'https://wwwfinmin.nic.in'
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