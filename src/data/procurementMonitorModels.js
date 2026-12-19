/**
 * Reusable domain models, enums, provenance schemas, and strict safety validators
 * for the Government Procurement Tender Accessibility & Small-Supplier Participation Monitor (#3826).
 *
 * Core invariants:
 * - Zero invented or inferred legal conclusions, entitlements, fees, deadlines, or statuses.
 * - Every displayed rule, clause, or public record is traceable to a dated official source.
 * - Missing, stale, conflicting, and duplicate records are visibly identified.
 * - No credentials, identity numbers, or unnecessary sensitive personal data accepted.
 */

import {
  normalizeJurisdiction,
  validateJurisdiction,
} from '../services/jurisdictionService.js';

export const PROCUREMENT_MONITOR_SCHEMA_VERSION = '1.0.0';
export const DEFAULT_STALE_THRESHOLD_DAYS = 45;

export const AUTHORITY_TYPES = Object.freeze([
  'central_ministry',
  'central_psu',
  'state_department',
  'municipal_corporation',
  'district_administration',
  'autonomous_body',
]);

export const PROCUREMENT_CATEGORIES = Object.freeze({
  goods: {
    id: 'goods',
    label: 'Goods & Equipment Supply',
    plainLabel: 'Buying physical goods or equipment',
  },
  works: {
    id: 'works',
    label: 'Civil & Infrastructure Works',
    plainLabel: 'Building, repair, or civil construction work',
  },
  services: {
    id: 'services',
    label: 'Operational & Accessibility Services',
    plainLabel: 'Ongoing services, maintenance, or staffing',
  },
  consultancy: {
    id: 'consultancy',
    label: 'Technical & Advisory Consultancy',
    plainLabel: 'Expert studies, audits, or design advisory',
  },
});

export const TENDER_STATUSES = Object.freeze({
  published: {
    id: 'published',
    label: 'Published (Active)',
    isTerminal: false,
  },
  amended: {
    id: 'amended',
    label: 'Amended via Corrigendum',
    isTerminal: false,
  },
  closing_soon: {
    id: 'closing_soon',
    label: 'Closing Soon',
    isTerminal: false,
  },
  closed: {
    id: 'closed',
    label: 'Submission Window Closed',
    isTerminal: true,
  },
  cancelled: {
    id: 'cancelled',
    label: 'Cancelled by Authority',
    isTerminal: true,
  },
  superseded: {
    id: 'superseded',
    label: 'Superseded by Newer Notice',
    isTerminal: true,
  },
  unverified: {
    id: 'unverified',
    label: 'Unverified / Incomplete Official Record',
    isTerminal: false,
  },
});

export const CLAUSE_TYPES = Object.freeze([
  'emd',
  'turnover',
  'experience',
  'accessibility',
  'msme_preference',
  'submission_mode',
  'other',
]);

export const EXTRACTION_STATUSES = Object.freeze([
  'verified_from_source',
  'needs_human_review',
  'missing_in_notice',
  'conflicting',
  'ambiguous',
]);

export const HUMAN_REVIEW_CATEGORIES = Object.freeze([
  'correction',
  'conflict',
  'extracted_clause',
  'sensitive_submission',
]);

export const HUMAN_REVIEW_STATUSES = Object.freeze([
  'pending_review',
  'approved',
  'rejected',
  'flagged_conflict',
  'needs_official_source',
]);

export const RECORD_PROVENANCE_TIERS = Object.freeze({
  OFFICIAL_VERIFIED: 'official_verified',
  USER_OBSERVATION: 'user_observation',
});

export const FORBIDDEN_PERSONAL_DATA_FIELDS = Object.freeze([
  'password',
  'passcode',
  'otp',
  'token',
  'jwt',
  'secret',
  'digitalSignatureKey',
  'dscPin',
  'aadhaar',
  'aadhaarNumber',
  'pan',
  'panNumber',
  'bankAccountNumber',
  'ifscCode',
  'upiId',
  'personalPhone',
  'personalEmail',
  'bidAmount',
  'quotePrice',
  'financialBid',
]);

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const SENSITIVE_CONTENT_PATTERNS = [
  { code: 'AADHAAR_NUMBER', regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/, label: '12-digit Aadhaar-like identifier' },
  { code: 'PAN_NUMBER', regex: /\b[A-Z]{5}[0-9]{4}[A-Z]\b/i, label: 'PAN identifier' },
  { code: 'PHONE_NUMBER', regex: /(?:\+91[\s-]?)?\b[6-9]\d{9}\b/, label: 'Personal mobile number' },
  { code: 'EMAIL_ADDRESS', regex: /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i, label: 'Personal email address' },
  { code: 'BANK_OR_IFSC', regex: /\b[A-Z]{4}0[A-Z0-9]{6}\b/i, label: 'IFSC bank branch code' },
  { code: 'UPI_ID', regex: /\b[a-z0-9._-]{3,}@(?:upi|ybl|okaxis|okicici|oksbi|paytm|ibl)\b/i, label: 'UPI handle' },
  { code: 'JWT_TOKEN', regex: /eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}/, label: 'Authentication JWT token' },
  { code: 'CREDENTIAL_SECRET', regex: /\b(?:password|passcode|otp|pin|dsc_key|private_key|secret_token)\s*[:=]\s*\S+/i, label: 'Credential or secret assignment' },
  { code: 'RAW_BASE64_DOC', regex: /data:[a-z0-9/+.-]+;base64,[A-Za-z0-9+/=]{32,}/i, label: 'Embedded binary document payload' },
  { code: 'BID_PRICING', regex: /\b(?:bid\s*amount|financial\s*bid|quote\s*price|l1\s*quote)\s*[:=]\s*\S+/i, label: 'Proprietary bid quote amount' },
];

export const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
export const isNonEmptyText = (value) => typeof value === 'string' && value.trim().length > 0;

export function isValidIsoDate(value) {
  if (typeof value !== 'string') return false;
  const match = ISO_DATE_RE.exec(value.trim());
  if (!match) return false;
  const [year, month, day] = match.slice(1).map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

export function isSafeOfficialHttpsUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return false;
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === 'https:' && Boolean(parsed.hostname);
  } catch {
    return false;
  }
}

/**
 * Scans arbitrary text or object payloads for credentials, personal identifiers, or bid pricing.
 * Returns { hasSensitiveData: boolean, findings: Array<{ code, label, field? }> }.
 */
export function detectSensitivePersonalData(input, path = '') {
  const findings = [];

  if (typeof input === 'string') {
    for (const pattern of SENSITIVE_CONTENT_PATTERNS) {
      if (pattern.regex.test(input)) {
        findings.push({
          code: pattern.code,
          label: pattern.label,
          field: path || 'text',
        });
      }
    }
    return {
      hasSensitiveData: findings.length > 0,
      findings,
    };
  }

  if (Array.isArray(input)) {
    input.forEach((item, index) => {
      const nested = detectSensitivePersonalData(item, `${path}[${index}]`);
      findings.push(...nested.findings);
    });
    return {
      hasSensitiveData: findings.length > 0,
      findings,
    };
  }

  if (isObject(input)) {
    for (const [key, val] of Object.entries(input)) {
      const nextPath = path ? `${path}.${key}` : key;
      if (FORBIDDEN_PERSONAL_DATA_FIELDS.includes(key)) {
        findings.push({
          code: 'FORBIDDEN_FIELD_KEY',
          label: `Prohibited sensitive or bidding field "${key}"`,
          field: nextPath,
        });
      }
      const nested = detectSensitivePersonalData(val, nextPath);
      findings.push(...nested.findings);
    }
  }

  return {
    hasSensitiveData: findings.length > 0,
    findings,
  };
}

/**
 * Reusable Authority model validator.
 */
export function validateAuthority(authority) {
  const errors = [];
  if (!isObject(authority)) {
    return [{ field: 'authority', reason: 'must be an object' }];
  }
  if (!isNonEmptyText(authority.id) || !SLUG_RE.test(authority.id)) {
    errors.push({ field: 'authority.id', reason: 'must be a lowercase kebab-case identifier' });
  }
  if (!isNonEmptyText(authority.name)) {
    errors.push({ field: 'authority.name', reason: 'is required' });
  }
  if (!AUTHORITY_TYPES.includes(authority.departmentType)) {
    errors.push({
      field: 'authority.departmentType',
      reason: `must be one of: ${AUTHORITY_TYPES.join(', ')}`,
    });
  }
  if (!isNonEmptyText(authority.portalName)) {
    errors.push({ field: 'authority.portalName', reason: 'must name the official portal' });
  }
  if (!isSafeOfficialHttpsUrl(authority.portalUrl)) {
    errors.push({ field: 'authority.portalUrl', reason: 'must be a valid https:// official portal URL' });
  }
  return errors;
}

/**
 * Reusable Geography model validator built on jurisdictionService.
 */
export function validateGeography(geography) {
  const errors = [];
  if (!isObject(geography)) {
    return [{ field: 'geography', reason: 'must be a structured geography object' }];
  }
  const normalized = normalizeJurisdiction(geography);
  if (!normalized) {
    errors.push({ field: 'geography.level', reason: 'must be national, state, district, or local' });
    return errors;
  }
  const hierarchyErrors = validateJurisdiction(normalized);
  hierarchyErrors.forEach((msg) => {
    errors.push({ field: 'geography', reason: msg });
  });
  return errors;
}

/**
 * Reusable Category model validator.
 */
export function validateCategory(category) {
  if (!isNonEmptyText(category) || !PROCUREMENT_CATEGORIES[category]) {
    return [{
      field: 'category',
      reason: `must be one of: ${Object.keys(PROCUREMENT_CATEGORIES).join(', ')}`,
    }];
  }
  return [];
}

/**
 * Reusable Status model validator.
 */
export function validateStatus(status) {
  if (!isNonEmptyText(status) || !TENDER_STATUSES[status]) {
    return [{
      field: 'status',
      reason: `must be one of: ${Object.keys(TENDER_STATUSES).join(', ')}`,
    }];
  }
  return [];
}

/**
 * Reusable Effective Dates & Verification Freshness validator.
 * Dates may be null ONLY when explicitly marked unavailable/unverified; invalid strings are rejected.
 */
export function validateEffectiveDates(effectiveDates) {
  const errors = [];
  if (!isObject(effectiveDates)) {
    return [{ field: 'effectiveDates', reason: 'must be an object' }];
  }

  const requiredDates = ['publicationDate', 'verificationDate'];
  for (const key of requiredDates) {
    if (!isValidIsoDate(effectiveDates[key])) {
      errors.push({
        field: `effectiveDates.${key}`,
        reason: 'must be a valid YYYY-MM-DD calendar date',
      });
    }
  }

  const optionalDates = ['effectiveFrom', 'effectiveUntil', 'closingDate'];
  for (const key of optionalDates) {
    const val = effectiveDates[key];
    if (val !== null && val !== undefined && !isValidIsoDate(val)) {
      errors.push({
        field: `effectiveDates.${key}`,
        reason: 'must be null or a valid YYYY-MM-DD calendar date',
      });
    }
  }

  if (
    isValidIsoDate(effectiveDates.publicationDate) &&
    isValidIsoDate(effectiveDates.closingDate) &&
    effectiveDates.closingDate < effectiveDates.publicationDate
  ) {
    errors.push({
      field: 'effectiveDates.closingDate',
      reason: 'closingDate cannot precede publicationDate',
    });
  }

  return errors;
}

/**
 * Evaluates verification freshness without guessing missing status.
 */
export function evaluateNoticeFreshness(effectiveDates, referenceDate = new Date().toISOString().slice(0, 10)) {
  const verificationDate = effectiveDates?.verificationDate;
  const staleAfterDays =
    Number.isInteger(effectiveDates?.staleAfterDays) && effectiveDates.staleAfterDays > 0
      ? effectiveDates.staleAfterDays
      : DEFAULT_STALE_THRESHOLD_DAYS;

  if (!isValidIsoDate(verificationDate) || !isValidIsoDate(referenceDate)) {
    return {
      tier: 'unverified',
      isStale: true,
      daysSinceVerification: null,
      staleAfterDays,
      label: 'Verification date missing or invalid',
    };
  }

  const refMs = Date.parse(`${referenceDate}T00:00:00Z`);
  const verMs = Date.parse(`${verificationDate}T00:00:00Z`);
  const diffDays = Math.max(0, Math.floor((refMs - verMs) / 86_400_000));

  if (diffDays > staleAfterDays) {
    return {
      tier: 'stale',
      isStale: true,
      daysSinceVerification: diffDays,
      staleAfterDays,
      label: `Stale (${diffDays}d since verification; threshold ${staleAfterDays}d)`,
    };
  }

  if (diffDays <= 14) {
    return {
      tier: 'fresh',
      isStale: false,
      daysSinceVerification: diffDays,
      staleAfterDays,
      label: diffDays === 0 ? 'Verified today' : `Verified ${diffDays}d ago`,
    };
  }

  return {
    tier: 'aging',
    isStale: false,
    daysSinceVerification: diffDays,
    staleAfterDays,
    label: `Verified ${diffDays}d ago`,
  };
}

/**
 * Validates source provenance including URL, publicationDate, verificationDate, and supersession history.
 */
export function validateSourceProvenance(source) {
  const errors = [];
  if (!isObject(source)) {
    return [{ field: 'source', reason: 'must be a source provenance object' }];
  }
  if (!isSafeOfficialHttpsUrl(source.sourceUrl)) {
    errors.push({ field: 'source.sourceUrl', reason: 'must be a valid official https:// URL' });
  }
  if (!isValidIsoDate(source.publicationDate)) {
    errors.push({ field: 'source.publicationDate', reason: 'must be a valid YYYY-MM-DD date' });
  }
  if (!isValidIsoDate(source.verificationDate)) {
    errors.push({ field: 'source.verificationDate', reason: 'must be a valid YYYY-MM-DD date' });
  }
  if (!isNonEmptyText(source.verifiedBy)) {
    errors.push({ field: 'source.verifiedBy', reason: 'must identify the verification desk or reviewer role' });
  }
  if (!Array.isArray(source.supersessionHistory)) {
    errors.push({ field: 'source.supersessionHistory', reason: 'must be an array (empty if no prior versions)' });
  } else {
    source.supersessionHistory.forEach((entry, index) => {
      if (!isObject(entry) || !isNonEmptyText(entry.noticeId) || !isValidIsoDate(entry.date)) {
        errors.push({
          field: `source.supersessionHistory[${index}]`,
          reason: 'each supersession entry must contain noticeId and valid YYYY-MM-DD date',
        });
      }
      if (entry?.sourceUrl && !isSafeOfficialHttpsUrl(entry.sourceUrl)) {
        errors.push({
          field: `source.supersessionHistory[${index}].sourceUrl`,
          reason: 'must be a valid https:// URL when provided',
        });
      }
    });
  }
  return errors;
}

/**
 * Validates an extracted tender clause (EMD, turnover, experience, accessibility, etc.).
 */
export function validateExtractedClause(clause, index = 0) {
  const prefix = `extractedClauses[${index}]`;
  const errors = [];
  if (!isObject(clause)) {
    return [{ field: prefix, reason: 'must be an object' }];
  }
  if (!isNonEmptyText(clause.clauseId)) {
    errors.push({ field: `${prefix}.clauseId`, reason: 'is required' });
  }
  if (!CLAUSE_TYPES.includes(clause.clauseType)) {
    errors.push({
      field: `${prefix}.clauseType`,
      reason: `must be one of: ${CLAUSE_TYPES.join(', ')}`,
    });
  }
  if (!EXTRACTION_STATUSES.includes(clause.extractionStatus)) {
    errors.push({
      field: `${prefix}.extractionStatus`,
      reason: `must be one of: ${EXTRACTION_STATUSES.join(', ')}`,
    });
  }
  if (!isNonEmptyText(clause.plainSummary)) {
    errors.push({ field: `${prefix}.plainSummary`, reason: 'plain-language summary is required' });
  }

  if (clause.extractionStatus === 'verified_from_source') {
    if (!isNonEmptyText(clause.verbatimText)) {
      errors.push({
        field: `${prefix}.verbatimText`,
        reason: 'verified clauses must include verbatim official notice text',
      });
    }
    if (
      !isObject(clause.sourceCitation) ||
      !isSafeOfficialHttpsUrl(clause.sourceCitation.sourceUrl) ||
      !isValidIsoDate(clause.sourceCitation.publicationDate) ||
      !isValidIsoDate(clause.sourceCitation.verificationDate)
    ) {
      errors.push({
        field: `${prefix}.sourceCitation`,
        reason: 'verified clauses must cite sourceUrl, publicationDate, and verificationDate',
      });
    }
  } else if (!isNonEmptyText(clause.uncertaintyNote)) {
    errors.push({
      field: `${prefix}.uncertaintyNote`,
      reason: 'non-verified clauses (missing/ambiguous/conflicting/needs_human_review) must state uncertaintyNote',
    });
  }

  return errors;
}

/**
 * Validates an amendment/corrigendum version entry.
 */
export function validateAmendmentVersion(version, index = 0) {
  const prefix = `amendmentHistory[${index}]`;
  const errors = [];
  if (!isObject(version)) {
    return [{ field: prefix, reason: 'must be an object' }];
  }
  if (!Number.isInteger(version.versionNumber) || version.versionNumber < 1) {
    errors.push({ field: `${prefix}.versionNumber`, reason: 'must be a positive integer' });
  }
  if (!isNonEmptyText(version.corrigendumRef)) {
    errors.push({ field: `${prefix}.corrigendumRef`, reason: 'is required' });
  }
  if (!isValidIsoDate(version.publicationDate)) {
    errors.push({ field: `${prefix}.publicationDate`, reason: 'must be a valid YYYY-MM-DD date' });
  }
  if (!isValidIsoDate(version.verificationDate)) {
    errors.push({ field: `${prefix}.verificationDate`, reason: 'must be a valid YYYY-MM-DD date' });
  }
  if (!isSafeOfficialHttpsUrl(version.sourceUrl)) {
    errors.push({ field: `${prefix}.sourceUrl`, reason: 'must be a valid official https:// URL' });
  }
  if (!Array.isArray(version.changes)) {
    errors.push({ field: `${prefix}.changes`, reason: 'must be an array of factual field/clause changes' });
  }
  return errors;
}

/**
 * Full notice validator combining all reusable models and privacy checks.
 */
export function validateProcurementNotice(notice) {
  const errors = [];
  if (!isObject(notice)) {
    return [{ field: '(notice)', reason: 'must be an object' }];
  }

  const sensitivity = detectSensitivePersonalData(notice);
  if (sensitivity.hasSensitiveData) {
    sensitivity.findings.forEach((finding) => {
      errors.push({
        field: finding.field,
        reason: `sensitive/forbidden data detected: ${finding.label}`,
      });
    });
  }

  if (!isNonEmptyText(notice.id) || !SLUG_RE.test(notice.id)) {
    errors.push({ field: 'id', reason: 'must be a lowercase kebab-case slug' });
  }
  if (!isNonEmptyText(notice.tenderRefNumber)) {
    errors.push({ field: 'tenderRefNumber', reason: 'is required' });
  }
  if (!isNonEmptyText(notice.title)) {
    errors.push({ field: 'title', reason: 'is required' });
  }

  errors.push(...validateAuthority(notice.authority));
  errors.push(...validateGeography(notice.geography));
  errors.push(...validateCategory(notice.category));
  errors.push(...validateStatus(notice.status));
  errors.push(...validateEffectiveDates(notice.effectiveDates));
  errors.push(...validateSourceProvenance(notice.source));

  if (!Array.isArray(notice.extractedClauses) || notice.extractedClauses.length === 0) {
    errors.push({ field: 'extractedClauses', reason: 'must contain at least one clause entry' });
  } else {
    notice.extractedClauses.forEach((clause, idx) => {
      errors.push(...validateExtractedClause(clause, idx));
    });
  }

  if (!Array.isArray(notice.amendmentHistory)) {
    errors.push({ field: 'amendmentHistory', reason: 'must be an array' });
  } else {
    notice.amendmentHistory.forEach((ver, idx) => {
      errors.push(...validateAmendmentVersion(ver, idx));
    });
  }

  return errors;
}

/**
 * Detects duplicate notice records by normalized tenderRefNumber or (authority + title + closingDate).
 */
export function detectDuplicateRecords(notices = []) {
  const byRef = new Map();
  const byComposite = new Map();
  const duplicates = [];

  notices.forEach((notice) => {
    if (!isObject(notice)) return;
    const refKey = String(notice.tenderRefNumber || '').trim().toUpperCase();
    if (refKey) {
      if (!byRef.has(refKey)) {
        byRef.set(refKey, [notice.id]);
      } else {
        const list = byRef.get(refKey);
        list.push(notice.id);
        duplicates.push({
          type: 'duplicate_tender_ref',
          key: refKey,
          noticeIds: [...list],
          reason: `Multiple records share official reference "${refKey}". Verify which portal record is authoritative or superseded.`,
        });
      }
    }

    const authorityId = notice.authority?.id || '';
    const normTitle = String(notice.title || '').trim().toLowerCase().replace(/\s+/g, ' ');
    const closing = notice.effectiveDates?.closingDate || 'none';
    const compositeKey = `${authorityId}|${normTitle}|${closing}`;
    if (authorityId && normTitle) {
      if (!byComposite.has(compositeKey)) {
        byComposite.set(compositeKey, [notice.id]);
      } else {
        const list = byComposite.get(compositeKey);
        list.push(notice.id);
        duplicates.push({
          type: 'duplicate_composite_notice',
          key: compositeKey,
          noticeIds: [...list],
          reason: 'Records share identical authority, title, and closing date across entries.',
        });
      }
    }
  });

  return duplicates;
}

/**
 * Identifies conflicting, missing, or uncertain information within a single notice record.
 */
export function detectNoticeConflicts(notice) {
  const issues = [];
  if (!isObject(notice)) return issues;

  if (notice.status === 'unverified') {
    issues.push({
      kind: 'unverified_status',
      severity: 'high',
      message: 'Official notice status is unverified or incomplete; do not assume eligibility or open bidding.',
    });
  }

  if (notice.effectiveDates?.closingDate === null) {
    issues.push({
      kind: 'missing_deadline',
      severity: 'medium',
      message: 'Closing deadline is missing or not disclosed in the official notice; check portal directly.',
    });
  }

  (notice.extractedClauses || []).forEach((clause) => {
    if (clause.extractionStatus === 'conflicting') {
      issues.push({
        kind: 'conflicting_clause',
        severity: 'high',
        clauseId: clause.clauseId,
        clauseType: clause.clauseType,
        message: clause.uncertaintyNote || `Conflicting terms reported for ${clause.clauseType}.`,
      });
    } else if (clause.extractionStatus === 'missing_in_notice') {
      issues.push({
        kind: 'missing_clause',
        severity: 'medium',
        clauseId: clause.clauseId,
        clauseType: clause.clauseType,
        message: clause.uncertaintyNote || `${clause.clauseType} term is not stated in the notice; do not infer.`,
      });
    } else if (clause.extractionStatus === 'needs_human_review' || clause.extractionStatus === 'ambiguous') {
      issues.push({
        kind: 'review_needed',
        severity: 'medium',
        clauseId: clause.clauseId,
        clauseType: clause.clauseType,
        message: clause.uncertaintyNote || `Clause ${clause.clauseId} requires human verification.`,
      });
    }
  });

  (notice.amendmentHistory || []).forEach((ver) => {
    (ver.changes || []).forEach((chg) => {
      if (chg.isConflicting) {
        issues.push({
          kind: 'amendment_conflict',
          severity: 'high',
          versionNumber: ver.versionNumber,
          field: chg.field,
          message: chg.conflictNote || `Corrigendum ${ver.corrigendumRef} introduces a conflicting change on ${chg.field}.`,
        });
      }
    });
  });

  return issues;
}
