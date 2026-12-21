/**
 * India Country Fixture
 * Sample data for India-specific routing and authorities.
 */
export default {
  code: 'IN',
  name: 'India',
  dialCode: '+91',
  flag: '🇮🇳',
  studentGrievanceMinistry: 'Ministry of Education',
  consumerProtection: 'Ministry of Consumer Affairs, Food and Public Distribution',
  embassyRoute: 'Indian Embassy/Mission abroad',
  primaryStudentIssues: [
    'Agent fraud',
    'Tuition refund disputes',
    'Visa rejection issues',
    'Course misrepresentation',
  ],
  consumerForumLevels: [
    'District Commission',
    'State Commission',
    'National Commission',
  ],
  ugcContact: {
    phone: '+91-11-23232560',
    email: 'ugc@ugc.ac.in',
  },
  aiCTEContact: {
    phone: '+91-11-23234069',
    email: 'contact@aicte-india.org',
  },
}

// Reference: Consumer Protection Act, 2019 (India)
// Effective: 2019-07-20
// Issuing Authority: Government of India
// Canonical URL: https://www.consumerforum.gov.in

export const indiaStudentGrievanceData = {
  act: 'Consumer Protection Act, 2019',
  effectiveDate: '2019-07-20',
  issuingAuthority: 'Government of India',
  canonicalUrl: 'https://www.consumerforum.gov.in',
}