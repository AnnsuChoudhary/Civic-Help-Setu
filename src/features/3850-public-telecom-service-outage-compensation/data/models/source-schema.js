// Source Schema v2.0.0
// Defines the structure of official source records for telecom outage and compensation.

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

  // Valid source types for telecom
  const validSourceTypes = ['regulation', 'circular', 'gazette', 'policy', 'guideline', 'court-order', 'press-release', 'trai-order', 'other'];
  if (!data.sourceType || !validSourceTypes.includes(data.sourceType)) {
    errors.push(`sourceType must be one of: ${validSourceTypes.join(', ')}`);
  }

  if (data.applicableTo) {
    if (!Array.isArray(data.applicableTo)) {
      errors.push('applicableTo must be an array');
    } else {
      for (const item of data.applicableTo) {
        if (item && typeof item === 'object') {
          if (item.countryCode && typeof item.countryCode !== 'string') {
            errors.push('applicableTo items countryCode must be a string');
          }
          if (item.jurisdiction && typeof item.jurisdiction !== 'string') {
            errors.push('applicableTo items jurisdiction must be a string');
          }
          if (item.serviceType && typeof item.serviceType !== 'string') {
            errors.push('applicableTo items serviceType must be a string');
          }
        }
      }
    }
  }

  if (data.version && typeof data.version !== 'string') {
    errors.push('version must be a string if provided');
  }

  if (data.reviewerNotes && typeof data.reviewerNotes !== 'string') {
    errors.push('reviewerNotes must be a string if provided');
  }

  if (data.summary && typeof data.summary !== 'string') {
    errors.push('summary must be a string if provided');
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
    id: options.id || `src_telecom_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    title: options.title || 'Official Telecom Source',
    issuingAuthority: options.issuingAuthority || '',
    canonicalUrl: options.canonicalUrl || '',
    effectiveDate: options.effectiveDate || new Date().toISOString().split('T')[0],
    lastVerified: options.lastVerified || new Date().toISOString(),
    verifiedBy: options.verifiedBy || 'system',
    verificationStatus: options.verificationStatus || 'fresh',
    sourceType: options.sourceType || 'guideline',
    summary: options.summary || '',
    applicableTo: options.applicableTo || [{ countryCode: 'IN', serviceType: 'broadband' }],
    version: options.version || '1.0.0',
    reviewerNotes: options.reviewerNotes || '',
    createdAt: new Date().toISOString(),
    freshnessTtlDays: options.freshnessTtlDays !== undefined ? options.freshnessTtlDays : 365,
    regulationType: options.regulationType || 'trai',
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
 * @param {Date} [now] - Optional current date for testability
 * @returns {string} One of 'fresh', 'stale', 'unverified'
 */
export function checkSourceFreshness(lastVerified, freshnessTtlDays = 365, now) {
  if (!lastVerified) {
    return 'unverified';
  }

  const lastVerifiedDate = new Date(lastVerified);
  const checkNow = now || new Date();
  const diffDays = (checkNow.getTime() - lastVerifiedDate.getTime()) / (1000 * 60 * 60 * 24);

  return diffDays <= freshnessTtlDays ? 'fresh' : 'stale';
}

/**
 * Get a stale warning message for a source.
 * @param {string} lastVerified - ISO date-time string
 * @param {number} freshnessTtlDays - TTL in days
 * @param {Date} [now] - Optional current date for testability
 * @returns {string} Warning message or empty string if fresh
 */
export function getStaleWarning(lastVerified, freshnessTtlDays = 365, now) {
  const status = checkSourceFreshness(lastVerified, freshnessTtlDays, now);
  if (status === 'fresh') {
    return '';
  }

  const lastVerifiedDate = new Date(lastVerified);
  const checkNow = now || new Date();
  const diffDays = Math.floor((checkNow.getTime() - lastVerifiedDate.getTime()) / (1000 * 60 * 60 * 24));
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

/**
 * Get source type label for UI display.
 * @param {string} sourceType - The source type enum value
 * @returns {string} Human-readable label
 */
export function getSourceTypeLabel(sourceType) {
  const labels = {
    regulation: 'TRAI Regulation',
    circular: 'TRAI Circular',
    gazette: 'Official Gazette',
    policy: 'Telecom Operator Policy',
    guideline: 'TRAI Guideline',
    'court-order': 'Court Order',
    'press-release': 'Press Release',
    'trai-order': 'TRAI Order',
    other: 'Other',
  };
  return labels[sourceType] || sourceType;
}

/**
 * Get regulation type label for UI display.
 * @param {string} regulationType - The regulation type enum value
 * @returns {string} Human-readable label
 */
export function getRegulationTypeLabel(regulationType) {
  const labels = {
    trai: 'TRAI',
    dot: 'Government',
    govt: 'Government',
    operator: 'Operator',
    other: 'Other',
  };
  return labels[regulationType] || regulationType;
}
