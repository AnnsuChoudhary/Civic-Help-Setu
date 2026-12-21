/**
 * Tuition Refund Incident Fixture
 * Sample data for tuition refund incident category.
 */
export default {
  id: 'tuition-refund',
  name: 'Tuition Refund Dispute',
  description: 'Dispute over tuition refund for a withdrawn or failed course',
  urgency: 'medium',
  financialLoss: true,
  typicalEvidence: [
    'offer-letter',
    'payment-receipt',
    'refund-clause',
    'university-correspondence',
    'medical-certificate',
  ],
  primaryAuthorities: [
    'institution',
    'student-union',
    'consumer-protection',
  ],
  indianChannels: [
    'Consumer Forum / District Commission',
    'University Grievance Redressal Cell',
    'Ministry of Education',
  ],
  destinationChannels: [
    'Institution financial office',
    'Student advocacy body',
    'State Attorney General',
  ],
  // Minimum evidence required
  minimumEvidence: ['offer-letter', 'payment-receipt', 'refund-clause'],
  // Indian government channels
  indianGovernment: [
    {
      name: 'Consumer Forum',
      url: 'https://www.consumerforum.gov.in',
    },
    {
      name: 'University Grievance Cell',
      url: 'https://www.ugc.ac.in',
    },
    {
      name: 'Ministry of Education',
      url: 'https://www.education.gov.in',
    },
  ],
  // Destination country channels
  destinationCountry: [
    {
      name: 'Institution financial office',
      url: 'https://studentaid.ed.gov/sa', // US example
    },
    {
      name: 'Student advocacy',
      url: 'https://www.oia.uk.com', // UK example
    },
  ],
}