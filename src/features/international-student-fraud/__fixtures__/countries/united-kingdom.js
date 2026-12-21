/**
 * United Kingdom Country Fixture
 * Sample data for UK-specific routing and authorities.
 */
export default {
  code: 'UK',
  name: 'United Kingdom',
  dialCode: '+44',
  flag: '🇬🇧',
  primaryStudentIssues: [
    'Agent fraud',
    'Tuition refund disputes',
    'Visa rejection issues',
    'Course misrepresentation',
  ],
  federalAuthorities: [
    'Office for Students (OfS)',
    'Office of the Independent Adjudicator (OIA)',
    'Citizens Advice',
  ],
  consumerProtection: 'Citizens Advice',
  embassyRoute: 'British Embassy/Consulate',
}

// Reference: Office for Students
// Effective: 2024-01-01
// Issuing Authority: UK Government
// Canonical URL: https://www.officeforstudents.org.uk

export const ukStudentData = {
  act: 'Office for Students framework',
  effectiveDate: '2024-01-01',
  issuingAuthority: 'UK Government',
  canonicalUrl: 'https://www.officeforstudents.org.uk',
}