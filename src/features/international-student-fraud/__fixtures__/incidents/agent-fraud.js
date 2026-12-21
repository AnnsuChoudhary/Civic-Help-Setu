/**
 * Agent Fraud Incident Fixture
 * Sample data for agent fraud incident category.
 */
export default {
  id: 'agent-fraud',
  name: 'Education Agent Fraud',
  description: 'Suspected fraud or misrepresentation by an overseas education agent',
  urgency: 'high',
  financialLoss: true,
  typicalEvidence: [
    'advertisement',
    'agent-credentials',
    'offer-letter',
    'payment-receipt',
    'agent-communication',
  ],
  primaryAuthorities: [
    'destination-country education regulator',
    'indian-consumer-forum',
    'embassy',
  ],
  indianChannels: [
    'Ministry of Education, Government of India',
    'State Consumer Protection Courts',
    'University Grants Commission (UGC)',
  ],
  destinationChannels: [
    'Education regulator (e.g., OFS in UK, TESS in Australia)',
    'Consumer protection agency',
    'State Attorney General',
  ],
  // Minimum evidence required
  minimumEvidence: ['advertisement', 'agent-credentials', 'payment-receipt'],
  // Indian government channels
  indianGovernment: [
    {
      name: 'Ministry of Education',
      url: 'https://www.education.gov.in',
    },
    {
      name: 'Ministry of Consumer Affairs',
      url: 'https://www.consumerforum.gov.in',
    },
    {
      name: 'University Grants Commission',
      url: 'https://www.ugc.ac.in',
    },
  ],
  // Destination country channels
  destinationCountry: [
    {
      name: 'Education regulator',
      url: 'https://www.officeforstudents.org.uk', // UK example
    },
    {
      name: 'Consumer protection',
      url: 'https://www.accc.gov.au', // Australia example
    },
  ],
}