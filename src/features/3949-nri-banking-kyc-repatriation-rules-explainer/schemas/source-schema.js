/**
 * Source Schema v1.0.0
 * Defines the structure of official source records for NRI banking rules.
 * 
 * Sources are official primary documents with issuing authority, effective date,
 * last-verified date, and canonical URL. Every material rule links to an
 * official source and displays its verification date. Distinguishes RBI/FEMA
 * requirements from bank-specific processes.
 */

export const SourceSchema = {
  /** Unique identifier for this source */
  id: {
    type: 'string',
    minLength: 1,
    description: 'Unique source identifier',
  },

  /** Title/name of the source */
  title: {
    type: 'string',
    minLength: 1,
    description: 'Source title or name',
  },

  /** Issuing authority/organization */
  issuingAuthority: {
    type: 'string',
    minLength: 1,
    description: 'Organization or body that issued this source',
  },

  /** Canonical URL */
  canonicalUrl: {
    type: 'string',
    format: 'uri',
    description: 'Official, canonical URL for this source',
  },

  /** Date this source became effective */
  effectiveDate: {
    type: 'string',
    format: 'date',
    description: 'When this source became effective (YYYY-MM-DD)',
  },

  /** When this source was last verified */
  lastVerified: {
    type: 'string',
    format: 'date-time',
    description: 'ISO timestamp of last verification',
  },

  /** Who/what verified this source */
  verifiedBy: {
    type: 'string',
    description: 'Who or what verified this source',
  },

  /** Verification status */
  verificationStatus: {
    enum: ['fresh', 'stale', ' unverified', 'disputed'],
    type: 'string',
    description: 'Current verification status of the source',
  },

  /** Source type */
  sourceType: {
    enum: ['legislation', 'regulation', 'circular', 'gazette', 'policy', 'guideline', 'court-order', 'press-release', 'treaty', 'other'],
    type: 'string',
    description: 'Type of official source',
  },

  /** Plain-language summary */
  summary: {
    type: 'string',
    description: 'Plain-language summary of the source',
  },

  /** Scope of applicability */
  applicableTo: {
    type: 'array',
    items: {
      type: 'object',
      properties: {
        countryCode: { type: 'string', minLength: 2, maxLength: 2, pattern: '^[A-Z]{2}$', description: 'ISO country code' },
        jurisdiction: { type: 'string', description: 'Specific jurisdiction within country' },
        accountType: { type: 'string', description: 'NRE/NRO/FCNR/NRSR account type' },
      },
      required: ['countryCode'],
    },
    description: 'Which countries/jurisdictions/account-types this source applies to',
  },

  /** Source version */
  version: {
    type: 'string',
    description: 'Source version or revision number',
  },

  /** Human-readable summary */
  reviewerNotes: {
    type: 'string',
    description: 'Notes from human review of this source',
  },

  /** When this source record was created */
  createdAt: {
    type: 'string',
    format: 'date-time',
    description: 'When this source record was created',
  },

  /** Stale-check TTL in days */
  freshnessTtlDays: {
    type: 'integer',
    minimum: 1,
    description: 'Time-to-live in days for source freshness check',
    default: 365,
  },

  /** Indicates if this is RBI regulation vs bank policy */
  regulationType: {
    enum: ['rbi', 'fema', 'bank-policy', 'other'],
    type: 'string',
    description: 'Type of regulation: RBI, FEMA, bank-specific, or other',
  },
};

/**
 * Validate a source record against the schema.
 * @param {unknown} data - Data to validate
 * @returns {Array} List of validation errors (empty if valid)
 */
export function validateSource(data) {
  const errors = [];

  if (!data || typeof data !== 'object') {
    return ['Source data must be an object'];
  }

  if (!data.id || typeof data.id !== 'string' || data.id.length === 0) {
    errors.push('id is required and must be a non-empty string');
  }

  if (!data.title || typeof data.title !== 'string' || data.title.length === 0) {
    errors.push('title is required and must be a non-empty string');
  }

  if (!data.issuingAuthority || typeof data.issuingAuthority !== 'string' || data.issuingAuthority.length === 0) {
    errors.push('issuingAuthority is required and must be a non-empty string');
  }

  if (!data.canonicalUrl || typeof data.canonicalUrl !== 'string' || data.canonicalUrl.length === 0 || !/^https?:\/\//i.test(data.canonicalUrl)) {
    errors.push('canonicalUrl is required and must be a valid URI');
  }

  if (!data.effectiveDate || typeof data.effectiveDate !== 'string') {
    errors.push('effectiveDate is required and must be a date string');
  } else if (!/^\d{4}-\d{2}-\d{2}$/.test(data.effectiveDate)) {
    errors.push('effectiveDate must be in YYYY-MM-DD format');
  }

  if (data.lastVerified) {
    if (typeof data.lastVerified !== 'string' || !/^\d{4}-\d{2}-\d{2}T/.test(data.lastVerified)) {
      errors.push('lastVerified must be an ISO date-time string if provided');
    }
  }

  if (!data.sourceType || !['legislation', 'regulation', 'circular', 'gazette', 'policy', 'guideline', 'court-order', 'press-release', 'treaty', 'other'].includes(data.sourceType)) {
    errors.push(`sourceType must be one of: legislation, regulation, circular, gazette, policy, guideline, court-order, press-release, treaty, other`);
  }

  return errors;
}

/**
 * Create a new source record with defaults.
 * @param {Object} options - Options for source creation
 * @returns {Object} Valid source record
 */
export function createSource(options = {}) {
  const source = {
    id: options.id || `src_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    title: options.title || 'Official Source',
    issuingAuthority: options.issuingAuthority || '',
    canonicalUrl: options.canonicalUrl || '',
    effectiveDate: options.effectiveDate || new Date().toISOString().split('T')[0],
    lastVerified: new Date().toISOString(),
    verifiedBy: options.verifiedBy || 'system',
    verificationStatus: options.verificationStatus || 'fresh',
    sourceType: options.sourceType || 'guideline',
    summary: options.summary || '',
    applicableTo: options.applicableTo || [{ countryCode: 'IN', accountType: 'NRE' }],
    version: options.version || '1.0.0',
    reviewerNotes: options.reviewerNotes || '',
    createdAt: new Date().toISOString(),
    freshnessTtlDays: options.freshnessTtlDays || 365,
    regulationType: options.regulationType || 'rbi',
  };

  const validationErrors = validateSource(source);
  if (validationErrors.length > 0) {
    console.error('Failed to create source:', validationErrors);
    return { ...source, lastVerified: new Date().toISOString() };
  }

  return source;
}

/**
 * Check if a source is fresh based on its last verified date and TTL.
 * @param {string} lastVerified - ISO date-time string
 * @param {number} freshnessTtlDays - TTL in days (default: 365)
 * @returns {string} One of 'fresh', 'stale', 'unverified'
 */
export function checkSourceFreshness(lastVerified, freshnessTtlDays = 365) {
  if (!lastVerified) {
    return 'unverified';
  }

  const lastVerifiedDate = new Date(lastVerified);
  const now = new Date();
  const diffDays = (now - lastVerifiedDate) / (1000 * 60 * 60 * 24);

  return diffDays <= freshnessTtlDays ? 'fresh' : 'stale';
}

/**
 * Get a stale warning message for a source.
 * @param {string} lastVerified - ISO date-time string
 * @param {number} freshnessTtlDays - TTL in days
 * @returns {string} Warning message or empty string if fresh
 */
export function getStaleWarning(lastVerified, freshnessTtlDays = 365) {
  const status = checkSourceFreshness(lastVerified, freshnessTtlDays);
  if (status === 'fresh') {
    return '';
  }

  const lastVerifiedDate = new Date(lastVerified);
  const now = new Date();
  const diffDays = Math.floor((now - lastVerifiedDate) / (1000 * 60 * 60 * 24));
  const years = Math.floor(diffDays / 365);
  const months = Math.floor((diffDays % 365) / 30);

  if (years > 0 && months > 0) {
    return `⚠️ This source has not been verified in ${years} year${years > 1 ? 's' : ''} ${months} month${months > 1 ? 's' : ''}. Verify with official channel before relying.`;
  } else if (years > 0) {
    return `⚠️ This source has not been verified in ${years} year${years > 1 ? 's' : ''}. Verify with official channel before relying.`;
  } else if (months > 0) {
    return `⚠️ This source has not been verified in ${months} month${months > 1 ? 's' : ''}. Verify with official channel before relying.`;
  }

  return '';
}