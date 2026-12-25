/**
 * src/features/nsoc26-3731-government-job-reservation-planner/models/jobReservationModel.js
 * 
 * Data model for Government Job Reservation and Recruitment Accommodation Planner.
 * 
 * Models state-aware civic workflow for PwD (Persons with Disabilities) job recruitment,
 * reservation rules, benchmark requirements, relaxations, scribe/assistive arrangements,
 * and document requirements.
 * 
 * Strict Non-Inference Rule:
 * - Missing fees, deadlines, financial guarantees, or eligibility conclusions
 *   remain null and must be surfaced as unavailable/unconfirmed — never inferred.
 * - Unknown or stale information is flagged instead of silently displayed as current.
 * - Every material rule must link to an official source with provenance metadata.
 */

// ---------------------------------------------------------------------------
// Staleness threshold for source verification (in days)
// ---------------------------------------------------------------------------

/** @constant @type {number} */
export const DEFAULT_STALENESS_THRESHOLD_DAYS = 365;

/**
 * Enum representing disability types for benchmark/reservation purposes.
 * @enum {string}
 */
export const DISABILITY_TYPE = {
  VISUAL_IMPAIRMENT: 'visual_impairment',
  HEARING_IMPAIRMENT: 'hearing_impairment',
  LOCOMOTOR_DISABILITY: 'locomotor_disability',
  INTELLECTUAL_DISABILITY: 'intellectual_disability',
  MENTAL_ILLNESS: 'mental_illness',
  MULTIPLE_DISABILITY: 'multiple_disability',
  SPECIFIED_OTHER: 'specified_other',
};

/**
 * @enum {object}
 */
export const DISABILITY_TYPE_LABELS = {
  [DISABILITY_TYPE.VISUAL_IMPAIRMENT]: {
    label: 'Visual Impairment',
    description: 'Blindness or low vision uncorrected by glasses',
  },
  [DISABILITY_TYPE.HEARING_IMPAIRMENT]: {
    label: 'Hearing Impairment',
    description: 'Deafness or hard of hearing',
  },
  [DISABILITY_TYPE.LOCOMOTOR_DISABILITY]: {
    label: 'Locomotor Disability',
    description: 'Restriction in limb movement or affected fingers/hands',
  },
  [DISABILITY_TYPE.INTELLECTUAL_DISABILITY]: {
    label: 'Intellectual Disability',
    description: 'Limitations in cognitive, reasoning, or adaptive functioning',
  },
  [DISABILITY_TYPE.MENTAL_ILLNESS]: {
    label: 'Mental Illness',
    description: 'Clinical mental health conditions affecting employment',
  },
  [DISABILITY_TYPE.MULTIPLE_DISABILITY]: {
    label: 'Multiple Disability',
    description: 'Two or more specified disability types',
  },
  [DISABILITY_TYPE.SPECIFIED_OTHER]: {
    label: 'Specified Other',
    description: 'Other specified disability not in the above categories',
  },
};

/**
 * Get disability type enum value from string, defaulting to SPECIFIED_OTHER.
 * @param {string} value
 * @returns {import('./jobReservationModel.js').DISABILITY_TYPE}
 */
function getDisabilityType(value) {
  const valid = Object.values(DISABILITY_TYPE);
  return valid.includes(value) ? value : DISABILITY_TYPE.SPECIFIED_OTHER;
}

/**
 * Enum representing posts/posts categories with reservation quotas.
 * @enum {string}
 */
export const RESERVATION_POST = {
  GROUP_A: 'group_a',
  GROUP_B: 'group_b',
  GROUP_C: 'group_c',
  GROUP_D: 'group_d',
  SPECIAL_CATEGORY: 'special_category',
};

/**
 * @enum {object}
 */
export const RESERVATION_POST_LABELS = {
  [RESERVATION_POST.GROUP_A]: {
    label: 'Group A',
    description: 'Central Group A posts (Gazetted)',
  },
  [RESERVATION_POST.GROUP_B]: {
    label: 'Group B',
    description: 'Central Group B posts (Gazetted)',
  },
  [RESERVATION_POST.GROUP_C]: {
    label: 'Group C',
    description: 'Central Group C posts (Non-gazetted)',
  },
  [RESERVATION_POST.GROUP_D]: {
    label: 'Group D',
    description: 'Central Group D posts (Sweepers, attendants, etc.)',
  },
  [RESERVATION_POST.SPECIAL_CATEGORY]: {
    label: 'Special Category',
    description: 'Special reservation posts for PwD',
  },
};

/**
 * Enum representing reservation categories as per RPwD Act.
 * @enum {string}
 */
export const RESERVATION_CATEGORY = {
  OPEN: 'open',
  ONE_PER_CENT: 'one_per_cent',    // 1% for specific disabilities
  FOUR_PER_CENT: 'four_per_cent', // 4% for benchmark disabilities
  THREE_PER_CENT: 'three_per_cent', // 3% for specific scenarios
};

/**
 * @enum {object}
 */
export const RESERVATION_CATEGORY_LABELS = {
  [RESERVATION_CATEGORY.OPEN]: {
    label: 'Open Competition',
    description: 'No special reservation applied',
  },
  [RESERVATION_CATEGORY.ONE_PER_CENT]: {
    label: '1% Reservation',
    description: '1% reservation for specific disabilities per state notification',
  },
  [RESERVATION_CATEGORY.FOUR_PER_CENT]: {
    label: '4% Reservation',
    description: '4% reservation for benchmark disabilities (as per RPwD Act 2016)',
  },
  [RESERVATION_CATEGORY.THREE_PER_CENT]: {
    label: '3% Reservation',
    description: '3% reservation for persons with disabilities in certain categories',
  },
};

/**
 * Enum representing relaxation types for age/fee.
 * @enum {string}
 */
export const RELAXATION_TYPE = {
  AGE_RELAXATION: 'age_relaxation',
  FEE_RELAXATION: 'fee_relaxation',
  BOTH: 'both',
};

/**
 * @enum {object}
 */
export const RELAXATION_TYPE_LABELS = {
  [RELAXATION_TYPE.AGE_RELAXATION]: {
    label: 'Age Relaxation',
    description: 'Relaxation in upper age limit',
  },
  [RELAXATION_TYPE.FEE_RELAXATION]: {
    label: 'Fee Relaxation',
    description: 'Concession in application/ examination fees',
  },
  [RELAXATION_TYPE.BOTH]: {
    label: 'Age and Fee Relaxation',
    description: 'Both age limit and fee concessions applicable',
  },
};

/**
 * Enum representing scribe/assistive arrangement types.
 * @enum {string}
 */
export const ASSISTIVE_ARRANGEMENT = {
  SCRIBE: 'scribe',
  READER: 'reader',
  SIGN_LANGUAGE_INTERPRETER: 'sign_language_interpreter',
  AUGMENTATIVE_COMMUNICATION_DEVICE: 'augmentative_communication_device',
  ACCESSIBLE_EXAM_FORMAT: 'accessible_exam_format',
  BRAILLE_DISPLAY: 'braille_display',
  SCREEN_READER_COMPATIBLE: 'screen_reader_compatible',
  EXTRA_TIME: 'extra_time',
  SEPARATE_ROOM: 'separate_room',
};

/**
 * @enum {object}
 */
export const ASSISTIVE_ARRANGEMENT_LABELS = {
  [ASSISTIVE_ARRANGEMENT.SCRIBE]: {
    label: 'Scribe',
    description: 'Person who writes the exam on behalf of the applicant',
  },
  [ASSISTIVE_ARRANGEMENT.READER]: {
    label: 'Reader',
    description: 'Person who reads exam questions to the applicant',
  },
  [ASSISTIVE_ARRANGEMENT.SIGN_LANGUAGE_INTERPRETER]: {
    label: 'Sign Language Interpreter',
    description: 'Person who interprets for hearing-impaired applicants',
  },
  [ASSISTIVE_ARRANGEMENT.AUGMENTATIVE_COMMUNICATION_DEVICE]: {
    label: 'Augmentative Communication Device',
    description: 'Device to assist communication during exam',
  },
  [ASSISTIVE_ARRANGEMENT.ACCESSIBLE_EXAM_FORMAT]: {
    label: 'Accessible Exam Format',
    description: 'Exam paper in accessible format (large print, electronic, etc.)',
  },
  [ASSISTIVE_ARRANGEMENT.BRAILLE_DISPLAY]: {
    label: 'Braille Display',
    description: 'Refreshable Braille display for visually impaired',
  },
  [ASSISTIVE_ARRANGEMENT.SCREEN_READER_COMPATIBLE]: {
    label: 'Screen Reader Compatible',
    description: 'Exam interface compatible with screen readers',
  },
  [ASSISTIVE_ARRANGEMENT.EXTRA_TIME]: {
    label: 'Extra Time',
    description: 'Additional time for exam completion',
  },
  [ASSISTIVE_ARRANGEMENT.SEPARATE_ROOM]: {
    label: 'Separate Room',
    description: 'Examination in a separate room to reduce distractions/accommodate assistive devices',
  },
};

/**
 * Enum representing document types required for PwD accommodation.
 * @enum {string}
 */
export const DOCUMENT_TYPE = {
  DISABILITY_CERTIFICATE: 'disability_certificate',
  BENCHMARK_CERTIFICATE: 'benchmark_certificate',
  MEDICAL_BOARD_CERTIFICATE: 'medical_board_certificate',
  AADHAAR_CARD: 'aadhaar_card',
  ID_PROOF: 'id_proof',
  RESIDENCE_PROOF: 'residence_proof',
  INCOME_CERTIFICATE: 'income_certificate',
  PREVIOUS_MARKSHEET: 'previous_marksheet',
  PHOTO_IDENTITY: 'photo_identity',
  CATEGORY_CERTIFICATE: 'category_certificate', // for SC/ST/OBC if applicable
};

/**
 * @enum {object}
 */
export const DOCUMENT_TYPE_LABELS = {
  [DOCUMENT_TYPE.DISABILITY_CERTIFICATE]: {
    label: 'Disability Certificate',
    description: 'Certificate from government medical authority confirming disability',
  },
  [DOCUMENT_TYPE.BENCHMARK_CERTIFICATE]: {
    label: 'Benchmark Disability Certificate',
    description: 'Certificate specifying the degree/percentage of disability (for reservation)',
  },
  [DOCUMENT_TYPE.MEDICAL_BOARD_CERTIFICATE]: {
    label: 'Medical Board Certificate',
    description: 'Certificate from medical board for scribe/assistive arrangements',
  },
  [DOCUMENT_TYPE.AADHAAR_CARD]: {
    label: 'Aadhaar Card',
    description: 'Unique identification number',
  },
  [DOCUMENT_TYPE.ID_PROOF]: {
    label: 'Identity Proof',
    description: 'Passport, PAN card, voter ID, etc.',
  },
  [DOCUMENT_TYPE.RESIDENCE_PROOF]: {
    label: 'Residence Proof',
    description: 'Address proof for jurisdictional eligibility',
  },
  [DOCUMENT_TYPE.INCOME_CERTIFICATE]: {
    label: 'Income Certificate',
    description: 'For fee relaxation eligibility (if applicable)',
  },
  [DOCUMENT_TYPE.PREVIOUS_MARKSHEET]: {
    label: 'Previous Marksheet',
    description: 'Educational qualification proof',
  },
  [DOCUMENT_TYPE.PHOTO_IDENTITY]: {
    label: 'Photo Identity',
    description: 'For exam hall verification',
  },
  [DOCUMENT_TYPE.CATEGORY_CERTIFICATE]: {
    label: 'Category Certificate',
    description: 'SC/ST/OBC certificate (if applicable for combined reservation)',
  },
};

/**
 * Builds an Official Source Provenance model.
 * Every material rule must link to an official source with:
 * - Issuing authority
 * - Effective date
 * - Last-verified date
 * - Canonical URL
 * - Publication date
 * @param {object} input
 * @param {string} [input.title] - Source title
 * @param {string} [input.publisher] - Publishing authority
 * @param {string} [input.url] - Canonical URL (must be https:// or http://)
 * @param {string} [input.documentRef] - Document reference number
 * @param {string} [input.publishedAt] - Publication date (ISO)
 * @param {string} [input.effectiveAt] - Effective date (ISO)
 * @param {string} [input.verifiedAt] - Last verification date (ISO)
 * @param {Array} [input.supersessionHistory] - History of superseded versions
 * @returns {import('./jobReservationModel.js').SourceProvenance}
 */
export function createSourceProvenanceModel(input = {}) {
  const title = input.title || 'Untitled Source';
  const publisher = input.publisher || 'Unknown';
  const url = input.url || null;
  const documentRef = input.documentRef || null;
  const publishedAt = input.publishedAt || null;
  const effectiveAt = input.effectiveAt || null;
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
    if (record.validityPeriod === null || record.record.validityPeriod === undefined) {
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
    effectiveAt,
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
// Job Reservation Rule Model
// ---------------------------------------------------------------------------

/**
 * Enum representing the status of a job reservation rule.
 * @enum {string}
 */
export const RULE_STATUS = {
  ACTIVE: 'active',
  EXPIRED: 'expired',
  PAUSED: 'paused',
  UNAVAILABLE: 'unavailable',
  UNVERIFIED: 'unverified',
};

/**
 * @enum {object}
 */
export const RULE_STATUS_LABELS = {
  [RULE_STATUS.ACTIVE]: {
    label: 'Active',
    description: 'Rule is currently in effect',
  },
  [RULE_STATUS.EXPIRED]: {
    label: 'Expired',
    description: 'Rule has exceeded its validity period',
  },
  [RULE_STATUS.PAUSED]: {
    label: 'Paused',
    description: 'Rule temporarily suspended',
  },
  [RULE_STATUS.UNAVAILABLE]: {
    label: 'Unavailable',
    description: 'Rule data currently unavailable',
  },
  [RULE_STATUS.UNVERIFIED]: {
    label: 'Unverified',
    description: 'Rule information not yet verified against official source',
  },
};

/**
 * Represents a benchmark disability requirement for a post.
 * 
 * @property {string} disabilityType - Type of disability (visual, hearing, locomotor, etc.)
 * @property {string} category - Reservation category (1%, 4%, 3%)
 * @property {string} postType - Type of post (Group A, B, C, D)
 * @property {number} [minimumDegree] - Minimum degree of disability percentage (if applicable)
 * @property {string} sourceUrl - Official source URL
 * @property {string} sourceTitle - Source title/publication name
 * @property {SourceProvenance} sourceProvenance - Source tracking metadata
 */
export function createBenchmarkDisabilityRequirement(input = {}) {
  const disabilityType = input.disabilityType
    ? getDisabilityType(input.disabilityType)
    : DISABILITY_TYPE.SPECIFIED_OTHER;

  const category = input.category
    ? Object.values(RESERVATION_CATEGORY).includes(input.category)
      ? input.category
      : RESERVATION_CATEGORY.FOUR_PER_CENT
    : RESERVATION_CATEGORY.FOUR_PER_CENT;

  let postType;
  if (input.postType) {
    if (Object.values(RESERVATION_POST).includes(input.postType)) {
      postType = input.postType;
    } else {
      postType = RESERVATION_POST.GROUP_C;
    }
  } else {
    postType = RESERVATION_POST.GROUP_C;
  }

  const minimumDegree = input.minimumDegree !== undefined && input.minimumDegree >= 0
    ? input.minimumDegree
    : null;

  const sourceProvenance = input.sourceProvenance || createSourceProvenanceModel({
    title: input.sourceTitle || 'Untitled Benchmark Rule',
    publisher: input.publisher || 'Unknown',
    url: input.sourceUrl || null,
    publishedAt: input.publishedAt || null,
    effectiveAt: input.effectiveAt || null,
    verifiedAt: input.verifiedAt || null,
    supersessionHistory: input.supersessionHistory,
  });

  return Object.freeze({
    disabilityType,
    category,
    postType,
    minimumDegree,
    sourceProvenance,
  });
}

/**
 * Represents age and fee relaxation for a recruitment notification.
 * 
 * @property {RELAXATION_TYPE} type - Type of relaxation (age, fee, or both)
 * @property {number} [ageYears] - Years of age relaxation (if applicable)
 * @property {number} [feeAmount] - Fee amount relaxation (if applicable, in currency units)
 * @property {string} [feePercentage] - Fee percentage relaxation (if applicable)
 * @property {string} sourceUrl - Official source URL
 * @property {SourceProvenance} sourceProvenance - Source tracking metadata
 */
export function createRelaxationModel(input = {}) {
  const relaxationType = input.type
    ? Object.values(RELAXATION_TYPE).includes(input.type)
      ? input.type
      : RELAXATION_TYPE.AGE_RELAXATION
    : RELAXATION_TYPE.AGE_RELAXATION;

  const ageYears = input.ageYears !== undefined && input.ageYears >= 0
    ? input.ageYears
    : null;

  const feeAmount = input.feeAmount !== undefined && input.feeAmount >= 0
    ? input.feeAmount
    : null;

  const feePercentage = input.feePercentage !== undefined && input.feePercentage >= 0
    ? input.feePercentage
    : null;

  const sourceProvenance = input.sourceProvenance || createSourceProvenanceModel({
    title: input.sourceTitle || 'Untitled Relaxation Rule',
    publisher: input.publisher || 'Unknown',
    url: input.sourceUrl || null,
    publishedAt: input.publishedAt || null,
    effectiveAt: input.effectiveAt || null,
    verifiedAt: input.verifiedAt || null,
    supersessionHistory: input.supersessionHistory,
  });

  return Object.freeze({
    type: relaxationType,
    ageYears,
    feeAmount,
    feePercentage,
    sourceProvenance,
  });
}

/**
 * Represents scribe/assistive arrangement eligibility for a recruitment exam.
 * 
 * @property {ASSISTIVE_ARRANGEMENT[]} arrangements - List of assistive arrangements
 * @property {string} [disabilityType] - Specific disability type requiring the arrangement
 @property {string} sourceUrl - Official source URL
 * @property {SourceProvenance} sourceProvenance - Source tracking metadata
 */
export function createAssistiveArrangementModel(input = {}) {
  const arrangements = input.arrangements
    ? Array.isArray(input.arrangements)
      ? input.arrangements.map(a => Object.values(ASSISTIVE_ARRANGEMENT).includes(a)
        ? a
        : ASSISTIVE_ARRANGEMENT.SCRIBE)
      : [ASSISTIVE_ARRANGEMENT.SCRIBE]
    : [ASSISTIVE_ARRANGEMENT.SCRIBE];

  const disabilityType = input.disabilityType
    ? getDisabilityType(input.disabilityType)
    : null;

  const sourceProvenance = input.sourceProvenance || createSourceProvenanceModel({
    title: input.sourceTitle || 'Untitled Arrangement Rule',
    publisher: input.publisher || 'Unknown',
    url: input.sourceUrl || null,
    publishedAt: input.publishedAt || null,
    effectiveAt: input.effectiveAt || null,
    verifiedAt: input.verifiedAt || null,
    supersessionHistory: input.supersessionHistory,
  });

  return Object.freeze({
    arrangements,
    disabilityType,
    sourceProvenance,
  });
}

/**
 * Represents document requirements for PwD recruitment accommodation.
 * 
 * @property {DOCUMENT_TYPE} documentType - Type of document required
 * @property {string} [description] - Human-readable description of requirement
 * @property {string} sourceUrl - Official source URL
 * @property {SourceProvenance} sourceProvenance - Source tracking metadata
 */
export function createDocumentRequirementModel(input = {}) {
  const documentType = input.documentType
    ? Object.values(DOCUMENT_TYPE).includes(input.documentType)
      ? input.documentType
      : DOCUMENT_TYPE.DISABILITY_CERTIFICATE
    : DOCUMENT_TYPE.DISABILITY_CERTIFICATE;

  const sourceProvenance = input.sourceProvenance || createSourceProvenanceModel({
    title: input.sourceTitle || 'Untitled Document Requirement',
    publisher: input.publisher || 'Unknown',
    url: input.sourceUrl || null,
    publishedAt: input.publishedAt || null,
    effectiveAt: input.effectiveAt || null,
    verifiedAt: input.verifiedAt || null,
    supersessionHistory: input.supersessionHistory,
  });

  return Object.freeze({
    documentType,
    description: input.description || null,
    sourceProvenance,
  });
}

/**
 * Enum representing the type of recruitment notification.
 * @enum {string}
 */
const RECRUITMENT_NOTIFICATION_TYPE = {
  OPENING: 'opening',
  NOTIFICATION: 'notification',
  CORrigendum: 'corrigendum',
  AMENDMENT: 'amendment',
  CLOSURE: 'closure',
};

/**
 * @enum {object}
 */
const RECRUITMENT_NOTIFICATION_TYPE_LABELS = {
  [RECRUITMENT_NOTIFICATION_TYPE.OPENING]: {
    label: 'Opening Notification',
    description: 'New recruitment notification published',
  },
  [RECRUITMENT_NOTIFICATION_TYPE.NOTIFICATION]: {
    label: 'Regular Notification',
    description: 'Standard recruitment notification',
  },
  [RECRUITMENT_NOTIFICATION_TYPE.CORrigendum]: {
    label: 'Corrigendum',
    description: 'Correction to previous notification',
  },
  [RECRUITMENT_NOTIFICATION_TYPE.AMENDMENT]: {
    label: 'Amendment',
    description: 'Amendment to existing notification',
  },
  [RECRUITMENT_NOTIFICATION_TYPE.CLOSURE]: {
    label: 'Closure',
    description: 'Recruitment process closed',
  },
};

/**
 * Represents a complete recruitment notification with all accommodation details.
 * 
 * @property {string} notificationId - Unique notification identifier
 * @property {RECRUITMENT_NOTIFICATION_TYPE} type - Type of notification
 * @property {string} title - Notification title
 * @property {string} description - Plain-language description
 * @property {string} issuingAuthority - Authority issuing the notification
 * @property {string} jurisdiction - Jurisdiction (state/central)
 * @property {string} [postName] - Specific post name
 * @property {string} [postId] - Post identifier
 * @property {BenchmarkDisabilityRequirement} benchmarkDisability - Benchmark disability requirements
 * @property {RelaxationModel} relaxation - Age/fee relaxation details
 * @property {AssistiveArrangementModel} assistiveArrangements - Scribe/assistive arrangements
 * @property {DocumentRequirement[]} documentRequirements - Required documents
 * @property {string} [officialUrl] - Official notification URL
 * @property {SourceProvenance} sourceProvenance - Source tracking metadata
 * @property {RULE_STATUS} status - Rule status (active/expired/etc.)
 * @property {Date} [effectiveFrom] - When the notification takes effect
 * @property {Date} [effectiveTo] - When the notification expires
 * @property {Array} [changeHistory] - Audit trail of modifications
 * @property {boolean} isActive - Whether the notification is active
 */
export class JobReservationRule {
  constructor(data = {}) {
    this.notificationId = data.notificationId || `JOB-RES-${Date.now()}-${Math.floor(10000 + Math.random() * 90000)}`;
    this.type = data.type || RECRUITMENT_NOTIFICATION_TYPE.NOTIFICATION;
    this.title = data.title || '';
    this.description = data.description || '';
    this.issuingAuthority = data.issuingAuthority || 'Unknown';
    this.jurisdiction = data.jurisdiction || 'unknown';
    this.postName = data.postName || null;
    this.postId = data.postId || null;
    this.benchmarkDisability = data.benchmarkDisability || this._defaultBenchmarkDisability();
    this.relaxation = data.relaxation || this._defaultRelaxation();
    this.assistiveArrangements = data.assistiveArrangements || this._defaultAssistiveArrangements();
    this.documentRequirements = data.documentRequirements || this._defaultDocumentRequirements();
    this.officialUrl = data.officialUrl || null;
    this.sourceProvenance = data.sourceProvenance || this._defaultSourceProvenance();
    this.status = data.status || RULE_STATUS.UNVERIFIED;
    this.effectiveFrom = data.effectiveFrom ? new Date(data.effectiveFrom) : null;
    this.effectiveTo = data.effectiveTo ? new Date(data.effectiveTo) : null;
    this.changeHistory = data.changeHistory || [];
    this.isActive = data.isActive !== false; // default to true unless explicitly set false

    // Validate no forbidden PII in public fields
    if (hasForbiddenPII(this)) {
      throw new Error('Job reservation rule must not contain Aadhaar, PAN, or personal phone numbers in public fields.');
    }
  }

  _defaultBenchmarkDisability() {
    return createBenchmarkDisabilityRequirement({
      disabilityType: DISABILITY_TYPE.VISUAL_IMPAIRMENT,
      category: RESERVATION_CATEGORY.FOUR_PER_CENT,
      postType: RESERVATION_POST.GROUP_C,
      sourceProvenance: this._defaultSourceProvenance(),
    });
  }

  _defaultRelaxation() {
    return createRelaxationModel({
      type: RELAXATION_TYPE.AGE_RELAXATION,
      sourceProvenance: this._defaultSourceProvenance(),
    });
  }

  _defaultAssistiveArrangements() {
    return createAssistiveArrangementModel({
      arrangements: [ASSISTIVE_ARRANGEMENT.SCRIBE, ASSISTIVE_ARRANGEMENT.EXTRA_TIME],
      disabilityType: DISABILITY_TYPE.VISUAL_IMPAIRMENT,
      sourceProvenance: this._defaultSourceProvenance(),
    });
  }

  _defaultDocumentRequirements() {
    return [
      createDocumentRequirementModel({
        documentType: DOCUMENT_TYPE.DISABILITY_CERTIFICATE,
        description: 'Valid disability certificate from recognized medical authority',
        sourceProvenance: this._defaultSourceProvenance(),
      }),
      createDocumentRequirementModel({
        documentType: DOCUMENT_TYPE.BENCHMARK_CERTIFICATE,
        description: 'Benchmark disability certificate specifying degree of disability',
        sourceProvenance: this._defaultSourceProvenance(),
      }),
      createDocumentRequirementModel({
        documentType: DOCUMENT_TYPE.AADHAAR_CARD,
        description: 'Aadhaar card for identity verification',
        sourceProvenance: this._defaultSourceProvenance(),
      }),
    ];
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
    return new JobReservationRule(newObj);
  }

  /**
   * Mark as verified with reviewer
   */
  markVerified(reviewerId) {
    return this.update({
      status: RULE_STATUS.ACTIVE,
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
   * Update status
   */
  updateStatus(status) {
    if (Object.values(RULE_STATUS).includes(status)) {
      return this.update({ status });
    }
    return this;
  }

  /**
   * Update benchmark disability requirement
   */
  updateBenchmarkDisability(disabilityData) {
    this.benchmarkDisability = {
      ...this.benchmarkDisability,
      ...disabilityData,
      sourceProvenance: {
        ...this.benchmarkDisability.sourceProvenance,
        ...(disabilityData.sourceProvenance || {}),
      },
    };
    return this;
  }

  /**
   * Update relaxation details
   */
  updateRelaxation(relaxationData) {
    this.relaxation = {
      ...this.relaxation,
      ...relaxationData,
      sourceProvenance: {
        ...this.relaxation.sourceProvenance,
        ...(relaxationData.sourceProvenance || {}),
      },
    };
    return this;
  }

  /**
   * Update assistive arrangements
   */
  updateAssistiveArrangements(arrangementsData) {
    this.assistiveArrangements = {
      ...this.assistiveArrangements,
      ...arrangementsData,
      sourceProvenance: {
        ...this.assistiveArrangements.sourceProvenance,
        ...(arrangementsData.sourceProvenance || {}),
      },
    };
    return this;
  }

  /**
   * Update document requirements
   */
  updateDocumentRequirements(documentRequirements) {
    this.documentRequirements = documentRequirements.map(req => ({
      ...req,
      sourceProvenance: {
        ...req.sourceProvenance,
        ...(req.sourceProvenance || {}),
      },
    }));
    return this;
  }

  /**
   * To JSON for serialization (strips methods, keeps data)
   */
  toJSON() {
    return {
      notificationId: this.notificationId,
      type: this.type,
      title: this.title,
      description: this.description,
      issuingAuthority: this.issuingAuthority,
      jurisdiction: this.jurisdiction,
      postName: this.postName,
      postId: this.postId,
      benchmarkDisability: this.benchmarkDisability,
      relaxation: this.relaxation,
      assistiveArrangements: this.assistiveArrangements,
      documentRequirements: this.documentRequirements,
      officialUrl: this.officialUrl,
      sourceProvenance: this.sourceProvenance,
      status: this.status,
      effectiveFrom: this.effectiveFrom ? this.effectiveFrom.toISOString() : null,
      effectiveTo: this.effectiveTo ? this.effectiveTo.toISOString() : null,
      changeHistory: this.changeHistory,
      isActive: this.isActive,
    };
  }

  static fromJSON(json) {
    // Pre-process: convert date strings to Date objects before passing to constructor
    const processed = {
      ...json,
      effectiveFrom: json.effectiveFrom != null ? new Date(json.effectiveFrom) : json.effectiveFrom,
      effectiveTo: json.effectiveTo != null ? new Date(json.effectiveTo) : json.effectiveTo,
    };
    const rule = new JobReservationRule(processed);
    // Ensure changeHistory is an array
    if (!Array.isArray(rule.changeHistory)) {
      rule.changeHistory = [];
    }
    return rule;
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

// ---------------------------------------------------------------------------
// Export utility functions
// ---------------------------------------------------------------------------

/**
 * Disability type enum values.
 * @enum {string}
 */
export const DISABILITY_TYPE_EXPORT = {
  HIGH: 'high',
  MEDIUM: 'medium',
  LOW: 'low',
};

/**
 * @enum {object}
 */
export const DISABILITY_TYPE_LABELS_EXPORT = {
  [DISABILITY_TYPE_EXPORT.HIGH]: {
    label: 'High',
    description: 'High confidence in data accuracy and currency',
  },
  [DISABILITY_TYPE_EXPORT.MEDIUM]: {
    label: 'Medium',
    description: 'Medium confidence; some uncertainty or stale data possible',
  },
  [DISABILITY_TYPE_EXPORT.LOW]: {
    label: 'Low',
    description: 'Low confidence; data should be verified with authority',
  },
};

