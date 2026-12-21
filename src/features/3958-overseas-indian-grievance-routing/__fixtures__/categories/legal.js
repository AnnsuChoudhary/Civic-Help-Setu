/**
 * Legal Grievance Category Fixture
 * 
 * Category for legal grievances faced by overseas Indians.
 * Includes court cases, legal disputes, property issues, etc.
 */

import { createGrievanceCategory, validateGrievanceCategory } from '../../schemas/grievance-category-schema.js';

const legalCategory = createGrievanceCategory({
  id: 'cat_leg_001',
  name: 'Legal Grievance',
  description: 'Legal disputes, court cases, property issues, or civil matters faced by overseas Indians',
  scope: 'mixed',
  applicableJurisdictionTypes: ['indian-government', 'destination-country', 'consular', 'mea'],
  indianMinistry: 'Ministry of Law and Justice',
  destinationCountry: 'Varies by jurisdiction',
  evidenceRequirements: [
    'Legal documents/papers',
    'Court summons or orders',
    'Property documents',
    'Power of attorney (if applicable)',
    'Identity proof'
  ],
  source: 'https://www.lawmin.gov.in',
  lastReviewed: '2025-11-01T00:00:00Z',
  reviewerNotes: 'Updated with new NRI property dispute resolution guidelines.',
  versionHistory: [
    {
      version: '1.0.0',
      reviewedAt: '2024-01-15T00:00:00Z',
      reviewedBy: 'nsoc26-team',
      summary: 'Initial category definition'
    }
  ]
});

const validationErrors = validateGrievanceCategory(legalCategory);
console.log('Legal Category validation errors:', validationErrors);

export default legalCategory;
export { validationErrors as legalCategoryValidationErrors };