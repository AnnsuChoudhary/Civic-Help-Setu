import {
  inspectStorageWrite,
  safeStorageWrite,
} from './sensitiveStorageGuardService.js';
import {
  detectProhibitedPersonalInput,
} from './dischargeContinuitySimulatorService.js';

export const DISCHARGE_SIM_STORAGE_KEY = 'civicbridge_discharge_continuity_sim_v1';
export const DISCHARGE_SIM_STORAGE_SCHEMA_VERSION = '1.0.0';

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
    schemaVersion: DISCHARGE_SIM_STORAGE_SCHEMA_VERSION,
    actorId,
    consentGranted: false,
    consentUpdatedAt: null,
    scenarios: {},
  };
}

function readEnvelope(storage, actorId = 'guest') {
  if (!storage || typeof storage.getItem !== 'function') {
    return defaultEnvelope(actorId);
  }
  try {
    const raw = storage.getItem(DISCHARGE_SIM_STORAGE_KEY);
    if (!raw) return defaultEnvelope(actorId);
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return defaultEnvelope(actorId);

    const byActor = parsed.byActor && typeof parsed.byActor === 'object' ? parsed.byActor : {};
    const actorData = byActor[actorId];
    if (!actorData || typeof actorData !== 'object') {
      return defaultEnvelope(actorId);
    }
    return {
      schemaVersion: DISCHARGE_SIM_STORAGE_SCHEMA_VERSION,
      actorId,
      consentGranted: Boolean(actorData.consentGranted),
      consentUpdatedAt: actorData.consentUpdatedAt || null,
      scenarios: actorData.scenarios && typeof actorData.scenarios === 'object' ? actorData.scenarios : {},
    };
  } catch {
    return defaultEnvelope(actorId);
  }
}

function readRootStore(storage) {
  if (!storage || typeof storage.getItem !== 'function') return { byActor: {} };
  try {
    const raw = storage.getItem(DISCHARGE_SIM_STORAGE_KEY);
    if (!raw) return { byActor: {} };
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed.byActor === 'object' ? parsed : { byActor: {} };
  } catch {
    return { byActor: {} };
  }
}

function writeEnvelope(storage, actorId, actorEnvelope) {
  if (!storage) return { ok: false, reason: 'Storage unavailable.' };
  const root = readRootStore(storage);
  const nextPayload = {
    schemaVersion: DISCHARGE_SIM_STORAGE_SCHEMA_VERSION,
    byActor: {
      ...(root.byActor || {}),
      [actorId]: actorEnvelope,
    },
  };

  const guard = inspectStorageWrite(DISCHARGE_SIM_STORAGE_KEY, nextPayload, 'localStorage');
  if (!guard.allowed) {
    return { ok: false, reason: guard.reason };
  }

  const wrote = safeStorageWrite(DISCHARGE_SIM_STORAGE_KEY, nextPayload, storage);
  return { ok: wrote, reason: wrote ? '' : 'Storage write blocked or failed.' };
}

export function getDischargeSimConsent(storage = getBrowserStorage(), actorId = 'guest') {
  return readEnvelope(storage, actorId).consentGranted;
}

export function setDischargeSimConsent(consentGranted, storage = getBrowserStorage(), actorId = 'guest') {
  const s = getBrowserStorage(storage);
  const env = readEnvelope(s, actorId);
  const granted = Boolean(consentGranted);
  const nextEnv = {
    ...env,
    consentGranted: granted,
    consentUpdatedAt: new Date().toISOString(),
    scenarios: granted ? env.scenarios : {},
  };

  if (!granted && s && typeof s.removeItem === 'function') {
    const root = readRootStore(s);
    const remaining = { ...(root.byActor || {}) };
    delete remaining[actorId];
    if (Object.keys(remaining).length === 0) {
      s.removeItem(DISCHARGE_SIM_STORAGE_KEY);
      return { ok: true, consentGranted: false, purged: true };
    }
    const nextPayload = {
      schemaVersion: DISCHARGE_SIM_STORAGE_SCHEMA_VERSION,
      byActor: remaining,
    };
    const guard = inspectStorageWrite(DISCHARGE_SIM_STORAGE_KEY, nextPayload, 'localStorage');
    const wrote = guard.allowed ? safeStorageWrite(DISCHARGE_SIM_STORAGE_KEY, nextPayload, s) : false;
    return { ok: wrote, consentGranted: false, purged: true };
  }

  const res = writeEnvelope(s, actorId, nextEnv);
  return { ok: res.ok, consentGranted: granted, reason: res.reason };
}

export function saveDischargeSimProgress(scenarioSlug, session, { storage = getBrowserStorage(), actorId = 'guest' } = {}) {
  if (!scenarioSlug || !session) return { ok: false, reason: 'Invalid scenario or session.' };
  const s = getBrowserStorage(storage);
  const env = readEnvelope(s, actorId);
  if (!env.consentGranted) {
    return { ok: false, skipped: true, reason: 'Explicit local storage consent not granted.' };
  }

  const inputCheck = detectProhibitedPersonalInput(session.reflectionNote || '');
  if (inputCheck.blocked) {
    return { ok: false, reason: inputCheck.reason };
  }

  const sanitizedSession = {
    schemaVersion: DISCHARGE_SIM_STORAGE_SCHEMA_VERSION,
    scenarioSlug,
    mode: session.mode,
    stageIndex: session.stageIndex,
    auditAnswers: session.auditAnswers || {},
    auditSubmitted: Boolean(session.auditSubmitted),
    auditResult: session.auditResult || null,
    currentBranchNodeId: session.currentBranchNodeId || null,
    branchCompleted: Boolean(session.branchCompleted),
    branchHistory: Array.isArray(session.branchHistory) ? session.branchHistory : [],
    hintsRevealed: session.hintsRevealed || {},
    reflectionNote: typeof session.reflectionNote === 'string' ? session.reflectionNote.slice(0, 500) : '',
    completed: Boolean(session.completed),
    startedAt: session.startedAt || null,
    updatedAt: new Date().toISOString(),
  };

  const nextEnv = {
    ...env,
    scenarios: {
      ...env.scenarios,
      [scenarioSlug]: sanitizedSession,
    },
  };
  return writeEnvelope(s, actorId, nextEnv);
}

export function loadDischargeSimProgress(scenarioSlug, { storage = getBrowserStorage(), actorId = 'guest' } = {}) {
  if (!scenarioSlug) return null;
  const s = getBrowserStorage(storage);
  const env = readEnvelope(s, actorId);
  if (!env.consentGranted) return null;
  return env.scenarios?.[scenarioSlug] || null;
}

export function listSavedDischargeSimProgress(scenarios = [], { storage = getBrowserStorage(), actorId = 'guest' } = {}) {
  const s = getBrowserStorage(storage);
  const env = readEnvelope(s, actorId);
  if (!env.consentGranted) return {};
  const result = {};
  (scenarios || []).forEach((sc) => {
    if (env.scenarios?.[sc.slug]) {
      result[sc.slug] = env.scenarios[sc.slug];
    }
  });
  return result;
}

export function resetDischargeSimProgress(scenarioSlug, { storage = getBrowserStorage(), actorId = 'guest' } = {}) {
  const s = getBrowserStorage(storage);
  const env = readEnvelope(s, actorId);
  if (!env.scenarios?.[scenarioSlug]) return { ok: true };
  const nextScenarios = { ...env.scenarios };
  delete nextScenarios[scenarioSlug];
  return writeEnvelope(s, actorId, { ...env, scenarios: nextScenarios });
}

export function clearAllDischargeSimProgress({ storage = getBrowserStorage(), actorId = 'guest' } = {}) {
  return setDischargeSimConsent(false, storage, actorId);
}
