import {
  inspectStorageWrite,
  safeStorageWrite,
} from './sensitiveStorageGuardService.js';
import {
  SCHEMA_VERSION,
  detectProhibitedPersonalInput,
  migrateProgressPayload,
} from './schemeChangeImpactService.js';

export const SCHEME_CHANGE_IMPACT_STORAGE_KEY = 'civicbridge_scheme_change_impact_v1';
export const SCHEME_CHANGE_IMPACT_STORAGE_SCHEMA_VERSION = '1.0.0';

function getBrowserStorage(explicitStorage) {
  if (explicitStorage !== undefined) return explicitStorage;
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

function defaultEnvelope(actorId = 'guest') {
  return {
    schemaVersion: SCHEME_CHANGE_IMPACT_STORAGE_SCHEMA_VERSION,
    actorId,
    consentGranted: false,
    consentUpdatedAt: null,
    scenarios: {},
  };
}

function readRootStore(storage) {
  if (!storage || typeof storage.getItem !== 'function') return { byActor: {} };
  try {
    const raw = storage.getItem(SCHEME_CHANGE_IMPACT_STORAGE_KEY);
    if (!raw) return { byActor: {} };
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed.byActor === 'object' ? parsed : { byActor: {} };
  } catch {
    return { byActor: {} };
  }
}

function readEnvelope(storage, actorId = 'guest') {
  if (!storage || typeof storage.getItem !== 'function') {
    return defaultEnvelope(actorId);
  }
  const root = readRootStore(storage);
  const actorData = root.byActor?.[actorId];
  if (!actorData || typeof actorData !== 'object') {
    return defaultEnvelope(actorId);
  }
  return {
    schemaVersion: SCHEME_CHANGE_IMPACT_STORAGE_VERSION_FALLBACK(actorData.schemaVersion),
    actorId,
    consentGranted: Boolean(actorData.consentGranted),
    consentUpdatedAt: actorData.consentUpdatedAt || null,
    scenarios: actorData.scenarios && typeof actorData.scenarios === 'object' ? actorData.scenarios : {},
  };
}

function SCHEME_CHANGE_IMPACT_STORAGE_VERSION_FALLBACK(v) {
  return v || SCHEME_CHANGE_IMPACT_STORAGE_SCHEMA_VERSION;
}

function writeEnvelope(storage, actorId, actorEnvelope) {
  if (!storage) return { ok: false, reason: 'Storage unavailable.' };
  const root = readRootStore(storage);
  const nextPayload = {
    schemaVersion: SCHEME_CHANGE_IMPACT_STORAGE_SCHEMA_VERSION,
    byActor: {
      ...(root.byActor || {}),
      [actorId]: actorEnvelope,
    },
  };

  const guard = inspectStorageWrite(SCHEME_CHANGE_IMPACT_STORAGE_KEY, nextPayload, 'localStorage');
  if (!guard.allowed) {
    return { ok: false, reason: guard.reason };
  }

  const wrote = safeStorageWrite(SCHEME_CHANGE_IMPACT_STORAGE_KEY, nextPayload, storage);
  return { ok: wrote, reason: wrote ? '' : 'Storage write blocked or failed.' };
}

export function getSchemeSimConsent(storage = getBrowserStorage(), actorId = 'guest') {
  return readEnvelope(storage, actorId).consentGranted;
}

export function setSchemeSimConsent(consentGranted, storage = getBrowserStorage(), actorId = 'guest') {
  const s = getBrowserStorage(storage);
  const env = readEnvelope(s, actorId);
  const granted = Boolean(consentGranted);

  if (!granted && s && typeof s.removeItem === 'function') {
    const root = readRootStore(s);
    const remaining = { ...(root.byActor || {}) };
    delete remaining[actorId];
    if (Object.keys(remaining).length === 0) {
      s.removeItem(SCHEME_CHANGE_IMPACT_STORAGE_KEY);
      return { ok: true, consentGranted: false, purged: true };
    }
    const nextPayload = {
      schemaVersion: SCHEME_CHANGE_IMPACT_STORAGE_SCHEMA_VERSION,
      byActor: remaining,
    };
    const guard = inspectStorageWrite(SCHEME_CHANGE_IMPACT_STORAGE_KEY, nextPayload, 'localStorage');
    const wrote = guard.allowed ? safeStorageWrite(SCHEME_CHANGE_IMPACT_STORAGE_KEY, nextPayload, s) : false;
    return { ok: wrote, consentGranted: false, purged: true };
  }

  const nextEnv = {
    ...env,
    consentGranted: true,
    consentUpdatedAt: new Date().toISOString(),
  };
  const res = writeEnvelope(s, actorId, nextEnv);
  return { ok: res.ok, consentGranted: res.ok ? true : env.consentGranted, reason: res.reason };
}

export function saveSchemeSimProgress(scenarioId, sessionState, options = {}) {
  const storage = getBrowserStorage(options.storage);
  const actorId = options.actorId || 'guest';
  if (!scenarioId || !sessionState) return { ok: false, reason: 'Missing scenario or session state.' };

  const env = readEnvelope(storage, actorId);
  if (!env.consentGranted) {
    return { ok: false, reason: 'Storage consent not granted.' };
  }

  const noteSafety = detectProhibitedPersonalInput(sessionState.reflectionNote || '');
  if (!noteSafety.ok) {
    return { ok: false, reason: noteSafety.message };
  }

  const nextEnv = {
    ...env,
    scenarios: {
      ...(env.scenarios || {}),
      [scenarioId]: {
        ...sessionState,
        schemaVersion: SCHEMA_VERSION,
        savedAt: new Date().toISOString(),
      },
    },
  };
  return writeEnvelope(storage, actorId, nextEnv);
}

export function loadSchemeSimProgress(scenario, options = {}) {
  if (!scenario) return null;
  const storage = getBrowserStorage(options.storage);
  const actorId = options.actorId || 'guest';
  const env = readEnvelope(storage, actorId);
  if (!env.consentGranted) return null;
  const raw = env.scenarios?.[scenario.id] || env.scenarios?.[scenario.slug] || null;
  if (!raw) return null;
  return migrateProgressPayload(raw, scenario);
}

export function listSavedSchemeSimProgress(scenarios = [], options = {}) {
  const storage = getBrowserStorage(options.storage);
  const actorId = options.actorId || 'guest';
  const env = readEnvelope(storage, actorId);
  if (!env.consentGranted) return {};
  const map = {};
  (scenarios || []).forEach((sc) => {
    const raw = env.scenarios?.[sc.id];
    if (raw) {
      map[sc.id] = {
        currentStageId: raw.currentStageId,
        completed: Boolean(raw.completed),
        score: Number(raw.score || 0),
        updatedAt: raw.updatedAt || raw.savedAt || null,
      };
    }
  });
  return map;
}

export function resetSchemeSimProgress(scenarioId, options = {}) {
  const storage = getBrowserStorage(options.storage);
  const actorId = options.actorId || 'guest';
  const env = readEnvelope(storage, actorId);
  if (!env.consentGranted) return { ok: true };
  const nextScenarios = { ...(env.scenarios || {}) };
  delete nextScenarios[scenarioId];
  return writeEnvelope(storage, actorId, {
    ...env,
    scenarios: nextScenarios,
  });
}

export function clearAllSchemeSimProgress(options = {}) {
  const storage = getBrowserStorage(options.storage);
  const actorId = options.actorId || 'guest';
  if (options.withdrawConsent) {
    return setSchemeSimConsent(false, storage, actorId);
  }
  const env = readEnvelope(storage, actorId);
  if (!env.consentGranted) return { ok: true };
  return writeEnvelope(storage, actorId, {
    ...env,
    scenarios: {},
  });
}
