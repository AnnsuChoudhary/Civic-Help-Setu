/**
 * Employment Grievance Category Fixture
 * 
 * Category for employment/grievance related issues faced by overseas Indians.
 * Falls under destination-country authorities or Indian mission channels.
 */

import { createGrievanceCategory, validateGrievanceCategory } from '../../schemas/grievance-category-schema.js';

const employmentCategory = createGrievanceCategory({
  id: 'cat_emp_001',
  name: 'Employment Grievance',
  description: 'Workplace rights, unpaid wages, wrongful termination, or employment condition issues faced by overseas Indians',
  scope: 'destination-country',
  applicableJurisdictionTypes: ['destination-country', 'consular', 'mea'],
  indianMinistry: 'Ministry of External Affairs',
  destinationCountry: 'Destination country',
  evidenceRequirements: [
    'Employment contract',
    'Payment records',
    'Communication with employer',
    'Company policy documents'
  ],
  source: 'https://www.mea.gov.in',
  lastReviewed: '2025-12-01T00:00:00Z',
  reviewerNotes: 'Updated to include new UAE labour rights protections.',
  versionHistory: [
    {
      version: '1.0.0',
      reviewedAt: '2024-01-15T00:00:00Z',
      reviewedBy: 'nsoc26-team',
      summary: 'Initial category definition'
    },
    {
      version: '1.1.0',
      reviewedAt: '2025-06-01T00:00:00Z',
      reviewedBy: 'nsoc26-team',
      summary: 'Added UAE-specific labour protections'
    }
  ]
});

const validationErrors = validateGrievanceCategory(employmentCategory);
console.log('Employment Category validation errors:', validationErrors);

export default employmentCategory;
export { validationErrors as employmentCategoryValidationErrors };