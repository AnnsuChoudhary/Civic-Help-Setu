/**
 * Financial Grievance Category Fixture
 * 
 * Category for financial grievances faced by overseas Indians.
 * Includes remittance issues, frozen accounts, insurance claims, etc.
 */

import { createGrievanceCategory, validateGrievanceCategory } from '../../schemas/grievance-category-schema.js';

const financialCategory = createGrievanceCategory({
  id: 'cat_fin_001',
  name: 'Financial Grievance',
  description: 'Financial issues including remittance problems, frozen bank accounts, insurance claims, or tax disputes faced by overseas Indians',
  scope: 'private-provider',
  applicableJurisdictionTypes: ['private-provider', 'mea', 'destination-country'],
  indianMinistry: 'Ministry of Finance / RBI',
  destinationCountry: 'Varies by case',
  evidenceRequirements: [
    'Bank statements',
    'Transaction records',
    'Communication with financial institution',
    'Proof of identity and address'
  ],
  source: 'https://rbi.org.in',
  lastReviewed: '2025-10-01T00:00:00Z',
  reviewerNotes: 'Updated with new RBI remittance guidelines for overseas Indians.',
  versionHistory: [
    {
      version: '1.0.0',
      reviewedAt: '2024-01-15T00:00:00Z',
      reviewedBy: 'nsoc26-team',
      summary: 'Initial category definition'
    }
  ]
});

const validationErrors = validateGrievanceCategory(financialCategory);
console.log('Financial Category validation errors:', validationErrors);

export default financialCategory;
export { validationErrors as financialCategoryValidationErrors };