/**
 * # Routing Logic for Foreign Remittance Purpose Monitor (#3951)
 *
 * Provides country- and purpose-aware routing with explicit unknown-rule handling.
 * Distinguishes RBI/FEMA requirements from bank-specific processes.
 * Flags uncertain or changing requirements instead of assuming.
 */

import {
  RESIDENCY_STATUS,
  COUNTRY,
  TRANSACTION_PURPOSE,
  AUTHORITY,
  SOURCE,
  WORKFLOW_STATE,
} from './models/remittance-models.js';

import {
  RBI_SOURCES,
  DESTINATION_SOURCES,
  BANK_POLICY_SOURCES,
} from './sources/official-sources.js';

/**
 * Determines which RBI sources apply to a given purpose
 * Returns an array of source IDs that are relevant
 */
export function getApplicableRBISources(purpose) {
  const purposeMap = {
    [TRANSACTION_PURPOSE.EDUCATION]: ['rbi-lrs-2024', 'rbi-education-remit'],
    [TRANSACTION_PURPOSE.MEDICAL_EXPENSES]: ['rbi-lrs-2024', 'rbi-medical-remit'],
    [TRANSACTION_PURPOSE.FAMILY_MAINTENANCE]: ['rbi-lrs-2024', 'rbi-family-maintenance'],
    [TRANSACTION_PURPOSE.GIFT]: ['rbi-lrs-2024', 'rbi-gift-remit'],
    [TRANSACTION_PURPOSE.BUSINESS_INVESTMENT]: ['rbi-lrs-2024'],
    [TRANSACTION_PURPOSE.PENSION]: ['rbi-lrs-2024'],
  };

  const relevant = [];
  const mapped = purposeMap[purpose] || [];

  for (const sourceId of mapped) {
    if (RBI_SOURCES[sourceId]) {
      relevant.push(sourceId);
    }
  }

  return relevant;
}

/**
 * Determines which destination country sources apply based on country and purpose
 * Returns an array of source IDs, or empty array if no specific source
 */
export function getApplicableDestinationSources(countryCode, purpose) {
  const country = Object.values(COUNTRY).find(
    (c) => c.code === countryCode
  );

  if (!country) {
    return [];
  }

  const destinationMap = {
    US: {
      [TRANSACTION_PURPOSE.EDUCATION]: ['usa-ofac'],
    },
    GB: {
      [TRANSACTION_PURPOSE.FAMILY_MAINTENANCE]: ['uk-hmrc'],
    },
    AE: {
      [TRANSACTION_PURPOSE.FAMILY_MAINTENANCE]: ['uae-central-bank'],
    },
    AU: {
      [TRANSACTION_PURPOSE.BUSINESS_INVESTMENT]: ['australia-apra'],
    },
    CA: {
      [TRANSACTION_PURPOSE.FAMILY_MAINTENANCE]: ['uk-hmrc'],
    },
    SG: {
      [TRANSACTION_PURPOSE.FAMILY_MAINTENANCE]: ['uk-hmrc'],
    },
  };

  const countryKey = country.code;
  const purposeMap = destinationMap[countryKey] || {};
  const relevant = purposeMap[purpose] || [];

  const validSources = [];
  for (const sourceId of relevant) {
    if (DESTINATION_SOURCES[sourceId]) {
      validSources.push(sourceId);
    }
  }

  return validSources;
}

/**
 * Determines which bank/provider policy sources are relevant
 */
export function getApplicableBankSources(purpose) {
  const sourceIds = ['authorized-dealer-general'];
  const policyNotes = 'Policy varies by bank; RBI mandates apply to all authorized dealers';

  const validSources = [];
  for (const sourceId of sourceIds) {
    if (BANK_POLICY_SOURCES[sourceId]) {
      validSources.push(sourceId);
    }
  }

  return { sources: validSources, policyNotes };
}

/**
 * Builds a complete routing decision for a given residency, country, and purpose
 */
export function buildRoutingDecision(residency, countryCode, purpose) {
  const country = Object.values(COUNTRY).find(
    (c) => c.code === countryCode
  );

  const applicableRBISources = getApplicableRBISources(purpose);
  const rbiApplicable = applicableRBISources.length > 0 && residency !== RESIDENCY_STATUS.NON_RESIDENT_INDIAN;
  const feraApplicable = residency === RESIDENCY_STATUS.INDIAN_RESIDENT;

  const destinationSourceIds = getApplicableDestinationSources(countryCode, purpose);
  const destinationRegulations = destinationSourceIds.map(
    (sourceId) => DESTINATION_SOURCES[sourceId]
  ).filter(
    (src) => src !== undefined
  );

  const { sources, policyNotes: bankPolicyNotes } = getApplicableBankSources(purpose);

  const unknownRules = [];

  if (!country) {
    unknownRules.push({
      rule: 'Unsupported destination country',
      impact: 'high',
      suggestion: 'Verify the destination country is supported or consult your bank directly',
    });
  }

  if (applicableRBISources.length === 0 && residency === RESIDENCY_STATUS.INDIAN_RESIDENT) {
    unknownRules.push({
      rule: 'No RBI source mapped for this purpose',
      impact: 'high',
      suggestion: 'Consult your authorised dealer bank for guidance on this remittance purpose',
    });
  }

  if (destinationSourceIds.length === 0 && country) {
    unknownRules.push({
      rule: 'No destination-country regulations found for this purpose',
      impact: 'medium',
      suggestion: 'Consult your bank for country-specific requirements',
    });
  }

  unknownRules.push({
    rule: 'Bank-specific processes may differ from RBI/FEMA guidelines',
    impact: 'medium',
    suggestion: 'Confirm requirements with your specific authorised dealer bank before initiating remittance',
  });

  return {
    residency,
    destinationCountry: country || null,
    purpose,
    rbiApplicable,
    feraApplicable,
    destinationRegulations,
    bankPolicyNotes,
    unknownRules,
    lastChecked: new Date().toISOString().split('T')[0],
  };
}

/**
 * Checks if a source is stale based on days since last verification
 */
export function isSourceStale(lastVerified, thresholdDays = 90) {
  if (!lastVerified) {
    return true;
  }

  const lastVerifiedDate = new Date(lastVerified);
  const now = new Date();
  const diffDays = (now.getTime() - lastVerifiedDate.getTime()) / (1000 * 60 * 60 * 24);

  return diffDays > thresholdDays;
}

/**
 * Gets freshness status for a source
 */
export function getSourceFreshness(source) {
  const lastVerifiedDate = new Date(source.lastVerified);
  const now = new Date();
  const diffDays = Math.floor((now.getTime() - lastVerifiedDate.getTime()) / (1000 * 60 * 60 * 24));

  return {
    daysSinceLastVerified: diffDays,
    isStale: isSourceStale(source.lastVerified),
    lastVerified: source.lastVerified,
  };
}

/**
 * Validates a remittance transaction locally without external requests
 */
export function validateTransaction(transaction, sources) {
  const errors = [];
  const warnings = [];

  if (transaction.amount !== undefined) {
    if (typeof transaction.amount !== 'number' || transaction.amount <= 0) {
      errors.push({ field: 'amount', message: 'Amount must be a positive number' });
    }

    if (transaction.residency === RESIDENCY_STATUS.INDIAN_RESIDENT && transaction.amount > 250000) {
      warnings.push({
        field: 'amount',
        message: 'Amount exceeds RBI LRS limit of USD 250,000 per financial year for resident Indians',
      });
    }
  }

  const rbiSources = sources.rbiSources;
  if (transaction.residency === RESIDENCY_STATUS.INDIAN_RESIDENT && rbiSources.length === 0) {
    errors.push({
      field: 'purpose',
      message: 'No RBI guidance found for this purpose. Consult your bank.',
    });
  }

  if (sources.destinationSources.length === 0 && transaction.residency === RESIDENCY_STATUS.INDIAN_RESIDENT) {
    warnings.push({
      field: 'destination',
      message: 'No destination-country specific regulations found. Confirm with your bank.',
    });
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

/**
 * Creates evidence requirements for a given purpose and country
 */
function createEvidenceRequirements(purpose, destinationCountry) {
  const requiredEvidence = [];
  const optionalEvidence = [];

  switch (purpose) {
    case TRANSACTION_PURPOSE.EDUCATION:
      requiredEvidence.push({
        evidenceType: 'education_admission',
        description: 'Letter of admission from educational institution',
        isMandatory: true,
        source: DESTINATION_SOURCES['usa-ofac'] || null,
      });
      break;

    case TRANSACTION_PURPOSE.MEDICAL_EXPENSES:
      requiredEvidence.push({
        evidenceType: 'medical_bill',
        description: 'Medical bills and treatment records',
        isMandatory: true,
        source: null,
      });
      break;

    case TRANSACTION_PURPOSE.FAMILY_MAINTENANCE:
      requiredEvidence.push({
        evidenceType: 'proof_of_relationship',
        description: 'Proof of relationship with family member being supported',
        isMandatory: true,
        source: null,
      });
      break;

    case TRANSACTION_PURPOSE.GIFT:
      optionalEvidence.push({
        evidenceType: 'bank_statements',
        description: 'Bank statement showing source of funds',
        isMandatory: false,
        source: null,
      });
      break;

    default:
      break;
  }

  return {
    purpose,
    destinationCountry: destinationCountry || null,
    requiredEvidence,
    optionalEvidence,
    missingWarning: null,
  };
}

/**
 * Creates a routing decision with freshness monitoring
 */
export function buildFreshnessMonitoredRouting(residency, countryCode, purpose) {
  const routing = buildRoutingDecision(residency, countryCode, purpose);

  const regulationsWithFreshness = routing.destinationRegulations.map((reg) => ({
    ...reg,
    freshness: getSourceFreshness(reg),
  }));

  return {
    ...routing,
    destinationRegulations: regulationsWithFreshness,
  };
}
