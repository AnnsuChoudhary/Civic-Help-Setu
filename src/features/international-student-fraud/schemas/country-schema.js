/**
 * Country Schema
 * Defines countries relevant to international student fraud/grievance cases.
 * Each country has official data for routing and source citation.
 *
 * @primarySource: Official government/gazette data
 * @lastVerified: Date of last source verification
 */
export const countries = {
  india: {
    code: 'IN',
    name: 'India',
    dialCode: '+91',
    flag: '🇮🇳',
    // Indian government channels for student grievances
    studentGrievanceMinistry: 'Ministry of Education',
    consumerProtection: 'Ministry of Consumer Affairs, Food and Public Distribution',
    embassyRoute: 'Indian Embassy/Mission abroad',
  },
  unitedStates: {
    code: 'US',
    name: 'United States',
    dialCode: '+1',
    flag: '🇺🇸',
    // US education and consumer protection authorities
    departmentOfEducation: 'U.S. Department of Education',
    studentLoanOmbudsman: 'Federal Student Aid Ombudsman',
    stateAttorneyGeneral: 'State Attorney General offices',
  },
  unitedKingdom: {
    code: 'UK',
    name: 'United Kingdom',
    dialCode: '+44',
    flag: '🇬🇧',
    // UK education and consumer authorities
    officeForStudents: 'Office of the Independent Adjudicator (OIA)',
    consumerRights: 'Citizens Advice',
    higherEducationPersonal: 'Office for Students (OfS)',
  },
  australia: {
    code: 'AU',
    name: 'Australia',
    dialCode: '+61',
    flag: '🇦🇺',
    // Australian education and consumer authorities
    tess: 'Tertiary Education Quality and Standards Agency',
    consumerAffairs: 'Australian Competition and Consumer Commission (ACCC)',
    internationalEducation: 'Department of Education - International Education',
  },
  canada: {
    code: 'CA',
    name: 'Canada',
    dialCode: '+1',
    flag: '🇨🇦',
    // Canadian education and consumer authorities
    provincialTerritorial: 'Provincial/Territorial Ministries of Education',
    consumerProtection: 'Provincial/Territorial Consumer Protection agencies',
    uhs: 'Universities Canada (U15)',
  },
  dubai: {
    code: 'AE',
    name: 'United Arab Emirates',
    dialCode: '+971',
    flag: '🇦🇪',
    // UAE education authorities
    kHDA: 'Knowledge and Human Development Authority (Dubai)',
    moe: 'Ministry of Education (UAE)',
  },
  unknown: {
    code: 'UN',
    name: 'Unknown / Unsupported Country',
    dialCode: 'N/A',
    flag: '🌐',
    note: 'Country not in supported list; routing provides general guidance only.',
  },
}

export default {
  countries,
  // Get country by code
  getByCode: (code) => Object.values(countries).find(c => c.code === code) || countries.unknown,
  // Get all supported countries
  getAll: () => Object.values(countries),
  // Check if country is supported
  isSupported: (code) => code in countries && code !== 'UN',
}