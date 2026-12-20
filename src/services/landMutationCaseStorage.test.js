import { describe, it, expect } from 'vitest';
import { STORAGE_INVENTORY_ALLOWLIST } from './sensitiveStorageGuardService.js';
import {
  LAND_MUTATION_PLANNER_STORAGE_KEY,
  clearLandPlannerWorkspaceState,
  getLandPlannerStorageConsent,
  loadLandPlannerWorkspaceState,
  saveLandPlannerWorkspaceState,
  setLandPlannerStorageConsent,
} from './landMutationCaseStorage.js';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, val) => store.set(key, String(val)),
    removeItem: (key) => store.delete(key),
  };
}

describe('landMutationCaseStorage (#3808)', () => {
  it('registers chs_land_mutation_planner_v1 in STORAGE_INVENTORY_ALLOWLIST with consentRequired=true', () => {
    const entry = STORAGE_INVENTORY_ALLOWLIST[LAND_MUTATION_PLANNER_STORAGE_KEY];
    expect(entry).toBeDefined();
    expect(entry.storageType).toBe('localStorage');
    expect(entry.consentRequired).toBe(true);
  });

  it('does not persist workspace data without explicit consent', () => {
    const storage = createMemoryStorage();
    expect(getLandPlannerStorageConsent(storage, 'actor-a')).toBe(false);

    const res = saveLandPlannerWorkspaceState(
      { privateNotes: [{ id: 'n1', text: 'Hearing on Tuesday' }] },
      { storage, actorId: 'actor-a' }
    );
    expect(res.saved).toBe(false);
    expect(res.reason).toBe('consent_required');
    expect(loadLandPlannerWorkspaceState({ storage, actorId: 'actor-a' })).toBeNull();
  });

  it('persists actor-scoped private case state once consent is granted and purges on withdrawal', () => {
    const storage = createMemoryStorage();
    setLandPlannerStorageConsent(true, storage, 'actor-a');
    setLandPlannerStorageConsent(true, storage, 'actor-b');

    const saveA = saveLandPlannerWorkspaceState(
      {
        applicationRefs: [{ id: 'a1', refNumber: 'RCCMS-101', officeOrPortal: 'Tehsil Sadar' }],
        milestones: [],
        privateNotes: [{ id: 'n1', text: 'Check certified copy counter' }],
        checklistProgress: { 'sale-1': true },
      },
      { storage, actorId: 'actor-a' }
    );
    expect(saveA.saved).toBe(true);
    expect(loadLandPlannerWorkspaceState({ storage, actorId: 'actor-a' }).applicationRefs).toHaveLength(1);
    expect(loadLandPlannerWorkspaceState({ storage, actorId: 'actor-b' }).applicationRefs).toHaveLength(0);

    clearLandPlannerWorkspaceState({ storage, actorId: 'actor-a' });
    expect(getLandPlannerStorageConsent(storage, 'actor-a')).toBe(false);
    expect(loadLandPlannerWorkspaceState({ storage, actorId: 'actor-a' })).toBeNull();
    expect(getLandPlannerStorageConsent(storage, 'actor-b')).toBe(true);
  });

  it('blocks saving OTPs, passwords, Aadhaar, or PAN even after consent is granted', () => {
    const storage = createMemoryStorage();
    setLandPlannerStorageConsent(true, storage, 'actor-a');

    const badSave = saveLandPlannerWorkspaceState(
      {
        privateNotes: [{ id: 'n-bad', text: 'Portal password=secret99 and OTP 445566' }],
      },
      { storage, actorId: 'actor-a' }
    );
    expect(badSave.saved).toBe(false);
    expect(badSave.reason).toContain('prohibited_sensitive_data');
  });
});
