/**
 * Consent-gated, actor-scoped progress persistence for the
 * Public Digital Kiosk Usability Challenge (#3576).
 *
 * - Stores progress under `civicbridge_kiosk_usability_v1` (allowlisted in
 *   sensitiveStorageGuardService.js) ONLY after explicit user opt-in consent.
 * - Scopes snapshots by actor ID (`getCurrentActor()?.id || 'guest'`).
 * - Provides explicit scenario reset and full delete / withdraw-consent controls.
 * - Never stores real Aadhaar, PAN, passwords, OTPs, financial details, or personal documents.
 */

import { getCurrentActor } from './accessControl';
import { safeStorageWrite } from './sensitiveStorageGuardService';
import { migrateProgressPayload, SCHEMA_VERSION } from './kioskUsabilityService';

export const KIOSK_USABILITY_STORAGE_KEY = 'civicbridge_kiosk_usability_v1';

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
    const raw = storage.getItem(KIOSK_USABILITY_STORAGE_KEY);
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
  return safeStorageWrite(KIOSK_USABILITY_STORAGE_KEY, envelope, storage);
}

export function getKioskStorageConsent(storage = resolveStorage(), actorId = null) {
  if (!storage) return false;
  const scope = resolveActorScope(actorId);
  const env = readEnvelope(storage);
  return Boolean(env.actors?.[scope]?.consentGranted);
}

export function setKioskStorageConsent(granted, storage = resolveStorage(), actorId = null) {
  const scope = resolveActorScope(actorId);
  if (!storage) return { consentGranted: false, persisted: false };

  const env = readEnvelope(storage);
  const actors = { ...(env.actors || {}) };

  if (!granted) {
    delete actors[scope];
    if (Object.keys(actors).length === 0) {
      try {
        storage.removeItem(KIOSK_USABILITY_STORAGE_KEY);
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
    consentUpdatedAt: new Date().toISOString().slice(0, 10),
    scenarios: actors[scope]?.scenarios || {},
  };
  const ok = writeEnvelope(storage, { version: SCHEMA_VERSION, actors });
  return { consentGranted: ok, persisted: ok };
}

export function loadKioskProgress(scenario, { storage = resolveStorage(), actorId = null } = {}) {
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
  if (!migrated) {
    return {
      status: 'corrupted',
      session: null,
      consentGranted: true,
      reason: 'Saved kiosk snapshot could not be validated and was skipped.',
    };
  }

  return { status: 'ready', session: migrated, consentGranted: true, reason: null };
}

export function saveKioskProgress(session, { storage = resolveStorage(), actorId = null } = {}) {
  if (!storage || !session?.scenarioSlug) {
    return { saved: false, reason: 'unavailable' };
  }
  const scope = resolveActorScope(actorId);
  const env = readEnvelope(storage);
  const actorBucket = env.actors?.[scope];
  if (!actorBucket?.consentGranted) {
    return { saved: false, reason: 'no_consent' };
  }

  const nextActors = {
    ...(env.actors || {}),
    [scope]: {
      ...actorBucket,
      scenarios: {
        ...(actorBucket.scenarios || {}),
        [session.scenarioSlug]: session,
      },
    },
  };

  const ok = writeEnvelope(storage, { version: SCHEMA_VERSION, actors: nextActors });
  return { saved: ok, reason: ok ? null : 'blocked_or_quota' };
}

export function resetScenarioProgress(scenarioSlug, { storage = resolveStorage(), actorId = null } = {}) {
  if (!storage || !scenarioSlug) return false;
  const scope = resolveActorScope(actorId);
  const env = readEnvelope(storage);
  const actorBucket = env.actors?.[scope];
  if (!actorBucket) return true;

  const nextScenarios = { ...(actorBucket.scenarios || {}) };
  delete nextScenarios[scenarioSlug];

  return writeEnvelope(storage, {
    version: SCHEMA_VERSION,
    actors: {
      ...(env.actors || {}),
      [scope]: {
        ...actorBucket,
        scenarios: nextScenarios,
      },
    },
  });
}

export function deleteAllKioskData({ storage = resolveStorage(), actorId = null } = {}) {
  return setKioskStorageConsent(false, storage, actorId);
}

export function listSavedScenarioSlugs({ storage = resolveStorage(), actorId = null } = {}) {
  if (!storage) return [];
  const scope = resolveActorScope(actorId);
  const env = readEnvelope(storage);
  const actorBucket = env.actors?.[scope];
  if (!actorBucket?.consentGranted || !actorBucket.scenarios) return [];
  return Object.keys(actorBucket.scenarios);
}
