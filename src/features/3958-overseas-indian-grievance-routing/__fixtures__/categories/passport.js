/**
 * Passport Grievance Category Fixture
 * 
 * Category for passport-related grievances faced by overseas Indians.
 * Typically handled by Indian missions or MEA channels.
 */

import { createGrievanceCategory, validateGrievanceCategory } from '../../schemas/grievance-category-schema.js';

const passportCategory = createGrievanceCategory({
  id: 'cat_pp_001',
  name: 'Passport Grievance',
  description: 'Issues related to passport renewal, loss, damage, or delay faced by overseas Indians',
  scope: 'consular',
  applicableJurisdictionTypes: ['consular', 'mea', 'indian-government'],
  indianMinistry: 'Ministry of External Affairs / Passport Seva',
  destinationCountry: 'Any country with Indian mission',
  evidenceRequirements: [
    'Passport copy (if available)',
    'FIR copy (if lost/stolen)',
    'Application receipt',
    'Identity proof'
  ],
  source: 'https://passportindia.gov.in',
  lastReviewed: '2025-11-15T00:00:00Z',
  reviewerNotes: 'Updated with new Tatkaal appointment guidelines.',
  versionHistory: [
    {
      version: '1.0.0',
      reviewedAt: '2024-01-15T00:00:00Z',
      reviewedBy: 'nsoc26-team',
      summary: 'Initial category definition'
    }
  ]
});

const validationErrors = validateGrievanceCategory(passportCategory);
console.log('Passport Category validation errors:', validationErrors);

export default passportCategory;
export { validationErrors as passportCategoryValidationErrors };