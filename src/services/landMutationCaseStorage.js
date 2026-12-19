/**
 * Consent-gated, actor-scoped local storage for Land Mutation Delay & Revenue Record Correction Case Planner (#3808).
 *
 * - Registered in `STORAGE_INVENTORY_ALLOWLIST` under `chs_land_mutation_planner_v1`.
 * - Persists ONLY after explicit opt-in user consent.
 * - Stores private local case notes, application references, notices, responses, appeal milestones,
 *   and checklist progress. Never stores OTPs, passwords, Aadhaar, PAN, or personal contact info.
 * - Supports full purge on consent withdrawal and workspace clearing.
 */

import { getCurrentActor } from './accessControl.js';
import { safeStorageWrite } from './sensitiveStorageGuardService.js';
import { SCHEMA_VERSION, validateNoCredentialsOrSensitivePII } from './landMutationCaseService.js';

export const LAND_MUTATION_PLANNER_STORAGE_KEY = 'chs_land_mutation_planner_v1';

function resolveStorage(customStorage) {
  if (customStorage !== undefined) return customStorage;
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

function resolveActorScope(actorId) {
  if (actorId) return String(actorId);
  return getCurrentActor()?.id || 'guest';
}

function readEnvelope(storage) {
  if (!storage) return { version: SCHEMA_VERSION, actors: {} };
  try {
    const raw = storage.getItem(LAND_MUTATION_PLANNER_STORAGE_KEY);
    if (!raw) return { version: SCHEMA_VERSION, actors: {} };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || typeof parsed.actors !== 'object') {
      return { version: SCHEMA_VERSION, actors: {} };
    }
    return parsed;
  } catch {
    return { version: SCHEMA_VERSION, actors: {} };
  }
}

function writeEnvelope(storage, envelope) {
  if (!storage) return false;
  return safeStorageWrite(LAND_MUTATION_PLANNER_STORAGE_KEY, envelope, storage);
}

export function getLandPlannerStorageConsent(storage = resolveStorage(), actorId = null) {
  if (!storage) return false;
  const scope = resolveActorScope(actorId);
  const env = readEnvelope(storage);
  return Boolean(env.actors?.[scope]?.consentGranted);
}

export function setLandPlannerStorageConsent(granted, storage = resolveStorage(), actorId = null) {
  const scope = resolveActorScope(actorId);
  if (!storage) return { consentGranted: false, persisted: false };
  const env = readEnvelope(storage);
  const actors = { ...(env.actors || {}) };

  if (!granted) {
    delete actors[scope];
    if (Object.keys(actors).length === 0) {
      try {
        storage.removeItem(LAND_MUTATION_PLANNER_STORAGE_KEY);
        return { consentGranted: false, persisted: true };
      } catch {
        return { consentGranted: false, persisted: false };
      }
    }
    const ok = writeEnvelope(storage, { version: SCHEMA_VERSION, actors });
    return { consentGranted: false, persisted: ok };
  }

  actors[scope] = {
    ...(actors[scope] || {}),
    consentGranted: true,
    consentUpdatedAt: new Date().toISOString(),
    workspaceState: actors[scope]?.workspaceState || {
      schemaVersion: SCHEMA_VERSION,
      applicationRefs: [],
      milestones: [],
      privateNotes: [],
      checklistProgress: {},
    },
  };
  const ok = writeEnvelope(storage, { version: SCHEMA_VERSION, actors });
  return { consentGranted: ok, persisted: ok };
}

export function saveLandPlannerWorkspaceState(
  workspaceState,
  { storage = resolveStorage(), actorId = null } = {}
) {
  if (!storage || !workspaceState || typeof workspaceState !== 'object') {
    return { saved: false, reason: 'invalid_input' };
  }

  const piiCheck = validateNoCredentialsOrSensitivePII(workspaceState);
  if (!piiCheck.safe) {
    return {
      saved: false,
      reason: `prohibited_sensitive_data:${piiCheck.violations.join(',')}`,
    };
  }

  const scope = resolveActorScope(actorId);
  const env = readEnvelope(storage);
  if (!env.actors?.[scope]?.consentGranted) {
    return { saved: false, reason: 'consent_required' };
  }

  const nextActors = {
    ...env.actors,
    [scope]: {
      ...env.actors[scope],
      workspaceState: {
        schemaVersion: SCHEMA_VERSION,
        applicationRefs: Array.isArray(workspaceState.applicationRefs)
          ? workspaceState.applicationRefs
          : [],
        milestones: Array.isArray(workspaceState.milestones)
          ? workspaceState.milestones
          : [],
        privateNotes: Array.isArray(workspaceState.privateNotes)
          ? workspaceState.privateNotes
          : [],
        checklistProgress:
          workspaceState.checklistProgress && typeof workspaceState.checklistProgress === 'object'
            ? workspaceState.checklistProgress
            : {},
        updatedAt: new Date().toISOString(),
      },
    },
  };

  const persisted = writeEnvelope(storage, { version: SCHEMA_VERSION, actors: nextActors });
  return { saved: persisted, reason: persisted ? null : 'storage_guard_blocked' };
}

export function loadLandPlannerWorkspaceState({ storage = resolveStorage(), actorId = null } = {}) {
  if (!storage) return null;
  const scope = resolveActorScope(actorId);
  const env = readEnvelope(storage);
  if (!env.actors?.[scope]?.consentGranted) return null;
  return env.actors[scope].workspaceState || null;
}

export function clearLandPlannerWorkspaceState({ storage = resolveStorage(), actorId = null } = {}) {
  return setLandPlannerStorageConsent(false, storage, actorId);
}
