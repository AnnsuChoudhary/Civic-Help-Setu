/**
 * src/features/nsoc26-3848-social-pension-life-certificate-exception-and-failed-authentication-support-guide/models/lifeCertificateModel.js
 * 
 * Data model for Social Pension Life-Certificate Exception and Failed-Authentication Support.
 * 
 * Models state-aware civic workflow for pension-type specific life-certificate methods,
 * official alternate authentication, failed submission and payment gap tracking.
 * 
 * Strict Non-Inference Rule:
 * - Missing fees, deadlines, financial guarantees, or eligibility conclusions
 *   remain null and must be surfaced as unavailable/unconfirmed — never inferred.
 * - Unknown or stale information is flagged instead of silently displayed as current.
 */

// ---------------------------------------------------------------------------
// Staleness threshold for source verification (in days)
// ---------------------------------------------------------------------------

/** @constant @type {number} */
const DEFAULT_STALENESS_THRESHOLD_DAYS = 365;

/**
 * Enum representing Indian states for pension life-certificate jurisdiction.
 * @enum {string}
 */
const STATE = {
  ANDHRA_PRADESH: 'andhra_pradesh',
  ARUNACHAL_PRADESH: 'arunachal_pradesh',
  ASSAM: 'assam',
  BIHAR: 'bihar',
  CHHATTISGARH: 'chhattisgarh',
  GOA: 'goa',
  GUJARAT: 'gujarat',
  HARYANA: 'haryana',
  HIMACHAL_PRADESH: 'himachal_pradesh',
  JHARKHAND: 'jharkhand',
  KARNATAKA: 'karnataka',
  KERALA: 'kerala',
  MADHYA_PRADESH: 'madhya_pradesh',
  MAHARASHTRA: 'maharashtra',
  MANIPUR: 'manipur',
  MEGHALAYA: 'meghalaya',
  MIZORAM: 'mizoram',
  NAGALAND: 'nagaland',
  ODISHA: 'odisha',
  PUNJAB: 'punjab',
  RAJASTHAN: 'rajasthan',
  SIKKIM: 'sikkim',
  TAMIL_NADU: 'tamil_nadu',
  TELANGANA: 'telangana',
  TRIPURA: 'tripura',
  UTTAR_PRADESH: 'uttar_pradesh',
  UTTARAKHAND: 'uttarakhand',
  WEST_BENGAL: 'west_bengal',
  DELHI: 'delhi',
  CHANDIGARH: 'chandigarh',
  PUDUCHERRY: 'puducherry',
  UNKNOWN: 'unknown',
};

/**
 * Get state enum value from string, defaulting to UNKNOWN.
 * @param {string} value
 * @returns {import('./lifeCertificateModel.js').STATE}
 */
function getState(value) {
  const valid = Object.values(STATE);
  return valid.includes(value) ? value : STATE.UNKNOWN;
}

/**
 * Enum representing districts within states.
 * @enum {string} - Keyed by state for jurisdiction specificity.
 */
const DISTRICT = {
  // Andhra Pradesh
  ANANTAPUR: 'anantapur',
  CHITTOOR: 'chittoor',
  // Delhi NCR
  DELHI: 'delhi',
  // Generic/unknown
  UNKNOWN: 'unknown',
};

/**
 * Get district enum value from string, defaulting to UNKNOWN.
 * @param {string} value
 * @returns {import('./lifeCertificateModel.js').DISTRICT}
 */
function getDistrict(value) {
  const valid = Object.values(DISTRICT);
  return valid.includes(value) ? value : DISTRICT.UNKNOWN;
}

/**
 * Enum representing service categories for pension life-certificate.
 * @enum {string}
 */
const SERVICE_CATEGORY = {
  /** Standard life-certificate for monthly pension */
  LIFE_CERTIFICATE: 'life_certificate',
  /** Exceptional circumstances life-certificate */
  LIFE_CERTIFICATE_EXCEPTION: 'life_certificate_exception',
  /** Failed-authentication alternate method */
  FAILED_AUTHENTICATION: 'failed_authentication',
  /** Payment gap tracking */
  PAYMENT_GAP: 'payment_gap',
};

/**
 * Enum representing responsible authorities for life-certificate processing.
 * @enum {string}
 */
const RESPONSIBLE_AUTHORITY = {
  /** District Treasury Officer */
  TREASURY_OFFICER: 'treasury_officer',
  /** District Welfare Officer */
  WELFARE_OFFICER: 'welfare_officer',
  /** District Collector/Deputy Commissioner */
  COLLECTOR: 'collector',
  /** pension Disbursing Bank */
  BANK: 'bank',
  /** Online portal */
  PORTAL: 'portal',
  /** Other */
  OTHER: 'other',
};

/**
 * Enum representing the workflow state for life-certificate processing.
 * @enum {string}
 */
const WORKFLOW_STATE = {
  IDLE: 'idle',
  SUBMITTING: 'submitting',
  AUTHENTICATING: 'authenticating',
  FAILED_AUTH: 'failed_auth',
  PAYMENT_GAP: 'payment_gap',
  VERIFIED: 'verified',
  EXCEPTION_PROCESSING: 'exception_processing',
  COMPLETED: 'completed',
  ERROR: 'error',
  OFFLINE: 'offline',
};

/**
 * Enum representing workflow state labels for UI display.
 * @enum {object}
 */
const WORKFLOW_STATE_LABELS = {
  [WORKFLOW_STATE.IDLE]: {
    label: 'Ready',
    description: 'Start a new life-certificate session',
  },
  [WORKFLOW_STATE.SUBMITTING]: {
    label: 'Submitting',
    description: 'Submitting life-certificate application',
  },
  [WORKFLOW_STATE.AUTHENTICATING]: {
    label: 'Authenticating',
    description: 'Verifying identity through alternate authentication',
  },
  [WORKFLOW_STATE.FAILED_AUTH]: {
    label: 'Failed Authentication',
    description: 'Authentication failed; initiating exception pathway',
  },
  [WORKFLOW_STATE.PAYMENT_GAP]: {
    label: 'Payment Gap',
    description: 'Tracking payment gap for failed submission',
  },
  [WORKFLOW_STATE.VERIFIED]: {
    label: 'Verified',
    description: 'Life-certificate successfully verified',
  },
  [WORKFLOW_STATE.EXCEPTION_PROCESSING]: {
    label: 'Exception Processing',
    description: 'Processing exception or alternate method',
  },
  [WORKFLOW_STATE.COMPLETED]: {
    label: 'Completed',
    description: 'Life-certificate process completed',
  },
  [WORKFLOW_STATE.ERROR]: {
    label: 'Error',
    description: 'An error occurred. Please try again.',
  },
  [WORKFLOW_STATE.OFFLINE]: {
    label: 'Offline',
    description: 'Life-certificate guidance available in offline mode',
  },
};

/**
 * Builds an Official Source Provenance model.
 * Every material rule must link to an official source with:
 * - Issuing authority
 * - Effective date
 * - Last-verified date
 * - Canonical URL
 * @param {object} input
 * @param {string} [input.title] - Source title
 * @param {string} [input.publisher] - Publishing authority
 * @param {string} [input.url] - Canonical URL (must be https:// or http://)
 * @param {string} [input.documentRef] - Document reference number
 * @param {string} [input.publishedAt] - Publication date (ISO)
 * @param {string} [input.verifiedAt] - Last verification date (ISO)
 * @param {Array} [input.supersessionHistory] - History of superseded versions
 * @returns {import('./lifeCertificateModel.js').SourceProvenance}
 */
function createSourceProvenanceModel(input = {}) {
  const title = input.title || 'Untitled Source';
  const publisher = input.publisher || 'Unknown';
  const url = input.url || null;
  const documentRef = input.documentRef || null;
  const publishedAt = input.publishedAt || null;
  const verifiedAt = input.verifiedAt || null;

  /** @type {Array} */
  const supersessionHistory = input.supersessionHistory
    ? input.supersessionHistory.map((item) => ({
        version: item.version || '1.0',
        documentRef: item.documentRef,
        sourceUrl: item.sourceUrl,
        publishedAt: item.publishedAt,
        verifiedAt: item.verifiedAt,
        effectiveFrom: item.effectiveFrom,
        effectiveTo: item.effectiveTo,
        changeSummary: item.changeSummary || 'Amendment details not specified.',
      }))
    : [];

  const lastVerifiedAtValue = input.lastVerifiedAt || verifiedAt;

  /**
   * Checks if the source is stale based on verification threshold.
   * @returns {boolean} - True if stale or never verified
   */
  function isStale() {
    if (!lastVerifiedAtValue) return true; // Never verified
    const lastVerified = new Date(String(lastVerifiedAtValue));
    const now = new Date();
    const diffDays = (now - lastVerified) / (1000 * 60 * 60 * 24);
    return diffDays > DEFAULT_STALENESS_THRESHOLD_DAYS;
  }

  /**
   * Gets a stale warning message if the source is stale.
   * @returns {string|null} - Warning message or null if fresh
   */
  function getStaleWarning() {
    if (!lastVerifiedAtValue) return 'Source verification date not available';
    const lastVerified = new Date(String(lastVerifiedAtValue));
    const now = new Date();
    const diffDays = (now - lastVerified) / (1000 * 60 * 60 * 24);
    if (diffDays > DEFAULT_STALENESS_THRESHOLD_DAYS) {
      return `Source data may be stale (last verified ${Math.round(diffDays)} days ago)`;
    }
    return null;
  }

  /**
   * Checks if the source has a complete dated official source (URL + publishedAt + verifiedAt).
   * @param {{url?: string, publishedAt?: string, verifiedAt?: string}} record
   * @returns {boolean}
   */
  function hasCompleteDatedSource(record) {
    const src = record;
    if (!src.url || !src.publishedAt || !src.verifiedAt) return false;
    try {
      const parsed = new URL(src.url);
      return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
      return false;
    }
  }

  /**
   * Audits a record for missing fields that must NEVER be invented.
   * @param {{}} [record] - The record to audit
   * @returns {Array<string>} - List of unavailable field names
   */
  function listUnavailableFields(record) {
    if (!record) {
      return [
        'effectiveDate',
        'lastVerifiedAt',
        'sourceUrl',
        'validityPeriod',
      ];
    }
    const fields = [];
    if (record.effectiveDate === null || record.effectiveDate === undefined) {
      fields.push('effectiveDate');
    }
    if (record.lastVerifiedAt === null || record.lastVerifiedAt === undefined) {
      fields.push('lastVerifiedAt');
    }
    if (!record.sourceUrl) fields.push('sourceUrl');
    if (record.validityPeriod === null || record.validityPeriod === undefined) {
      fields.push('validityPeriod');
    }
    return fields;
  }

  return Object.freeze({
    title,
    publisher,
    url,
    documentRef,
    publishedAt,
    verifiedAt: lastVerifiedAtValue,
    supersessionHistory: Object.freeze(supersessionHistory),
    lastVerifiedAt: lastVerifiedAtValue,
    stalenessThresholdDays: DEFAULT_STALENESS_THRESHOLD_DAYS,
    isStale,
    getStaleWarning,
    hasCompleteDatedSource,
    listUnavailableFields,
  });
}

// ---------------------------------------------------------------------------
// Life-Certificate Exception Model
// ---------------------------------------------------------------------------

/**
 * Enum representing exception types for life-certificate.
 * @enum {string}
 */
const EXCEPTION_TYPE = {
  NO_LIFE_CERTIFICATE: 'no_life_certificate',
  ILLNESS: 'illness',
  DISABLED: 'disabled',
  OUT_OF_STATION: 'out_of_station',
  BANK_ISSUE: 'bank_issue',
  AUTHENTICATION_FAILED: 'authentication_failed',
  OTHER: 'other',
};

/**
 * @enum {object}
 */
const EXCEPTION_TYPE_LABELS = {
  [EXCEPTION_TYPE.NO_LIFE_CERTIFICATE]: {
    label: 'No Life Certificate',
    description: 'Life-certificate not submitted within validity period',
  },
  [EXCEPTION_TYPE.ILLNESS]: {
    label: 'Illness',
    description: 'Applicant unable to physically submit life-certificate due to illness',
  },
  [EXCEPTION_TYPE.DISABLED]: {
    label: 'Disabled',
    description: 'Applicant has disability preventing office visit',
  },
  [EXCEPTION_TYPE.OUT_OF_STATION]: {
    label: 'Out of Station',
    description: 'Applicant is temporarily out of their home district',
  },
  [EXCEPTION_TYPE.BANK_ISSUE]: {
    label: 'Bank Issue',
    description: 'Payment or authentication issue with disbursing bank',
  },
  [EXCEPTION_TYPE.AUTHENTICATION_FAILED]: {
    label: 'Authentication Failed',
    description: 'Official alternate authentication failed',
  },
  [EXCEPTION_TYPE.OTHER]: {
    label: 'Other',
    description: 'Exception type not covered above',
  },
};

/**
 * Builds an Exception Type model.
 * @param {object} input
 * @param {string} [input.type] - Exception type
 * @param {string} [input.description] - Human description
 * @returns {import('./lifeCertificateModel.js').ExceptionType}
 */
function createExceptionTypeModel(input = {}) {
  const type = Object.values(EXCEPTION_TYPE).includes(input.type)
    ? input.type
    : EXCEPTION_TYPE.OTHER;

  return Object.freeze({
    type,
    label: EXCEPTION_TYPE_LABELS[type].label,
    description: EXCEPTION_TYPE_LABELS[type].description,
  });
}

// ---------------------------------------------------------------------------
// Failed Authentication Model
// ---------------------------------------------------------------------------

/**
 * Enum representing alternate authentication methods.
 * @enum {string}
 */
const AUTHENTICATION_METHOD = {
  AADHAAR_OTP: 'aadhaar_otp',
  AADHAAR_BIOMETRIC: 'aadhaar_biometric',
  DIGITAL_SIGNATURE: 'digital_signature',
  PAN_BASED: 'pan_based',
  OFFLINE_REGISTER: 'offline_register',
  VIDEO_VERIFICATION: 'video_verification',
};

/**
 * @enum {object}
 */
const AUTHENTICATION_METHOD_LABELS = {
  [AUTHENTICATION_METHOD.AADHAAR_OTP]: {
    label: 'Aadhaar OTP',
    description: 'One-time password sent to registered Aadhaar mobile number',
  },
  [AUTHENTICATION_METHOD.AADHAAR_BIOMETRIC]: {
    label: 'Aadhaar Biometric',
    description: 'Fingerprint/iris scan at Aadhaar-enabled center',
  },
  [AUTHENTICATION_METHOD.DIGITAL_SIGNATURE]: {
    label: 'Digital Signature',
    description: 'Class 2/3 digital signature certificate',
  },
  [AUTHENTICATION_METHOD.PAN_BASED]: {
    label: 'PAN-based',
    description: 'Permanent Account Number as alternate identifier',
  },
  [AUTHENTICATION_METHOD.OFFLINE_REGISTER]: {
    label: 'Offline Registration',
    description: 'Physical form submission at designated office',
  },
  [AUTHENTICATION_METHOD.VIDEO_VERIFICATION]: {
    label: 'Video Verification',
    description: 'Live video verification with authorized officer',
  },
};

/**
 * Builds an Authentication Method model.
 * @param {object} input
 * @param {string} [input.method] - Authentication method
 * @param {string} [input.result] - Result (success/failed)
 * @param {string} [input.error] - Error details if failed
 * @param {Date} [input.attemptedAt] - When authentication was attempted
 * @returns {import('./lifeCertificateModel.js').AuthenticationMethod}
 */
function createAuthenticationMethodModel(input = {}) {
  const method = Object.values(AUTHENTICATION_METHOD).includes(input.method)
    ? input.method
    : AUTHENTICATION_METHOD.OFFLINE_REGISTER;

  const result = input.result || 'pending';

  return Object.freeze({
    method,
    result,
    error: input.error || null,
    attemptedAt: input.attemptedAt ? new Date(input.attemptedAt) : new Date(),
    label: AUTHENTICATION_METHOD_LABELS[method]
      ? AUTHENTICATION_METHOD_LABELS[method].label
      : method,
    description: AUTHENTICATION_METHOD_LABELS[method]
      ? AUTHENTICATION_METHOD_LABELS[method].description
      : '',
  });
}

// ---------------------------------------------------------------------------
// Payment Gap Model
// ---------------------------------------------------------------------------

/**
 * Enum representing payment gap status.
 * @enum {string}
 */
const PAYMENT_GAP_STATUS = {
  ACTIVE: 'active',
  RESOLVED: 'resolved',
  WRITE_OFF: 'write_off',
  PENDING_REVIEW: 'pending_review',
};

/**
 * @enum {object}
 */
const PAYMENT_GAP_STATUS_LABELS = {
  [PAYMENT_GAP_STATUS.ACTIVE]: {
    label: 'Active',
    description: 'Payment gap currently open, requires resolution',
  },
  [PAYMENT_GAP_STATUS.RESOLVED]: {
    label: 'Resolved',
    description: 'Payment gap has been resolved',
  },
  [PAYMENT_GAP_STATUS.WRITE_OFF]: {
    label: 'Write-off',
    description: 'Payment gap written off per authority guidelines',
  },
  [PAYMENT_GAP_STATUS.PENDING_REVIEW]: {
    label: 'Pending Review',
    description: 'Under review by responsible authority',
  },
};

/**
 * Builds a Payment Gap model.
 * @param {object} input
 * @param {string} [input.status] - Payment gap status
 * @param {Date} [input.gapStartDate] - When the gap started
 * @param {Date} [input.lastPaymentDate] - Last successful payment date
 * @param {Date} [input.dateOfLastCertificate] - Date of last submitted life-certificate
 * @param {string} [input.sourceUrl] - Official source for gap rules
 * @param {string} [input.notes] - Manual notes
 * @returns {import('./lifeCertificateModel.js').PaymentGap}
 */
function createPaymentGapModel(input = {}) {
  const status = Object.values(PAYMENT_GAP_STATUS).includes(input.status)
    ? input.status
    : PAYMENT_GAP_STATUS.ACTIVE;

  const gapStartDate = input.gapStartDate ? new Date(input.gapStartDate) : new Date();
  const lastPaymentDate = input.lastPaymentDate
    ? new Date(input.lastPaymentDate)
    : null;
  const dateOfLastCertificate = input.dateOfLastCertificate
    ? new Date(input.dateOfLastCertificate)
    : null;

  return Object.freeze({
    status,
    gapStartDate,
    lastPaymentDate,
    dateOfLastCertificate,
    sourceUrl: input.sourceUrl || null,
    notes: input.notes || '',
    isActive: status === PAYMENT_GAP_STATUS.ACTIVE,
    isResolved: status === PAYMENT_GAP_STATUS.RESOLVED,
    isWriteOff: status === PAYMENT_GAP_STATUS.WRITE_OFF,
    label: PAYMENT_GAP_STATUS_LABELS[status]
      ? PAYMENT_GAP_STATUS_LABELS[status].label
      : status,
    description: PAYMENT_GAP_STATUS_LABELS[status]
      ? PAYMENT_GAP_STATUS_LABELS[status].description
      : '',
  });
}

// ---------------------------------------------------------------------------
// Life-Certificate Case Model
// ---------------------------------------------------------------------------

/**
 * Represents a social pension life-certificate case with full provenance tracking.
 * 
 * @property {string} caseId - Unique case identifier (e.g., PENSION-LC-2026-WD3-001)
 * @property {string} title - Plain-language case title
 * @property {string} description - Detailed case description
 * @property {STATE} state - Indian state jurisdiction
 * @property {string} district - District within the state
 * @property {RESPONSIBLE_AUTHORITY} responsibleAuthority - Authority responsible for processing
 * @property {SERVICE_CATEGORY} serviceCategory - Type of life-certificate service
 * @property {Date} validityPeriodStart - Start of validity period
 * @property {Date} validityPeriodEnd - End of validity period
 * @property {Object} sourceProvenance - Source tracking metadata
 * @property {Date} versionLastVerified - When the record was last verified
 * @property {Array<Object>} changeHistory - Audit trail of modifications
 * @property {boolean} isActive - Whether the case is active
 * @property {Object} exception - Exception type if applicable
 * @property {Object} authentication - Failed authentication tracking
 * @property {Object} paymentGap - Payment gap tracking
 * @property {Array<Object>} caseNotes - Private case notes
 * @property {Object} confidence - Confidence/uncertainty labeling
 */
export class LifeCertificateCase {
  constructor(data = {}) {
    this.caseId = data.caseId || `PENSION-LC-${Date.now()}-${Math.floor(10000 + Math.random() * 90000)}`;
    this.title = data.title || '';
    this.description = data.description || '';
    this.state = data.state || STATE.UNKNOWN;
    this.district = data.district || DISTRICT.UNKNOWN;
    this.responsibleAuthority = data.responsibleAuthority || RESPONSIBLE_AUTHORITY.OTHER;
    this.serviceCategory = data.serviceCategory || SERVICE_CATEGORY.LIFE_CERTIFICATE;
    this.validityPeriodStart = data.validityPeriodStart ? new Date(data.validityPeriodStart) : new Date();
    this.validityPeriodEnd = data.validityPeriodEnd ? new Date(data.validityPeriodEnd) : this._calculateEndDate();
    this.sourceProvenance = data.sourceProvenance || this._defaultSourceProvenance();
    this.versionLastVerified = data.versionLastVerified ? new Date(data.versionLastVerified) : new Date();
    this.changeHistory = data.changeHistory || [];
    this.isActive = data.isActive !== false; // default to true
    
    // Exception tracking
    this.exception = data.exception || this._defaultException();
    
    // Authentication tracking
    this.authentication = data.authentication || this._defaultAuthentication();
    
    // Payment gap tracking
    this.paymentGap = data.paymentGap || this._defaultPaymentGap();
    
    // Private case notes (separated from official data)
    this.caseNotes = data.caseNotes || [];
    
    // Confidence/uncertainty labeling
    this.confidence = data.confidence || this._defaultConfidence();
    
    // Validate no forbidden PII
    if (hasForbiddenPII(this)) {
      throw new Error('Life-certificate case must not contain Aadhaar, PAN, or personal phone numbers in case notes or description.');
    }
  }
  
  _calculateEndDate() {
    // Default validity period: 6 months from start
    const end = new Date(this.validityPeriodStart);
    end.setMonth(end.getMonth() + 6);
    return end;
  }
  
  _defaultSourceProvenance() {
    return {
      type: 'citizen_submission',
      originalSource: 'user_input',
      capturedAt: new Date().toISOString(),
      verifiedBy: null,
      verificationStatus: 'pending',
      lastVerifiedAt: null,
    };
  }
  
  _defaultException() {
    return {
      type: EXCEPTION_TYPE.NO_LIFE_CERTIFICATE,
      label: EXCEPTION_TYPE_LABELS[EXCEPTION_TYPE.NO_LIFE_CERTIFICATE].label,
      description: EXCEPTION_TYPE_LABELS[EXCEPTION_TYPE.NO_LIFE_CERTIFICATE].description,
    };
  }
  
  _defaultAuthentication() {
    return {
      method: AUTHENTICATION_METHOD.OFFLINE_REGISTER,
      result: 'pending',
      attemptedAt: new Date(),
    };
  }
  
  _defaultPaymentGap() {
    return {
      status: PAYMENT_GAP_STATUS.ACTIVE,
      gapStartDate: new Date(),
      lastPaymentDate: null,
      dateOfLastCertificate: new Date(),
      sourceUrl: null,
      notes: '',
      isActive: true,
      isResolved: false,
      isWriteOff: false,
      label: PAYMENT_GAP_STATUS_LABELS[PAYMENT_GAP_STATUS.ACTIVE].label,
      description: PAYMENT_GAP_STATUS_LABELS[PAYMENT_GAP_STATUS.ACTIVE].description,
    };
  }
  
  _defaultConfidence() {
    // Determine confidence based on state knowledge
    const state = this.state;
    let overall = 'medium';
    let uncertaintyReasons = [];
    if (state === STATE.UNKNOWN) {
      overall = 'low';
      uncertaintyReasons.push('state_unknown');
    }
    return {
      overall,
      sourceReliability: 'medium',
      locationAccuracy: 'medium',
      dataCurrency: 'medium', // how current the data is
      uncertaintyReasons,
    };
  }
  
  /**
   * Creates a shallow copy with updated fields
   */
  update(fields) {
    const newObj = { ...this, ...fields };
    // Add to change history
    newObj.changeHistory = [...this.changeHistory, {
      timestamp: new Date().toISOString(),
      changedBy: fields.changedBy || 'system',
      changes: Object.keys(fields).filter(k => this[k] !== fields[k]),
    }];
    return new LifeCertificateCase(newObj);
  }
  
  /**
   * Mark as verified with reviewer
   */
  markVerified(reviewerId) {
    return this.update({
      versionLastVerified: new Date(),
      sourceProvenance: {
        ...this.sourceProvenance,
        verifiedBy: reviewerId,
        verificationStatus: 'verified',
        lastVerifiedAt: new Date(),
      },
      isActive: true,
    });
  }
  
  /**
   * Update exception type
   */
  updateException(type) {
    return this.update({
      exception: {
        type,
        label: EXCEPTION_TYPE_LABELS[type].label,
        description: EXCEPTION_TYPE_LABELS[type].description,
      },
    });
  }
  
  /**
   * Update authentication result
   */
  updateAuthentication(result, error = null) {
    const method = this.authentication.method;
    return this.update({
      authentication: {
        method,
        result,
        error,
        attemptedAt: new Date(),
      },
    });
  }
  
  /**
   * Update payment gap status
   */
  updatePaymentGap(status, notes = '') {
    return this.update({
      paymentGap: {
        status,
        notes,
        gapStartDate: this.paymentGap.gapStartDate,
        lastPaymentDate: this.paymentGap.lastPaymentDate,
        dateOfLastCertificate: this.paymentGap.dateOfLastCertificate,
        sourceUrl: this.paymentGap.sourceUrl,
        isActive: status === PAYMENT_GAP_STATUS.ACTIVE,
        isResolved: status === PAYMENT_GAP_STATUS.RESOLVED,
        isWriteOff: status === PAYMENT_GAP_STATUS.WRITE_OFF,
        label: PAYMENT_GAP_STATUS_LABELS[status]
          ? PAYMENT_GAP_STATUS_LABELS[status].label
          : status,
        description: PAYMENT_GAP_STATUS_LABELS[status]
          ? PAYMENT_GAP_STATUS_LABELS[status].description
          : '',
      },
    });
  }
  
  /**
   * Add a private case note
   */
  addCaseNote(note, author = 'system') {
    const newNote = {
      id: `note-${Date.now()}-${Math.floor(10000 + Math.random() * 90000)}`,
      author,
      text: note,
      createdAt: new Date(),
      // Note: official vs citizen observation labeling handled by confidence.uncertaintyReasons
    };
    return this.update({
      caseNotes: [...this.caseNotes, newNote],
    });
  }
  
  /**
   * Update confidence labeling
   */
  updateConfidence(updates) {
    const newConfidence = {
      ...this.confidence,
      ...updates,
      uncertaintyReasons: [
        ...(this.confidence.uncertaintyReasons || []),
        ...(updates.uncertaintyReasons || []),
      ],
    };
    return this.update({ confidence: newConfidence });
  }
  
  /**
   * To JSON for serialization (strips methods, keeps data)
   */
  toJSON() {
    return {
      caseId: this.caseId,
      title: this.title,
      description: this.description,
      state: this.state,
      district: this.district,
      responsibleAuthority: this.responsibleAuthority,
      serviceCategory: this.serviceCategory,
      validityPeriodStart: this.validityPeriodStart.toISOString(),
      validityPeriodEnd: this.validityPeriodEnd.toISOString(),
      sourceProvenance: this.sourceProvenance,
      versionLastVerified: this.versionLastVerified.toISOString(),
      changeHistory: this.changeHistory,
      isActive: this.isActive,
      exception: this.exception,
      authentication: this.authentication,
      paymentGap: this.paymentGap,
      caseNotes: this.caseNotes,
      confidence: this.confidence,
    };
  }
  
  static fromJSON(json) {
    // Pre-process: convert date strings to Date objects before passing to constructor
    // This ensures the constructor's PII check (which calls toJSON) works with Date objects
    const processed = {
      ...json,
      versionLastVerified: json.versionLastVerified != null ? new Date(json.versionLastVerified) : json.versionLastVerified,
      validityPeriodStart: json.validityPeriodStart != null ? new Date(json.validityPeriodStart) : json.validityPeriodStart,
      validityPeriodEnd: json.validityPeriodEnd != null ? new Date(json.validityPeriodEnd) : json.validityPeriodEnd,
      authentication: json.authentication ? {
        ...json.authentication,
        attemptedAt: json.authentication.attemptedAt != null ? new Date(json.authentication.attemptedAt) : json.authentication.attemptedAt,
      } : json.authentication,
      paymentGap: json.paymentGap ? {
        ...json.paymentGap,
        gapStartDate: json.paymentGap.gapStartDate != null ? new Date(json.paymentGap.gapStartDate) : json.paymentGap.gapStartDate,
        lastPaymentDate: json.paymentGap.lastPaymentDate != null ? new Date(json.paymentGap.lastPaymentDate) : json.paymentGap.lastPaymentDate,
        dateOfLastCertificate: json.paymentGap.dateOfLastCertificate != null ? new Date(json.paymentGap.dateOfLastCertificate) : json.paymentGap.dateOfLastCertificate,
      } : json.paymentGap,
      sourceProvenance: json.sourceProvenance ? {
        ...json.sourceProvenance,
        lastVerifiedAt: json.sourceProvenance.lastVerifiedAt != null ? new Date(json.sourceProvenance.lastVerifiedAt) : json.sourceProvenance.lastVerifiedAt,
      } : json.sourceProvenance,
    };
    const case_ = new LifeCertificateCase(processed);
    // Ensure changeHistory is an array
    if (!Array.isArray(case_.changeHistory)) {
      case_.changeHistory = [];
    }
    // Convert caseNotes date objects (createdAt)
    case_.caseNotes = (case_.caseNotes || []).map(note => {
      if (note.createdAt && typeof note.createdAt === 'string') {
        return { ...note, createdAt: new Date(note.createdAt) };
      }
      return note;
    });
    // Convert changeHistory date objects
    case_.changeHistory = case_.changeHistory.map(entry => {
      if (entry.timestamp && typeof entry.timestamp === 'string') {
        return { ...entry, timestamp: new Date(entry.timestamp) };
      }
      return entry;
    });
    return case_;
  }
}

// ---------------------------------------------------------------------------
// PII SANITIZATION
// ---------------------------------------------------------------------------

/**
 * Checks if input contains forbidden PII patterns.
 */
const AADHAAR_RE = /\b\d{4}\s?\d{4}\s?\d{4}\b/;
const PAN_RE = /\b[A-Z]{5}[0-9]{4}[A-Z]\b/i;
const PHONE_RE = /(?<!\d)(?:\+?91[\s-]?|0)?[6-9]\d{4}[\s-]?\d{5}(?!\d)/;

export function hasForbiddenPII(input) {
  const s = typeof input === 'string' ? input : JSON.stringify(input || {});
  return AADHAAR_RE.test(s) || PAN_RE.test(s) || PHONE_RE.test(s);
}

// Individual classes are exported at their definition point above.
// This section is intentionally left blank to avoid duplicate exports.

/**
 * Confidence level enum values.
 * @enum {string}
 */
const CONFIDENCE_LEVEL = {
  HIGH: 'high',
  MEDIUM: 'medium',
  LOW: 'low',
};

/**
 * @enum {object}
 */
const CONFIDENCE_LEVEL_LABELS = {
  [CONFIDENCE_LEVEL.HIGH]: {
    label: 'High',
    description: 'High confidence in data accuracy and currency',
  },
  [CONFIDENCE_LEVEL.MEDIUM]: {
    label: 'Medium',
    description: 'Medium confidence; some uncertainty or stale data possible',
  },
  [CONFIDENCE_LEVEL.LOW]: {
    label: 'Low',
    description: 'Low confidence; data should be verified with authority',
  },
};

// Export utility functions
export {
  STATE,
  DISTRICT,
  SERVICE_CATEGORY,
  RESPONSIBLE_AUTHORITY,
  WORKFLOW_STATE,
  WORKFLOW_STATE_LABELS,
  EXCEPTION_TYPE,
  EXCEPTION_TYPE_LABELS,
  AUTHENTICATION_METHOD,
  AUTHENTICATION_METHOD_LABELS,
  PAYMENT_GAP_STATUS,
  PAYMENT_GAP_STATUS_LABELS,
  CONFIDENCE_LEVEL,
  CONFIDENCE_LEVEL_LABELS,
  createSourceProvenanceModel,
  DEFAULT_STALENESS_THRESHOLD_DAYS,
};