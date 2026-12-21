import { describe, it, expect } from 'vitest';
import {
  ACCESS_LOG_ACTIONS,
  AUTHORITY_MODELS,
  CONSENT_STATUS,
  CONTACT_CHANNELS,
  COUNTRY_MODELS,
  DEFAULT_REFERENCE_DATE,
  DOCUMENT_HINT_CATEGORIES,
  FRESHNESS_STATUS,
  LANGUAGE_MODELS,
  POLICY_TYPES,
  REVIEW_QUEUE_STATUS,
  RULE_LAYERS,
  SHARE_GRANT_STATUS,
  SHARE_SCOPES,
  SOURCE_MODELS,
  TRANSLATION_PROVENANCE_STATUS,
  WORKFLOW_STATES,
} from '../data/familyEmergencyVaultData.js';
import {
  FamilyVaultSourceReviewStore,
  addDocumentLocationHint,
  addFamilyContactHint,
  addPolicyReferenceHint,
  appendAccessLog,
  buildFamilyEmergencyBrief,
  buildPrintableEmergencyBrief,
  buildPublicShareUrlQueryString,
  buildSafeAuditMetadata,
  createDefaultConsentModel,
  createDefaultEmergencyProfile,
  createFamilyShareGrant,
  decryptEmergencyProfile,
  encryptEmergencyProfile,
  evaluateConsentStatus,
  evaluateFamilyShareAccess,
  evaluateSourceFreshness,
  exportVaultGuidanceJson,
  exportVaultGuidanceMarkdown,
  isEncryptedVaultEnvelope,
  resolveLanguageAndTranslation,
  revokeFamilyShareGrant,
  rotateEmergencyProfilePassphrase,
  routeFamilyEmergencyVault,
  safeHttpUrl,
  sanitizePublicUrlParams,
  validateAuthorityModel,
  validateConsentModel,
  validateCountryModel,
  validateLanguageModel,
  validateNoCredentialsOrSensitiveData,
  validateSourceModel,
  validateUserControlledDataModel,
  validateWorkflowStateModel,
} from './familyEmergencyVaultService.js';

const FAST_CRYPTO_OPTS = { iterations: 100000 };
const TEST_PASS = 'FamilySafe#Vault2026';

describe('familyEmergencyVaultService unit tests (#3961)', () => {
  it('validates all typed models across countries, languages, authorities, sources, consent, profile, and workflow', () => {
    for (const c of Object.values(COUNTRY_MODELS)) {
      expect(validateCountryModel(c)).toEqual({ valid: true, errors: [] });
    }
    for (const l of Object.values(LANGUAGE_MODELS)) {
      expect(validateLanguageModel(l)).toEqual({ valid: true, errors: [] });
    }
    for (const a of Object.values(AUTHORITY_MODELS)) {
      expect(validateAuthorityModel(a)).toEqual({ valid: true, errors: [] });
    }
    for (const s of Object.values(SOURCE_MODELS)) {
      expect(validateSourceModel(s)).toEqual({ valid: true, errors: [] });
    }

    const consent = createDefaultConsentModel('citizen-1');
    expect(validateConsentModel(consent)).toEqual({ valid: true, errors: [] });

    const profile = createDefaultEmergencyProfile({ countryCode: 'AE', languageCode: 'en' });
    expect(validateUserControlledDataModel(profile)).toEqual({ valid: true, errors: [] });

    const routed = routeFamilyEmergencyVault({ countryCode: 'AE', languageCode: 'en', profile });
    expect(validateWorkflowStateModel(routed.workflow)).toEqual({ valid: true, errors: [] });
  });

  it('rejects passport scans, financial credentials, OTPs, Aadhaar, PAN, raw phones, and emails locally', () => {
    const base = createDefaultEmergencyProfile();
    expect(
      validateUserControlledDataModel({ ...base, passportScansStored: true }).valid
    ).toBe(false);
    expect(
      validateUserControlledDataModel({ ...base, financialCredentialsStored: true }).valid
    ).toBe(false);

    expect(validateNoCredentialsOrSensitiveData({ note: 'otp is 482910' }).safe).toBe(false);
    expect(validateNoCredentialsOrSensitiveData({ note: 'password: mySecret99' }).safe).toBe(false);
    expect(validateNoCredentialsOrSensitiveData({ note: '1234 5678 9012' }).safe).toBe(false);
    expect(validateNoCredentialsOrSensitiveData({ note: 'ABCDE1234F' }).safe).toBe(false);
    expect(validateNoCredentialsOrSensitiveData({ note: 'passport no Z1234567' }).safe).toBe(false);
    expect(validateNoCredentialsOrSensitiveData({ note: '9876543210' }).safe).toBe(false);
    expect(validateNoCredentialsOrSensitiveData({ note: 'family@example.com' }).safe).toBe(false);
    expect(validateNoCredentialsOrSensitiveData({ note: 'HDFC0001234' }).safe).toBe(false);
    expect(validateNoCredentialsOrSensitiveData({ note: '4111 2222 3333 4444' }).safe).toBe(false);
    expect(
      validateNoCredentialsOrSensitiveData({
        passportScan: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJ',
      }).safe
    ).toBe(false);

    // Minimized hints pass cleanly
    const cRes = addFamilyContactHint(base, {
      displayLabel: 'Amma Home',
      relationship: 'Mother',
      preferredChannel: CONTACT_CHANNELS.FAMILY_CALL_HINT,
      reachabilityHint: 'Saved in family phonebook ending ••88',
    });
    expect(cRes.ok).toBe(true);

    const pRes = addPolicyReferenceHint(cRes.profile, {
      providerName: 'PBBY Overseas Policy',
      policyType: POLICY_TYPES.PBBY_OVERSEAS_INSURANCE,
      referenceHint: 'Policy ending ••419',
      storageLocationHint: 'Blue emergency binder shelf 1',
    });
    expect(pRes.ok).toBe(true);

    const dRes = addDocumentLocationHint(pRes.profile, {
      documentCategory: DOCUMENT_HINT_CATEGORIES.PASSPORT_BOOKLET_HINT,
      physicalOrDigitalLocationHint: 'Notarised copy in steel almirah top drawer + DigiLocker',
      custodianRole: 'Father',
    });
    expect(dRes.ok).toBe(true);
  });

  it('encrypts and decrypts emergency profile locally via AES-256-GCM without leaking plaintext or passphrase', async () => {
    let profile = createDefaultEmergencyProfile({
      countryCode: 'GB',
      languageCode: 'hi',
      travellerLabel: 'London Fellowship',
    });
    profile = addFamilyContactHint(profile, {
      displayLabel: 'Brother',
      relationship: 'Sibling',
      reachabilityHint: 'Family encrypted group',
    }).profile;

    const envelope = await encryptEmergencyProfile(profile, TEST_PASS, FAST_CRYPTO_OPTS);
    expect(isEncryptedVaultEnvelope(envelope)).toBe(true);
    const json = JSON.stringify(envelope);
    expect(json).not.toContain('London Fellowship');
    expect(json).not.toContain('Family encrypted group');
    expect(json).not.toContain(TEST_PASS);

    const decrypted = await decryptEmergencyProfile(envelope, TEST_PASS);
    expect(decrypted.travellerLabel).toBe('London Fellowship');
    expect(decrypted.selectedContacts[0].displayLabel).toBe('Brother');

    await expect(decryptEmergencyProfile(envelope, 'WrongPass#999')).rejects.toThrow();

    const rotated = await rotateEmergencyProfilePassphrase(
      envelope,
      TEST_PASS,
      'NewRotated#Vault99',
      FAST_CRYPTO_OPTS
    );
    await expect(decryptEmergencyProfile(rotated, TEST_PASS)).rejects.toThrow();
    const decryptedAfterRotate = await decryptEmergencyProfile(rotated, 'NewRotated#Vault99');
    expect(decryptedAfterRotate.travellerLabel).toBe('London Fellowship');
  });

  it('evaluates consent status, access expiry, scoped family sharing, and immediate revocation', () => {
    const activeConsent = {
      ...createDefaultConsentModel('citizen-1'),
      storageConsentGranted: true,
      shareOptIn: true,
      retentionDays: 7,
      grantedAt: '2026-12-15T00:00:00.000Z',
      expiresAt: '2026-12-22T00:00:00.000Z',
      status: CONSENT_STATUS.ACTIVE,
    };

    expect(evaluateConsentStatus(activeConsent, '2026-12-20T00:00:00.000Z').isActive).toBe(true);
    expect(evaluateConsentStatus(activeConsent, '2026-12-23T00:00:00.000Z')).toMatchObject({
      status: CONSENT_STATUS.EXPIRED,
      isExpired: true,
      isActive: false,
    });

    const grant = createFamilyShareGrant({
      recipientLabel: 'Parents Bengaluru',
      allowedScopes: [SHARE_SCOPES.MISSIONS_AND_RULES, SHARE_SCOPES.DOCUMENT_HINTS],
      expiryHours: 24,
      consentExpiresAt: activeConsent.expiresAt,
      now: '2026-12-20T00:00:00.000Z',
    });

    expect(evaluateFamilyShareAccess(grant, activeConsent, '2026-12-20T12:00:00.000Z').allowed).toBe(true);
    expect(evaluateFamilyShareAccess(grant, activeConsent, '2026-12-21T01:00:00.000Z')).toMatchObject({
      allowed: false,
      status: SHARE_GRANT_STATUS.EXPIRED,
    });

    let profile = createDefaultEmergencyProfile({ countryCode: 'AE' });
    profile = addFamilyContactHint(profile, {
      displayLabel: 'Spouse',
      relationship: 'Spouse',
      reachabilityHint: 'Primary family group',
    }).profile;
    profile = addDocumentLocationHint(profile, {
      documentCategory: DOCUMENT_HINT_CATEGORIES.PASSPORT_BOOKLET_HINT,
      physicalOrDigitalLocationHint: 'Study cabinet drawer 1',
      custodianRole: 'Spouse',
    }).profile;

    const routed = routeFamilyEmergencyVault({ countryCode: 'AE', languageCode: 'en', profile });
    const briefRes = buildFamilyEmergencyBrief({
      profile,
      grant,
      consent: activeConsent,
      routedResult: routed,
      now: '2026-12-20T06:00:00.000Z',
    });
    expect(briefRes.allowed).toBe(true);
    // Only granted scopes appear; ungranted scopes stay null
    expect(briefRes.brief.documentLocationHints).toHaveLength(1);
    expect(briefRes.brief.missionsAndRules).toBeTruthy();
    expect(briefRes.brief.emergencyContacts).toBeNull();
    expect(briefRes.brief.policyReferences).toBeNull();

    const revokedGrant = revokeFamilyShareGrant(grant, '2026-12-20T08:00:00.000Z');
    const afterRevoke = buildFamilyEmergencyBrief({
      profile,
      grant: revokedGrant,
      consent: activeConsent,
      routedResult: routed,
      now: '2026-12-20T09:00:00.000Z',
    });
    expect(afterRevoke.allowed).toBe(false);
    expect(afterRevoke.status).toBe(SHARE_GRANT_STATUS.REVOKED);
  });

  it('handles multilingual resolution, machine-review disclosure, and deterministic fallback', () => {
    expect(resolveLanguageAndTranslation('hi')).toMatchObject({
      resolvedLanguageCode: 'hi',
      isFallback: false,
      translationStatus: TRANSLATION_PROVENANCE_STATUS.REVIEWED,
    });
    expect(resolveLanguageAndTranslation('te')).toMatchObject({
      resolvedLanguageCode: 'te',
      isFallback: false,
      translationStatus: TRANSLATION_PROVENANCE_STATUS.MACHINE_TRANSLATED_NEEDS_REVIEW,
    });
    expect(resolveLanguageAndTranslation('fr')).toMatchObject({
      resolvedLanguageCode: 'en',
      isFallback: true,
      translationStatus: TRANSLATION_PROVENANCE_STATUS.SOURCE_FALLBACK,
    });
  });

  it('separates 3 rule layers, suppresses stale/conflicting sources, and maintains immutable version history', () => {
    const ae = routeFamilyEmergencyVault({ countryCode: 'AE', languageCode: 'en' });
    expect(ae.layers[RULE_LAYERS.INDIAN_AUTHORITY].length).toBeGreaterThan(0);
    expect(ae.layers[RULE_LAYERS.DESTINATION_GOVERNMENT].length).toBeGreaterThan(0);
    expect(ae.layers[RULE_LAYERS.THIRD_PARTY_PROVIDER].length).toBeGreaterThan(0);
    expect(ae.workflow.state).toBe(WORKFLOW_STATES.READY);

    // SA corridor exercises stale + conflicting suppression
    const sa = routeFamilyEmergencyVault({ countryCode: 'SA', languageCode: 'en' });
    expect(sa.workflow.state).toBe(WORKFLOW_STATES.CONFLICTING_SOURCES);
    expect(sa.workflow.suppressedSourceIds).toContain('src-sa-stale-mofa');
    expect(sa.workflow.suppressedSourceIds).toContain('src-sa-conflict-qiwa-a');

    const staleEval = evaluateSourceFreshness(SOURCE_MODELS['src-sa-stale-mofa'], DEFAULT_REFERENCE_DATE);
    expect(staleEval.suppressed).toBe(true);
    expect(staleEval.freshnessStatus).toBe(FRESHNESS_STATUS.EXPIRED);

    // Unsupported country XX omits destination government rules
    const xx = routeFamilyEmergencyVault({ countryCode: 'XX', languageCode: 'en' });
    expect(xx.workflow.state).toBe(WORKFLOW_STATES.UNSUPPORTED_COUNTRY);
    expect(xx.layers[RULE_LAYERS.DESTINATION_GOVERNMENT]).toHaveLength(0);

    // Source review store maintains immutable versionHistory
    const store = new FamilyVaultSourceReviewStore();
    const historyBefore = store.getVersionHistory('src-in-mea-madad');
    expect(historyBefore).toHaveLength(2);

    const flagged = store.submitSourceFlag({
      sourceId: 'src-sa-conflict-qiwa-a',
      summary: 'Updated Qiwa circular confirms unified 30-day transition window.',
    });
    expect(flagged.status).toBe(REVIEW_QUEUE_STATUS.PENDING);

    expect(() =>
      store.decideReviewItem({
        reviewId: 'rev-sa-conflict-qiwa',
        decision: REVIEW_QUEUE_STATUS.APPROVED,
        reviewerRole: 'citizen',
        rationale: 'Attempted unauthorized approval',
      })
    ).toThrow();

    const approved = store.decideReviewItem({
      reviewId: 'rev-sa-conflict-qiwa',
      decision: REVIEW_QUEUE_STATUS.APPROVED,
      reviewerRole: 'consular_reviewer',
      rationale: 'Reconciled against official Saudi Qiwa notice.',
    });
    expect(approved.source.conflictsWith).toEqual([]);
    expect(approved.source.versionHistory.length).toBeGreaterThan(1);
    expect(approved.source.versionHistory[0].reviewerStatus).toBe('SUPERSEDED');
  });

  it('excludes sensitive details from public URLs, access logs, and default exports', () => {
    expect(safeHttpUrl('javascript:alert(1)')).toBeNull();
    expect(safeHttpUrl('https://user:pass@madad.gov.in')).toBeNull();
    expect(safeHttpUrl('https://madad.gov.in/')).toBe('https://madad.gov.in/');

    const params = sanitizePublicUrlParams({
      country: 'ae',
      lang: 'hi',
      lowBw: true,
      token: 'secret-token-123',
      contactHint: 'Amma 9876543210',
    });
    expect(params).toEqual({ country: 'AE', lang: 'hi', lowBw: '1' });
    const qs = buildPublicShareUrlQueryString({ country: 'AE', lang: 'hi', secret: 'leak' });
    expect(qs).toBe('?country=AE&lang=hi');

    const audit = buildSafeAuditMetadata({
      countryCode: 'AE',
      action: 'SHARE',
      passphrase: 'SecretPass#1',
      aadhaar: '1234 5678 9012',
    });
    expect(audit).toEqual({ countryCode: 'AE', action: 'SHARE' });

    const logs = appendAccessLog(null, {
      action: ACCESS_LOG_ACTIONS.VAULT_ENCRYPTED_SAVE,
      summary: 'Saved with Aadhaar 1234 5678 9012',
    });
    expect(logs[0].summary).not.toContain('1234 5678 9012');

    let profile = createDefaultEmergencyProfile({ travellerLabel: 'Singapore Trip' });
    profile = addFamilyContactHint(profile, {
      displayLabel: 'Sister Home',
      relationship: 'Sister',
      reachabilityHint: 'Family phonebook ending ••77',
    }).profile;
    const routed = routeFamilyEmergencyVault({ countryCode: 'SG', languageCode: 'en', profile });

    const printableDefault = buildPrintableEmergencyBrief({ routed, profile, includePersonalVaultHints: false });
    expect(printableDefault).not.toContain('Sister Home');

    const printableOptIn = buildPrintableEmergencyBrief({ routed, profile, includePersonalVaultHints: true });
    expect(printableOptIn).toContain('Sister Home');

    const jsonDefault = exportVaultGuidanceJson({ routed, profile, includePersonalVaultHints: false });
    expect(JSON.parse(jsonDefault).personalVaultSummary).toBeNull();

    const mdOptIn = exportVaultGuidanceMarkdown({ routed, profile, includePersonalVaultHints: true });
    expect(mdOptIn).toContain('Singapore Trip');
  });
});
