/**
 * Cross-Border Scenario Fixtures
 * Sample cross-border scenarios for testing routing and classification.
 */
export const crossBorderScenarios = [
  {
    id: 'india-us-001',
    name: 'India → United States',
    originCountry: 'IN',
    destinationCountry: 'US',
    incidentCategory: 'agent-fraud',
    description: 'Indian student paid an education agent in India for admission to a US university; agent misrepresented the program and course details. Student suspects fraud and seeks tuition refund.',
    expectedRouting: [
      {
        authority: 'Indian Ministry of Consumer Affairs',
        jurisdiction: 'India',
        type: 'primary',
      },
      {
        authority: 'U.S. Department of Education',
        jurisdiction: 'United States',
        type: 'secondary',
      },
      {
        authority: 'Indian Embassy Washington DC',
        jurisdiction: 'India/US',
        type: 'consular',
      },
    ],
    typicalEvidence: [
      'advertisement',
      'agent-credentials',
      'offer-letter',
      'payment-receipt',
      'agent-communication',
    ],
    urgency: 'high',
  },
  {
    id: 'india-uk-002',
    name: 'India → United Kingdom',
    originCountry: 'IN',
    destinationCountry: 'UK',
    incidentCategory: 'tuition-refund',
    description: 'Indian student paid tuition to a UK university through an agent; course was discontinued mid-semester. Student disputes refund refusal based on contract terms.',
    expectedRouting: [
      {
        authority: 'Indian Ministry of Education',
        jurisdiction: 'India',
        type: 'primary',
      },
      {
        authority: 'UK Office for Students',
        jurisdiction: 'United Kingdom',
        type: 'secondary',
      },
      {
        authority: 'Indian Embassy London',
        jurisdiction: 'India/UK',
        type: 'consular',
      },
    ],
    typicalEvidence: [
      'offer-letter',
      'payment-receipt',
      'refund-clause',
      'university-correspondence',
    ],
    urgency: 'medium',
  },
  {
    id: 'india-australia-003',
    name: 'India → Australia',
    originCountry: 'IN',
    destinationCountry: 'AU',
    incidentCategory: 'visa-rejection',
    description: 'Indian student paid agent fees and tuition; visa was rejected. Student seeks recovery of funds based on agent assurance of visa success.',
    expectedRouting: [
      {
        authority: 'Indian Ministry of External Affairs',
        jurisdiction: 'India',
        type: 'primary',
      },
      {
        authority: 'Australian TESS',
        jurisdiction: 'Australia',
        type: 'secondary',
      },
      {
        authority: 'Indian Embassy Canberra',
        jurisdiction: 'India/Australia',
        type: 'consular',
      },
    ],
    typicalEvidence: [
      'visa-rejection-letter',
      'payment-receipt',
      'agent-communication',
    ],
    urgency: 'high',
  },
  {
    id: 'india-dubai-004',
    name: 'India → UAE (Dubai)',
    originCountry: 'IN',
    destinationCountry: 'AE',
    incidentCategory: 'misrepresentation',
    description: 'Indian student enrolled in a UAE university through an agent; course content and fees differed from promises. Student seeks correction and refund.',
    expectedRouting: [
      {
        authority: 'UAE Knowledge and Human Development Authority',
        jurisdiction: 'UAE',
        type: 'primary',
      },
      {
        authority: 'Indian Ministry of Education',
        jurisdiction: 'India',
        type: 'secondary',
      },
      {
        authority: 'Indian Embassy Abu Dhabi',
        jurisdiction: 'India/AE',
        type: 'consular',
      },
    ],
    typicalEvidence: [
      'advertisement',
      'offer-letter',
      'payment-receipt',
      'agent-communication',
    ],
    urgency: 'medium',
  },
  {
    id: 'us-uk-005',
    name: 'United States → United Kingdom',
    originCountry: 'US',
    destinationCountry: 'UK',
    incidentCategory: 'agent-fraud',
    description: 'US-based education agent misrepresented a UK program to an Indian student; cross-border coordination needed.',
    expectedRouting: [
      {
        authority: 'UK Office of the Independent Adjudicator',
        jurisdiction: 'United Kingdom',
        type: 'primary',
      },
      {
        authority: 'U.S. Federal Student Aid Ombudsman',
        jurisdiction: 'United States',
        type: 'secondary',
      },
    ],
    typicalEvidence: [
      'advertisement',
      'agent-credentials',
      'payment-receipt',
      'agent-communication',
    ],
    urgency: 'high',
  },
]

export default { crossBorderScenarios }