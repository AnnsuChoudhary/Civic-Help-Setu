import { describe, it, expect, beforeEach } from 'vitest';
import {
  CONSENT_STATUS,
  EVIDENCE_STATUS,
  SHARE_GRANT_STATUS,
  SHARE_SCOPES,
  SOURCE_REGISTRY,
  TAX_CATEGORIES,
  WORKFLOW_STATES,
} from '../data/overseasTaxResidencyData.js';
import {
  STORAGE_INVENTORY_ALLOWLIST,
  purgeCitizenStorageOnConsentWithdrawal,
} from './sensitiveStorageGuardService.js';
import {
  OverseasTaxReviewStore,
  buildExportableTimeline,
  buildPrintableChecklistSummary,
  evaluateSourceFreshness,
  exportTimelineJson,
  exportTimelineMarkdown,
  routeTaxResidencyNavigator,
  safeHttpUrl,
} from './overseasTaxResidencyService.js';
import {
  OVERSEAS_TAX_RESIDENCY_STORAGE_KEY,
  getTaxNavigatorConsent,
  issueTaxShareGrant,
  loadTaxNavigatorProgress,
  revokeAllTaxNavigatorDataAndPurge,
  revokeTaxShareGrant,
  saveTaxNavigatorProgress,
  setTaxNavigatorConsent,
} from './overseasTaxResidencyStorage.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    keys: () => [...map.keys()],
  };
}

describe('overseasTaxResidencyStorage & source integration tests (#3948)', () => {
  let storage;

  beforeEach(() => {
    storage = createMemoryStorage();
  });

  it('registers chs_overseas_tax_residency_v1 in STORAGE_INVENTORY_ALLOWLIST with consentRequired=true', () => {
    const entry = STORAGE_INVENTORY_ALLOWLIST[OVERSEAS_TAX_RESIDENCY_STORAGE_KEY];
    expect(entry).toBeTruthy();
    expect(entry.consentRequired).toBe(true);
    expect(entry.storageType).toBe('localStorage');
  });

  it('verifies every canonical source URL is safe https:// and integrates stale/conflict recovery workflow', () => {
    for (const src of Object.values(SOURCE_REGISTRY)) {
      const safe = safeHttpUrl(src.canonicalUrl);
      expect(safe, src.id).toBeTruthy();
      expect(safe.startsWith('https://')).toBe(true);
    }

    const store = new OverseasTaxReviewStore();
    const initialCa = routeTaxResidencyNavigator({
      pairId: 'IN-CA',
      sourceRegistry: store.getAllSources(),
      referenceDate: '2026-12-21',
    });
    expect(initialCa.workflowState).toBe(WORKFLOW_STATES.CONFLICTING_SOURCES);
    expect(initialCa.layers.destinationCountryLaw[0].suppressed).toBe(true);

    store.markSourceReverified({
      sourceId: 'src-ca-cra-tiebreaker-b',
      reviewerRole: 'tax_reviewer',
      verifiedAt: '2026-12-21',
      version: '1.1.0',
      summary: 'Reconciled NR73 vs COR procedure with CRA official text.',
      clearConflicts: true,
    });
    // Also clear reverse conflict edge on A
    store.markSourceReverified({
      sourceId: 'src-ca-cra-tiebreaker-a',
      reviewerRole: 'tax_reviewer',
      verifiedAt: '2026-12-21',
      version: '1.1.0',
      summary: 'Confirmed CRA residential ties guidance aligns after reconciliation.',
      clearConflicts: true,
    });

    const resolvedCa = routeTaxResidencyNavigator({
      pairId: 'IN-CA',
      sourceRegistry: store.getAllSources(),
      referenceDate: '2026-12-21',
    });
    expect(resolvedCa.workflowState).toBe(WORKFLOW_STATES.READY);
    expect(resolvedCa.layers.destinationCountryLaw[0].suppressed).toBe(false);
  });

  it('blocks writes without consent, supports save/resume with consent, and enforces retention expiry', () => {
    const blocked = saveTaxNavigatorProgress({
      userData: { pairId: 'IN-SG', checklistProgress: { 'chk-day-count-log': true } },
      storage,
      actorId: 'tax-user-1',
      now: '2026-12-21T00:00:00.000Z',
    });
    expect(blocked.saved).toBe(false);
    expect(blocked.reason).toBe('CONSENT_REQUIRED');

    setTaxNavigatorConsent({
      granted: true,
      retentionDays: 7,
      storage,
      actorId: 'tax-user-1',
      now: '2026-12-01T00:00:00.000Z',
    });

    const saved = saveTaxNavigatorProgress({
      userData: {
        pairId: 'IN-SG',
        stateCode: 'KA',
        taxCategory: TAX_CATEGORIES.FOREIGN_TAX_CREDIT_TRC,
        checklistProgress: { 'chk-ftc-trc-10f-67': true },
        evidenceStatuses: { 'ev-foreign-trc': EVIDENCE_STATUS.PREPARED_LOCALLY },
        prepNotes: 'Request IRAS COR via myTax Portal before Form 10F.',
      },
      storage,
      actorId: 'tax-user-1',
      now: '2026-12-01T01:00:00.000Z',
    });
    expect(saved.saved).toBe(true);

    const resumed = loadTaxNavigatorProgress({
      storage,
      actorId: 'tax-user-1',
      now: '2026-12-03T00:00:00.000Z',
    });
    expect(resumed.consent.status).toBe(CONSENT_STATUS.ACTIVE);
    expect(resumed.data.pairId).toBe('IN-SG');
    expect(resumed.data.stateCode).toBe('KA');
    expect(resumed.data.checklistProgress['chk-ftc-trc-10f-67']).toBe(true);

    const expired = loadTaxNavigatorProgress({
      storage,
      actorId: 'tax-user-1',
      now: '2026-12-08T00:00:00.000Z',
    });
    expect(expired.expired).toBe(true);
    expect(expired.data).toBeNull();
    expect(storage.getItem(OVERSEAS_TAX_RESIDENCY_STORAGE_KEY)).toBeNull();
  });

  it('rejects sensitive credentials in storage and integrates opt-in revocable sharing + global purge', () => {
    setTaxNavigatorConsent({
      granted: true,
      shareOptIn: false,
      retentionDays: 30,
      storage,
      actorId: 'tax-user-2',
      now: '2026-12-21T00:00:00.000Z',
    });

    const rejected = saveTaxNavigatorProgress({
      userData: { prepNotes: 'My PAN is ABCDE1234F and password is secret123' },
      storage,
      actorId: 'tax-user-2',
      now: '2026-12-21T00:05:00.000Z',
    });
    expect(rejected.saved).toBe(false);
    expect(rejected.reason).toBe('PROHIBITED_SENSITIVE_DATA');

    const deniedGrant = issueTaxShareGrant({
      scope: SHARE_SCOPES.CHECKLIST_ONLY,
      ttlHours: 24,
      storage,
      actorId: 'tax-user-2',
      now: '2026-12-21T00:10:00.000Z',
    });
    expect(deniedGrant.issued).toBe(false);
    expect(deniedGrant.reason).toBe('SHARE_OPT_IN_REQUIRED');

    setTaxNavigatorConsent({
      granted: true,
      shareOptIn: true,
      retentionDays: 30,
      storage,
      actorId: 'tax-user-2',
      now: '2026-12-21T00:15:00.000Z',
    });
    const issued = issueTaxShareGrant({
      scope: SHARE_SCOPES.TIMELINE_AND_SOURCES,
      ttlHours: 12,
      storage,
      actorId: 'tax-user-2',
      now: '2026-12-21T00:20:00.000Z',
    });
    expect(issued.issued).toBe(true);
    expect(issued.grant.status).toBe(SHARE_GRANT_STATUS.ACTIVE);

    const revoked = revokeTaxShareGrant({
      grantId: issued.grant.id,
      storage,
      actorId: 'tax-user-2',
      now: '2026-12-21T01:00:00.000Z',
    });
    expect(revoked.revoked).toBe(true);
    expect(revoked.data.shareGrants[0].status).toBe(SHARE_GRANT_STATUS.REVOKED);

    const purged = revokeAllTaxNavigatorDataAndPurge({
      storage,
      actorId: 'tax-user-2',
      now: '2026-12-21T02:00:00.000Z',
    });
    expect(purged.purged).toBe(true);
    expect(getTaxNavigatorConsent({ storage, actorId: 'tax-user-2' }).status).toBe(
      CONSENT_STATUS.NOT_GRANTED
    );

    setTaxNavigatorConsent({
      granted: true,
      storage,
      actorId: 'tax-user-2',
      now: '2026-12-21T03:00:00.000Z',
    });
    const purgedKeys = purgeCitizenStorageOnConsentWithdrawal(storage);
    expect(purgedKeys).toContain(OVERSEAS_TAX_RESIDENCY_STORAGE_KEY);
    expect(storage.getItem(OVERSEAS_TAX_RESIDENCY_STORAGE_KEY)).toBeNull();
  });

  it('builds sanitized JSON, Markdown, and printable timeline exports and handles stale suppression', () => {
    const staleDe = routeTaxResidencyNavigator({
      pairId: 'IN-DE',
      isOnline: false,
      referenceDate: '2026-12-21',
    });
    expect(evaluateSourceFreshness(SOURCE_REGISTRY['src-de-bzst-stale']).suppressed).toBe(true);

    const bundle = buildExportableTimeline({
      routedResult: staleDe,
      checklistProgress: { 'chk-day-count-log': true },
      evidenceStatuses: { 'ev-travel-day-log': EVIDENCE_STATUS.PREPARED_LOCALLY },
      customMilestones: [{ id: 'cm-1', title: 'Check Finanzamt Ansaessigkeitsbescheinigung', targetWindow: 'Before filing' }],
      prepNotes: 'Ask CA about Article 4 permanent home tie-breaker.',
    });

    const md = exportTimelineMarkdown(bundle);
    expect(md).toContain('IN-DE');
    expect(md).toContain('SUPPRESSED');
    expect(md).toContain('https://www.bzst.de/EN/Home/home_node.html');
    expect(md).toContain('Check Finanzamt Ansaessigkeitsbescheinigung');
    expect(md).toContain('[x] Compile physical entry and exit dates');

    const printable = buildPrintableChecklistSummary(bundle);
    expect(printable).toBe(md);

    const parsedJson = JSON.parse(exportTimelineJson(bundle));
    expect(parsedJson.pairId).toBe('IN-DE');
    expect(parsedJson.sourcesCited.some((s) => s.suppressed)).toBe(true);

    expect(() =>
      buildExportableTimeline({
        routedResult: staleDe,
        prepNotes: 'Aadhaar 1234 5678 9012',
      })
    ).toThrow();
  });
});
