/**
 * Case Vault Schema v1.0.0
 * Defines the structure of civic case notes and document metadata records.
 * 
 * This schema supports offline-first case management with:
 * - Encrypted export capabilities
 * - Retention/expiry controls
 * - Source provenance and version tracking
 * - Redaction checklist and access controls
 */

export const CaseVaultSchema = {
  /** Unique identifier for this case record */
  id: {
    type: 'string',
    minLength: 1,
    description: 'Unique case record identifier',
  },

  /** Title/summary of the case */
  title: {
    type: 'string',
    minLength: 1,
    description: 'Case title or summary',
  },

  /** Description of the case */
  description: {
    type: 'string',
    minLength: 1,
    description: 'Detailed case description',
  },

  /** Case category/classification */
  category: {
    type: 'string',
    enum: ['grievance', 'application', 'permit', 'complaint', 'inquiry', 'other'],
    type: 'string',
    description: 'Case category',
  },

  /** Status of the case */
  status: {
    enum: ['open', 'in-review', 'resolved', 'closed', 'archived'],
    type: 'string',
    description: 'Current case status',
  },

  /** Source provenance - where the information originated */
  sourceProvenance: {
    type: 'object',
    properties: {
      /** Original source ID or URL */
      sourceId: {
        type: 'string',
        format: 'uri',
        description: 'Original source identifier or URL',
      },
      /** Source name */
      sourceName: {
        type: 'string',
        description: 'Name of the source organization or authority',
      },
      /** Date the information was first recorded */
      firstRecorded: {
        type: 'string',
        format: 'date-time',
        description: 'ISO timestamp of first recording',
      },
      /** How the source was obtained */
      acquisitionMethod: {
        enum: ['official-document', 'user-input', 'interview', 'api', 'manual-entry'],
        type: 'string',
        description: 'Method by which the source information was acquired',
      },
      /** Authentication or verification status */
      verificationStatus: {
        enum: ['verified', 'unverified', 'pending', 'disputed'],
        type: 'string',
        description: 'Verification status of the source',
      },
    },
    required: ['sourceId', 'sourceName', 'firstRecorded', 'acquisitionMethod'],
    description: 'Source provenance information for audit trail',
  },

  /** Version history - tracking all changes */
  versionHistory: {
    type: 'array',
    items: {
      version: {
        type: 'string',
        description: 'Version string (e.g., "1.0.0")',
      },
      /** When this version was created */
      createdAt: {
        type: 'string',
        format: 'date-time',
        description: 'ISO timestamp of version creation',
      },
      /** Who created this version */
      createdBy: {
        type: 'string',
        description: 'User or system that created this version',
      },
      /** Changes summary between this and previous version */
      changes: {
        type: 'string',
        description: 'Summary of changes made in this version',
      },
      /** Reviewer decisions for this version */
      reviewerDecisions: {
        type: 'array',
        items: {
          decision: {
            type: 'string',
            enum: ['approve', 'reject', 'redact', 'modify', 'escalate'],
            description: 'The reviewer decision',
          },
          reason: {
            type: 'string',
            description: 'Reason for the decision',
          },
          at: {
            type: 'string',
            format: 'date-time',
            description: 'ISO timestamp of the decision',
          },
          by: {
            type: 'string',
            description: 'Who made the decision',
          },
        },
        description: 'List of reviewer decisions for this version',
      },
    },
    default: [],
    description: 'Version history for this case record',
  },

  /** Encrypted export configuration */
  exportConfig: {
    type: 'object',
    properties: {
      /** Whether encrypted export is enabled */
      enabled: {
        type: 'boolean',
        default: false,
        description: 'Whether encrypted export is enabled for this case',
      },
      /** Encryption key identifier (reference, not the key itself) */
      keyId: {
        type: 'string',
        description: 'Reference to the encryption key used',
      },
      /** Export format preferences */
      format: {
        type: 'string',
        enum: ['json', 'pdf', 'encrypted-bundle'],
        description: 'Preferred export format',
      },
      /** Expiry time for the export link */
      expiryTime: {
        type: 'string',
        format: 'date-time',
        description: 'ISO timestamp when the export link expires',
      },
      /** Number of times the export can be downloaded */
      downloadCount: {
        type: 'integer',
        minimum: 0,
        description: 'Number of times the export bundle can be downloaded',
      },
    },
    required: ['enabled'],
    description: 'Configuration for encrypted export of case data',
  },

  /** Retention and expiry controls */
  retention: {
    type: 'object',
    properties: {
      /** Whether auto-expiry is enabled */
      autoExpiry: {
        type: 'boolean',
        default: false,
        description: 'Whether the case should automatically expire',
      },
      /** Expiry duration in days */
      expiryDurationDays: {
        type: 'integer',
        minimum: 1,
        description: 'Number of days until automatic expiry',
      },
      /** Date the case should expire */
      expiryDate: {
        type: 'string',
        format: 'date',
        description: 'Specific date when the case expires',
      },
      /** Whether reminders are sent before expiry */
      reminderEnabled: {
        type: 'boolean',
        default: true,
        description: 'Whether expiry reminders should be sent',
      },
      /** Days before expiry to send first reminder */
      firstReminderDays: {
        type: 'integer',
        minimum: 1,
        description: 'Days before expiry to send the first reminder',
      },
      /** Days before expiry to send second reminder */
      secondReminderDays: {
        type: 'integer',
        minimum: 1,
        description: 'Days before expiry to send the second reminder',
      },
    },
    required: ['autoExpiry'],
    description: 'Retention and expiry control configuration',
  },

  /** Redaction checklist - items that have been redacted */
  redactionChecklist: {
    type: 'array',
    items: {
      fieldName: {
        type: 'string',
        description: 'Name of the field/sensitive data item',
      },
      /** Whether this field has been redacted */
      redacted: {
        type: 'boolean',
        description: 'Whether the field has been redacted',
      },
      /** Reason for redaction */
      redactionReason: {
        type: 'string',
        description: 'Reason why this field was redacted',
      },
      /** Who performed the redaction */
      redactedBy: {
        type: 'string',
        description: 'User or system that performed the redaction',
      },
      /** When the redaction was performed */
      redactedAt: {
        type: 'string',
        format: 'date-time',
        description: 'ISO timestamp of when redaction was performed',
      },
    },
    default: [],
    description: 'Redaction checklist for sensitive information',
  },

  /** Access control and role information */
  accessControl: {
    type: 'object',
    properties: {
      /** Who can view this case */
      canView: {
        type: 'array',
        items: { type: 'string' },
        description: 'List of role IDs or user IDs allowed to view',
      },
      /** Who can edit this case */
      canEdit: {
        type: 'array',
        items: { type: 'string' },
        description: 'List of role IDs or user IDs allowed to edit',
      },
      /** Who can export this case */
      canExport: {
        type: 'array',
        items: { type: 'string' },
        description: 'List of role IDs or user IDs allowed to export',
      },
    },
    description: 'Access control configuration',
  },

  /** Timestamps */
  createdAt: {
    type: 'string',
    format: 'date-time',
    description: 'ISO timestamp of when the case was created',
  },

  updatedAt: {
    type: 'string',
    format: 'date-time',
    description: 'ISO timestamp of when the case was last updated',
  },

  /** Flag indicating if the data is stale (offline and not recently verified) */
  isStale: {
    type: 'boolean',
    default: false,
    description: 'Whether the case data is stale (offline and not recently verified)',
  },
};

/**
 * Validate a case vault record against the schema.
 * @param {unknown} data - Data to validate
 * @returns {Array} List of validation errors (empty if valid)
 */
export function validateCaseVault(data) {
  const errors = [];

  if (!data || typeof data !== 'object') {
    return ['Case vault data must be an object'];
  }

  if (!data.id || typeof data.id !== 'string' || data.id.length === 0) {
    errors.push('id is required and must be a non-empty string');
  }

  if (!data.title || typeof data.title !== 'string' || data.title.length === 0) {
    errors.push('title is required and must be a non-empty string');
  }

  if (!data.description || typeof data.description !== 'string' || data.description.length === 0) {
    errors.push('description is required and must be a non-empty string');
  }

  if (!data.category || !['grievance', 'application', 'permit', 'complaint', 'inquiry', 'other'].includes(data.category)) {
    errors.push(`category must be one of: grievance, application, permit, complaint, inquiry, other`);
  }

  if (!data.status || !['open', 'in-review', 'resolved', 'closed', 'archived'].includes(data.status)) {
    errors.push(`status must be one of: open, in-review, resolved, closed, archived`);
  }

  // Validate sourceProvenance
  if (data.sourceProvenance) {
    const sp = data.sourceProvenance;
    if (!sp.sourceId || typeof sp.sourceId !== 'string' || sp.sourceId.length === 0) {
      errors.push('sourceProvenance.sourceId is required and must be a non-empty string');
    }
    if (!sp.sourceName || typeof sp.sourceName !== 'string' || sp.sourceName.length === 0) {
      errors.push('sourceProvenance.sourceName is required and must be a non-empty string');
    }
    if (!sp.firstRecorded || typeof sp.firstRecorded !== 'string') {
      errors.push('sourceProvenance.firstRecorded is required and must be a date-time string');
    }
    if (!sp.acquisitionMethod || !['official-document', 'user-input', 'interview', 'api', 'manual-entry'].includes(sp.acquisitionMethod)) {
      errors.push('sourceProvenance.acquisitionMethod must be one of: official-document, user-input, interview, api, manual-entry');
    }
  } else {
    errors.push('sourceProvenance is required');
  }

  // Validate versionHistory
  if (data.versionHistory && !Array.isArray(data.versionHistory)) {
    errors.push('versionHistory must be an array');
  }

  // Validate exportConfig
  if (data.exportConfig) {
    const ec = data.exportConfig;
    if (ec.enabled && !ec.keyId) {
      errors.push('exportConfig.keyId is required when exportConfig.enabled is true');
    }
    if (ec.format && !['json', 'pdf', 'encrypted-bundle'].includes(ec.format)) {
      errors.push('exportConfig.format must be one of: json, pdf, encrypted-bundle');
    }
  } else {
    errors.push('exportConfig is required');
  }

  // Validate retention
  if (data.retention) {
    const ret = data.retention;
    if (ret.autoExpiry && ret.expiryDurationDays && ret.expiryDurationDays < 1) {
      errors.push('retention.expiryDurationDays must be at least 1 when autoExpiry is true');
    }
    if (ret.firstReminderDays && ret.firstReminderDays < 1) {
      errors.push('retention.firstReminderDays must be at least 1');
    }
    if (ret.secondReminderDays && ret.secondReminderDays < 1) {
      errors.push('retention.secondReminderDays must be at least 1');
    }
  } else {
    errors.push('retention is required');
  }

  // Validate redactionChecklist
  if (data.redactionChecklist && !Array.isArray(data.redactionChecklist)) {
    errors.push('redactionChecklist must be an array');
  }

  // Validate accessControl
  if (data.accessControl) {
    const ac = data.accessControl;
    if (ac.canView && !Array.isArray(ac.canView)) {
      errors.push('accessControl.canView must be an array');
    }
    if (ac.canEdit && !Array.isArray(ac.canEdit)) {
      errors.push('accessControl.canEdit must be an array');
    }
    if (ac.canExport && !Array.isArray(ac.canExport)) {
      errors.push('accessControl.canExport must be an array');
    }
  } else {
    errors.push('accessControl is required');
  }

  return errors;
}

/**
 * Create a new case vault record with defaults.
 * @param {Object} options - Options for case vault creation
 * @returns {Object} Valid case vault record
 */
export function createCaseVault(options = {}) {
  const now = new Date().toISOString();

  const caseVault = {
    id: options.id || `case_vault_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    title: options.title || 'New Civic Case',
    description: options.description || '',
    category: options.category || 'grievance',
    status: options.status || 'open',
    sourceProvenance: {
      sourceId: options.sourceId || `source_${Date.now()}`,
      sourceName: options.sourceName || 'Unknown Source',
      firstRecorded: options.firstRecorded || now,
      acquisitionMethod: options.acquisitionMethod || 'user-input',
      verificationStatus: options.verificationStatus || 'unverified',
    },
    versionHistory: [
      {
        version: '1.0.0',
        createdAt: now,
        createdBy: options.createdBy || 'system',
        changes: 'Initial case record creation',
      },
    ],
    exportConfig: {
      enabled: options.exportConfigEnabled !== undefined ? options.exportConfigEnabled : false,
      keyId: options.exportConfigKeyId,
      format: options.exportConfigFormat,
      expiryTime: options.exportConfigExpiryTime,
      downloadCount: options.exportConfigDownloadCount,
    },
    retention: {
      autoExpiry: options.retentionAutoExpiry !== undefined ? options.retentionAutoExpiry : false,
      expiryDurationDays: options.retentionExpiryDurationDays || 30,
    },
    redactionChecklist: options.redactionChecklist || [],
    accessControl: {
      canView: options.accessCanView || [],
      canEdit: options.accessCanEdit || [],
      canExport: options.accessCanExport || [],
    },
    createdAt: now,
    updatedAt: now,
    isStale: options.isStale !== undefined ? options.isStale : false,
  };

  const validationErrors = validateCaseVault(caseVault);
  if (validationErrors.length > 0) {
    console.error('Failed to create case vault:', validationErrors);
    return { ...caseVault, lastVerified: new Date().toISOString() };
  }

  return caseVault;
}

/**
 * Create a new version of a case vault record.
 * @param {Object} currentCase - Current case vault record
 * @param {Object} options - Options for version creation
 * @param {Object} options.changes - Summary of changes
 * @param {Object} options.reviewerDecisions - Reviewer decisions for this version
 * @param {Object} options.createdBy - Who created this version
 * @returns {Object} Updated case vault record with new version
 */
export function createVersion(currentCase, options = {}) {
  const now = new Date().toISOString();
  const newVersion = {
    version: `${currentCase.versionHistory.length + 1}.0.0`,
    createdAt: now,
    createdBy: options.createdBy || 'system',
    changes: options.changes || 'No changes described',
    reviewerDecisions: options.reviewerDecisions || [],
  };

  const updatedCase = {
    ...currentCase,
    versionHistory: [...currentCase.versionHistory, newVersion],
    updatedAt: now,
  };

  return updatedCase;
}

export default {
  CaseVaultSchema,
  validateCaseVault,
  createCaseVault,
  createVersion,
};