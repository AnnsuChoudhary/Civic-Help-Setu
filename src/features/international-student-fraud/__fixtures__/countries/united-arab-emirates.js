/**
 * United Arab Emirates Country Fixture
 * Sample data for UAE-specific routing and authorities.
 */
export default {
  code: 'AE',
  name: 'United Arab Emirates',
  dialCode: '+971',
  flag: '🇦🇪',
  primaryStudentIssues: [
    'Agent fraud',
    'Tuition refund disputes',
    'Visa rejection issues',
    'Course misrepresentation',
  ],
  federalAuthorities: [
    'Knowledge and Human Development Authority (KHDA)',
    'Ministry of Education (UAE)',
  ],
  consumerProtection: 'UAE Consumer Protection',
  embassyRoute: 'UAE Embassy/Consulate',
}

// Reference: KHDA Education Regulations
// Effective: 2024-01-01
// Issuing Authority: Government of Dubai
// Canonical URL: https://www.khda.gov.ae

export const uaeStudentData = {
  act: 'KHDA Education Regulations',
  effectiveDate: '2024-01-01',
  issuingAuthority: 'Government of Dubai',
  canonicalUrl: 'https://www.khda.gov.ae',
}