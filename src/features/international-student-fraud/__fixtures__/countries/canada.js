/**
 * Canada Country Fixture
 * Sample data for Canada-specific routing and authorities.
 */
export default {
  code: 'CA',
  name: 'Canada',
  dialCode: '+1',
  flag: '🇨🇦',
  primaryStudentIssues: [
    'Agent fraud',
    'Tuition refund disputes',
    'Visa rejection issues',
    'Course misrepresentation',
  ],
  federalAuthorities: [
    'Provincial/Territorial Ministries of Education',
    'Provincial/Territorial Consumer Protection agencies',
    'Universities Canada (U15)',
  ],
  consumerProtection: 'Provincial Consumer Protection agencies',
  embassyRoute: 'Canadian Embassy/Consulate',
}

// Reference: Provincial/Territorial Education Acts
// Effective: Varies by province
// Issuing Authority: Provincial/Territorial Governments
// Canonical URL: Varies by province

export const canadaStudentData = {
  act: 'Provincial Education Act',
  effectiveDate: 'Varies by province',
  issuingAuthority: 'Provincial/Territorial Governments',
  canonicalUrl: 'Varies by province',
}