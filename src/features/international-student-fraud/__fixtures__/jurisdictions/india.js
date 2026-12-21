/**
 * India Jurisdiction Fixture
 * State-level and national jurisdiction data for India.
 */
export default {
  national: {
    level: 'national',
    type: 'country',
    name: 'Republic of India',
    bodies: {
      central: 'Ministry of Education, Government of India',
      consumer: 'Ministry of Consumer Affairs, Food and Public Distribution',
      externalAffairs: 'Ministry of External Affairs',
    },
  },
  delhi: {
    level: 'state',
    type: 'state',
    name: 'Delhi',
    consumerProtection: 'Delhi State Consumer Disputes Redressal Commission',
  },
  maharashtra: {
    level: 'state',
    type: 'state',
    name: 'Maharashtra',
    consumerProtection: 'Maharashtra State Consumer Disputes Redressal Commission',
  },
  karnataka: {
    level: 'state',
    type: 'state',
    name: 'Karnataka',
    consumerProtection: 'Karnataka State Consumer Disputes Redressal Commission',
  },
  // Institutional jurisdiction for universities
  institutional: {
    level: 'institutional',
    type: 'university',
    name: 'Educational Institution',
  },
}