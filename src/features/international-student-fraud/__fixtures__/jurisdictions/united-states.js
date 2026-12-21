/**
 * United States Jurisdiction Fixture
 * State and federal jurisdiction data for the US.
 */
export default {
  national: {
    level: 'national',
    type: 'federal',
    name: 'United States Federal',
    bodies: {
      departmentOfEducation: 'U.S. Department of Education',
      studentLoanOmbudsman: 'Federal Student Aid Ombudsman',
    },
  },
  california: {
    level: 'state',
    type: 'state',
    name: 'California',
    consumerProtection: 'California Attorney General',
  },
  texas: {
    level: 'state',
    type: 'state',
    name: 'Texas',
    consumerProtection: 'Texas Attorney General',
  },
  newYork: {
    level: 'state',
    type: 'state',
    name: 'New York',
    consumerProtection: 'New York State Attorney General',
  },
  // Institutional jurisdiction
  institutional: {
    level: 'institutional',
    type: 'university',
    name: 'Educational Institution',
  },
}