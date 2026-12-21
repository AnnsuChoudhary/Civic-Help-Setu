/**
 * Consumer Grievance Category Fixture
 * 
 * Category for consumer grievances faced by overseas Indians.
 * Includes defective products, service deficiencies, e-commerce issues, etc.
 */

import { createGrievanceCategory, validateGrievanceCategory } from '../../schemas/grievance-category-schema.js';

const consumerCategory = createGrievanceCategory({
  id: 'cat_cons_001',
  name: 'Consumer Grievance',
  description: 'Consumer rights issues, defective products, service deficiencies, or e-commerce problems faced by overseas Indians',
  scope: 'private-provider',
  applicableJurisdictionTypes: ['private-provider', 'destination-country'],
  indianMinistry: 'Ministry of Consumer Affairs',
  destinationCountry: 'Country of purchase',
  evidenceRequirements: [
    'Purchase receipt or order confirmation',
    'Product photographs',
    'Communication with seller',
    'Warranty documents (if applicable)',
    'Return/refund policy'
  ],
  source: 'https://www.consumer affairs.gov.in',
  lastReviewed: '2025-11-20T00:00:00Z',
  reviewerNotes: 'Updated with new e-commerce cross-border dispute guidelines.',
  versionHistory: [
    {
      version: '1.0.0',
      reviewedAt: '2024-01-15T00:00:00Z',
      reviewedBy: 'nsoc26-team',
      summary: 'Initial category definition'
    }
  ]
});

const validationErrors = validateGrievanceCategory(consumerCategory);
console.log('Consumer Category validation errors:', validationErrors);

export default consumerCategory;
export { validationErrors as consumerCategoryValidationErrors };