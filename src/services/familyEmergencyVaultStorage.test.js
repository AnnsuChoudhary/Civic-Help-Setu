import { describe, it, expect, beforeEach } from 'vitest';
import {
  ACCESS_LOG_ACTIONS,
  CONSENT_STATUS,
  DOCUMENT_HINT_CATEGORIES,
  POLICY_TYPES,
  SHARE_GRANT_STATUS,
  SHARE_SCOPES,
} from '../data/familyEmergencyVaultData.js';
import {
  STORAGE_INVENTORY_ALLOWLIST,
  purgeCitizenStorageOnConsentWithdrawal,
} from './sensitiveStorageGuardService.js';
import {
  addDocumentLocationHint,
  addFamilyContactHint,
  addPolicyReferenceHint,
  createDefaultEmergencyProfile,
  routeFamilyEmergencyVault,
} from './familyEmergencyVaultService.js';
import {
  FAMILY_EMERGENCY_VAULT_STORAGE_KEY,
  accessStoredFamilyShareBrief,
  cacheOfflineGuidanceContext,
  clearInMemoryVaultSessions,
  deleteAndPurgeFamilyEmergencyVault,
  getFamilyVaultConsent,
  getFamilyVaultStateSummary,
  getUnlockedSessionProfile,
  issueStoredFamilyShareGrant,
  lockFamilyEmergencyVault,
  revokeStoredFamilyShareGrant,
  rotateFamilyVaultPassphrase,
  saveEncryptedFamilyVaultProfile,
  setFamilyVaultConsent,
  unlockFamilyEmergencyVault,
} from './familyEmergencyVaultStorage.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    keys: () => [...map.keys()],
  };
}

const FAST_CRYPTO_OPTS = { iterations: 100000 };
const PASS = 'VaultPass#2026';

describe('familyEmergencyVaultStorage integration tests (#3961)', () => {
  let storage;

  beforeEach(() => {
    storage = createMemoryStorage();
    clearInMemoryVaultSessions();
  });

  it('registers chs_family_emergency_vault_v1 in STORAGE_INVENTORY_ALLOWLIST with consentRequired=true', () => {
    const entry = STORAGE_INVENTORY_ALLOWLIST[FAMILY_EMERGENCY_VAULT_STORAGE_KEY];
    expect(entry).toBeTruthy();
    expect(entry.consentRequired).toBe(true);
    expect(entry.storageType).toBe('localStorage');
  });

  it('blocks storage writes without consent and encrypts at rest once opt-in consent is granted', async () => {
    const denied = await saveEncryptedFamilyVaultProfile({
      profile: createDefaultEmergencyProfile({ travellerLabel: 'UAE Trip' }),
      passphrase: PASS,
      storage,
      actorId: 'citizen-1',
      cryptoOptions: FAST_CRYPTO_OPTS,
    });
    expect(denied.saved).toBe(false);
    expect(denied.reason).toBe('CONSENT_REQUIRED');
    expect(storage.getItem(FAMILY_EMERGENCY_VAULT_STORAGE_KEY)).toBeNull();

    setFamilyVaultConsent({
      granted: true,
      shareOptIn: true,
      retentionDays: 30,
      storage,
      actorId: 'citizen-1',
      now: '2026-12-20T00:00:00.000Z',
    });

    let profile = createDefaultEmergencyProfile({
      countryCode: 'AE',
      languageCode: 'en',
      travellerLabel: 'Abu Dhabi Assignment',
      now: '2026-12-20T00:00:00.000Z',
    });
    profile = addFamilyContactHint(profile, {
      displayLabel: 'Parents Home',
      relationship: 'Parents',
      reachabilityHint: 'Family WhatsApp group',
    }).profile;
    profile = addPolicyReferenceHint(profile, {
      providerName: 'PBBY Cover',
      policyType: POLICY_TYPES.PBBY_OVERSEAS_INSURANCE,
      referenceHint: 'Policy ending ••901',
    }).profile;
    profile = addDocumentLocationHint(profile, {
      documentCategory: DOCUMENT_HINT_CATEGORIES.PASSPORT_BOOKLET_HINT,
      physicalOrDigitalLocationHint: 'Almirah locker top shelf',
      custodianRole: 'Father',
    }).profile;

    const saved = await saveEncryptedFamilyVaultProfile({
      profile,
      passphrase: PASS,
      storage,
      actorId: 'citizen-1',
      now: '2026-12-20T00:10:00.000Z',
      cryptoOptions: FAST_CRYPTO_OPTS,
    });
    expect(saved.saved).toBe(true);

    const rawStored = storage.getItem(FAMILY_EMERGENCY_VAULT_STORAGE_KEY);
    expect(rawStored).toBeTruthy();
    // No plaintext user hints or passphrases in localStorage
    expect(rawStored).not.toContain('Abu Dhabi Assignment');
    expect(rawStored).not.toContain('Family WhatsApp group');
    expect(rawStored).not.toContain('Almirah locker top shelf');
    expect(rawStored).not.toContain(PASS);
  });

  it('supports lock/unlock lifecycle, logs failed attempts safely, and rotates passphrases', async () => {
    setFamilyVaultConsent({
      granted: true,
      retentionDays: 30,
      storage,
      actorId: 'citizen-lock',
      now: '2026-12-20T00:00:00.000Z',
    });
    await saveEncryptedFamilyVaultProfile({
      profile: createDefaultEmergencyProfile({ travellerLabel: 'Berlin Study' }),
      passphrase: PASS,
      storage,
      actorId: 'citizen-lock',
      now: '2026-12-20T00:05:00.000Z',
      cryptoOptions: FAST_CRYPTO_OPTS,
    });

    const lockRes = lockFamilyEmergencyVault({
      storage,
      actorId: 'citizen-lock',
      now: '2026-12-20T00:10:00.000Z',
    });
    expect(lockRes.locked).toBe(true);
    expect(getUnlockedSessionProfile({ actorId: 'citizen-lock' })).toBeNull();
    expect(getFamilyVaultStateSummary({ storage, actorId: 'citizen-lock' }).isLocked).toBe(true);

    const badUnlock = await unlockFamilyEmergencyVault({
      passphrase: 'WrongPass#99',
      storage,
      actorId: 'citizen-lock',
      now: '2026-12-20T00:12:00.000Z',
    });
    expect(badUnlock.unlocked).toBe(false);
    expect(badUnlock.accessLogs.some((l) => l.outcome === 'DENIED')).toBe(true);

    const goodUnlock = await unlockFamilyEmergencyVault({
      passphrase: PASS,
      storage,
      actorId: 'citizen-lock',
      now: '2026-12-20T00:15:00.000Z',
    });
    expect(goodUnlock.unlocked).toBe(true);
    expect(goodUnlock.profile.travellerLabel).toBe('Berlin Study');

    const rotated = await rotateFamilyVaultPassphrase({
      currentPassphrase: PASS,
      newPassphrase: 'Rotated#Vault2026',
      storage,
      actorId: 'citizen-lock',
      now: '2026-12-20T00:20:00.000Z',
      cryptoOptions: FAST_CRYPTO_OPTS,
    });
    expect(rotated.rotated).toBe(true);

    lockFamilyEmergencyVault({ storage, actorId: 'citizen-lock' });
    const oldPassFail = await unlockFamilyEmergencyVault({
      passphrase: PASS,
      storage,
      actorId: 'citizen-lock',
    });
    expect(oldPassFail.unlocked).toBe(false);

    const newPassOk = await unlockFamilyEmergencyVault({
      passphrase: 'Rotated#Vault2026',
      storage,
      actorId: 'citizen-lock',
    });
    expect(newPassOk.unlocked).toBe(true);
  });

  it('auto-expires and purges encrypted vault past retention window', async () => {
    setFamilyVaultConsent({
      granted: true,
      retentionDays: 7,
      storage,
      actorId: 'citizen-exp',
      now: '2026-12-01T00:00:00.000Z',
    });
    await saveEncryptedFamilyVaultProfile({
      profile: createDefaultEmergencyProfile({ travellerLabel: 'Short Trip' }),
      passphrase: PASS,
      storage,
      actorId: 'citizen-exp',
      now: '2026-12-01T00:05:00.000Z',
      cryptoOptions: FAST_CRYPTO_OPTS,
    });

    const summaryAfterExpiry = getFamilyVaultStateSummary({
      storage,
      actorId: 'citizen-exp',
      now: '2026-12-09T00:00:00.000Z',
    });
    expect(summaryAfterExpiry.expired).toBe(true);
    expect(summaryAfterExpiry.hasEncryptedProfile).toBe(false);
    expect(summaryAfterExpiry.consent.status).toBe(CONSENT_STATUS.EXPIRED);
    expect(storage.getItem(FAMILY_EMERGENCY_VAULT_STORAGE_KEY)).toBeNull();
  });

  it('issues revocable scoped family share grants, logs access, and purges on deletion/withdrawal', async () => {
    setFamilyVaultConsent({
      granted: true,
      shareOptIn: true,
      retentionDays: 30,
      storage,
      actorId: 'citizen-share',
      now: '2026-12-20T00:00:00.000Z',
    });

    let profile = createDefaultEmergencyProfile({ countryCode: 'GB', travellerLabel: 'UK Masters' });
    profile = addDocumentLocationHint(profile, {
      documentCategory: DOCUMENT_HINT_CATEGORIES.VISA_OR_RESIDENCE_PERMIT_HINT,
      physicalOrDigitalLocationHint: 'Encrypted family folder backup',
      custodianRole: 'Mother',
    }).profile;

    await saveEncryptedFamilyVaultProfile({
      profile,
      passphrase: PASS,
      storage,
      actorId: 'citizen-share',
      now: '2026-12-20T00:05:00.000Z',
      cryptoOptions: FAST_CRYPTO_OPTS,
    });

    const cached = cacheOfflineGuidanceContext({
      countryCode: 'GB',
      languageCode: 'hi',
      storage,
      actorId: 'citizen-share',
      now: '2026-12-20T00:06:00.000Z',
    });
    expect(cached.cached).toBe(true);

    const issued = await issueStoredFamilyShareGrant({
      recipientLabel: 'Mother Bengaluru',
      allowedScopes: [SHARE_SCOPES.DOCUMENT_HINTS, SHARE_SCOPES.MISSIONS_AND_RULES],
      expiryHours: 24,
      storage,
      actorId: 'citizen-share',
      now: '2026-12-20T00:10:00.000Z',
      cryptoOptions: FAST_CRYPTO_OPTS,
    });
    expect(issued.issued).toBe(true);

    const routed = routeFamilyEmergencyVault({ countryCode: 'GB', languageCode: 'en', profile });
    const accessOk = await accessStoredFamilyShareBrief({
      grantId: issued.grant.grantId,
      routedResult: routed,
      storage,
      actorId: 'citizen-share',
      now: '2026-12-20T01:00:00.000Z',
      cryptoOptions: FAST_CRYPTO_OPTS,
    });
    expect(accessOk.allowed).toBe(true);
    expect(accessOk.grant.accessCount).toBe(1);
    expect(accessOk.brief.documentLocationHints).toHaveLength(1);
    expect(accessOk.brief.emergencyContacts).toBeNull();

    const revoked = await revokeStoredFamilyShareGrant({
      grantId: issued.grant.grantId,
      storage,
      actorId: 'citizen-share',
      now: '2026-12-20T02:00:00.000Z',
      cryptoOptions: FAST_CRYPTO_OPTS,
    });
    expect(revoked.revoked).toBe(true);
    expect(revoked.grant.status).toBe(SHARE_GRANT_STATUS.REVOKED);

    const accessDenied = await accessStoredFamilyShareBrief({
      grantId: issued.grant.grantId,
      routedResult: routed,
      storage,
      actorId: 'citizen-share',
      now: '2026-12-20T02:05:00.000Z',
      cryptoOptions: FAST_CRYPTO_OPTS,
    });
    expect(accessDenied.allowed).toBe(false);
    expect(accessDenied.reason).toBe('GRANT_REVOKED');
    expect(
      accessDenied.accessLogs.some((l) => l.action === ACCESS_LOG_ACTIONS.SHARE_GRANT_REVOKED)
    ).toBe(true);

    const purged = deleteAndPurgeFamilyEmergencyVault({
      storage,
      actorId: 'citizen-share',
      now: '2026-12-20T03:00:00.000Z',
    });
    expect(purged.purged).toBe(true);
    expect(storage.getItem(FAMILY_EMERGENCY_VAULT_STORAGE_KEY)).toBeNull();
    expect(getFamilyVaultConsent({ storage, actorId: 'citizen-share' }).status).toBe(
      CONSENT_STATUS.NOT_GRANTED
    );

    // Also works with global consent withdrawal purge helper
    setFamilyVaultConsent({ granted: true, storage, actorId: 'citizen-global' });
    expect(storage.getItem(FAMILY_EMERGENCY_VAULT_STORAGE_KEY)).not.toBeNull();
    const globalPurged = purgeCitizenStorageOnConsentWithdrawal(storage);
    expect(globalPurged).toContain(FAMILY_EMERGENCY_VAULT_STORAGE_KEY);
    expect(storage.getItem(FAMILY_EMERGENCY_VAULT_STORAGE_KEY)).toBeNull();
  });
});
