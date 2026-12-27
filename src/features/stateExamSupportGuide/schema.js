/**
 * Schema validators for provenance, notices, official URLs, and candidate drafts.
 */

import { safeOfficialUrl, detectSensitiveEntries } from './privacy.js';
import { getExamBodyById, getWorkflowById } from './catalog.js';

export const ALLOWED_DATA_KINDS = new Set(['official_reference', 'illustrative_demo']);
export const ALLOWED_NOTICE_STATUSES = new Set(['active', 'superseded', 'stale', 'unavailable']);
export const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isValidIsoDate(value) {
  if (typeof value !== 'string' || !ISO_DATE_RE.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return false;
  return parsed.toISOString().slice(0, 10) === value;
}

export function validateSourceRecord(source) {
  const errors = [];
  if (!source || typeof source !== 'object') return { valid: false, errors: ['Source must be an object'] };
  if (!source.id) errors.push('Missing source id');
  if (!source.title) errors.push('Missing source title');
  if (!source.authority) errors.push('Missing issuing authority');
  if (!source.jurisdiction) errors.push('Missing jurisdiction');
  if (!ALLOWED_DATA_KINDS.has(source.dataKind)) errors.push(`Invalid dataKind: ${source.dataKind}`);
  if (!safeOfficialUrl(source.url)) errors.push(`Invalid or unsafe URL: ${source.url}`);
  if (!isValidIsoDate(source.lastVerifiedAt)) errors.push(`Invalid lastVerifiedAt: ${source.lastVerifiedAt}`);
  if (source.officialIntegration === true) {
    errors.push('officialIntegration must be false unless an authorized government API is connected');
  }
  return { valid: errors.length === 0, errors };
}

export function validateNoticeRecord(notice) {
  const errors = [];
  if (!notice || typeof notice !== 'object') return { valid: false, errors: ['Notice must be an object'] };
  if (!notice.id) errors.push('Missing notice id');
  if (!notice.title) errors.push('Missing notice title');
  if (!notice.version || !/^v\d+$/.test(notice.version)) errors.push(`Invalid version: ${notice.version}`);
  if (!ALLOWED_NOTICE_STATUSES.has(notice.status)) errors.push(`Invalid status: ${notice.status}`);
  if (!ALLOWED_DATA_KINDS.has(notice.dataKind)) errors.push(`Invalid dataKind: ${notice.dataKind}`);
  if (!isValidIsoDate(notice.effectiveDate)) errors.push(`Invalid effectiveDate: ${notice.effectiveDate}`);
  if (!isValidIsoDate(notice.lastVerifiedAt)) errors.push(`Invalid lastVerifiedAt: ${notice.lastVerifiedAt}`);
  if (!safeOfficialUrl(notice.sourceUrl)) errors.push(`Invalid sourceUrl: ${notice.sourceUrl}`);
  if (notice.status === 'superseded' && !notice.supersededById) {
    errors.push('Superseded notice must reference supersededById');
  }
  return { valid: errors.length === 0, errors };
}

export function validateCandidateDraft(draft) {
  const fieldErrors = {};
  const warnings = [];

  if (!draft || typeof draft !== 'object') {
    return {
      valid: false,
      fieldErrors: { form: 'Draft data is missing or invalid.' },
      warnings: [],
    };
  }

  const body = getExamBodyById(draft.examBodyId);
  if (!body) {
    fieldErrors.examBodyId = 'Select a valid examination body or National Reference.';
  }

  const workflow = getWorkflowById(draft.workflowType);
  if (!workflow) {
    fieldErrors.workflowType = 'Select one of the four supported workflows.';
  }

  if (draft.examDate && !isValidIsoDate(draft.examDate)) {
    fieldErrors.examDate = 'Enter a valid exam date in YYYY-MM-DD format (or leave blank).';
  }

  if (draft.workflowType === 'disability-accommodation' && !draft.disabilityBand) {
    fieldErrors.disabilityBand =
      'Select the guideline category (40% or more benchmark, below 40% writing limitation, or unsure) to show the right reference.';
  }

  if (draft.workflowType === 'admit-card-correction' && !String(draft.admitCardField || '').trim()) {
    fieldErrors.admitCardField = 'Specify which admit-card detail needs checking (e.g., name spelling, DOB, category).';
  }

  if (draft.workflowType === 'travel-reimbursement' && !draft.taClauseConfirmed) {
    warnings.push(
      'Travel reimbursement is NOT automatic for routine written/CBT exams. Confirm an explicit TA clause in the official notification before relying on a claim.',
    );
  }

  const noteWarnings = detectSensitiveEntries(draft.notes || '');
  const refWarnings = detectSensitiveEntries(draft.referenceLabel || '');
  if (noteWarnings.length > 0 || refWarnings.length > 0) {
    warnings.push(
      `Possible sensitive details detected (${[...new Set([...refWarnings, ...noteWarnings])].join(', ')}). They will be automatically redacted before saving or printing.`,
    );
  }

  return {
    valid: Object.keys(fieldErrors).length === 0,
    fieldErrors,
    warnings,
  };
}
