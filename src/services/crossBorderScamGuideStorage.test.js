import { describe, it, expect, beforeEach } from 'vitest';
import {
  AUTHORITY_MODELS,
  CONSENT_STATUS,
  INCIDENT_CATEGORIES,
  REVIEW_QUEUE_STATUS,
  SHARE_GRANT_STATUS,
  SHARE_SCOPES,
  SOURCE_REGISTRY,
  WORKFLOW_STATES,
} from '../data/crossBorderScamGuideData.js';
import {
  STORAGE_INVENTORY_ALLOWLIST,
  purgeCitizenStorageOnConsentWithdrawal,
} from './sensitiveStorageGuardService.js';
import {
  CrossBorderScamSourceReviewStore,
  buildPrintableSummary,
  createChronologyEntry,
  exportTimelineJson,
  exportTimelineMarkdown,
  routeCrossBorderScamGuidance,
  safeHttpUrl,
} from './crossBorderScamGuideService.js';
import {
  CROSS_BORDER_SCAM_GUIDE_STORAGE_KEY,
  getCrossBorderScamConsent,
  issueStoredShareGrant,
  loadCrossBorderScamUserData,
  revokeAllCrossBorderScamDataAndPurge,
  revokeStoredShareGrant,
  saveCrossBorderScamUserData,
  setCrossBorderScamConsent,
} from './crossBorderScamGuideStorage.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    keys: () => [...map.keys()],
  };
}

describe('crossBorderScamGuideStorage & workflow integration tests (#3960)', () => {
  let storage;

  beforeEach(() => {
    storage = createMemoryStorage();
  });

  it('registers chs_cross_border_scam_guide_v1 in STORAGE_INVENTORY_ALLOWLIST with consentRequired=true', () => {
    const entry = STORAGE_INVENTORY_ALLOWLIST[CROSS_BORDER_SCAM_GUIDE_STORAGE_KEY];
    expect(entry).toBeTruthy();
    expect(entry.consentRequired).toBe(true);
    expect(entry.storageType).toBe('localStorage');
  });

  it('verifies every authority references a valid official https source with verification dates and reviewer history', () => {
    for (const auth of Object.values(AUTHORITY_MODELS)) {
      const src = SOURCE_REGISTRY[auth.sourceId];
      expect(src, auth.id).toBeTruthy();
      expect(safeHttpUrl(src.canonicalUrl)).toMatch(/^https:\/\//);
      expect(src.effectiveDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(src.lastVerifiedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(src.versionHistory.length).toBeGreaterThanOrEqual(1);
      expect(src.reviewerNotes.length).toBeGreaterThanOrEqual(1);
    }
  });

  it('integrates stale-source suppression and restoration after human review approval', () => {
    const store = new CrossBorderScamSourceReviewStore();
    const before = routeCrossBorderScamGuidance({
      incidentCategory: INCIDENT_CATEGORIES.CROSS_BORDER_ECOMMERCE_FRAUD,
      claimedOriginCountry: 'CA',
      paymentDestinationCountry: 'CA',
      store,
    });
    expect(before.workflowState).toBe(WORKFLOW_STATES.STALE_CONTENT);
    const staleCard = before.layers.destinationCountryAuthorities.find(
      (c) => c.id === 'auth-ca-cafc'
    );
    expect(staleCard.proceduralDetailsWithheld).toBe(true);

    store.reviewQueueDecision({
      reviewId: 'rev-ca-stale-2026',
      decision: REVIEW_QUEUE_STATUS.APPROVED,
      reviewerRole: 'moderator',
      rationale: 'Verified CAFC official reporting instructions on 2026-12-20.',
      reviewedAt: '2026-12-20',
    });

    const after = routeCrossBorderScamGuidance({
      incidentCategory: INCIDENT_CATEGORIES.CROSS_BORDER_ECOMMERCE_FRAUD,
      claimedOriginCountry: 'CA',
      paymentDestinationCountry: 'CA',
      store,
    });
    expect(after.workflowState).toBe(WORKFLOW_STATES.READY);
    const restoredCard = after.layers.destinationCountryAuthorities.find(
      (c) => c.id === 'auth-ca-cafc'
    );
    expect(restoredCard.proceduralDetailsWithheld).toBe(false);
  });

  it('blocks writes without consent and persists save/resume checklist & chronology cleanly after consent', () => {
    const denied = saveCrossBorderScamUserData({
      userData: {
        incidentCategory: INCIDENT_CATEGORIES.FINANCIAL_PAYMENT_FRAUD,
        checklistProgress: { 'ev-utr-masked': true },
      },
      storage,
      actorId: 'citizen-1',
      now: '2026-12-20T00:00:00.000Z',
    });
    expect(denied.saved).toBe(false);
    expect(denied.reason).toBe('CONSENT_REQUIRED');
    expect(storage.getItem(CROSS_BORDER_SCAM_GUIDE_STORAGE_KEY)).toBeNull();

    setCrossBorderScamConsent({
      granted: true,
      retentionDays: 30,
      storage,
      actorId: 'citizen-1',
      now: '2026-12-20T00:00:00.000Z',
    });

    const entry = createChronologyEntry({
      id: 'chr-int-1',
      timestamp: '2026-12-20T09:15:00Z',
      layer: 'INDIAN_GOVERNMENT',
      channelOrActor: 'Helpline 1930',
      summary: 'Called 1930 and logged masked bank reference hint.',
    });

    const saved = saveCrossBorderScamUserData({
      userData: {
        incidentCategory: INCIDENT_CATEGORIES.DIGITAL_ARREST_IMPERSONATION,
        claimedOriginCountry: 'GB',
        paymentDestinationCountry: 'AE',
        hasMoneyMoved: true,
        checklistProgress: { 'ev-utr-masked': true, 'ev-caller-metadata': true },
        chronologyEntries: [entry],
        prepNotes: 'Disconnected call immediately; keeping screenshots offline.',
      },
      storage,
      actorId: 'citizen-1',
      now: '2026-12-20T01:00:00.000Z',
    });
    expect(saved.saved).toBe(true);

    const loaded = loadCrossBorderScamUserData({
      storage,
      actorId: 'citizen-1',
      now: '2026-12-21T00:00:00.000Z',
    });
    expect(loaded.consent.status).toBe(CONSENT_STATUS.ACTIVE);
    expect(loaded.data.claimedOriginCountry).toBe('GB');
    expect(loaded.data.paymentDestinationCountry).toBe('AE');
    expect(loaded.data.chronologyEntries).toHaveLength(1);
    expect(loaded.data.checklistProgress['ev-utr-masked']).toBe(true);
  });

  it('blocks saving prohibited secrets/card numbers/remote-access codes even when consent is granted', () => {
    setCrossBorderScamConsent({
      granted: true,
      retentionDays: 7,
      storage,
      actorId: 'citizen-sec',
      now: '2026-12-20T00:00:00.000Z',
    });

    const cardBlocked = saveCrossBorderScamUserData({
      userData: { prepNotes: 'Card 4111 2222 3333 4444' },
      storage,
      actorId: 'citizen-sec',
      now: '2026-12-20T00:05:00.000Z',
    });
    expect(cardBlocked.saved).toBe(false);
    expect(cardBlocked.reason).toContain('FULL_CARD_NUMBER');

    const remoteBlocked = saveCrossBorderScamUserData({
      userData: { prepNotes: 'AnyDesk 123 456 789' },
      storage,
      actorId: 'citizen-sec',
      now: '2026-12-20T00:06:00.000Z',
    });
    expect(remoteBlocked.saved).toBe(false);
    expect(remoteBlocked.reason).toContain('REMOTE_ACCESS_CODE');
  });

  it('auto-expires stored progress past retention window and purges all data on consent revocation', () => {
    setCrossBorderScamConsent({
      granted: true,
      retentionDays: 7,
      storage,
      actorId: 'citizen-exp',
      now: '2026-12-01T00:00:00.000Z',
    });
    saveCrossBorderScamUserData({
      userData: { prepNotes: 'Short reminder' },
      storage,
      actorId: 'citizen-exp',
      now: '2026-12-01T00:05:00.000Z',
    });

    const expiredLoad = loadCrossBorderScamUserData({
      storage,
      actorId: 'citizen-exp',
      now: '2026-12-08T00:00:00.000Z',
    });
    expect(expiredLoad.expired).toBe(true);
    expect(expiredLoad.consent.status).toBe(CONSENT_STATUS.EXPIRED);
    expect(expiredLoad.data).toBeNull();
    expect(storage.getItem(CROSS_BORDER_SCAM_GUIDE_STORAGE_KEY)).toBeNull();

    // Test opt-in share grant lifecycle & full withdrawal purge
    setCrossBorderScamConsent({
      granted: true,
      shareOptIn: true,
      retentionDays: 30,
      storage,
      actorId: 'citizen-purge',
      now: '2026-12-20T00:00:00.000Z',
    });
    const issued = issueStoredShareGrant({
      scope: SHARE_SCOPES.CHECKLIST_ONLY,
      ttlHours: 12,
      storage,
      actorId: 'citizen-purge',
      now: '2026-12-20T01:00:00.000Z',
    });
    expect(issued.issued).toBe(true);
    expect(issued.grant.status).toBe(SHARE_GRANT_STATUS.ACTIVE);

    const revokedGrant = revokeStoredShareGrant({
      grantId: issued.grant.id,
      storage,
      actorId: 'citizen-purge',
      now: '2026-12-20T02:00:00.000Z',
    });
    expect(revokedGrant.revoked).toBe(true);
    expect(revokedGrant.data.shareGrants[0].status).toBe(SHARE_GRANT_STATUS.REVOKED);

    revokeAllCrossBorderScamDataAndPurge({
      storage,
      actorId: 'citizen-purge',
      now: '2026-12-20T03:00:00.000Z',
    });
    purgeCitizenStorageOnConsentWithdrawal(storage);
    expect(storage.getItem(CROSS_BORDER_SCAM_GUIDE_STORAGE_KEY)).toBeNull();
    expect(
      getCrossBorderScamConsent({ storage, actorId: 'citizen-purge' }).status
    ).toBe(CONSENT_STATUS.NOT_GRANTED);
  });

  it('builds sanitized printable dossiers and Markdown/JSON timeline exports without claiming submission', () => {
    const routed = routeCrossBorderScamGuidance({
      incidentCategory: INCIDENT_CATEGORIES.FINANCIAL_PAYMENT_FRAUD,
      claimedOriginCountry: 'US',
      paymentDestinationCountry: 'US',
      hasMoneyMoved: true,
    });
    const chronology = [
      createChronologyEntry({
        id: 'chr-exp-1',
        timestamp: '2026-12-20T10:00:00Z',
        layer: 'INDIAN_GOVERNMENT',
        channelOrActor: '1930',
        summary: 'Logged financial fraud call and received ref hint.',
      }),
    ];
    const summary = buildPrintableSummary({
      routedResult: routed,
      checklistProgress: { 'ev-utr-masked': true },
      chronologyEntries: chronology,
      prepNotes: 'Verified bank card block time.',
    });

    const md = exportTimelineMarkdown(summary);
    expect(md).toContain('NOT a police agency');
    expect(md).toContain('https://cybercrime.gov.in/');
    expect(md).toContain('https://www.ic3.gov/');
    expect(md).toContain('Logged financial fraud call');

    const json = JSON.parse(exportTimelineJson(summary));
    expect(json.channels.indianGovernment.length).toBeGreaterThanOrEqual(2);
    expect(json.channels.destinationAuthorities.length).toBeGreaterThanOrEqual(1);
    expect(json.chronology).toHaveLength(1);
    expect(json.checklist.find((i) => i.id === 'ev-utr-masked').completed).toBe(true);
  });
});
