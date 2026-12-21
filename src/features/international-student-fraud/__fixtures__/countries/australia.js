/**
 * Australia Country Fixture
 * Sample data for Australia-specific routing and authorities.
 */
export default {
  code: 'AU',
  name: 'Australia',
  dialCode: '+61',
  flag: '🇦🇺',
  primaryStudentIssues: [
    'Agent fraud',
    'Tuition refund disputes',
    'Visa rejection issues',
    'Course misrepresentation',
  ],
  federalAuthorities: [
    'Tertiary Education Quality and Standards Agency (TESS)',
    'Australian Competition and Consumer Commission (ACCC)',
    'Department of Education - International Education',
  ],
  consumerProtection: 'Australian Competition and Consumer Commission',
  embassyRoute: 'Australian Embassy/Consulate',
}

// Reference: Tertiary Education Quality and Standards Agency
// Effective: 2024-01-01
// Issuing Authority: Australian Government
// Canonical URL: https://www.tess.gov.au

export const australiaStudentData = {
  act: 'TESS Quality Framework',
  effectiveDate: '2024-01-01',
  issuingAuthority: 'Australian Government',
  canonicalUrl: 'https://www.tess.gov.au',
}