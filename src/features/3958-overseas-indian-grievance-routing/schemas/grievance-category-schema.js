/**
 * Grievance Category Schema v1.0.0
 * Defines the structure of grievance category records for overseas Indian grievance routing.
 * 
 * Categories help classify the type of grievance so it can be routed to the appropriate
 * authority. Categories are organized by scope (Indian government, destination country,
 * private provider) and jurisdiction.
 */

export const GrievanceCategorySchema = {
  /** Unique identifier for this category */
  id: {
    type: 'string',
    minLength: 1,
    description: 'Unique grievance category identifier',
  },

  /** Human-readable category name */
  name: {
    type: 'string',
    minLength: 1,
    description: 'Category display name',
  },

  /** Category description in plain language */
  description: {
    type: 'string',
    description: 'Plain-language description of what this category covers',
  },

  /** Scope of this category: who handles it */
  scope: {
    enum: ['indian-government', 'destination-country', 'private-provider', 'consular', 'mixed'],
    type: 'string',
    description: 'Which authority scope handles this category',
  },

  /** Which jurisdiction types can handle this category */
  applicableJurisdictionTypes: {
    type: 'array',
    items: {
      enum: ['indian-government', 'destination-country', 'private-provider', 'consular', 'mea'],
      type: 'string',
    },
    description: 'Jurisdiction types that can handle this category',
  },

  /** Indian government ministry/department responsible */
  indianMinistry: {
    type: 'string',
    minLength: 1,
    description: 'Indian ministry or department responsible (e.g., "MEA", "MEAPI", "Ministry of External Affairs")',
  },

  /** Destination country or region */
  destinationCountry: {
    type: 'string',
    minLength: 1,
    description: 'Country or region where this category applies',
  },

  /** Evidence requirements for this category */
  evidenceRequirements: {
    type: 'array',
    items: { type: 'string' },
    description: 'List of evidence types typically required',
  },

  /** Source of this category definition */
  source: {
    type: 'string',
    format: 'uri',
    description: 'Official source URL for this category definition',
  },

  /** When this category was last reviewed */
  lastReviewed: {
    type: 'string',
    format: 'date-time',
    description: 'ISO timestamp of last review',
  },

  /** Reviewer notes */
  reviewerNotes: {
    type: 'string',
    description: 'Notes from human review of this category',
  },

  /** Version history */
  versionHistory: {
    type: 'array',
    items: {
      version: { type: 'string', description: 'Version string (e.g., "1.0.0")' },
      reviewedAt: { type: 'string', format: 'date-time', description: 'When this version was reviewed' },
      reviewedBy: { type: 'string', description: 'Who reviewed this version' },
      summary: { type: 'string', description: 'Summary of changes' },
    },
    default: [],
    description: 'Version history for this category',
  },
};

/**
 * Validate a grievance category record against the schema.
 * @param {unknown} data - Data to validate
 * @returns {Array} List of validation errors (empty if valid)
 */
export function validateGrievanceCategory(data) {
  const errors = [];

  if (!data || typeof data !== 'object') {
    return ['Grievance category data must be an object'];
  }

  if (!data.id || typeof data.id !== 'string' || data.id.length === 0) {
    errors.push('id is required and must be a non-empty string');
  }

  if (!data.name || typeof data.name !== 'string' || data.name.length === 0) {
    errors.push('name is required and must be a non-empty string');
  }

  if (!data.scope || !['indian-government', 'destination-country', 'private-provider', 'consular', 'mixed'].includes(data.scope)) {
    errors.push(`scope must be one of: indian-government, destination-country, private-provider, consular, mixed`);
  }

  return errors;
}

/**
 * Create a new grievance category record with defaults.
 * @param {Object} options - Options for category creation
 * @returns {Object} Valid grievance category record
 */
export function createGrievanceCategory(options = {}) {
  const category = {
    id: options.id || `cat_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    name: options.name || 'Unknown Category',
    description: options.description || '',
    scope: options.scope || 'indian-government',
    applicableJurisdictionTypes: options.applicableJurisdictionTypes || ['indian-government'],
    indianMinistry: options.indianMinistry || '',
    destinationCountry: options.destinationCountry || '',
    evidenceRequirements: options.evidenceRequirements || [],
    source: options.source || null,
    lastReviewed: new Date().toISOString(),
    reviewerNotes: options.reviewerNotes || '',
    versionHistory: [],
  };

  const validationErrors = validateGrievanceCategory(category);
  if (validationErrors.length > 0) {
    console.error('Failed to create grievance category:', validationErrors);
    return { ...category, lastReviewed: new Date().toISOString() };
  }

  return category;
}