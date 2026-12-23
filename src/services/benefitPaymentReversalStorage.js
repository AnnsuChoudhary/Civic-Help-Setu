/**
 * @file benefitPaymentReversalStorage.js
 * @description Consent-gated, account-scoped local storage for the Government Benefit
 * Payment Reversal and Failed Credit Reconciliation Assistant (#4352).
 *
 * Privacy & Isolation Guarantees:
 * - Registered in STORAGE_INVENTORY_ALLOWLIST under `chs_benefit_payment_reversal_v1`.
 * - Scoped by `actorKey` (e.g., signed-in user's ID or 'guest_local') so switching
 *   accounts on the same browser never leaks private drafts or attachment metadata.
 * - Uses `safeStorageWrite` to enforce zero prohibited PII/credentials/raw file bytes.
 * - Supports explicit consent withdrawal purge and schema migration/rollback.
 */

import {
  SCHEMA_VERSION,
  hasForbiddenReversalPII,
  migrateBenefitReversalState,
  rollbackBenefitReversalState,
} from './benefitPaymentReversalService.js';
import { safeStorageWrite } from './sensitiveStorageGuardService.js';

export const BENEFIT_REVERSAL_STORAGE_KEY = 'chs_benefit_payment_reversal_v1';

function resolveBrowserStorage(customStorage) {
  if (customStorage !== undefined) return customStorage;
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

function resolveScopeKey(actorId) {
  if (!actorId || typeof actorId !== 'string') return 'guest_local';
  const clean = actorId.trim().replace(/[^A-Za-z0-9_.-]/g, '_').slice(0, 64);
  return clean ? `acct_${clean}` : 'guest_local';
}

function readEnvelope(storage) {
  if (!storage || typeof storage.getItem !== 'function') {
    return { schemaVersion: SCHEMA_VERSION, scopes: {} };
  }
  try {
    const raw = storage.getItem(BENEFIT_REVERSAL_STORAGE_KEY);
    if (!raw) return { schemaVersion: SCHEMA_VERSION, scopes: {} };
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && parsed.scopes && typeof parsed.scopes === 'object') {
      return parsed;
    }
    // Legacy flat state before scoped envelope
    return {
      schemaVersion: SCHEMA_VERSION,
      scopes: {
        guest_local: migrateBenefitReversalState(parsed),
      },
    };
  } catch {
    return { schemaVersion: SCHEMA_VERSION, scopes: {} };
  }
}

export function createDefaultBenefitReversalState() {
  return migrateBenefitReversalState(null);
}

/**
 * Loads the consent-gated state for a specific account scope (never leaks across accounts).
 */
export function loadBenefitReversalState({ storage: customStorage, actorId = null } = {}) {
  const storage = resolveBrowserStorage(customStorage);
  const scopeKey = resolveScopeKey(actorId);
  const envelope = readEnvelope(storage);
  const scoped = envelope.scopes?.[scopeKey];
  if (!scoped) return createDefaultBenefitReversalState();
  return migrateBenefitReversalState(scoped);
}

/**
 * Saves state only when consentGranted is true and payload passes PII/guard checks.
 */
export function saveBenefitReversalState(state, { storage: customStorage, actorId = null } = {}) {
  const storage = resolveBrowserStorage(customStorage);
  if (!storage) return { ok: false, reason: 'storage_unavailable' };

  if (hasForbiddenReversalPII(state)) {
    return { ok: false, reason: 'forbidden_pii' };
  }
  const normalized = migrateBenefitReversalState(state);
  if (!normalized.consentGranted) {
    return { ok: false, reason: 'consent_required' };
  }

  // Only persist safe metadata for attachments (never raw file bytes or data URLs)
  const sanitizedState = {
    ...normalized,
    attachmentSummaries: (normalized.attachmentSummaries || []).map((a) => ({
      id: a.id,
      displayName: a.displayName,
      mimeType: a.mimeType,
      finalBytes: a.finalBytes,
      sha256: a.sha256,
      removed: Array.isArray(a.metadata?.removed) ? a.metadata.removed : Array.isArray(a.removed) ? a.removed : [],
    })),
  };

  const envelope = readEnvelope(storage);
  const scopeKey = resolveScopeKey(actorId);
  const nextEnvelope = {
    schemaVersion: SCHEMA_VERSION,
    scopes: {
      ...(envelope.scopes || {}),
      [scopeKey]: sanitizedState,
    },
  };

  const written = safeStorageWrite(BENEFIT_REVERSAL_STORAGE_KEY, nextEnvelope, storage);
  return { ok: written, reason: written ? 'saved' : 'guard_rejected' };
}

/**
 * Clears only the specified account scope (or all scopes if `allScopes: true`).
 */
export function clearBenefitReversalState({ storage: customStorage, actorId = null, allScopes = false } = {}) {
  const storage = resolveBrowserStorage(customStorage);
  if (!storage) return false;
  if (allScopes) {
    storage.removeItem(BENEFIT_REVERSAL_STORAGE_KEY);
    return true;
  }
  const envelope = readEnvelope(storage);
  const scopeKey = resolveScopeKey(actorId);
  if (!envelope.scopes || !(scopeKey in envelope.scopes)) return true;
  const remaining = { ...envelope.scopes };
  delete remaining[scopeKey];
  if (Object.keys(remaining).length === 0) {
    storage.removeItem(BENEFIT_REVERSAL_STORAGE_KEY);
    return true;
  }
  return safeStorageWrite(
    BENEFIT_REVERSAL_STORAGE_KEY,
    { schemaVersion: SCHEMA_VERSION, scopes: remaining },
    storage
  );
}

/**
 * Rolls back the stored state for an account scope to v0 snapshot when requested.
 */
export function rollbackStoredBenefitReversalState({ storage: customStorage, actorId = null } = {}) {
  const current = loadBenefitReversalState({ storage: customStorage, actorId });
  return rollbackBenefitReversalState(current);
}
