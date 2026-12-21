/**
 * Jurisdiction Schema v1.0.0
 * Defines the structure of jurisdiction records for overseas Indian grievance routing.
 * 
 * A jurisdiction represents the legal/administrative authority responsible for handling
 * a particular type of grievance. This separates Indian government channels from
 * destination-country authorities and private-provider processes.
 */

export const JurisdictionSchema = {
  /** Unique identifier for this jurisdiction */
  id: {
    type: 'string',
    minLength: 1,
    description: 'Unique jurisdiction identifier',
  },

  /** Human-readable jurisdiction name */
  name: {
    type: 'string',
    minLength: 1,
    description: 'Jurisdiction display name',
  },

  /** Country this jurisdiction belongs to */
  countryCode: {
    type: 'string',
    minLength: 2,
    maxLength: 2,
    pattern: '^[A-Z]{2}$',
    description: 'ISO 3166-1 alpha-2 country code',
  },

  /** Type of jurisdiction authority */
  authorityType: {
    enum: ['indian-government', 'destination-country', 'private-provider', 'consular', 'mea'],
    type: 'string',
    description: 'Type of authority governing this jurisdiction',
  },

  /** Specific government department or agency */
  department: {
    type: 'string',
    minLength: 1,
    description: 'Government department or agency name',
  },

  /** Official contact/website */
  contactUrl: {
    type: 'string',
    format: 'uri',
    description: 'Official website or contact portal URL',
  },

  /** Grievance categories this jurisdiction handles */
  handlesCategories: {
    type: 'array',
    items: { type: 'string' },
    description: 'List of grievance category IDs this jurisdiction handles',
  },

  /** Whether this jurisdiction requires in-person visit */
  requiresInPerson: {
    type: 'boolean',
    default: false,
    description: 'Whether the process requires physical presence',
  },

  /** Typical processing time */
  typicalProcessingTime: {
    type: 'string',
    description: 'Estimated processing time (e.g., "30 days", "2-4 weeks")',
  },

  /** Source of this jurisdiction information */
  source: {
    type: 'string',
    format: 'uri',
    description: 'Official source URL for this jurisdiction info',
  },

  /** When this jurisdiction record was last verified */
  lastVerified: {
    type: 'string',
    format: 'date-time',
    description: 'ISO timestamp of last verification',
  },

  /** Reviewer notes */
  reviewerNotes: {
    type: 'string',
    description: 'Notes from human review of this jurisdiction',
  },

  /** Version history for tracking changes */
  versionHistory: {
    type: 'array',
    items: {
      version: { type: 'string', description: 'Version string (e.g., "1.0.0")' },
      changedAt: { type: 'string', format: 'date-time', description: 'When this version was deployed' },
      changedBy: { type: 'string', description: 'Who made the change' },
      changes: { type: 'string', description: 'Summary of changes' },
    },
    default: [],
    description: 'Version history for this jurisdiction',
  },
};

/**
 * Validate a jurisdiction record against the schema.
 * @param {unknown} data - Data to validate
 * @returns {Array} List of validation errors (empty if valid)
 */
export function validateJurisdiction(data) {
  const errors = [];

  if (!data || typeof data !== 'object') {
    return ['Jurisdiction data must be an object'];
  }

  if (!data.id || typeof data.id !== 'string' || data.id.length === 0) {
    errors.push('id is required and must be a non-empty string');
  }

  if (!data.name || typeof data.name !== 'string' || data.name.length === 0) {
    errors.push('name is required and must be a non-empty string');
  }

  if (!data.countryCode || typeof data.countryCode !== 'string' || !/^[A-Z]{2}$/.test(data.countryCode)) {
    errors.push('countryCode is required and must be a valid ISO 3166-1 alpha-2 code');
  }

  if (!data.authorityType || !['indian-government', 'destination-country', 'private-provider', 'consular', 'mea'].includes(data.authorityType)) {
    errors.push(`authorityType must be one of: indian-government, destination-country, private-provider, consular, mea`);
  }

  return errors;
}

/**
 * Create a new jurisdiction record with defaults.
 * @param {Object} options - Options for jurisdiction creation
 * @returns {Object} Valid jurisdiction record
 */
export function createJurisdiction(options = {}) {
  const jurisdiction = {
    id: options.id || `jur_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    name: options.name || 'Unknown Jurisdiction',
    countryCode: options.countryCode || 'IN',
    authorityType: options.authorityType || 'indian-government',
    department: options.department || '',
    contactUrl: options.contactUrl || null,
    handlesCategories: options.handlesCategories || [],
    requiresInPerson: options.requiresInPerson !== undefined ? options.requiresInPerson : false,
    typicalProcessingTime: options.typicalProcessingTime || '',
    source: options.source || null,
    lastVerified: new Date().toISOString(),
    reviewerNotes: options.reviewerNotes || '',
    versionHistory: [],
  };

  const validationErrors = validateJurisdiction(jurisdiction);
  if (validationErrors.length > 0) {
    console.error('Failed to create jurisdiction:', validationErrors);
    return { ...jurisdiction, lastVerified: new Date().toISOString() };
  }

  return jurisdiction;
}