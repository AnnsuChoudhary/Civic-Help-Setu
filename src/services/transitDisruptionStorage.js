/**
 * Consent-gated local progress storage for Public Transport Disruption Response Game (#3561).
 *
 * Uses `sensitiveStorageGuardService` allowlist (`chs_transit_disruption_game_progress`)
 * so zero browser storage writes occur until explicit consent is granted, and any accidental
 * Aadhaar, PAN, OTP, password, or bank/UPI patterns are blocked/stripped.
 */

import { inspectStorageWrite, safeStorageWrite } from './sensitiveStorageGuardService.js';
import {
  GAME_MODES,
  STAGE_ORDER,
  detectSensitiveInput,
} from './transitDisruptionGameService.js';

export const TRANSIT_STORAGE_KEY = 'chs_transit_disruption_game_progress';
export const TRANSIT_STORAGE_SCHEMA_VERSION = 1;

function resolveStorage(customStorage) {
  if (customStorage !== undefined) return customStorage;
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

function sanitizeStringRecord(input, maxEntries = 16) {
  const out = {};
  if (!input || typeof input !== 'object') return out;
  Object.entries(input)
    .slice(0, maxEntries)
    .forEach(([key, val]) => {
      if (typeof key === 'string' && typeof val === 'string') {
        out[key.slice(0, 64)] = val.slice(0, 80);
      }
    });
  return out;
}

function sanitizeBooleanRecord(input, maxEntries = 16) {
  const out = {};
  if (!input || typeof input !== 'object') return out;
  Object.entries(input)
    .slice(0, maxEntries)
    .forEach(([key, val]) => {
      if (typeof key === 'string') {
        out[key.slice(0, 64)] = Boolean(val);
      }
    });
  return out;
}

export function sanitizeScenarioSession(session = {}) {
  const rawNote = typeof session.reflectionNote === 'string' ? session.reflectionNote.slice(0, 320) : '';
  const safeNote = detectSensitiveInput(rawNote).hasSensitive ? '' : rawNote;

  const mode = Object.values(GAME_MODES).includes(session.mode)
    ? session.mode
    : GAME_MODES.PRACTICE;
  const stage = STAGE_ORDER.includes(session.stage) ? session.stage : 'alerts';

  return {
    scenarioSlug: String(session.scenarioSlug || '').slice(0, 80),
    mode,
    stage,
    alertAnswers: sanitizeStringRecord(session.alertAnswers, 12),
    selectedRouteId: String(session.selectedRouteId || '').slice(0, 80),
    selectedBackupId: String(session.selectedBackupId || '').slice(0, 80),
    branchChoiceId: String(session.branchChoiceId || '').slice(0, 80),
    checklistState: sanitizeBooleanRecord(session.checklistState, 12),
    reflectionNote: safeNote,
    hintsViewed: Math.max(0, Math.trunc(Number(session.hintsViewed || 0))),
    completed: Boolean(session.completed),
    lastScore: Number.isFinite(Number(session.lastScore))
      ? Math.max(0, Math.min(100, Math.round(Number(session.lastScore))))
      : null,
    updatedAt:
      typeof session.updatedAt === 'string'
        ? session.updatedAt.slice(0, 40)
        : new Date().toISOString(),
  };
}

function defaultEnvelope() {
  return {
    schemaVersion: TRANSIT_STORAGE_SCHEMA_VERSION,
    consentGranted: false,
    consentUpdatedAt: null,
    activeScenarioSlug: '',
    byScenario: {},
  };
}

/**
 * Loads the full consent-gated progress envelope.
 * Never returns saved scenario entries unless `consentGranted === true`.
 */
export function loadTransitProgressEnvelope(customStorage) {
  const storage = resolveStorage(customStorage);
  if (!storage || typeof storage.getItem !== 'function') {
    return { ok: true, data: defaultEnvelope() };
  }

  try {
    const raw = storage.getItem(TRANSIT_STORAGE_KEY);
    if (!raw) return { ok: true, data: defaultEnvelope() };
    const parsed = JSON.parse(raw);
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      parsed.schemaVersion !== TRANSIT_STORAGE_SCHEMA_VERSION
    ) {
      return {
        ok: false,
        error: 'Saved transit simulation progress had an unsupported schema version. Reset saved data to start fresh.',
        data: defaultEnvelope(),
      };
    }
    if (!parsed.consentGranted) {
      return { ok: true, data: defaultEnvelope() };
    }

    const byScenario = {};
    if (parsed.byScenario && typeof parsed.byScenario === 'object') {
      Object.entries(parsed.byScenario).forEach(([slug, sess]) => {
        if (typeof slug === 'string' && sess && typeof sess === 'object') {
          byScenario[slug.slice(0, 80)] = sanitizeScenarioSession({ ...sess, scenarioSlug: slug });
        }
      });
    }

    return {
      ok: true,
      data: {
        schemaVersion: TRANSIT_STORAGE_SCHEMA_VERSION,
        consentGranted: true,
        consentUpdatedAt: typeof parsed.consentUpdatedAt === 'string' ? parsed.consentUpdatedAt : null,
        activeScenarioSlug: String(parsed.activeScenarioSlug || '').slice(0, 80),
        byScenario,
      },
    };
  } catch {
    return {
      ok: false,
      error: 'Saved transit simulation progress could not be parsed. Delete saved data to start fresh.',
      data: defaultEnvelope(),
    };
  }
}

export function getTransitStorageConsent(customStorage) {
  return loadTransitProgressEnvelope(customStorage).data.consentGranted;
}

/**
 * Explicitly grants or withdraws local progress storage consent.
 * Withdrawing consent immediately purges the localStorage key.
 */
export function setTransitStorageConsent(consentGranted, customStorage) {
  const storage = resolveStorage(customStorage);
  if (!storage) return { ok: false, consentGranted: false, reason: 'Storage unavailable.' };

  if (!consentGranted) {
    try {
      if (typeof storage.removeItem === 'function') {
        storage.removeItem(TRANSIT_STORAGE_KEY);
      }
    } catch {
      // Ignore storage removal errors cleanly
    }
    return { ok: true, consentGranted: false, purged: true };
  }

  const existing = loadTransitProgressEnvelope(storage).data;
  const payload = {
    schemaVersion: TRANSIT_STORAGE_SCHEMA_VERSION,
    consentGranted: true,
    consentUpdatedAt: new Date().toISOString(),
    activeScenarioSlug: existing.activeScenarioSlug || '',
    byScenario: existing.byScenario || {},
  };

  const guard = inspectStorageWrite(TRANSIT_STORAGE_KEY, payload, 'localStorage');
  if (!guard.allowed) {
    return { ok: false, consentGranted: false, reason: guard.reason };
  }

  const wrote = safeStorageWrite(TRANSIT_STORAGE_KEY, payload, storage);
  return {
    ok: wrote,
    consentGranted: wrote,
    reason: wrote ? '' : 'Storage write blocked or failed.',
  };
}

/**
 * Saves progress for a specific scenario ONLY when consentGranted === true.
 */
export function saveTransitScenarioProgress(scenarioSlug, session, customStorage) {
  if (!scenarioSlug || !session) {
    return { ok: false, skipped: true, reason: 'Invalid scenario or session.' };
  }
  const storage = resolveStorage(customStorage);
  const envelopeRes = loadTransitProgressEnvelope(storage);
  if (!envelopeRes.ok || !envelopeRes.data.consentGranted) {
    return { ok: false, skipped: true, reason: 'Explicit storage consent has not been granted.' };
  }

  if (typeof session.reflectionNote === 'string' && detectSensitiveInput(session.reflectionNote).hasSensitive) {
    return {
      ok: false,
      blocked: true,
      reason: 'Blocked saving note containing prohibited personal, OTP, or financial patterns.',
    };
  }

  const sanitized = sanitizeScenarioSession({ ...session, scenarioSlug });
  const payload = {
    schemaVersion: TRANSIT_STORAGE_SCHEMA_VERSION,
    consentGranted: true,
    consentUpdatedAt: envelopeRes.data.consentUpdatedAt || new Date().toISOString(),
    activeScenarioSlug: scenarioSlug,
    byScenario: {
      ...envelopeRes.data.byScenario,
      [scenarioSlug]: sanitized,
    },
  };

  const guard = inspectStorageWrite(TRANSIT_STORAGE_KEY, payload, 'localStorage');
  if (!guard.allowed) {
    return { ok: false, blocked: true, reason: guard.reason };
  }

  const wrote = safeStorageWrite(TRANSIT_STORAGE_KEY, payload, storage);
  return { ok: wrote, data: sanitized };
}

export function loadTransitScenarioProgress(scenarioSlug, customStorage) {
  if (!scenarioSlug) return { ok: true, data: null };
  const res = loadTransitProgressEnvelope(customStorage);
  if (!res.ok) return { ok: false, error: res.error, data: null };
  if (!res.data.consentGranted) return { ok: true, data: null };
  return {
    ok: true,
    data: res.data.byScenario[scenarioSlug] || null,
  };
}

/**
 * Deletes saved progress for a single scenario while keeping consent preference intact.
 */
export function resetTransitScenarioProgress(scenarioSlug, customStorage) {
  const storage = resolveStorage(customStorage);
  const envelopeRes = loadTransitProgressEnvelope(storage);
  if (!envelopeRes.data.consentGranted) {
    return { ok: true };
  }
  const nextByScenario = { ...envelopeRes.data.byScenario };
  delete nextByScenario[scenarioSlug];

  const payload = {
    ...envelopeRes.data,
    activeScenarioSlug:
      envelopeRes.data.activeScenarioSlug === scenarioSlug
        ? ''
        : envelopeRes.data.activeScenarioSlug,
    byScenario: nextByScenario,
  };

  const wrote = safeStorageWrite(TRANSIT_STORAGE_KEY, payload, storage);
  return { ok: wrote };
}

/**
 * Completely deletes all saved progress and withdraws storage consent.
 */
export function clearAllTransitProgress(customStorage) {
  return setTransitStorageConsent(false, customStorage);
}
