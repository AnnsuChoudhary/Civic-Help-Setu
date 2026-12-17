import { safeStorageWrite } from './sensitiveStorageGuardService.js';
import { migrateProgressPayload } from './pollutionEvidenceQuestService.js';

export const POLLUTION_QUEST_STORAGE_KEY = 'civicbridge_pollution_evidence_quest_v1';
const STORAGE_SCHEMA_VERSION = '1.0.0';

function resolveStorage() {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

function resolveActorScope(actorId) {
  if (typeof actorId === 'string' && actorId.trim()) {
    return actorId.trim();
  }
  return 'guest';
}

function readEnvelope(storage) {
  if (!storage) return { version: STORAGE_SCHEMA_VERSION, actors: {} };
  try {
    const raw = storage.getItem(POLLUTION_QUEST_STORAGE_KEY);
    if (!raw) return { version: STORAGE_SCHEMA_VERSION, actors: {} };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || typeof parsed.actors !== 'object') {
      return { version: STORAGE_SCHEMA_VERSION, actors: {} };
    }
    return parsed;
  } catch {
    return { version: STORAGE_SCHEMA_VERSION, actors: {} };
  }
}

function writeEnvelope(storage, envelope) {
  if (!storage) return false;
  return safeStorageWrite(POLLUTION_QUEST_STORAGE_KEY, envelope, storage);
}

export function getPollutionQuestConsent(storage = resolveStorage(), actorId = null) {
  if (!storage) return false;
  const scope = resolveActorScope(actorId);
  const env = readEnvelope(storage);
  return Boolean(env.actors?.[scope]?.consentGranted);
}

export function setPollutionQuestConsent(granted, storage = resolveStorage(), actorId = null) {
  const scope = resolveActorScope(actorId);
  if (!storage) return { consentGranted: false, persisted: false };
  const env = readEnvelope(storage);
  const actors = { ...(env.actors || {}) };

  if (!granted) {
    delete actors[scope];
    if (Object.keys(actors).length === 0) {
      try {
        storage.removeItem(POLLUTION_QUEST_STORAGE_KEY);
        return { consentGranted: false, persisted: true };
      } catch {
        return { consentGranted: false, persisted: false };
      }
    }
    const ok = writeEnvelope(storage, { version: STORAGE_SCHEMA_VERSION, actors });
    return { consentGranted: false, persisted: ok };
  }

  actors[scope] = {
    ...(actors[scope] || {}),
    consentGranted: true,
    consentUpdatedAt: new Date().toISOString().slice(0, 10),
    scenarios: actors[scope]?.scenarios || {},
  };
  const ok = writeEnvelope(storage, { version: STORAGE_SCHEMA_VERSION, actors });
  return { consentGranted: ok, persisted: ok };
}

export function loadPollutionQuestProgress(scenario, { storage = resolveStorage(), actorId = null } = {}) {
  if (!storage || !scenario) {
    return { status: 'empty', session: null, consentGranted: false, reason: null };
  }
  const scope = resolveActorScope(actorId);
  const env = readEnvelope(storage);
  const actorBucket = env.actors?.[scope];
  if (!actorBucket?.consentGranted) {
    return { status: 'no_consent', session: null, consentGranted: false, reason: null };
  }
  const rawSnapshot = actorBucket.scenarios?.[scenario.slug];
  if (!rawSnapshot) {
    return { status: 'empty', session: null, consentGranted: true, reason: null };
  }
  const migrated = migrateProgressPayload(rawSnapshot, scenario);
  return {
    ...migrated,
    consentGranted: true,
  };
}

export function savePollutionQuestProgress(scenario, session, { storage = resolveStorage(), actorId = null } = {}) {
  if (!storage || !scenario || !session) return { saved: false, reason: 'unavailable' };
  const scope = resolveActorScope(actorId);
  const env = readEnvelope(storage);
  const actorBucket = env.actors?.[scope];
  if (!actorBucket?.consentGranted) {
    return { saved: false, reason: 'no_consent' };
  }

  const actors = {
    ...(env.actors || {}),
    [scope]: {
      ...actorBucket,
      scenarios: {
        ...(actorBucket.scenarios || {}),
        [scenario.slug]: session,
      },
    },
  };
  const ok = writeEnvelope(storage, { version: STORAGE_SCHEMA_VERSION, actors });
  return { saved: ok, reason: ok ? null : 'blocked_or_quota' };
}

export function resetPollutionQuestProgress(scenarioSlug, { storage = resolveStorage(), actorId = null } = {}) {
  if (!storage || !scenarioSlug) return false;
  const scope = resolveActorScope(actorId);
  const env = readEnvelope(storage);
  const actorBucket = env.actors?.[scope];
  if (!actorBucket?.scenarios) return true;

  const nextScenarios = { ...actorBucket.scenarios };
  delete nextScenarios[scenarioSlug];

  const actors = {
    ...(env.actors || {}),
    [scope]: {
      ...actorBucket,
      scenarios: nextScenarios,
    },
  };
  return writeEnvelope(storage, { version: STORAGE_SCHEMA_VERSION, actors });
}

export function clearAllPollutionQuestProgress({ storage = resolveStorage(), actorId = null } = {}) {
  if (!storage) return false;
  const scope = resolveActorScope(actorId);
  const env = readEnvelope(storage);
  const actors = { ...(env.actors || {}) };
  delete actors[scope];
  if (Object.keys(actors).length === 0) {
    try {
      storage.removeItem(POLLUTION_QUEST_STORAGE_KEY);
      return true;
    } catch {
      return false;
    }
  }
  return writeEnvelope(storage, { version: STORAGE_SCHEMA_VERSION, actors });
}

export function listSavedPollutionQuestProgress(scenarios = [], { storage = resolveStorage(), actorId = null } = {}) {
  if (!storage) return {};
  const scope = resolveActorScope(actorId);
  const env = readEnvelope(storage);
  const actorBucket = env.actors?.[scope];
  if (!actorBucket?.consentGranted) return {};

  const out = {};
  for (const sc of scenarios) {
    const snap = actorBucket.scenarios?.[sc.slug];
    if (snap) {
      out[sc.slug] = {
        completed: Boolean(snap.completed),
        currentStageId: snap.currentStageId || null,
        updatedAt: snap.updatedAt || null,
        mode: snap.mode || 'practice',
        score: snap.score || 0,
      };
    }
  }
  return out;
}
