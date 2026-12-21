/**
 * Country fixtures for International Student Agent Fraud feature.
 * Defines supported countries with their authorities and routing metadata.
 * 
 * @see https://en.wikipedia.org/wiki/List_of_sovereign_states
 * @see https://www.un.org/development/desa/iof/sites/www.un.org/development/desa/iof/files/files/fact-sheets/population-list-2024.pdf
 */

// Base country definitions shared across fixtures
import { COUNTRIES, getCountry, createSource, createEvidence, createJurisdiction, INCIDENT_CATEGORIES, WORKFLOW_STATES } from '../schemas/incident-schema.js';

// Extend base countries with additional metadata
export const SUPPORTED_COUNTRIES = {
  ...COUNTRIES,
  // Add more countries commonly involved in international student mobility
  US: {
    ...COUNTRIES.INDIA.destinationAuthorities.US,
    code: 'US',
    name: 'United States',
    nativeName: 'United States of America',
    region: 'North America',
    currency: 'USD',
    tin: 'SSN',
    phoneCode: '+1',
    // US-specific authorities
    governmentChannels: {
      education: {
        name: 'Federal Student Aid',
        url: 'https://studentaid.ed.gov/',
        authority: 'U.S. Department of Education',
        type: 'federal',
      },
      consumer: {
        name: 'Consumer Financial Protection Bureau',
        url: 'https://consumerfinance.gov/',
        authority: 'CFPB',
        type: 'federal',
      },
    },
    destinationAuthorities: {
      ...COUNTRIES.INDIA.destinationAuthorities.US,
    },
  },
  UK: {
    ...COUNTRIES.INDIA.destinationAuthorities.UK,
    code: 'UK',
    name: 'United Kingdom',
    nativeName: 'United Kingdom',
    region: 'Europe',
    currency: 'GBP',
    tin: 'UTR',
    phoneCode: '+44',
    governmentChannels: {
      education: {
        name: 'UK Council for International Student Affairs (UKCISA)',
        url: 'https://www.ukcisa.org/',
        authority: 'UKCISA',
        type: 'national',
      },
      consumer: {
        name: 'Citizens Advice',
        url: 'https://www.citizensadvice.org.uk/',
        authority: 'Citizens Advice',
        type: 'national',
      },
    },
    destinationAuthorities: {
      ...COUNTRIES.INDIA.destinationAuthorities.UK,
    },
  },
  Australia: {
    ...COUNTRIES.INDIA.destinationAuthorities.Australia,
    code: 'AU',
    name: 'Australia',
    nativeName: 'Australia',
    region: 'Oceania',
    currency: 'AUD',
    tin: 'ABN',
    phoneCode: '+61',
    governmentChannels: {
      education: {
        name: 'International Student Ombudsman',
        url: 'https://www.ombudsman.org.au/',
        authority: 'Australian Government',
        type: 'national',
      },
      consumer: {
        name: 'Australian Competition and Consumer Commission',
        url: 'https://www.accc.gov.au/',
        authority: 'ACCC',
        type: 'national',
      },
    },
    destinationAuthorities: {
      ...COUNTRIES.INDIA.destinationAuthorities.Australia,
    },
  },
  Canada: {
    ...COUNTRIES.INDIA.destinationAuthorities.Canada,
    code: 'CA',
    name: 'Canada',
    nativeName: 'Canada',
    region: 'North America',
    currency: 'CAD',
    tin: 'SIN',
    phoneCode: '+1',
    governmentChannels: {
      education: {
        name: 'International Education Strategy',
        url: 'https://www.canada.ca/en/immigration-refugees-citizenship/services/study-canada.html',
        authority: 'Immigration, Refugees and Citizenship Canada',
        type: 'federal',
      },
      consumer: {
        name: 'Consumer Measures Canada',
        url: 'https://www.consumer measures.gc.ca/',
        authority: 'Consumer Measures Canada',
        type: 'federal',
      },
    },
    destinationAuthorities: {
      ...COUNTRIES.INDIA.destinationAuthorities.Canada,
    },
  },
  Germany: {
    code: 'DE',
    name: 'Germany',
    nativeName: 'Deutschland',
    region: 'Europe',
    currency: 'EUR',
    tin: 'UID',
    phoneCode: '+49',
    governmentChannels: {
      education: {
        name: 'Standpunkt - Database for Recognition of Foreign Education',
        url: 'https://anabin.kmk.org/',
        authority: 'KMK (Kultusministerkonferenz)',
        type: 'national',
      },
      consumer: {
        name: 'Verbraucherzentrale',
        url: 'https://www.verbraucherzentrale.de/',
        authority: 'Consumer Advice Centers',
        type: 'national',
      },
    },
    destinationAuthorities: {},
  },
  UAE: {
    code: 'AE',
    name: 'United Arab Emirates',
    nativeName: 'UAE',
    region: 'Asia',
    currency: 'AED',
    tin: 'Tax ID',
    phoneCode: '+971',
    governmentChannels: {
      education: {
        name: 'Commission for Academic Accreditation',
        url: 'https://www.caa-ae.org/',
        authority: 'UAE Ministry of Education',
        type: 'national',
      },
      consumer: {
        name: 'Emirates Consumer Protection',
        url: 'https://www.consumeraffairs.ae/',
        authority: 'UAE Ministry of Economy',
        type: 'national',
      },
    },
    destinationAuthorities: {},
  },
};

// Helper to get country by code from supported countries
export function getSupportedCountry(code) {
  return SUPPORTED_COUNTRIES[code];
}

// Helper to get all supported country codes
export function getSupportedCountryCodes() {
  return Object.keys(SUPPORTED_COUNTRIES);
}

// Cross-border scenario fixtures
export const CROSS_BORDER_SCENARIOS = [
  {
    id: 'cross-border-1',
    name: 'Indian student in UK - Agent fraud case',
    originCountry: 'IN',
    destinationCountry: 'UK',
    incidentCategory: INCIDENT_CATEGORIES.AGENT_FRAUD,
    description: 'Indian student paid Rs. 15 lakhs to overseas education agent for UK university admission. Agent provided fake offer letter. Student discovered fraud after arriving in UK.',
    evidenceExamples: [
      'Fake offer letter from UK university',
      'Payment receipts showing Rs. 15 lakhs transferred to agent',
      'Email correspondence with agent',
      'University rejection letter',
    ],
    routingPriority: ['UK authority', 'Indian consumer affairs', 'Payment provider'],
    expectedRoutes: 3,
  },
  {
    id: 'cross-border-2',
    name: 'Indian student in Australia - Tuition dispute',
    originCountry: 'IN',
    destinationCountry: 'AU',
    incidentCategory: INCIDENT_CATEGORIES.TUITION_DISPUTE,
    description: 'Indian student paid tuition fees for Masters program in Sydney. University refused full refund after visa rejection. Student disputes refund policy.',
    evidenceExamples: [
      'Offer letter from Australian university',
      'Payment receipt showing full tuition payment',
      'Visa rejection letter',
      'University refund policy document',
      'Correspondence with university finance department',
    ],
    routingPriority: ['University international office', 'ACCC Australia', 'Bank dispute'],
    expectedRoutes: 3,
  },
  {
    id: 'cross-border-3',
    name: 'Indian student in US - Visa fraud',
    originCountry: 'IN',
    destinationCountry: 'US',
    incidentCategory: INCIDENT_CATEGORIES.VISA_FRAUD,
    description: 'Student paid $5,000 to agent for F-1 visa processing. Agent submitted fraudulent SEVIS form. Student faces visa denial.',
    evidenceExamples: [
      'SEVIS fee receipt',
      'Agent contract/agreement',
      'Visa appointment confirmation',
      'Email communication about visa status',
    ],
    routingPriority: ['US Department of State', 'Indian embassy/consulate', 'Payment provider'],
    expectedRoutes: 3,
  },
  {
    id: 'cross-border-4',
    name: 'Cross-border fee dispute - Multiple currencies',
    originCountry: 'IN',
    destinationCountry: null,
    incidentCategory: INCIDENT_CATEGORIES.CROSS_BORDER_FEE,
    description: 'Indian student paid education fees in USD via international wire transfer. Bank applied hidden currency conversion fees. Dispute amount: $12,000 equivalent.',
    evidenceExamples: [
      'International bank transfer receipt',
      'Currency conversion statement',
      'Original fee quote in USD',
      'Bank statement showing deducted amount',
      'Agent payment confirmation',
    ],
    routingPriority: ['Bank dispute resolution', 'Reserve Bank of India', 'Payment provider'],
    expectedRoutes: 3,
  },
];

// Jurisdiction examples for Indian states (relevant for local grievance filing)
export const INDIAN_JURISDICTIONS = [
  createJurisdiction('national', 'Central Government', 'GOI'),
  createJurisdiction('state', 'Maharashtra', 'MH'),
  createJurisdiction('state', 'Delhi', 'DL'),
  createJurisdiction('state', 'Karnataka', 'KA'),
  createJurisdiction('state', 'Tamil Nadu', 'TN'),
  createJurisdiction('state', 'Gujarat', 'GJ'),
  createJurisdiction('state', 'Kerala', 'KL'),
  createJurisdiction('state', 'West Bengal', 'WB'),
  createJurisdiction('district', 'South Delhi', 'SD'),
  createJurisdiction('district', 'Mumbai City', 'MC'),
  createJurisdiction('local', 'Resident Welfare Association', 'RWA'),
];

// Workflow state examples
export const WORKFLOW_EXAMPLES = {
  initial: createWorkflowState(WORKFLOW_STATES.INITIAL),
  classified: createWorkflowState(WORKFLOW_STATES.CLASSIFIED),
  evidenceCollected: createWorkflowState(WORKFLOW_STATES.EVIDENCE_COLLECTED),
  routed: createWorkflowState(WORKFLOW_STATES.ROUTED),
  inReview: createWorkflowState(WORKFLOW_STATES.IN_REVIEW),
  resolved: createWorkflowState(WORKFLOW_STATES.RESOLVED),
  closed: createWorkflowState(WORKFLOW_STATES.CLOSED),
};

// Sample evidence entries for different scenarios
export const SAMPLE_EVIDENCES = {
  agentFraud: [
    createEvidence(
      'ev-001',
      'document',
      'Fake Offer Letter',
      'Offer letter from University of London with forged signature and seal',
      'https://example.com/fake-offer-letter.pdf',
      new Date('2024-01-15'),
      false
    ),
    createEvidence(
      'ev-002',
      'receipt',
      'Agent Payment Receipt',
      'UPI transaction receipt of Rs. 15,00,000 to education agent',
      'https://example.com/payment-receipt.pdf',
      new Date('2024-01-10'),
      false
    ),
    createEvidence(
      'ev-003',
      'correspondence',
      'Email Chain with Agent',
      'Email correspondence showing agent promising guaranteed admission',
      'https://example.com/agent-emails.pdf',
      new Date('2024-01-20'),
      false
    ),
  ],
  tuitionDispute: [
    createEvidence(
      'ev-004',
      'document',
      'University Refund Policy',
      'Official refund policy document from university',
      'https://university.edu/refund-policy.pdf',
      new Date('2024-02-01'),
      true
    ),
    createEvidence(
      'ev-005',
      'receipt',
      'Tuition Fee Receipt',
      'Full tuition payment receipt for Fall 2024 semester',
      'https://university.edu/receipt.pdf',
      new Date('2024-06-15'),
      true
    ),
    createEvidence(
      'ev-006',
      'correspondence',
      'University Finance Email',
      'Email from university finance department denying refund request',
      'https://university.edu/finance-email.pdf',
      new Date('2024-03-10'),
      true
    ),
  ],
  visaFraud: [
    createEvidence(
      'ev-007',
      'document',
      'SEVIS Form Receipt',
      'SEVIS fee payment receipt (I-901)',
      'https://studentaid.ed.gov/sevis/receipt.pdf',
      new Date('2024-01-25'),
      true
    ),
    createEvidence(
      'ev-008',
      'screenshot',
      'Agent Website Screenshot',
      'Screenshot of agent website claiming "100% visa success rate"',
      'https://example.com/agent-website.png',
      new Date('2024-02-01'),
      false
    ),
  ],
};