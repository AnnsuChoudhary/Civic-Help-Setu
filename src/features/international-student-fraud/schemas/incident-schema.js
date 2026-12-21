/**
 * International Student Agent Fraud and Tuition Refund Evidence Builder
 * Incident & Grievance Schema v1.0.0
 * 
 * Captures advertisements, agent credentials, offer letters, payment receipts,
 * university correspondence, refund clauses, and complaint chronology.
 * Routes separately to institution, destination regulator, payment provider, and
 * Indian consumer/consular resources where appropriate.
 * 
 * All external input must be validated against this schema at trust boundaries.
 * AI-generated content carries provenance metadata and is validated through
 * deterministic gates before schema validation.
 */

/**
 * Country definitions with official metadata.
 * Country codes are used as keys for lookup.
 */
export const COUNTRIES = {
  IN: {
    code: 'IN',
    name: 'India',
    nativeName: 'India',
    region: 'Asia',
    currency: 'INR',
    tin: 'GSTIN',
    phoneCode: '+91',
    // Indian government channels
    governmentChannels: {
      cyberCrime: {
        name: 'National Cyber Crime Reporting Portal',
        url: 'https://cybercrime.gov.in',
        helpline: '1930',
        authority: 'Ministry of Home Affairs (MHA)',
        type: 'national',
      },
      chakshu: {
        name: 'Chakshu Portal (DoT)',
        url: 'https://sancharsaathi.gov.in/sfc',
        authority: 'Department of Telecommunications',
        type: 'national',
      },
      consumerAffairs: {
        name: 'Consumer Affairs',
        url: 'https://consumeraffairs.nic.in',
        authority: 'Ministry of Consumer Affairs, Food and Public Distribution',
        type: 'national',
      },
      mhrd: {
        name: 'Ministry of Education',
        url: 'https://education.gov.in',
        authority: 'Ministry of Education',
        type: 'national',
      },
      udyog: {
        name: 'Directorate General of Civil Aviation (DGCA)',
        url: 'https://dgca.gov.in',
        authority: 'Ministry of Civil Aviation',
        type: 'national',
      },
    },
    // Destination country authorities (common study destinations)
    destinationAuthorities: {
      US: {
        name: 'U.S. Department of Education',
        url: 'https://studentaid.ed.gov',
        authority: 'U.S. Department of Education',
      },
      UK: {
        name: 'Office for Students (OfS)',
        url: 'https://officeforstudents.org.uk',
        authority: 'Office for Students',
      },
      Australia: {
        name: 'Tertiary Education Quality and Standards Agency (TEQSA)',
        url: 'https://tesqa.gov.au',
        authority: 'Tertiary Education Quality and Standards Agency',
      },
      Canada: {
        name: 'Immigration, Refugees and Citizenship Canada (IRCC)',
        url: 'https://canada.ca/en/immigration-refugees-citizenship.html',
        authority: 'Immigration, Refugees and Citizenship Canada',
      },
    },
  },
  US: {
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
    // Destination country authorities
    destinationAuthorities: {},
  },
  UK: {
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
    destinationAuthorities: {},
  },
  AU: {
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
    destinationAuthorities: {},
  },
  CA: {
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
    destinationAuthorities: {},
  },
  DE: {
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
  AE: {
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

/**
 * Get country by code.
 * @param {string} code - Country code (e.g., 'IN', 'US', 'UK')
 * @returns {Object|undefined} Country definition or undefined
 */
export function getCountry(code) {
  return COUNTRIES[code];
}

/**
 * Get all supported country codes.
 * @returns {string[]} Array of country codes
 */
export function getAllCountryCodes() {
  return Object.keys(COUNTRIES);
}

/**
 * Check if a country code is valid/supported.
 * @param {string} code - Country code to validate
 * @returns {boolean} True if the country code is supported
 */
export function validateCountryCode(code) {
  return !!COUNTRIES[code];
}

/**
 * Incident/Grievance Category
 */
export const INCIDENT_CATEGORIES = {
  AGENT_FRAUD: {
    code: 'AGENT_FRAUD',
    name: 'Agent Fraud',
    description: 'Suspected fraud or misrepresentation by overseas education agent',
    subcategories: [
      'False promises of admission',
      'Fake offer letters',
      'Forged documents',
      'Visa interview coaching fraud',
      'Fee theft',
    ],
  },
  TUITION_DISPUTE: {
    code: 'TUITION_DISPUTE',
    name: 'Tuition Fee Dispute',
    description: 'Dispute over tuition fees, refunds, or financial commitments',
    subcategories: [
      'Refusal of refund',
      'Partial refund denied',
      'Fee increase without notice',
      'Scholarship withdrawal',
      'Payment misappropriation',
    ],
  },
  DOCUMENT_FRAUD: {
    code: 'DOCUMENT_FRAUD',
    name: 'Document Fraud',
    description: 'Forgery or alteration of academic or visa documents',
    subcategories: [
      'Forged mark sheets',
      'Altered transcripts',
      'Fake certificates',
      'Photoshopped visas',
      'Counterfeit passports',
    ],
  },
  VISA_FRAUD: {
    code: 'VISA_FRAUD',
    name: 'Visa Fraud',
    description: 'Fraud related to visa application or immigration process',
    subcategories: [
      'Fake visa consultants',
      'Document fabrication',
      'Interview coaching scams',
      'Status maintenance issues',
    ],
  },
  CROSS_BORDER_FEE: {
    code: 'CROSS_BORDER_FEE',
    name: 'Cross-Border Fee Dispute',
    description: 'Payment disputes involving international transactions',
    subcategories: [
      'Unauthorized currency conversion',
      'Hidden fees in payment',
      'Exchange rate manipulation',
      'Bank transfer failures',
    ],
  },
};

/**
 * Create an incident category.
 * @param {string} code - Category code
 * @returns {Object} Incident category definition
 */
export function createIncidentCategory(code) {
  const defined = INCIDENT_CATEGORIES[code];
  if (defined) return defined;

  // Return a generic/unknown category
  return {
    code,
    name: code.replace(/_/g, ' '),
    description: 'Unknown incident category',
    subcategories: [],
    isUnknown: true,
  };
}

/**
 * Workflow States
 */
export const WORKFLOW_STATES = {
  INITIAL: 'initial',
  CLASSIFIED: 'classified',
  EVIDENCE_COLLECTED: 'evidence_collected',
  ROUTED: 'routed',
  IN_REVIEW: 'in_review',
  RESOLVED: 'resolved',
  CLOSED: 'closed',
};

/**
 * Create a workflow state.
 * @param {string} state - Workflow state key
 * @returns {string} Workflow state value
 */
export function createWorkflowState(state) {
  const validStates = Object.values(WORKFLOW_STATES);
  if (validStates.includes(state)) return state;
  return WORKFLOW_STATES.INITIAL;
}

/**
 * Transition workflow state.
 * @param {string} currentState - Current workflow state
 * @param {string} targetState - Target workflow state
 * @returns {string} New workflow state (or current if invalid)
 */
export function transitionWorkflowState(currentState, targetState) {
  const transitions = {
    [WORKFLOW_STATES.INITIAL]: [WORKFLOW_STATES.CLASSIFIED, WORKFLOW_STATES.INITIAL],
    [WORKFLOW_STATES.CLASSIFIED]: [WORKFLOW_STATES.EVIDENCE_COLLECTED, WORKFLOW_STATES.INITIAL],
    [WORKFLOW_STATES.EVIDENCE_COLLECTED]: [WORKFLOW_STATES.ROUTED, WORKFLOW_STATES.CLASSIFIED],
    [WORKFLOW_STATES.ROUTED]: [WORKFLOW_STATES.IN_REVIEW, WORKFLOW_STATES.CLASSIFIED],
    [WORKFLOW_STATES.IN_REVIEW]: [WORKFLOW_STATES.RESOLVED, WORKFLOW_STATES.CLASSIFIED],
    [WORKFLOW_STATES.RESOLVED]: [WORKFLOW_STATES.CLOSED, WORKFLOW_STATES.INITIAL],
    [WORKFLOW_STATES.CLOSED]: [],
  };

  const allowed = transitions[currentState];
  if (allowed && allowed.includes(targetState)) {
    return targetState;
  }
  return currentState; // Invalid transition, stay in current state
}

/**
 * Authority model.
 * @param {Object} params - Authority parameters
 * @param {string} params.name - Authority name
 * @param {string} params.type - Authority type ('government', 'regulatory', 'judicial', 'consular', 'private')
 * @param {string} params.url - Canonical URL
 * @param {string} [params.issuingBody] - Issuing authority body
 * @param {string} [params.effectiveDate] - Effective date (YYYY-MM-DD)
 * @param {string} [params.lastVerified] - Last verified date (YYYY-MM-DD)
 * @returns {Object} Authority definition
 */
export function createAuthority(params) {
  return {
    name: params.name,
    type: params.type, // 'government', 'regulatory', 'judicial', 'consular', 'private'
    url: params.url,
    issuingBody: params.issuingBody || null,
    effectiveDate: params.effectiveDate || null,
    lastVerified: params.lastVerified || null,
    isActive: true,
  };
}

/**
 * Evidence model.
 * @param {Object} params - Evidence parameters
 * @param {string} params.id - Unique evidence identifier
 * @param {string} params.type - Evidence type ('document', 'receipt', 'correspondence', 'recording', 'screenshot', 'form', 'other')
 * @param {string} params.title - Evidence title
 * @param {string} [params.description] - Evidence description
 * @param {string} [params.source] - Source URL or file path
 * @param {string} [params.capturedAt] - Capture date (ISO string)
 * @param {boolean} [params.verified] - Whether evidence is verified
 * @param {Object} [params.metadata] - Additional metadata (fileSize, mimeType, pageCount)
 * @returns {Object} Evidence definition
 */
export function createEvidence(
  id,
  type,
  title,
  description,
  source,
  capturedAt,
  verified,
  metadata = {}
) {
  return {
    id,
    type, // 'document', 'receipt', 'correspondence', 'recording', 'screenshot', 'form', 'other'
    title,
    description: description || '',
    source: source || '',
    capturedAt: capturedAt || new Date().toISOString(),
    verified: verified !== undefined ? verified : false,
    metadata: {
      fileSize: metadata.fileSize || null,
      mimeType: metadata.mimeType || null,
      pageCount: metadata.pageCount || null,
      ...metadata,
    },
  };
}

/**
 * Source model with freshness checking.
 * @param {Object} params - Source parameters
 * @param {string} params.name - Source name
 * @param {string} params.url - Canonical URL
 * @param {string} [params.issuingAuthority] - Issuing authority name
 * @param {string} [params.effectiveDate] - Effective date (YYYY-MM-DD)
 * @param {string} [params.lastVerified] - Last verified date (YYYY-MM-DD)
 * @param {string} [params.version] - Source version (default: '1.0.0')
 * @param {string} [params.notes] - Additional notes
 * @returns {Object} Source definition with freshness metadata
 */
export function createSource(
  name,
  url,
  issuingAuthority,
  effectiveDate,
  lastVerified,
  version,
  notes = ''
) {
  const source = {
    name,
    url,
    issuingAuthority,
    effectiveDate: effectiveDate || null,
    lastVerified: lastVerified || null,
    version: version || '1.0.0',
    notes,
    isFresh: true,
    daysSinceLastVerified: 0,
    isVerified: !!lastVerified,
  };

  // Calculate freshness
  if (source.lastVerified) {
    const lastVerifiedDate = new Date(source.lastVerified);
    const today = new Date();
    const diffDays = Math.floor((today - lastVerifiedDate) / (1000 * 60 * 60 * 24));
    source.daysSinceLastVerified = diffDays;
    source.isFresh = diffDays <= 365; // Fresh within 1 year
  }

  return source;
}

/**
 * Check if source is stale (older than 365 days or never verified).
 * @param {Object} source - Source definition
 * @returns {boolean} True if the source is stale
 */
export function isSourceStale(source) {
  if (!source.lastVerified) return true; // Never verified = potentially stale
  const diffDays = source.daysSinceLastVerified;
  return diffDays > 365;
}

/**
 * Create a jurisdiction.
 * @param {string} level - Jurisdiction level ('national', 'state', 'district', 'local')
 * @param {string} name - Jurisdiction name
 * @param {string} code - Jurisdiction code
 * @returns {Object} Jurisdiction definition
 */
export function createJurisdiction(level, name, code) {
  return {
    level,
    name,
    code,
    isValid: ['national', 'state', 'district', 'local'].includes(level),
  };
}

/**
 * Route incident to appropriate authorities based on country and category.
 * @param {Object} incident - Incident description
 * @param {string} incident.category - Incident category code
 * @param {string} incident.metadata.countryCode - Country code (e.g., 'IN', 'US')
 * @returns {Array} List of routing targets with authority, priority, and description
 */
export function routeIncident(incident) {
  const countryCode = incident.metadata?.countryCode || 'IN';
  const category = incident.category.code || 'AGENT_FRAUD';
  const country = COUNTRIES[countryCode];

  const routes = [];

  // Always include Indian government channels first for India-sourced complaints
  if (countryCode === 'IN') {
    routes.push({
      authority: COUNTRIES.IN.governmentChannels.cyberCrime,
      priority: 1,
      description: 'Report suspected education agent fraud to Indian cyber crime authority',
      urgency: 'high',
    });
    routes.push({
      authority: COUNTRIES.IN.governmentChannels.chakshu,
      priority: 2,
      description: 'Report suspected fraudulent communications related to education agents',
      urgency: 'medium',
    });
  }

  // Add destination country authorities based on category
  if (category === INCIDENT_CATEGORIES.AGENT_FRAUD || category === INCIDENT_CATEGORIES.VISA_FRAUD) {
    // Add common destination country authorities
    const commonDestinations = ['US', 'UK', 'Australia', 'Canada'];
    for (const destCode of commonDestinations) {
      const dest = COUNTRIES[destCode];
      if (dest) {
        routes.push({
          authority: {
            name: dest.name,
            url: dest.destinationAuthorities ? Object.values(dest.destinationAuthorities)[0]?.url || 'https://example.com' : 'https://example.com',
            type: 'regulatory',
          },
          priority: 3,
          description: `Report to ${dest.name} for international student fraud cases`,
          urgency: 'medium',
        });
      }
    }
  }

  // Tuition dispute routes
  if (category === INCIDENT_CATEGORIES.TUITION_DISPUTE) {
    routes.push({
      authority: {
        name: 'University International Student Office',
        url: '/university-portal',
        type: 'institution',
      },
      priority: 1,
      description: 'Contact university international student support for tuition refund disputes',
      urgency: 'high',
    });
    routes.push({
      authority: {
        name: 'Payment Provider Dispute Resolution',
        url: '/payment-disputes',
        type: 'payment-provider',
      },
      priority: 2,
      description: 'Initiate payment dispute with bank or payment provider',
      urgency: 'high',
    });
  }

  // Cross-border fee disputes
  if (category === INCIDENT_CATEGORIES.CROSS_BORDER_FEE) {
    routes.push({
      authority: {
        name: 'Bank/Fraud Prevention',
        url: '/bank-disputes',
        type: 'payment-provider',
      },
      priority: 1,
      description: 'Contact bank for cross-border payment dispute resolution',
      urgency: 'high',
    });
  }

  // Default routing for unknown categories
  if (routes.length === 0) {
    routes.push({
      authority: {
        name: 'General Consumer Protection',
        url: '/consumer-protection',
        type: 'general',
      },
      priority: 1,
      description: 'General consumer protection and grievance redressal',
      urgency: 'medium',
    });
  }

  return routes;
}

/**
 * Generate a unique incident ID.
 * @returns {string} Unique incident ID (format: isf_<timestamp>_<random>)
 */
export function generateIncidentId() {
  return `isf_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

/**
 * Generate a complaint chronology from evidence entries.
 * Sorts entries by capturedAt date (earliest first).
 * @param {Array} evidenceEntries - Array of evidence objects
 * @returns {Array} Chronology entries sorted by date
 */
export function generateChronology(evidenceEntries) {
  if (!evidenceEntries || !Array.isArray(evidenceEntries)) return [];

  // Sort by capturedAt date (earliest first)
  const sorted = [...evidenceEntries].sort((a, b) =>
    new Date(a.capturedAt) > new Date(b.capturedAt) ? 1 : -1
  );

  return sorted.map((entry, index) => ({
    id: `${entry.id}_chronology_${index}`,
    timestamp: entry.capturedAt,
    description: entry.title || entry.description || 'Evidence entry',
    type: entry.type,
    source: entry.source,
  }));
}

/**
 * Validation helpers
 */

/**
 * Validate evidence type.
 * @param {string} type - Evidence type to validate
 * @returns {boolean} True if the evidence type is valid
 */
export function validateEvidenceType(type) {
  const validTypes = [
    'document',
    'receipt',
    'correspondence',
    'recording',
    'screenshot',
    'form',
    'other',
  ];
  return validTypes.includes(type);
}

/**
 * Validate country code.
 * @param {string} code - Country code to validate
 * @returns {boolean} True if the country code is supported
 */
/**
 * Export all named exports for convenience
 */

// Country code support utilities
export const SUPPORTED_COUNTRIES = Object.keys(COUNTRIES)

// Get supported country by code
export function getSupportedCountry(code) {
  return COUNTRIES[code]
}

// Get all supported country codes
export function getSupportedCountryCodes() {
  return Object.keys(COUNTRIES)
}
