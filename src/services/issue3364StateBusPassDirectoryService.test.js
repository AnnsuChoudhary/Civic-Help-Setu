import { describe, expect, it } from 'vitest';
import {
  BUS_PASS_VS_RAILWAY_CONCESSION_BOUNDARY,
  GENERAL_IDENTITY_AND_RENEWAL_BASELINE,
  ISSUE_3364_METADATA,
  LOCAL_BUS_PASS_CHECKLIST_STORAGE_KEY,
  OFFICIAL_NATIONAL_SOURCES,
  OPERATOR_IDS,
  PASS_CATEGORIES,
  RAILWAY_CONCESSION_NON_CONFLATION_NOTICE,
  STATE_TRANSPORT_CORPORATION_DIRECTORY,
  SUBMISSION_MODES,
  buildPrintableBusPassChecklistHtml,
  checkRailwayConflation,
  escapeHtml,
  evaluateSourceFreshness,
  findOperatorRecord,
  getBusPassDirectoryOverview,
  getBusPassEligibilityAndRenewalGuide,
  isValidHttpsUrl,
  listStateTransportOperators,
  loadLocalBusPassChecklist,
  redactSensitivePii,
  sanitizeBusPassPrepInput,
  saveLocalBusPassChecklist,
} from './issue3364StateBusPassDirectoryService.js';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => {
      store.set(key, String(value));
    },
  };
}

describe('issue3364StateBusPassDirectoryService', () => {
  it('exposes complete metadata, national sources, and state operators with fresh verification dates and HTTPS portals', () => {
    expect(ISSUE_3364_METADATA.issueNumber).toBe(3364);
    expect(ISSUE_3364_METADATA.conflatesRailwayConcessions).toBe(false);
    expect(STATE_TRANSPORT_CORPORATION_DIRECTORY.length).toBeGreaterThanOrEqual(15);

    for (const src of OFFICIAL_NATIONAL_SOURCES) {
      expect(src.isOfficial).toBe(true);
      expect(isValidHttpsUrl(src.url)).toBe(true);
      expect(src.lastVerified).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }

    for (const operator of STATE_TRANSPORT_CORPORATION_DIRECTORY) {
      expect(operator.isOfficial).toBe(true);
      expect(isValidHttpsUrl(operator.officialPortalUrl)).toBe(true);
      expect(isValidHttpsUrl(operator.passPortalUrl)).toBe(true);
      expect(operator.officialCounterChannels.length).toBeGreaterThanOrEqual(1);
      expect(operator.lastVerified).toMatch(/^\d{4}-\d{2}-\d{2}$/);

      for (const category of Object.values(PASS_CATEGORIES)) {
        const rule = operator.categories[category];
        expect(rule).toBeDefined();
        expect(rule.eligibleCriteria.length).toBeGreaterThan(10);
        expect(rule.officialForm.length).toBeGreaterThan(10);
        expect(Object.values(SUBMISSION_MODES)).toContain(rule.submissionMode);
        expect(rule.renewalCycle.length).toBeGreaterThan(5);
        expect(rule.routeValidity.length).toBeGreaterThan(10);
        expect(rule.exclusions.length).toBeGreaterThanOrEqual(1);
        expect(rule.identityAndCategoryProofs.length).toBeGreaterThanOrEqual(1);
      }
    }

    const freshness = evaluateSourceFreshness();
    expect(freshness.allValid).toBe(true);
    expect(freshness.staleOrInvalidIds).toEqual([]);

    const staleCheck = evaluateSourceFreshness(
      [
        {
          id: 'stale-srtc',
          officialPortalUrl: 'https://dtc.delhi.gov.in',
          passPortalUrl: 'https://dtcpass.delhi.gov.in',
          lastVerified: '2025-01-01',
          isOfficial: true,
        },
        {
          id: 'insecure-portal',
          officialPortalUrl: 'http://insecure.example.com',
          passPortalUrl: 'http://insecure.example.com',
          lastVerified: '2026-12-17',
          isOfficial: true,
        },
      ],
      '2026-12-17'
    );
    expect(staleCheck.allValid).toBe(false);
    expect(staleCheck.staleOrInvalidIds).toEqual(['stale-srtc', 'insecure-portal']);
  });

  it('returns state/operator-specific eligibility, current forms, renewal, route validity, and identity proofs across all four categories', () => {
    const dtcStudent = getBusPassEligibilityAndRenewalGuide({
      operatorId: OPERATOR_IDS.DELHI_DTC,
      category: PASS_CATEGORIES.STUDENT,
    });
    expect(dtcStudent.operatorCode).toBe('DTC');
    expect(dtcStudent.officialForm).toContain('dtcpass.delhi.gov.in');
    expect(dtcStudent.sourceVerification.officialPortalUrl).toBe('https://dtc.delhi.gov.in');
    expect(dtcStudent.sourceVerification.passPortalUrl).toBe('https://dtcpass.delhi.gov.in');
    expect(dtcStudent.sourceVerification.lastVerified).toBe('2026-12-17');
    expect(dtcStudent.sourceVerification.isFresh).toBe(true);
    expect(dtcStudent.routeValidity.exclusions.join(' ')).toContain('Metro');

    const msrtcSenior = getBusPassEligibilityAndRenewalGuide({
      operatorId: OPERATOR_IDS.MAHARASHTRA_MSRTC,
      category: PASS_CATEGORIES.SENIOR_CITIZEN,
    });
    expect(msrtcSenior.eligibleCriteria).toContain('Amrit Varishtha');
    expect(msrtcSenior.identityProofRequirements.operatorSpecific.join(' ')).toContain('Aadhaar');

    const apDisability = getBusPassEligibilityAndRenewalGuide({
      operatorId: OPERATOR_IDS.ANDHRA_PRADESH_APSRTC,
      category: PASS_CATEGORIES.DISABILITY,
    });
    expect(apDisability.officialForm).toContain('SADAREM');
    expect(apDisability.submissionMode).toBe(SUBMISSION_MODES.ONLINE_PORTAL);
    expect(apDisability.identityProofRequirements.baselineCategoryProofs.join(' ')).toContain('40%');

    const bmtcOther = getBusPassEligibilityAndRenewalGuide({
      operatorId: OPERATOR_IDS.KARNATAKA_BMTC,
      category: PASS_CATEGORIES.OTHER_NOTIFIED,
    });
    expect(bmtcOther.eligibleCriteria).toContain('Shakti');
    expect(bmtcOther.renewal.universalPrinciples).toEqual(
      GENERAL_IDENTITY_AND_RENEWAL_BASELINE.universalRenewalPrinciples
    );
  });

  it('filters operators by state, category, and submission mode and falls back cleanly for unlisted states', () => {
    const karnatakaOps = listStateTransportOperators({ stateCode: 'karnataka' });
    expect(karnatakaOps.map((op) => op.id)).toEqual([
      OPERATOR_IDS.KARNATAKA_BMTC,
      OPERATOR_IDS.KARNATAKA_KSRTC,
    ]);

    const onlineOnlyOps = listStateTransportOperators({
      category: PASS_CATEGORIES.STUDENT,
      submissionMode: SUBMISSION_MODES.ONLINE_PORTAL,
      includeFallback: false,
    });
    expect(onlineOnlyOps.map((op) => op.id)).toEqual([
      OPERATOR_IDS.ANDHRA_PRADESH_APSRTC,
      OPERATOR_IDS.HIMACHAL_HRTC,
    ]);

    const fallback = findOperatorRecord({ stateCode: 'sikkim' });
    expect(fallback.id).toBe(OPERATOR_IDS.OTHER_STATE_UT);

    const byKeyword = findOperatorRecord({ queryText: 'gsrtc student pass gujarat' });
    expect(byKeyword.id).toBe(OPERATOR_IDS.GUJARAT_GSRTC);
  });

  it('explicitly detects and warns against conflating state bus passes with Indian Railways concessions', () => {
    expect(RAILWAY_CONCESSION_NON_CONFLATION_NOTICE).toContain('MUST NOT be conflated');
    expect(BUS_PASS_VS_RAILWAY_CONCESSION_BOUNDARY.length).toBeGreaterThanOrEqual(5);

    const cleanBusQuery = checkRailwayConflation('BMTC student bus pass renewal');
    expect(cleanBusQuery.conflationDetected).toBe(false);
    expect(cleanBusQuery.warning).toBeNull();

    const railwayQuery = checkRailwayConflation({
      queryText: 'Can I use MSRTC Divyang bus pass on Indian Railways local train MST?',
      transportMode: 'suburban_rail',
    });
    expect(railwayQuery.conflationDetected).toBe(true);
    expect(railwayQuery.matchedTerms).toContain('Indian Railways');
    expect(railwayQuery.matchedTerms).toContain('MST');
    expect(railwayQuery.warning).toBe(RAILWAY_CONCESSION_NON_CONFLATION_NOTICE);

    const guideWithRailwayQuery = getBusPassEligibilityAndRenewalGuide({
      operatorId: OPERATOR_IDS.MAHARASHTRA_BEST,
      category: PASS_CATEGORIES.STUDENT,
      queryText: 'local train IRCTC railway concession pass',
    });
    expect(guideWithRailwayQuery.railwayNonConflation.conflationDetected).toBe(true);
  });

  it('redacts PII in local checklist preparation and generates XSS-safe offline HTML', () => {
    const dirtyText =
      'Aadhaar 1234 5678 9012, PAN ABCDE1234F, phone 9876543210, email citizen@example.com';
    const redacted = redactSensitivePii(dirtyText);
    expect(redacted).not.toContain('1234 5678 9012');
    expect(redacted).not.toContain('ABCDE1234F');
    expect(redacted).not.toContain('9876543210');
    expect(redacted).not.toContain('citizen@example.com');

    const storage = createMemoryStorage();
    const saved = saveLocalBusPassChecklist(
      {
        operatorId: OPERATOR_IDS.GUJARAT_GSRTC,
        category: PASS_CATEGORIES.STUDENT,
        routeFrom: 'Anand Bus Stand',
        routeTo: 'Vadodara Central',
        renewalReminderDate: '2027-01-15',
        notes: 'Call 9876543210 or email test@example.com',
        completedSteps: ['principal-seal', 'fee-receipt', 'principal-seal'],
      },
      storage
    );
    expect(saved.notes).not.toContain('9876543210');
    expect(saved.notes).not.toContain('test@example.com');
    expect(saved.completedSteps).toEqual(['principal-seal', 'fee-receipt']);

    const rawStored = JSON.parse(storage.getItem(LOCAL_BUS_PASS_CHECKLIST_STORAGE_KEY));
    expect(rawStored.operatorId).toBe(OPERATOR_IDS.GUJARAT_GSRTC);

    const loaded = loadLocalBusPassChecklist(storage);
    expect(loaded).toEqual(saved);

    const invalidDateSanitized = sanitizeBusPassPrepInput({
      operatorId: OPERATOR_IDS.DELHI_DTC,
      renewalReminderDate: '2027-02-30',
    });
    expect(invalidDateSanitized.renewalReminderDate).toBe('');

    const html = buildPrintableBusPassChecklistHtml({
      operatorId: OPERATOR_IDS.DELHI_DTC,
      category: PASS_CATEGORIES.STUDENT,
      routeFrom: '<script>alert(1)</script>Kashmere Gate',
      routeTo: 'North Campus',
    });
    expect(html).not.toContain('<script>');
    expect(html).toContain(escapeHtml('<script>alert(1)</script>Kashmere Gate'));
    expect(html).toContain('Railway Concession Boundary');

    const overview = getBusPassDirectoryOverview();
    expect(overview.operatorCount).toBe(STATE_TRANSPORT_CORPORATION_DIRECTORY.length);
    expect(overview.freshnessSummary.nationalSourcesValid).toBe(true);
    expect(overview.freshnessSummary.operatorsValid).toBe(true);
    expect(overview.freshnessSummary.staleOrInvalidIds).toEqual([]);
  });
});
