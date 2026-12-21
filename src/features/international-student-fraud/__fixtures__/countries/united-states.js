/**
 * United States Country Fixture
 * Sample data for US-specific routing and authorities.
 */
export default {
  code: 'US',
  name: 'United States',
  dialCode: '+1',
  flag: '🇺🇸',
  primaryStudentIssues: [
    'Agent fraud',
    'Tuition refund disputes',
    'Visa rejection issues',
    'Course misrepresentation',
  ],
  federalAuthorities: [
    'U.S. Department of Education',
    'Federal Student Aid Ombudsman',
    'State Attorney General offices',
  ],
  stateExamples: ['California', 'Texas', 'New York', 'Illinois'],
  consumerProtection: 'State Consumer Protection agencies',
  embassyRoute: 'U.S. Embassy/Consulate',
}

// Reference: Federal Student Aid
// Effective: 2024-01-01
// Issuing Authority: U.S. Department of Education
// Canonical URL: https://studentaid.ed.gov/sa

export const usStudentData = {
  act: 'Higher Education Act',
  effectiveDate: '2024-01-01',
  issuingAuthority: 'U.S. Department of Education',
  canonicalUrl: 'https://studentaid.ed.gov/sa',
}