/**
 * Consent-gated browser storage adapter for the Civic Emergency Communication Relay Game (#3566).
 *
 * Uses `sensitiveStorageGuardService` allowlist (`chs_emergency_relay_game_progress`)
 * so zero browser storage writes occur without explicit player consent, and any
 * accidental identity numbers, OTPs, credentials, or financial patterns are stripped.
 */

import { safeStorageWrite } from './sensitiveStorageGuardService.js';
import {
  REQUIRED_RELAY_CHANNELS,
  STAGE_ORDER,
  detectSensitiveInput,
} from './emergencyRelayGameService.js';

export const EMERGENCY_RELAY_STORAGE_KEY = 'chs_emergency_relay_game_progress';
export const EMERGENCY_RELAY_STORAGE_SCHEMA_VERSION = 1;

function resolveStorage(customStorage) {
  if (customStorage !== undefined) return customStorage;
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

function sanitizeRecord(input, maxEntries = 16) {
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

export function sanitizeRelayProgress(payload = {}) {
  const rawNote = typeof payload.reflectionNote === 'string' ? payload.reflectionNote.slice(0, 320) : '';
  const safeNote = detectSensitiveInput(rawNote).hasSensitive ? '' : rawNote;

  const rawPlan = payload.channelPlan && typeof payload.channelPlan === 'object' ? payload.channelPlan : {};
  const selectedChannels = Array.isArray(rawPlan.selectedChannels)
    ? rawPlan.selectedChannels.filter((c) => REQUIRED_RELAY_CHANNELS.includes(c))
    : [];

  const safeSafetyChecks = {};
  if (payload.safetyChecks && typeof payload.safetyChecks === 'object') {
    Object.entries(payload.safetyChecks).forEach(([k, v]) => {
      if (typeof k === 'string') {
        safeSafetyChecks[k.slice(0, 64)] = Boolean(v);
      }
    });
  }

  const stage = STAGE_ORDER.includes(payload.stage) ? payload.stage : 'triage';

  return {
    schemaVersion: EMERGENCY_RELAY_STORAGE_SCHEMA_VERSION,
    consentGranted: Boolean(payload.consentGranted),
    scenarioSlug: String(payload.scenarioSlug || '').slice(0, 80),
    stage,
    triageAnswers: sanitizeRecord(payload.triageAnswers, 12),
    channelPlan: {
      selectedChannels,
      languageChoices: sanitizeRecord(rawPlan.languageChoices, 8),
      accessibilityChoices: sanitizeRecord(rawPlan.accessibilityChoices, 8),
      timingId: String(rawPlan.timingId || '').slice(0, 64),
    },
    branchChoiceId: String(payload.branchChoiceId || '').slice(0, 80),
    safetyChecks: safeSafetyChecks,
    reflectionNote: safeNote,
    hintsViewed: Math.max(0, Math.trunc(Number(payload.hintsViewed || 0))),
    updatedAt:
      typeof payload.updatedAt === 'string'
        ? payload.updatedAt.slice(0, 40)
        : new Date().toISOString(),
  };
}

/**
 * Loads saved simulation progress only when consentGranted === true.
 */
export function loadRelayProgress(customStorage) {
  const storage = resolveStorage(customStorage);
  if (!storage) return { ok: true, data: null };

  try {
    const raw = storage.getItem(EMERGENCY_RELAY_STORAGE_KEY);
    if (!raw) return { ok: true, data: null };
    const parsed = JSON.parse(raw);
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      parsed.schemaVersion !== EMERGENCY_RELAY_STORAGE_SCHEMA_VERSION
    ) {
      return {
        ok: false,
        error:
          'Saved emergency relay progress could not be read. Reset saved data to start fresh.',
      };
    }
    if (!parsed.consentGranted) {
      return { ok: true, data: null };
    }
    return { ok: true, data: sanitizeRelayProgress(parsed) };
  } catch {
    return {
      ok: false,
      error: 'Saved emergency relay progress was corrupted. Reset saved data to continue.',
    };
  }
}

/**
 * Saves progress ONLY when explicit consent is granted.
 */
export function saveRelayProgress(payload, customStorage) {
  const storage = resolveStorage(customStorage);
  if (!storage || !payload?.consentGranted) return false;
  const sanitized = sanitizeRelayProgress(payload);
  return safeStorageWrite(EMERGENCY_RELAY_STORAGE_KEY, sanitized, storage);
}

/**
 * Deletes saved progress and withdraws consent state from browser storage.
 */
export function clearRelayProgress(customStorage) {
  const storage = resolveStorage(customStorage);
  if (!storage) return false;
  try {
    storage.removeItem(EMERGENCY_RELAY_STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}
