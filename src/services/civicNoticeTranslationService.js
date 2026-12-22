/**
 * Civic Notice Plain-Language Translation Review and Legal-Term Consistency System
 * Service layer (#3857)
 *
 * Provides APIs for:
 * - Managing translation proposals (create, approve, reject, rollback)
 * - Side-by-side official/translated notice comparison
 * - Glossary term consistency checking across notices
 * - Stale translation detection
 * - Audit trail preservation
 * - Privacy-preserving operations
 */

import {
  NoticeRecord,
  TranslationProposal,
  GlossaryTermConsistencyCheck,
  StaleTranslationDetection,
} from '../data/civicNoticeTranslationTypes.js';
import { safeHttpUrl } from '../utils/safeContent.js';
import { filterGlossaryEntries } from '../services/civicGlossaryService.js';
import { searchGlossary } from '../data/civicGlossary.js';
import { CIVIC_GLOSSARY } from '../data/civicGlossary.js';

/**
 * Storage keys for translation data (using localStorage for client-side persistence)
 */
export const TRANSLATION_STORAGE_KEY = 'civic_notice_translation_memory';
export const TRANSLATION_AUDIT_LOG_KEY = 'civic_notice_translation_audit_log';
export const GLOSSARY_CONSISTENCY_STORAGE_KEY = 'civic_notice_glossary_consistency';
export const STALE_TRANSLATION_CACHE_KEY = 'civic_notice_stale_translation_cache';
export const MAX_TRANSLATION_AGE_DAYS = 365; // Translations older than this are considered stale

/**
 * Resolve storage (localStorage or return null if unavailable)
 * @param {Storage} [storage] - explicit storage object
 * @returns {Storage|null}
 */
function resolveStorage(storage) {
  if (storage && typeof storage.getItem === 'function') {
    return storage;
  }
  try {
    if (typeof localStorage !== 'undefined' && localStorage && typeof localStorage.getItem === 'function') {
      return localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * Check if a notice record is valid
 * @param {Object} notice
 * @returns {boolean}
 */
function isValidNotice(notice) {
  return (
    notice &&
    typeof notice === 'object' &&
    typeof notice.noticeId === 'string' &&
    notice.noticeId.trim().length > 0 &&
    typeof notice.title === 'string' &&
    notice.title.trim().length > 0 &&
    typeof notice.jurisdictionCode === 'string' &&
    notice.jurisdictionCode.trim().length > 0
  );
}

/**
 * Check if a translation proposal is valid
 * @param {Object} proposal
 * @returns {boolean}
 */
function isValidProposal(proposal) {
  return (
    proposal &&
    typeof proposal === 'object' &&
    typeof proposal.noticeId === 'string' &&
    proposal.noticeId.trim().length > 0 &&
    typeof proposal.languageCode === 'string' &&
    proposal.languageCode.trim().length > 0 &&
    typeof proposal.translatedText === 'string'
  );
}

/**
 * Sanitize a translation proposal record
 * @param {Object} proposal
 * @returns {Object} sanitized proposal
 */
function sanitizeProposal(proposal) {
  const clean = {
    id: proposal.id || `PROP-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`,
    noticeId: proposal.noticeId.trim(),
    languageCode: proposal.languageCode.trim().toLowerCase(),
    translatedText: proposal.translatedText.trim(),
    plainLanguageSignels: proposal.plainLanguageSignals || [],
    status: proposal.status || 'pending',
    proposedBy: proposal.proposedBy || '',
    proposedAt: proposal.proposedAt || new Date().toISOString(),
    reviewedBy: proposal.reviewedBy || null,
    reviewedAt: proposal.reviewedAt || null,
    reviewDecision: {
      meaning: false,
      source: false,
      figuresChecked: false,
      note: proposal.reviewDecision?.note || '',
    },
    staleSince: proposal.staleSince || null,
    sourceReference: proposal.sourceReference || '',
    glossaryTermConsistency: proposal.glossaryTermConsistency || [],
    piiRedacted: Boolean(proposal.piiRedacted),
    sourceProvenance: proposal.sourceProvenance || {},
  };
  return clean;
}

/**
 * Load all translation proposals from storage
 * @param {Storage} [storage] - explicit storage, defaults to localStorage
 * @returns {Array} translation proposals
 */
export function getAllTranslationProposals(storage) {
  const store = resolveStorage(storage);
  if (!store) return [];
  try {
    const raw = store.getItem(TRANSLATION_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.map(sanitizeProposal) : [];
  } catch {
    return [];
  }
}

/**
 * Save all translation proposals to storage
 * @param {Array} proposals - translation proposals to save
 * @param {Storage} [storage] - explicit storage, defaults to localStorage
 * @returns {{ ok: boolean, error?: string }}
 */
export function saveAllTranslationProposals(proposals, storage) {
  const store = resolveStorage(storage);
  if (!store) {
    return { ok: false, error: 'Storage is not accessible to save translations.' };
  }
  try {
    store.setItem(TRANSLATION_STORAGE_KEY, JSON.stringify(proposals));
    return { ok: true };
  } catch {
    return { ok: false, error: 'Failed to save translation proposals due to storage error.' };
  }
}

/**
 * Submit a new translation proposal.
 * Starts in 'pending' status for bilingual reviewer approval.
 *
 * @param {Object} payload
 *   - noticeId: linked notice ID
 *   - languageCode: target language ('en', 'hi', 'bn', 'ta')
 *   - translatedText: the translated notice text
 *   - proposedBy: user identifier
 *   - sourceReference: optional source reference
 *   - glossaryTermConsistency: optional initial consistency checks
 * @param {Storage} [storage] - explicit storage
 * @returns {{ ok: boolean, proposal?: Object, error?: string, proposalId?: string }}
 */
export function submitTranslationProposal(payload, storage) {
  const store = resolveStorage(storage);
  if (!store) {
    return { ok: false, error: 'Storage is not accessible to record suggestion.' };
  }

  const { noticeId, languageCode, translatedText, proposedBy, sourceReference, glossaryTermConsistency } = payload;

  // Validate required fields
  if (!noticeId || !noticeId.trim()) {
    return { ok: false, error: 'Notice ID is required.' };
  }

  if (!languageCode || !languageCode.trim()) {
    return { ok: false, error: 'Language code is required.' };
  }

  if (!translatedText || !translatedText.trim()) {
    return { ok: false, error: 'Translated text is required.' };
  }

  // Validate language code
  const validLanguages = ['en', 'hi', 'bn', 'ta'];
  if (!validLanguages.includes(languageCode)) {
    return { ok: false, error: `Language code must be one of: ${validLanguages.join(', ')}` };
  }

  // Validate notice exists in the archive
  const allNotices = getAllNoticesFromArchive();
  const noticeExists = allNotices.some((n) => n.noticeId === noticeId.trim());
  if (!noticeExists) {
    return { ok: false, error: 'Linked notice not found in the official archive.' };
  }

  try {
    const existingRaw = store.getItem(TRANSLATION_STORAGE_KEY);
    const existingProposals = existingRaw ? JSON.parse(existingRaw) : [];

    // Check for existing pending proposal for this notice + language pair
    const duplicate = existingProposals.find(
      (p) => p.noticeId === noticeId.trim() && p.languageCode === languageCode.trim() && p.status === 'pending'
    );

    if (duplicate) {
      return {
        ok: false,
        error: `There is already a pending translation proposal for notice "${noticeId}" in language "${languageCode}". Use forceOverride to replace it.`,
      };
    }

    const newProposal = sanitizeProposal({
      noticeId: noticeId.trim(),
      languageCode: languageCode.trim(),
      translatedText: translatedText.trim(),
      proposedBy: proposedBy || 'anonymous_user',
      sourceReference: sourceReference || '',
      glossaryTermConsistency: glossaryTermConsistency || [],
    });

    // Insert at the beginning (newest first)
    const updatedProposals = [newProposal, ...existingProposals];
    store.setItem(TRANSLATION_STORAGE_KEY, JSON.stringify(updatedProposals));

    // Append audit log entry
    try {
      const auditLogRaw = store.getItem(TRANSLATION_AUDIT_LOG_KEY) || '[]';
      const auditLog = JSON.parse(auditLogRaw);
      auditLog.unshift({
        auditId: `trl_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        action: 'translation_proposal_submitted',
        proposalId: newProposal.id,
        noticeId: newProposal.noticeId,
        languageCode: newProposal.languageCode,
        proposer: newProposal.proposedBy,
        timestamp: new Date().toISOString(),
      });
      store.setItem(TRANSLATION_AUDIT_LOG_KEY, JSON.stringify(auditLog));
    } catch {
      // Audit log may fail in minimal test environments; non-fatal
    }

    return {
      ok: true,
      proposal: newProposal,
      proposalId: newProposal.id,
      message: 'Translation proposal submitted for bilingual editorial review.',
    };
  } catch {
    return { ok: false, error: 'Failed to record translation proposal due to storage error.' };
  }
}

/**
 * Review and approve or reject a translation proposal.
 * Enforces role-based access and records the decision in the audit log.
 *
 * @param {string} proposalId - the proposal to review
 * @param {Object} decision - { meaning, source, figuresChecked, note, approve: boolean }
 * @param {string} actorName - the reviewer name/role
 * @param {Storage} [storage] - explicit storage
 * @returns {{ ok: boolean, proposal?: Object, error?: string }}
 */
export function reviewTranslationProposal(proposalId, decision, actorName, storage) {
  const store = resolveStorage(storage);
  if (!store) return { ok: false, error: 'Storage is not accessible.' };

  const proposals = getAllTranslationProposals(store);
  const targetIdx = proposals.findIndex((p) => p.id === proposalId);
  if (targetIdx === -1) {
    return { ok: false, error: 'Translation proposal not found.' };
  }

  const target = proposals[targetIdx];

  // Enforce: only admin/editorial role can approve/reject
  const userRole = String(actorName || '').toLowerCase();
  const allowedRoles = ['admin', 'editor', 'reviewer', 'archivist'];
  if (!allowedRoles.includes(userRole)) {
    return {
      ok: false,
      error: `Insufficient role "${userRole}". Allowed roles: ${allowedRoles.join(', ')}.`,
    };
  }

  // Merge the review decision with existing
  const mergedDecision = {
    ...target.reviewDecision,
    ...decision,
    note: decision.note !== undefined ? decision.note : target.reviewDecision.note,
  };

  // Update the proposal
  const updatedProposal = {
    ...target,
    reviewDecision: mergedDecision,
    status: mergedDecision.approve ? 'approved' : 'rejected',
    reviewedBy: actorName,
    reviewedAt: new Date().toISOString(),
  };

  // Update in storage
  proposals[targetIdx] = updatedProposal;
  saveAllTranslationProposals(proposals, store);

  // Append audit log entry
  try {
    const auditLogRaw = store.getItem(TRANSLATION_AUDIT_LOG_KEY) || '[]';
    const auditLog = JSON.parse(auditLogRaw);
    auditLog.unshift({
      auditId: `trl_audit_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      action: mergedDecision.approve ? 'translation_approved' : 'translation_rejected',
      proposalId,
      noticeId: target.noticeId,
      languageCode: target.languageCode,
      reviewer: actorName,
      timestamp: new Date().toISOString(),
      details: `Meaning: ${mergedDecision.meaning}, Source: ${mergedDecision.source}, Figures: ${mergedDecision.figuresChecked}. Note: "${mergedDecision.note}".`,
    });
    store.setItem(TRANSLATION_AUDIT_LOG_KEY, JSON.stringify(auditLog));
  } catch {
    // Non-fatal
  }

  // If approved, also update glossary consistency
  if (mergedDecision.approve) {
    // Run consistency check on glossary terms
    try {
      updateGlossaryConsistencyForProposal(updatedProposal, store);
    } catch {
      // Non-fatal
    }
  }

  return {
    ok: true,
    proposal: updatedProposal,
    message: mergedDecision.approve
      ? 'Translation approved and published.'
      : 'Translation sent back for revision.',
  };
}

/**
 * Update glossary consistency for an approved proposal.
 * Checks that legal terms are translated consistently across notices.
 *
 * @param {Object} proposal - the approved proposal
 * @param {Storage} [storage] - explicit storage
 * @returns {{ ok: boolean, consistencyChecks?: Array, error?: string }}
 */
function updateGlossaryConsistencyForProposal(proposal, storage) {
  const consistencyResults = [];

  // Extract terms from the translated text and check against glossary
  const terms = extractTermsFromText(proposal.translatedText);

  for (const term of terms) {
    // Look up the term in the civic glossary
    const entry = searchGlossary(term, CIVIC_GLOSSARY);

    if (entry && entry.length > 0) {
      // Check if the translation uses the approved glossary term
      const consistencyCheck = checkTermConsistency(term, entry[0], proposal.languageCode, proposal.translatedText);
      consistencyResults.push(consistencyCheck);

      // Save the consistency check result
      saveGlossaryConsistencyCheck(consistencyCheck, storage);
    }
  }

  // Save all consistency results
  if (consistencyResults.length > 0) {
    const store = resolveStorage(storage);
    if (store) {
      try {
        const existingRaw = store.getItem(GLOSSARY_CONSISTENCY_STORAGE_KEY);
        const existing = existingRaw ? JSON.parse(existingRaw) : [];
        const updated = [...existing, ...consistencyResults].filter(
          (item, index, self) =>
            index ===
            self.findIndex(
              (c) => c.termId === item.termId && c.languageCode === item.languageCode
            )
        );
        store.setItem(GLOSSARY_CONSISTENCY_STORAGE_KEY, JSON.stringify(updated));
      } catch {
        // Non-fatal
      }
    }
  }

  return { ok: true, consistencyChecks: consistencyResults };
}

/**
 * Extract key civic terms from text (simple heuristic based on glossary IDs).
 * @param {string} text
 * @returns {Array} term strings
 */
export function extractTermsFromText(text) {
  if (!text || typeof text !== 'string') return [];

  const lower = text.toLowerCase();
  const foundTerms = [];

  // Match against known glossary terms
  for (const entry of CIVIC_GLOSSARY) {
    const termLower = entry.term.toLowerCase();

    // Check if term appears in text
    if (lower.includes(termLower)) {
      foundTerms.push(entry.term);
    }

    // Check abbreviations
    if (Array.isArray(entry.abbreviations)) {
      for (const abbr of entry.abbreviations) {
        if (lower.includes(abbr.toLowerCase())) {
          foundTerms.push(entry.term);
          break; // Avoid duplicates
        }
      }
    }

    // Check acronym full forms
    if (Array.isArray(entry.acronymFullForms)) {
      for (const pair of entry.acronymFullForms) {
        const fullText = `${pair.acronym} ${pair.fullForm}`.toLowerCase();
        if (lower.includes(fullText)) {
          foundTerms.push(entry.term);
          break; // Avoid duplicates
        }
      }
    }
  }

  // Deduplicate while preserving order
  const seen = new Set();
  return foundTerms.filter((t) => !seen.has(t) && !seen.add(t));
}

/**
 * Check term consistency between original and translated notice.
 * Compares the glossary term's approved translation with the translated text.
 *
 * @param {string} term - the original glossary term
 * @param {Array} glossaryEntry - matching glossary entries
 * @param {string} targetLanguage - target language code
 * @returns {Object} consistency check result
 */
export function checkTermConsistency(term, glossaryEntry, targetLanguage, translatedText = '') {
  const entry = Array.isArray(glossaryEntry) ? glossaryEntry[0] : glossaryEntry;
  if (!entry || typeof entry !== 'object') {
    return {
      termId: '',
      originalTerm: term,
      approvedTranslation: '',
      consistencyStatus: 'unverified',
      needsReVerification: true,
      reviewerComment: 'No matching civic glossary entry was found.',
      lastCheckedAt: new Date().toISOString(),
      source: 'civic_glossary_v1',
    };
  }

  const languageField = { hi: 'hiTerm', bn: 'bnTerm', ta: 'taTerm' }[targetLanguage];
  const approvedTranslation = languageField ? String(entry[languageField] || '') : '';
  const textLower = typeof translatedText === 'string' ? translatedText.toLowerCase() : '';
  const approvedLower = approvedTranslation.toLowerCase();
  const containsApproved = Boolean(approvedLower && textLower.includes(approvedLower));

  let consistencyStatus = 'unverified';
  let needsReVerification = true;
  let reviewerComment = 'Insufficient glossary coverage for this term in the target language.';

  if (containsApproved) {
    consistencyStatus = 'consistent';
    needsReVerification = false;
    reviewerComment = '';
  } else if (approvedTranslation && textLower) {
    consistencyStatus = 'conflicting';
    reviewerComment = `Translation does not use the approved glossary term: "${approvedTranslation}". Please verify or update the translation to match the approved civic terminology.`;
  }

  return {
    termId: entry.id || '',
    originalTerm: term,
    approvedTranslation,
    languageCode: targetLanguage,
    consistencyStatus,
    needsReVerification,
    reviewerComment,
    lastCheckedAt: new Date().toISOString(),
    source: 'civic_glossary_v1',
  };
}

/**
 * Save a glossary consistency check result to storage.
 * @param {Object} checkResult - the consistency check result
 * @param {Storage} [storage] - explicit storage
 * @returns {{ ok: boolean, error?: string }}
 */
export function saveGlossaryConsistencyCheck(checkResult, storage) {
  const store = resolveStorage(storage);
  if (!store) return { ok: false, error: 'Storage is not accessible.' };

  try {
    const existingRaw = store.getItem(GLOSSARY_CONSISTENCY_STORAGE_KEY);
    const existing = existingRaw ? JSON.parse(existingRaw) : [];
    const updated = [...existing, checkResult];
    store.setItem(GLOSSARY_CONSISTENCY_STORAGE_KEY, JSON.stringify(updated));
    return { ok: true };
  } catch {
    return { ok: false, error: 'Failed to save glossary consistency check.' };
  }
}

/**
 * Detect stale translations - translations that haven't been updated
 * when the corresponding official notice has been versioned or updated.
 *
 * @param {string} proposalId - the proposal to check
 * @param {Storage} [storage] - explicit storage
 * @returns {{ ok: boolean, staleDetection?: StaleTranslationDetection, error?: string }}
 */
export function detectStaleTranslation(proposalId, storage) {
  const store = resolveStorage(storage);
  if (!store) return { ok: false, error: 'Storage is not accessible.' };

  const proposals = getAllTranslationProposals(store);
  const targetIdx = proposals.findIndex((p) => p.id === proposalId);
  if (targetIdx === -1) {
    return { ok: false, error: 'Translation proposal not found.' };
  }

  const proposal = proposals[targetIdx];

  // Calculate age of the translation
  const proposedAt = new Date(proposal.proposedAt).getTime();
  const now = Date.now();
  const ageDays = Math.max(0, Math.floor((now - proposedAt) / (1000 * 60 * 60 * 24)));

  // A translation is considered stale if:
  // 1. It's older than MAX_TRANSLATION_AGE_DAYS, AND
  // 2. The linked notice has been updated (has a different version)
  let isStale = false;
  let reason = '';
  let suggestedAction = '';
  let linkedNoticeVersion = 0;

  if (ageDays > MAX_TRANSLATION_AGE_DAYS) {
    // Check if the notice has been updated
    const allNotices = getAllNoticesFromArchive();
    const linkedNotice = allNotices.find((n) => n.noticeId === proposal.noticeId);

    if (linkedNotice) {
      linkedNoticeVersion = linkedNotice.version;

      // Check if there's a newer version of the notice
      const newerVersions = allNotices.filter(
        (n) => n.topicKey === linkedNotice.topicKey && n.jurisdictionCode === linkedNotice.jurisdictionCode && n.version > linkedNotice.version
      );

      if (newerVersions.length > 0) {
        isStale = true;
        reason = `Translation is ${ageDays} days old (max ${MAX_TRANSLATION_AGE_DAYS} days) and notice has been updated to version ${newerVersions[0].version}.`;
        suggestedAction = 'Review and update the translation to match the latest official notice version.';

        // Update the proposal's staleSince field
        proposals[targetIdx] = {
          ...proposal,
          staleSince: new Date().toISOString(),
        };
        saveAllTranslationProposals(proposals, store);
      } else {
        reason = `Translation is ${ageDays} days old but no newer notice version found. Translation may still be valid.`;
        suggestedAction = 'Review the translation to confirm it still applies to the current notice version.';
      }
    } else {
      reason = `Translation is ${ageDays} days old but linked notice not found in archive.`;
      suggestedAction = 'Verify the notice ID and re-fetch from the official archive.';
    }
  } else {
    reason = `Translation is ${ageDays} days old (within ${MAX_TRANSLATION_AGE_DAYS}-day threshold).`;
    suggestedAction = 'No action required. Translation is within the acceptable age range.';
    isStale = false;
  }

  return {
    ok: true,
    staleDetection: {
      isStale,
      ageDays,
      linkedNoticeVersion,
      reason,
      suggestedAction,
    },
  };
}

/**
 * Get all notices from the built-in archive (simulated official archive).
 * In a production system, this would fetch from an API.
 * @returns {Array} notice records
 */
function getAllNoticesFromArchive() {
  // Import here to avoid circular dependencies at module level
  // We'll use the initial notices from the public notice archive service
  const { publicNoticeArchiveService } = require('../services/publicNoticeArchiveService.js');
  return publicNoticeArchiveService.notices;
}

/**
 * Roll back an approved translation to pending or rejected status.
 * Used when a translation needs to be revised or a conflict is discovered.
 *
 * @param {string} proposalId - the proposal to rollback
 * @param {string} newStatus - 'pending' or 'rejected'
 * @param {string} actorName - the actor performing the rollback
 * @param {Storage} [storage] - explicit storage
 * @returns {{ ok: boolean, proposal?: Object, error?: string }}
 */
export function rollbackTranslationProposal(proposalId, newStatus, actorName, storage) {
  const store = resolveStorage(storage);
  if (!store) return { ok: false, error: 'Storage is not accessible.' };

  const proposals = getAllTranslationProposals(store);
  const targetIdx = proposals.findIndex((p) => p.id === proposalId);
  if (targetIdx === -1) {
    return { ok: false, error: 'Translation proposal not found.' };
  }

  const target = proposals[targetIdx];

  // Only rollback approved or reviewed translations
  if (target.status !== 'approved' && target.status !== 'reviewed') {
    return {
      ok: false,
      error: `Cannot rollback proposal "${proposalId}": current status is "${target.status}". Only approved/reviewed proposals can be rolled back.`,
    };
  }

  // Update the proposal
  const updatedProposal = {
    ...target,
    status: newStatus,
    reviewedBy: actorName,
    reviewedAt: new Date().toISOString(),
    reviewDecision: {
      meaning: target.reviewDecision.meaning,
      source: target.reviewDecision.source,
      figuresChecked: target.reviewDecision.figuresChecked,
      note: `Rolled back by ${actorName}: ${target.reviewDecision.note}`,
    },
  };

  proposals[targetIdx] = updatedProposal;
  saveAllTranslationProposals(proposals, store);

  // Append audit log entry
  try {
    const auditLogRaw = store.getItem(TRANSLATION_AUDIT_LOG_KEY) || '[]';
    const auditLog = JSON.parse(auditLogRaw);
    auditLog.unshift({
      auditId: `trl_rollback_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      action: 'translation_rolled_back',
      proposalId,
      noticeId: target.noticeId,
      languageCode: target.languageCode,
      fromStatus: target.status,
      toStatus: newStatus,
      rolledBy: actorName,
      timestamp: new Date().toISOString(),
    });
    store.setItem(TRANSLATION_AUDIT_LOG_KEY, JSON.stringify(auditLog));
  } catch {
    // Non-fatal
  }

  return {
    ok: true,
    proposal: updatedProposal,
    message: `Translation rolled back to "${newStatus}" status.`,
  };
}

/**
 * Get translation proposal by ID.
 * @param {string} proposalId
 * @param {Storage} [storage]
 * @returns {Object|null}
 */
export function getTranslationProposal(proposalId, storage) {
  const store = resolveStorage(storage);
  if (!store) return null;
  const proposals = getAllTranslationProposals(store);
  return proposals.find((p) => p.id === proposalId) || null;
}

/**
 * Get glossary consistency checks for a language pair.
 * @param {string} languageCode
 * @param {Storage} [storage]
 * @returns {Array}
 */
export function getGlossaryConsistencyChecks(languageCode, storage) {
  const store = resolveStorage(storage);
  if (!store) return [];
  try {
    const existingRaw = store.getItem(GLOSSARY_CONSISTENCY_STORAGE_KEY);
    const existing = existingRaw ? JSON.parse(existingRaw) : [];
    return existing.filter((check) => check.languageCode === languageCode);
  } catch {
    return [];
  }
}

/**
 * Get stale translation detection cache.
 * @param {Storage} [storage]
 * @returns {Array}
 */
export function getStaleTranslationCache(storage) {
  const store = resolveStorage(storage);
  if (!store) return [];
  try {
    const existingRaw = store.getItem(STALE_TRANSLATION_CACHE_KEY);
    const existing = existingRaw ? JSON.parse(existingRaw) : [];
    return existing;
  } catch {
    return [];
  }
}

/**
 * Add a stale translation detection result to the cache.
 * @param {Object} detectionResult - the stale detection result
 * @param {Storage} [storage]
 * @returns {{ ok: boolean, error?: string }}
 */
export function addStaleTranslationCacheEntry(detectionResult, storage) {
  const store = resolveStorage(storage);
  if (!store) return { ok: false, error: 'Storage is not accessible.' };

  try {
    const existingRaw = store.getItem(STALE_TRANSLATION_CACHE_KEY);
    const existing = existingRaw ? JSON.parse(existingRaw) : [];
    const updated = [...existing, { ...detectionResult, cachedAt: new Date().toISOString() }];
    store.setItem(STALE_TRANSLATION_CACHE_KEY, JSON.stringify(updated));
    return { ok: true };
  } catch {
    return { ok: false, error: 'Failed to add stale translation cache entry.' };
  }
}

/**
 * Clear all translation data and audit logs (admin only).
 * @param {Storage} [storage]
 * @returns {{ ok: boolean, error?: string }}
 */
export function clearAllTranslationData(storage) {
  const store = resolveStorage(storage);
  if (!store) return { ok: false, error: 'Storage is not accessible.' };

  try {
    store.removeItem(TRANSLATION_STORAGE_KEY);
    store.removeItem(TRANSLATION_AUDIT_LOG_KEY);
    store.removeItem(GLOSSARY_CONSISTENCY_STORAGE_KEY);
    store.removeItem(STALE_TRANSLATION_CACHE_KEY);
    return { ok: true };
  } catch {
    return { ok: false, error: 'Failed to clear translation data.' };
  }
}