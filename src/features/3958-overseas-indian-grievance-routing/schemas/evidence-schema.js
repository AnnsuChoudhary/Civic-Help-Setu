/**
 * Evidence Schema v1.0.0
 * Defines the structure of evidence records for overseas Indian grievance routing.
 * 
 * Evidence items represent the documentation a citizen collects to support their
 * grievance case. Sensitive evidence is not exposed in public URLs, analytics,
 * logs, or default notifications per privacy requirements.
 */

export const EvidenceSchema = {
  /** Unique identifier for this evidence item */
  id: {
    type: 'string',
    minLength: 1,
    description: 'Unique evidence item identifier',
  },

  /** Type of evidence */
  type: {
    enum: ['identity-proof', 'address-proof', 'communication', 'financial', 'legal-document', 'forms', 'photograph', 'witness-statement', 'other'],
    type: 'string',
    description: 'Category of evidence',
  },

  /** Human-readable label */
  label: {
    type: 'string',
    minLength: 1,
    description: 'Display text shown to the user',
  },

  /** Description with guidance */
  description: {
    type: 'string',
    default: '',
    description: 'Additional guidance or requirements for this evidence',
  },

  /** Source URL or reference */
  source: {
    type: 'string',
    format: 'uri',
    default: null,
    description: 'Official source URL or reference for this evidence requirement',
  },

  /** Whether this evidence has been collected/marked as complete */
  isComplete: {
    type: 'boolean',
    default: false,
    description: 'User has indicated this evidence item is collected',
  },

  /** Sensitivity classification */
  sensitivity: {
    enum: ['public', 'internal', 'restricted', 'personal'],
    type: 'string',
    default: 'internal',
    description: 'Sensitivity level of this evidence (restricted/personal evidence not logged publicly)',
  },

  /** Whether this evidence contains personal/ sensitive data */
  containsPersonalData: {
    type: 'boolean',
    default: false,
    description: 'Whether this evidence contains personal identifiers',
  },

  /** Retention control - how long to keep this evidence */
  retentionPeriod: {
    type: 'string',
    description: 'How long to retain this evidence (e.g., "90 days", "1 year")',
  },

  /** Whether this evidence is mandatory for the case */
  isMandatory: {
    type: 'boolean',
    default: true,
    description: 'Whether this evidence is required for the grievance case',
  },

  /** Condition under which this evidence is required */
  condition: {
    type: 'string',
    default: null,
    description: 'e.g. "if applying for commercial license", "where applicable"',
  },

  /** Created timestamp */
  createdAt: {
    type: 'string',
    format: 'date-time',
    description: 'When this evidence item was first added',
  },

  /** Last updated timestamp */
  updatedAt: {
    type: 'string',
    format: 'date-time',
    description: 'When this evidence item was last updated',
  },
};

/**
 * Validate an evidence record against the schema.
 * @param {unknown} data - Data to validate
 * @returns {Array} List of validation errors (empty if valid)
 */
export function validateEvidence(data) {
  const errors = [];

  if (!data || typeof data !== 'object') {
    return ['Evidence data must be an object'];
  }

  if (!data.id || typeof data.id !== 'string' || data.id.length === 0) {
    errors.push('id is required and must be a non-empty string');
  }

  if (!data.type || !['identity-proof', 'address-proof', 'communication', 'financial', 'legal-document', 'forms', 'photograph', 'witness-statement', 'other'].includes(data.type)) {
    errors.push(`type must be one of: identity-proof, address-proof, communication, financial, legal-document, forms, photograph, witness-statement, other`);
  }

  if (!data.label || typeof data.label !== 'string' || data.label.length === 0) {
    errors.push('label is required and must be a non-empty string');
  }

  if (data.source !== undefined && data.source !== null) {
    if (typeof data.source !== 'string') {
      errors.push('source must be a string');
    } else if (!/^https?:\/\//i.test(data.source)) {
      errors.push('source must be a valid URI if provided');
    }
  }

  if (data.sensitivity !== undefined && !['public', 'internal', 'restricted', 'personal'].includes(data.sensitivity)) {
    errors.push(`sensitivity must be one of: public, internal, restricted, personal`);
  }

  return errors;
}

/**
 * Create a new evidence record with defaults.
 * @param {Object} options - Options for evidence creation
 * @returns {Object} Valid evidence record
 */
export function createEvidence(options = {}) {
  const evidence = {
    id: options.id || `ev_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    type: options.type || 'identity-proof',
    label: options.label || 'Evidence item',
    description: options.description || '',
    isComplete: options.isComplete !== undefined ? options.isComplete : false,
    sensitivity: options.sensitivity || 'internal',
    containsPersonalData: options.containsPersonalData || false,
    retentionPeriod: options.retentionPeriod || '90 days',
    isMandatory: options.isMandatory !== undefined ? options.isMandatory : true,
    condition: options.condition || null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const validationErrors = validateEvidence(evidence);
  if (validationErrors.length > 0) {
    console.error('Failed to create evidence:', validationErrors);
    return { ...evidence, updatedAt: new Date().toISOString() };
  }

  return evidence;
}