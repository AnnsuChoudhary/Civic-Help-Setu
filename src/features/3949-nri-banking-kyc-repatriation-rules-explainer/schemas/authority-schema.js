/**
 * Authority Schema v1.0.0
 * Defines the structure of authority records for NRI banking guidance.
 * 
 * An authority represents a specific organization or body that can provide
 * NRI banking guidance, KYC updates, account conversions, or repatriation
 * assistance. This separates RBI channels, destination-country financial
 * authorities, and individual bank/provider processes.
 */

export const AuthoritySchema = {
  /** Unique identifier for this authority */
  id: {
    type: 'string',
    minLength: 1,
    description: 'Unique authority identifier',
  },

  /** Name of the authority */
  name: {
    type: 'string',
    minLength: 1,
    description: 'Authority display name',
  },

  /** Type of authority */
  authorityType: {
    enum: ['rbi', 'feama', 'bank', 'financial-institution', 'consular', 'mea', 'local-body', 'private-provider'],
    type: 'string',
    description: 'Type of authority',
  },

  /** Country this authority operates in (ISO 3166-1 alpha-2) */
  countryCode: {
    type: 'string',
    minLength: 2,
    maxLength: 2,
    pattern: '^[A-Z]{2}$',
    description: 'ISO 3166-1 alpha-2 country code',
  },

  /** Specific department or division */
  department: {
    type: 'string',
    minLength: 1,
    description: 'Department or division within the authority',
  },

  /** Official website/contact */
  contactUrl: {
    type: 'string',
    format: 'uri',
    description: 'Official website or contact portal URL',
  },

  /** Physical address (optional) */
  address: {
    type: 'object',
    properties: {
      street: { type: 'string', description: 'Street address' },
      city: { type: 'string', description: 'City' },
      region: { type: 'string', description: 'State/region/province' },
      postalCode: { type: 'string', description: 'Postal code' },
      country: { type: 'string', minLength: 2, maxLength: 2, pattern: '^[A-Z]{2}$', description: 'ISO country code' },
    },
    description: 'Physical address of the authority',
  },

  /** Jurisdiction categories this authority handles */
  handlesCategories: {
    type: 'array',
    items: { type: 'string' },
    description: 'List of workflow step IDs this authority handles',
  },

  /** Intake method */
  intakeMethod: {
    enum: ['online-portal', 'email', 'phone', 'in-person', 'mobile-app', 'diplomatic-channel', 'swift'],
    type: 'string',
    description: 'How citizens can submit requests to this authority',
  },

  /** Whether this authority requires appointment */
  requiresAppointment: {
    type: 'boolean',
    default: false,
    description: 'Whether an appointment is required to interact with this authority',
  },

  /** Source of this authority information */
  source: {
    type: 'string',
    format: 'uri',
    description: 'Official source URL for this authority information',
  },

  /** When this authority record was last verified */
  lastVerified: {
    type: 'string',
    format: 'date-time',
    description: 'ISO timestamp of last verification',
  },

  /** Reviewer notes */
  reviewerNotes: {
    type: 'string',
    description: 'Notes from human review of this authority',
  },

  /** Version history */
  versionHistory: {
    type: 'array',
    items: {
      version: { type: 'string', description: 'Version string (e.g., "1.0.0")' },
      verifiedAt: { type: 'string', format: 'date-time', description: 'When this version was verified' },
      verifiedBy: { type: 'string', description: 'Who verified this version' },
      changes: { type: 'string', description: 'Summary of changes' },
    },
    default: [],
    description: 'Version history for this authority',
  },
};

/**
 * Validate an authority record against the schema.
 * @param {unknown} data - Data to validate
 * @returns {Array} List of validation errors (empty if valid)
 */
export function validateAuthority(data) {
  const errors = [];

  if (!data || typeof data !== 'object') {
    return ['Authority data must be an object'];
  }

  if (!data.id || typeof data.id !== 'string' || data.id.length === 0) {
    errors.push('id is required and must be a non-empty string');
  }

  if (!data.name || typeof data.name !== 'string' || data.name.length === 0) {
    errors.push('name is required and must be a non-empty string');
  }

  if (!data.authorityType || !['rbi', 'feama', 'bank', 'financial-institution', 'consular', 'mea', 'local-body', 'private-provider'].includes(data.authorityType)) {
    errors.push(`authorityType must be one of: rbi, feama, bank, financial-institution, consular, mea, local-body, private-provider`);
  }

  if (!data.countryCode || typeof data.countryCode !== 'string' || !/^[A-Z]{2}$/.test(data.countryCode)) {
    errors.push('countryCode is required and must be a valid ISO 3166-1 alpha-2 code');
  }

  return errors;
}

/**
 * Create a new authority record with defaults.
 * @param {Object} options - Options for authority creation
 * @returns {Object} Valid authority record
 */
export function createAuthority(options = {}) {
  const authority = {
    id: options.id || `auth_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    name: options.name || 'Unknown Authority',
    authorityType: options.authorityType || 'rbi',
    countryCode: options.countryCode || 'IN',
    department: options.department || '',
    contactUrl: options.contactUrl || null,
    handlesCategories: options.handlesCategories || [],
    intakeMethod: options.intakeMethod || 'online-portal',
    requiresAppointment: options.requiresAppointment !== undefined ? options.requiresAppointment : false,
    address: options.address || {},
    source: options.source || null,
    lastVerified: new Date().toISOString(),
    reviewerNotes: options.reviewerNotes || '',
    versionHistory: [],
  };

  const validationErrors = validateAuthority(authority);
  if (validationErrors.length > 0) {
    console.error('Failed to create authority:', validationErrors);
    return { ...authority, lastVerified: new Date().toISOString() };
  }

  return authority;
}