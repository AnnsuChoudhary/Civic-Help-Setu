/**
 * Consent-Gated Local Progress Storage for Civic Supply Chain Resilience Game (#3556).
 *
 * Uses `sensitiveStorageGuardService` allowlist (`chs_supply_chain_resilience_progress`)
 * so zero browser storage writes occur until explicit consent is granted, and any
 * accidental Aadhaar, ABHA, PAN, OTP, password, or bank/UPI patterns are blocked/stripped.
 */

import { inspectStorageWrite, safeStorageWrite } from './sensitiveStorageGuardService.js';
import {
  GAME_MODES,
  STAGE_ORDER,
  detectSensitiveInput,
} from './supplyChainResilienceService.js';

export const SUPPLY_CHAIN_STORAGE_KEY = 'chs_supply_chain_resilience_progress';
export const SUPPLY_CHAIN_STORAGE_SCHEMA_VERSION = 1;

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

function sanitizeNumberRecord(input, maxEntries = 16) {
  const out = {};
  if (!input || typeof input !== 'object') return out;
  Object.entries(input)
    .slice(0, maxEntries)
    .forEach(([key, val]) => {
      const n = Number(val);
      if (typeof key === 'string' && Number.isFinite(n)) {
        out[key.slice(0, 64)] = Math.max(0, Math.min(1000, Math.round(n)));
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
  const stage = STAGE_ORDER.includes(session.stage) ? session.stage : 'inventory';

  return {
    scenarioSlug: String(session.scenarioSlug || '').slice(0, 80),
    mode,
    stage,
    signalAnswers: sanitizeStringRecord(session.signalAnswers, 12),
    allocations: sanitizeNumberRecord(session.allocations, 12),
    selectedEscalationId: String(session.selectedEscalationId || '').slice(0, 80),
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
    schemaVersion: SUPPLY_CHAIN_STORAGE_SCHEMA_VERSION,
    consentGranted: false,
    consentUpdatedAt: null,
    activeScenarioSlug: '',
    byScenario: {},
  };
}

export function loadSupplyChainProgressEnvelope(customStorage) {
  const storage = resolveStorage(customStorage);
  if (!storage || typeof storage.getItem !== 'function') {
    return { ok: true, data: defaultEnvelope() };
  }

  try {
    const raw = storage.getItem(SUPPLY_CHAIN_STORAGE_KEY);
    if (!raw) return { ok: true, data: defaultEnvelope() };
    const parsed = JSON.parse(raw);
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      parsed.schemaVersion !== SUPPLY_CHAIN_STORAGE_SCHEMA_VERSION
    ) {
      return {
        ok: false,
        error:
          'Saved supply-chain simulation progress had an unsupported schema version. Delete saved data to start fresh.',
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
        schemaVersion: SUPPLY_CHAIN_STORAGE_SCHEMA_VERSION,
        consentGranted: true,
        consentUpdatedAt: typeof parsed.consentUpdatedAt === 'string' ? parsed.consentUpdatedAt : null,
        activeScenarioSlug: String(parsed.activeScenarioSlug || '').slice(0, 80),
        byScenario,
      },
    };
  } catch {
    return {
      ok: false,
      error:
        'Saved supply-chain simulation progress could not be parsed. Delete saved data to start fresh.',
      data: defaultEnvelope(),
    };
  }
}

export function getSupplyChainStorageConsent(customStorage) {
  return loadSupplyChainProgressEnvelope(customStorage).data.consentGranted;
}

export function setSupplyChainStorageConsent(consentGranted, customStorage) {
  const storage = resolveStorage(customStorage);
  if (!consentGranted) {
    if (storage && typeof storage.removeItem === 'function') {
      storage.removeItem(SUPPLY_CHAIN_STORAGE_KEY);
    }
    return { ok: true, consentGranted: false };
  }

  const current = loadSupplyChainProgressEnvelope(storage).data;
  const nextEnvelope = {
    ...current,
    schemaVersion: SUPPLY_CHAIN_STORAGE_SCHEMA_VERSION,
    consentGranted: true,
    consentUpdatedAt: new Date().toISOString(),
  };

  if (!storage) {
    return { ok: true, consentGranted: true, persisted: false };
  }

  const written = safeStorageWrite(SUPPLY_CHAIN_STORAGE_KEY, nextEnvelope, storage);
  return { ok: written, consentGranted: true, persisted: written };
}

export function loadSupplyChainScenarioProgress(scenarioSlug, customStorage) {
  if (!scenarioSlug) return { ok: true, data: null };
  const envelopeResult = loadSupplyChainProgressEnvelope(customStorage);
  if (!envelopeResult.ok) {
    return { ok: false, error: envelopeResult.error, data: null };
  }
  if (!envelopeResult.data.consentGranted) {
    return { ok: true, data: null };
  }
  return {
    ok: true,
    data: envelopeResult.data.byScenario[scenarioSlug] || null,
  };
}

export function saveSupplyChainScenarioProgress(scenarioSlug, session, customStorage) {
  const storage = resolveStorage(customStorage);
  if (!scenarioSlug || !storage) {
    return { ok: false, skipped: true, reason: 'missing_storage_or_slug' };
  }

  const envelopeResult = loadSupplyChainProgressEnvelope(storage);
  if (!envelopeResult.data.consentGranted) {
    return { ok: false, skipped: true, reason: 'consent_not_granted' };
  }

  if (typeof session?.reflectionNote === 'string' && detectSensitiveInput(session.reflectionNote).hasSensitive) {
    return { ok: false, blocked: true, reason: 'sensitive_input_detected' };
  }

  const sanitized = sanitizeScenarioSession({
    ...session,
    scenarioSlug,
    updatedAt: new Date().toISOString(),
  });

  const nextEnvelope = {
    ...envelopeResult.data,
    schemaVersion: SUPPLY_CHAIN_STORAGE_SCHEMA_VERSION,
    consentGranted: true,
    activeScenarioSlug: scenarioSlug,
    byScenario: {
      ...envelopeResult.data.byScenario,
      [scenarioSlug]: sanitized,
    },
  };

  const guardCheck = inspectStorageWrite(SUPPLY_CHAIN_STORAGE_KEY, nextEnvelope, 'localStorage');
  if (!guardCheck.allowed) {
    return { ok: false, blocked: true, reason: guardCheck.reason };
  }

  const written = safeStorageWrite(SUPPLY_CHAIN_STORAGE_KEY, nextEnvelope, storage);
  return { ok: written, data: sanitized };
}

export function resetSupplyChainScenarioProgress(scenarioSlug, customStorage) {
  const storage = resolveStorage(customStorage);
  if (!storage || !scenarioSlug) return { ok: false };

  const envelopeResult = loadSupplyChainProgressEnvelope(storage);
  if (!envelopeResult.data.consentGranted) return { ok: true };

  const nextByScenario = { ...envelopeResult.data.byScenario };
  delete nextByScenario[scenarioSlug];

  const nextEnvelope = {
    ...envelopeResult.data,
    activeScenarioSlug:
      envelopeResult.data.activeScenarioSlug === scenarioSlug
        ? ''
        : envelopeResult.data.activeScenarioSlug,
    byScenario: nextByScenario,
  };

  const written = safeStorageWrite(SUPPLY_CHAIN_STORAGE_KEY, nextEnvelope, storage);
  return { ok: written };
}

export function clearAllSupplyChainProgress(customStorage) {
  const storage = resolveStorage(customStorage);
  if (storage && typeof storage.removeItem === 'function') {
    storage.removeItem(SUPPLY_CHAIN_STORAGE_KEY);
  }
  return { ok: true };
}
