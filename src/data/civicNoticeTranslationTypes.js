/**
 * Civic Notice Plain-Language Translation Review and Legal-Term Consistency System
 * Data models and type definitions (#3857)
 *
 * Defines the data structures for side-by-side official/translated notices,
 * approved civic glossary, bilingual human review, and stale-translation detection.
 */

/**
 * Base notice record from an official source.
 * Preserves source provenance, version dates, and change history.
 */
export const NoticeRecord = {
  // Unique identifier for this notice version
  noticeId: '',

  // Human-readable title
  title: '',

  // Official issuing authority
  issuingAuthority: '',

  // Jurisdiction code (e.g., 'IN-DL', 'IN-KA')
  jurisdictionCode: '',

  // Topic key for grouping related notices (e.g., 'property_tax_rebate')
  topicKey: '',

  // Version number - increments with each supersession
  version: 0,

  // When this notice becomes effective (ISO timestamp in IST)
  effectiveFrom: '',

  // When this notice stops being effective (ISO timestamp in IST, null = present)
  effectiveTo: '',

  // The noticeId this version supersedes (null if top-level)
  supersedes: '',

  // The noticeId that supersedes this version (null if current)
  supersededBy: '',

  // Official source file URL
  sourceFileUrl: '',

  // Short summary of the notice
  summary: '',

  // When the notice was last verified (ISO timestamp)
  lastVerifiedAt: '',

  // Who last verified the notice (role or name)
  verifiedBy: '',

  // Audit trail of reviewer decisions
  reviewerDecisionHistory: [],

  // Source provenance metadata
  sourceProvenance: {
    originalSourceUrl: '',
    originalPublishDate: '',
    governmentDepartment: '',
    gazetteReference: '',
  },
};

/**
 * Translation proposal for a notice.
 * Starts in 'pending' status, gets approved/rejected by bilingual reviewers.
 */
export const TranslationProposal = {
  // Unique identifier
  id: '',

  // Linked notice ID
  noticeId: '',

  // Language code (e.g., 'en', 'hi', 'bn', 'ta')
  languageCode: '',

  // The translated text
  translatedText: '',

  // Plain-language analysis signals
  plainLanguageSignals: [],

  // Status: 'pending', 'approved', 'rejected', 'needs_revision'
  status: 'pending',

  // Proposed by (user ID or 'system')
  proposedBy: '',

  // Proposed at (ISO timestamp)
  proposedAt: '',

  // Reviewed by (user ID or null)
  reviewedBy: null,

  // Reviewed at (ISO timestamp or null)
  reviewedAt: null,

  // Reviewer decision: meaning, source, figuresChecked, note
  reviewDecision: {
    meaning: false,
    source: false,
    figuresChecked: false,
    note: '',
  },

  // When the translation became stale (ISO timestamp or null)
  staleSince: null,

  // Source reference for the translation
  sourceReference: '',

  // Glossary terms used and their consistency status
  glossaryTermConsistency: [],

  // Privacy flag - whether PII was detected and redacted
  piiRedacted: false,
};

/**
 * Glossary term consistency check result.
 * Ensures legal terms are translated consistently across notices.
 */
export const GlossaryTermConsistencyCheck = {
  // The civic glossary term id
  termId: '',

  // The original term as it appears in the notice
  originalTerm: '',

  // Approved translation in the target language
  approvedTranslation: '',

  // Consistency status: 'consistent', 'conflicting', 'unverified'
  consistencyStatus: 'unverified',

  // Whether the term needs re-verification
  needsReVerification: false,

  // Reviewer comments or rationale
  reviewerComment: '',

  // Last checked date (ISO timestamp)
  lastCheckedAt: '',

  // Source of the approved translation
  source: '',
};

/**
 * Review session state for a notice translation.
 * Preserves the complete audit trail.
 */
export const TranslationReviewSession = {
  // The proposal being reviewed
  proposal: {},

  // Current review state
  reviewState: {
    meaning: false,
    source: false,
    figuresChecked: false,
    note: '',
  },

  // Session metadata
  sessionId: '',
  startedAt: '',
  lastUpdatedAt: '',

  // Whether the session has unsaved changes
  hasUnsavedChanges: false,

  // List of all decisions made in this session
  decisionHistory: [],
};

/**
 * Stale translation detection result.
 * Detects when a translation hasn't been updated alongside the official notice.
 */
export const StaleTranslationDetection = {
  // Whether the translation is considered stale
  isStale: false,

  // Age of the translation in days
  ageDays: 0,

  // The official notice version it corresponds to
  linkedNoticeVersion: 0,

  // Reason for staleness detection
  reason: '',

  // Suggested action
  suggestedAction: '',
};