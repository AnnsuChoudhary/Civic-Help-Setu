import { describe, it, expect } from 'vitest';
import {
  BUS_PASS_NAVIGATOR_STORAGE_KEY,
  clearBusPassNavigatorState,
  createDefaultBusPassNavigatorState,
  loadBusPassNavigatorState,
  rollbackStoredBusPassNavigatorState,
  saveBusPassNavigatorState,
} from './busPassNavigatorStorage.js';
import { STORAGE_INVENTORY_ALLOWLIST } from './sensitiveStorageGuardService.js';
import {
  LEGACY_V0_STORAGE_PAYLOAD,
  PII_INTAKE,
  VALID_STUDENT_REJECTION_INTAKE,
} from '../data/__fixtures__/busPassNavigatorFixtures.js';

function makeMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

describe('busPassNavigatorStorage (#4348)', () => {
  it('registers chs_bus_pass_navigator_v1 in STORAGE_INVENTORY_ALLOWLIST with consentRequired=true', () => {
    const entry = STORAGE_INVENTORY_ALLOWLIST[BUS_PASS_NAVIGATOR_STORAGE_KEY];
    expect(entry).toBeDefined();
    expect(entry.consentRequired).toBe(true);
    expect(entry.storageType).toBe('localStorage');
  });

  it('requires explicit storage consent and blocks forbidden PII', () => {
    const storage = makeMemoryStorage();
    const base = createDefaultBusPassNavigatorState();

    const denied = saveBusPassNavigatorState(
      { ...base, consentGranted: false, intake: VALID_STUDENT_REJECTION_INTAKE },
      { storage }
    );
    expect(denied.ok).toBe(false);
    expect(denied.reason).toBe('consent_required');

    const piiBlocked = saveBusPassNavigatorState(
      { ...base, consentGranted: true, intake: PII_INTAKE },
      { storage }
    );
    expect(piiBlocked.ok).toBe(false);
    expect(piiBlocked.reason).toBe('forbidden_pii');

    const saved = saveBusPassNavigatorState(
      { ...base, consentGranted: true, intake: VALID_STUDENT_REJECTION_INTAKE },
      { storage }
    );
    expect(saved.ok).toBe(true);
  });

  it('strictly isolates drafts across guest and signed-in accounts and supports clearing', () => {
    const storage = makeMemoryStorage();
    const base = createDefaultBusPassNavigatorState();

    saveBusPassNavigatorState(
      { ...base, consentGranted: true, intake: { ...VALID_STUDENT_REJECTION_INTAKE, cityOrDepot: 'Depot Alpha' } },
      { storage, actorId: 'user-A' }
    );
    saveBusPassNavigatorState(
      { ...base, consentGranted: true, intake: { ...VALID_STUDENT_REJECTION_INTAKE, cityOrDepot: 'Depot Beta' } },
      { storage, actorId: 'user-B' }
    );

    expect(loadBusPassNavigatorState({ storage, actorId: 'user-A' }).intake.cityOrDepot).toBe('Depot Alpha');
    expect(loadBusPassNavigatorState({ storage, actorId: 'user-B' }).intake.cityOrDepot).toBe('Depot Beta');
    expect(loadBusPassNavigatorState({ storage, actorId: null }).intake.cityOrDepot).toBe('');

    clearBusPassNavigatorState({ storage, actorId: 'user-A' });
    expect(loadBusPassNavigatorState({ storage, actorId: 'user-A' }).consentGranted).toBe(false);
    expect(loadBusPassNavigatorState({ storage, actorId: 'user-B' }).intake.cityOrDepot).toBe('Depot Beta');
  });

  it('migrates legacy v0 storage payloads and supports rollback', () => {
    const storage = makeMemoryStorage();
    storage.setItem(BUS_PASS_NAVIGATOR_STORAGE_KEY, JSON.stringify(LEGACY_V0_STORAGE_PAYLOAD));

    const loaded = loadBusPassNavigatorState({ storage });
    expect(loaded.intake.operatorId).toBe('delhi_dtc');
    expect(loaded.previousVersionSnapshot).toBeTruthy();

    const rolled = rollbackStoredBusPassNavigatorState({ storage });
    expect(rolled.ok).toBe(true);
    expect(rolled.payload.operatorId).toBe('delhi_dtc');
  });
});
