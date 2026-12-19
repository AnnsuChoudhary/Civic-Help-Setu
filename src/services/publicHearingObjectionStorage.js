/**
 * Consent-gated, actor-scoped local storage for Public Hearing Notice & Citizen Objection Readiness Hub (#3811).
 *
 * - Registered in `STORAGE_INVENTORY_ALLOWLIST` under `chs_public_hearing_objection_v1`.
 * - Persists ONLY after explicit user consent.
 * - Stores private citizen drafts, masked submission proofs, private milestones, checklist ticks,
 *   and private-by-default observations (never credentials or sensitive personal identifiers).
 * - Supports full export, consent revocation purge, and clearing.
 */

import { getCurrentActor } from './accessControl.js';
import { safeStorageWrite } from './sensitiveStorageGuardService.js';
import { SCHEMA_VERSION, validateNoCredentialsOrSensitivePII } from './publicHearingObjectionService.js';

export const PUBLIC_HEARING_OBJECTION_STORAGE_KEY = 'chs_public_hearing_objection_v1';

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
    const raw = storage.getItem(PUBLIC_HEARING_OBJECTION_STORAGE_KEY);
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
  return safeStorageWrite(PUBLIC_HEARING_OBJECTION_STORAGE_KEY, envelope, storage);
}

export function getHubStorageConsent(storage = resolveStorage(), actorId = null) {
  if (!storage) return false;
  const scope = resolveActorScope(actorId);
  const env = readEnvelope(storage);
  return Boolean(env.actors?.[scope]?.consentGranted);
}

export function setHubStorageConsent(granted, storage = resolveStorage(), actorId = null) {
  const scope = resolveActorScope(actorId);
  if (!storage) return { consentGranted: false, persisted: false };
  const env = readEnvelope(storage);
  const actors = { ...(env.actors || {}) };

  if (!granted) {
    delete actors[scope];
    if (Object.keys(actors).length === 0) {
      try {
        storage.removeItem(PUBLIC_HEARING_OBJECTION_STORAGE_KEY);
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
      milestones: [],
      drafts: [],
      proofs: [],
      checklistProgress: {},
      observations: [],
    },
  };
  const ok = writeEnvelope(storage, { version: SCHEMA_VERSION, actors });
  return { consentGranted: ok, persisted: ok };
}

export function saveHubWorkspaceState(workspaceState, { storage = resolveStorage(), actorId = null } = {}) {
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
        milestones: Array.isArray(workspaceState.milestones) ? workspaceState.milestones : [],
        drafts: Array.isArray(workspaceState.drafts) ? workspaceState.drafts : [],
        proofs: Array.isArray(workspaceState.proofs) ? workspaceState.proofs : [],
        checklistProgress:
          workspaceState.checklistProgress && typeof workspaceState.checklistProgress === 'object'
            ? workspaceState.checklistProgress
            : {},
        observations: Array.isArray(workspaceState.observations) ? workspaceState.observations : [],
        updatedAt: new Date().toISOString(),
      },
    },
  };

  const persisted = writeEnvelope(storage, { version: SCHEMA_VERSION, actors: nextActors });
  return { saved: persisted, reason: persisted ? null : 'storage_guard_blocked' };
}

export function loadHubWorkspaceState({ storage = resolveStorage(), actorId = null } = {}) {
  if (!storage) return null;
  const scope = resolveActorScope(actorId);
  const env = readEnvelope(storage);
  if (!env.actors?.[scope]?.consentGranted) return null;
  return env.actors[scope].workspaceState || null;
}

export function clearHubWorkspaceState({ storage = resolveStorage(), actorId = null } = {}) {
  return setHubStorageConsent(false, storage, actorId);
}
